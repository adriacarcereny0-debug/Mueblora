// Almacenamiento: Postgres si hay DATABASE_URL (necesario en Vercel), si no archivos locales.
const fs = require('fs');
const path = require('path');

const SEED = () => JSON.parse(JSON.stringify(require('./data/seed')));
// Completa datos antiguos con los campos nuevos (sin tocar lo que ya existe)
const normalize = (db) => {
  const seed = SEED();
  for (const k of ['categories', 'products', 'orders', 'reviews', 'coupons', 'subscribers']) db[k] ||= [];
  db.pages ||= seed.pages;
  db.settings ||= {};
  // Envíos: los ajustes antiguos (precio único + plazo por provincia) pasan a zonas
  if (!Array.isArray(db.settings.shippingZones)) db.settings.shippingZones = require('./public/shipping.js').zonesFromLegacy(db.settings);
  if (!Array.isArray(db.settings.productPerks)) {
    const f = Number(db.settings.freeShippingFrom) || 0;
    db.settings.productPerks = ['Pago contra reembolso en efectivo o por Bizum', ...(f > 0 ? [`Envío gratis en pedidos desde ${f} €`] : []), '3 años de garantía'];
  }
  for (const [k, v] of Object.entries(seed.settings)) if (db.settings[k] === undefined) db.settings[k] = v;
  // Textos por defecto antiguos -> nuevos (solo si no se han editado)
  const OLD = {
    heroTitle: 'Descansa como mereces',
    heroSubtitle: 'Canapés, colchones y sofás con entrega en 24/48 h y pago al recibir.',
    newsletterTitle: '¡Ofertas flash!',
    newsletterText: 'Apúntate y recibe antes que nadie nuestras ofertas y últimas unidades.'
  };
  for (const [k, v] of Object.entries(OLD)) if (db.settings[k] === v) db.settings[k] = seed.settings[k];
  for (const k of ['announcementLink', 'heroCtaLink']) if (typeof db.settings[k] === 'string') db.settings[k] = db.settings[k].replace(/^#\/?/, '/');
  if (JSON.stringify(db.settings.trustStrip) === '["Pago contra reembolso","Paga con Bizum","Canapés de madera","Exposición física","Atención por WhatsApp"]') db.settings.trustStrip = seed.settings.trustStrip;
  for (const p of db.products) {
    const sp = seed.products.find((x) => x.id === p.id) || {};
    for (const k of ['extras', 'specs', 'related']) if (!Array.isArray(p[k])) p[k] = sp[k] || [];
  }
  return db;
};

function postgresStore(url) {
  const { Pool } = require('pg');
  const pool = new Pool({
    connectionString: url,
    ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
    max: 3
  });
  let ready;
  const init = () => (ready ||= (async () => {
    await pool.query('CREATE TABLE IF NOT EXISTS app_data (id int PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz DEFAULT now())');
    await pool.query('CREATE TABLE IF NOT EXISTS images (id text PRIMARY KEY, mime text NOT NULL, data bytea NOT NULL, created_at timestamptz DEFAULT now())');
    await pool.query('INSERT INTO app_data (id, data) VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [JSON.stringify(SEED())]);
  })().catch((e) => { ready = null; throw e; }));
  return {
    kind: 'postgres',
    persistent: true,
    async load() {
      await init();
      const r = await pool.query('SELECT data FROM app_data WHERE id = 1');
      return normalize(r.rows[0].data);
    },
    async save(db) {
      await init();
      await pool.query('UPDATE app_data SET data = $1, updated_at = now() WHERE id = 1', [JSON.stringify(db)]);
    },
    async saveImage(id, mime, buf) {
      await init();
      await pool.query('INSERT INTO images (id, mime, data) VALUES ($1, $2, $3)', [id, mime, buf]);
    },
    async getImage(id) {
      await init();
      const r = await pool.query('SELECT mime, data FROM images WHERE id = $1', [id]);
      return r.rows[0] || null;
    }
  };
}

function fileStore(dataDir, uploadDir, persistent) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadDir, { recursive: true });
  const file = path.join(dataDir, 'db.json');
  const MIME = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };
  let cache;
  return {
    kind: 'file',
    persistent,
    async load() {
      if (cache) return cache;
      if (!fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify(SEED(), null, 2));
      return (cache = normalize(JSON.parse(fs.readFileSync(file, 'utf8'))));
    },
    async save(db) {
      cache = db;
      fs.writeFileSync(file + '.tmp', JSON.stringify(db, null, 2));
      fs.renameSync(file + '.tmp', file);
    },
    async saveImage(id, mime, buf) {
      fs.writeFileSync(path.join(uploadDir, id), buf);
    },
    async getImage(id) {
      const f = path.join(uploadDir, path.basename(id));
      if (!fs.existsSync(f)) return null;
      return { mime: MIME[path.extname(f)] || 'application/octet-stream', data: fs.readFileSync(f) };
    }
  };
}

function createStore() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) return postgresStore(url);
  if (process.env.VERCEL) return fileStore('/tmp/moblervia/data', '/tmp/moblervia/uploads', false);
  return fileStore(process.env.DATA_DIR || path.join(__dirname, 'data'), process.env.UPLOAD_DIR || path.join(__dirname, 'uploads'), true);
}

module.exports = { createStore };
