const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { createStore } = require('./store');

const PORT = process.env.PORT || 3000;
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'moblervia';
const store = createStore();

// ---------- Secreto de sesión ----------
function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (store.kind === 'postgres' || process.env.VERCEL) {
    return crypto.createHash('sha256').update(`moblervia:${ADMIN_USER}:${ADMIN_PASSWORD}:${process.env.DATABASE_URL || process.env.POSTGRES_URL || ''}`).digest('hex');
  }
  const dir = process.env.DATA_DIR || path.join(__dirname, 'data');
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, '.secret');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'));
  return fs.readFileSync(f, 'utf8').trim();
}
const SECRET = loadSecret();

// ---------- Datos ----------
let db;
const saveDb = () => store.save(db);

const uid = (prefix) => prefix + Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
const slugify = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item';
const num = (v, def = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.round(n * 100) / 100 : def; };
const str = (v, max = 5000) => String(v ?? '').slice(0, max).trim();
const uniqueSlug = (list, wanted, selfId) => {
  let base = slugify(wanted), s = base, i = 2;
  while (list.some((x) => x.slug === s && x.id !== selfId)) s = `${base}-${i++}`;
  return s;
};

// ---------- Auth (cookie firmada HMAC) ----------
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}
function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url').toString());
  return data.exp > Date.now() ? data : null;
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}
function requireAdmin(req, res, next) {
  const s = verify(getCookie(req, 'mb_admin'));
  if (!s) return res.status(401).json({ error: 'No autorizado' });
  req.admin = s;
  next();
}
const safeEq = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));
app.get('/uploads/:id', async (req, res, next) => {
  try {
    const img = await store.getImage(req.params.id);
    if (!img) return res.status(404).end();
    res.type(img.mime).set('Cache-Control', 'public, max-age=31536000, immutable').send(img.data);
  } catch (e) { next(e); }
});
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// Imagen de ejemplo generada (SVG) para productos sin foto
const PALETTE = ['#c9b79c', '#a8b5a2', '#b9a4a0', '#9fb1bf', '#cdbf9f', '#b3a8c4'];
app.get('/placeholder/:text', async (req, res) => {
  const text = str(req.params.text.replace(/\.svg$/, ''), 40).replace(/[<>&"]/g, '');
  const h = [...text].reduce((a, c) => a + c.charCodeAt(0), 0);
  const bg = PALETTE[h % PALETTE.length];
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="${bg}"/>` +
    `<g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="10" stroke-linejoin="round">` +
    `<rect x="120" y="250" width="360" height="130" rx="14"/><path d="M120 300V220a20 20 0 0 1 20-20h320a20 20 0 0 1 20 20v80"/><path d="M150 380v40M450 380v40"/></g>` +
    `<text x="300" y="500" text-anchor="middle" font-family="Georgia,serif" font-size="34" fill="#fff">${text}</text></svg>`
  );
});

// Carga los datos en cada petición a la API (varias instancias en Vercel comparten la base de datos)
app.use('/api', async (req, res, next) => {
  try { db = await store.load(); next(); } catch (e) { next(e); }
});

// ---------- API pública ----------
app.get('/api/store', async (req, res) => {
  res.json({
    settings: db.settings,
    categories: db.categories.filter((c) => c.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    products: db.products.filter((p) => p.active !== false)
  });
});

app.post('/api/orders', async (req, res) => {
  const b = req.body || {};
  const c = b.customer || {};
  if (!str(c.name) || !str(c.phone) || !str(c.address)) return res.status(400).json({ error: 'Faltan datos de contacto o dirección' });
  if (!Array.isArray(b.items) || !b.items.length) return res.status(400).json({ error: 'El carrito está vacío' });

  const items = [];
  for (const it of b.items.slice(0, 50)) {
    const p = db.products.find((x) => x.id === it.productId && x.active !== false);
    if (!p) return res.status(400).json({ error: 'Un producto ya no está disponible' });
    let price = p.price, size = '';
    if (p.sizes?.length) {
      const s = p.sizes.find((x) => x.label === it.size);
      if (!s) return res.status(400).json({ error: `Elige una medida para ${p.name}` });
      price = s.price; size = s.label;
    }
    const finish = p.finishes?.includes(it.finish) ? it.finish : (p.finishes?.[0] || '');
    const qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
    items.push({ productId: p.id, name: p.name, size, finish, qty, price });
  }
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const shipping = num(db.settings.shippingCost);
  const payment = ['contrareembolso', 'bizum', 'transferencia'].includes(b.payment) ? b.payment : 'contrareembolso';
  const order = {
    id: 'MB' + (1000 + db.orders.length + 1),
    createdAt: new Date().toISOString(),
    status: 'nuevo',
    customer: {
      name: str(c.name, 120), phone: str(c.phone, 40), email: str(c.email, 120),
      address: str(c.address, 300), city: str(c.city, 120), zip: str(c.zip, 10)
    },
    items, subtotal, shipping, total: subtotal + shipping,
    assembly: !!b.assembly,
    payment, notes: str(b.notes, 1000), adminNotes: ''
  };
  db.orders.unshift(order);
  await saveDb();
  res.json({ ok: true, id: order.id, total: order.total });
});

// ---------- API admin ----------
app.post('/api/admin/login', async (req, res) => {
  const { user, password } = req.body || {};
  if (!safeEq(user || '', ADMIN_USER) || !safeEq(password || '', ADMIN_PASSWORD)) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
  }
  const token = sign({ u: ADMIN_USER, exp: Date.now() + 1000 * 60 * 60 * 12 });
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.set('Set-Cookie', `mb_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${secure}`);
  res.json({ ok: true });
});
app.post('/api/admin/logout', async (req, res) => {
  res.set('Set-Cookie', 'mb_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  res.json({ ok: true });
});
app.get('/api/admin/me', requireAdmin, (req, res) => res.json({ user: req.admin.u }));
app.get('/api/admin/data', requireAdmin, (req, res) => res.json(db));

// Productos
function cleanProduct(b, existing = {}) {
  const sizes = (Array.isArray(b.sizes) ? b.sizes : [])
    .map((s) => ({ label: str(s.label, 40), price: num(s.price) })).filter((s) => s.label);
  const p = {
    ...existing,
    name: str(b.name, 200),
    type: str(b.type, 80),
    categoryId: str(b.categoryId, 80),
    description: str(b.description, 10000),
    images: (Array.isArray(b.images) ? b.images : []).map((u) => str(u, 500)).filter(Boolean),
    finishes: (Array.isArray(b.finishes) ? b.finishes : []).map((f) => str(f, 60)).filter(Boolean),
    sizes,
    comparePrice: b.comparePrice === '' || b.comparePrice == null ? null : num(b.comparePrice),
    featured: !!b.featured,
    bestseller: !!b.bestseller,
    active: b.active !== false,
    stock: parseInt(b.stock, 10) || 0
  };
  p.price = sizes.length ? Math.min(...sizes.map((s) => s.price)) : num(b.price);
  return p;
}
app.post('/api/admin/products', requireAdmin, async (req, res) => {
  if (!str(req.body?.name)) return res.status(400).json({ error: 'El nombre es obligatorio' });
  const p = cleanProduct(req.body, { id: uid('p') });
  p.slug = uniqueSlug(db.products, req.body.slug || p.name, p.id);
  db.products.unshift(p);
  await saveDb();
  res.json(p);
});
app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const i = db.products.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No encontrado' });
  if (!str(req.body?.name)) return res.status(400).json({ error: 'El nombre es obligatorio' });
  const p = cleanProduct(req.body, db.products[i]);
  p.slug = uniqueSlug(db.products, req.body.slug || p.name, p.id);
  db.products[i] = p;
  await saveDb();
  res.json(p);
});
app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  db.products = db.products.filter((x) => x.id !== req.params.id);
  await saveDb();
  res.json({ ok: true });
});

// Categorías
function cleanCategory(b, existing = {}) {
  return {
    ...existing,
    name: str(b.name, 120),
    description: str(b.description, 1000),
    image: str(b.image, 500),
    order: parseInt(b.order, 10) || 0,
    active: b.active !== false
  };
}
app.post('/api/admin/categories', requireAdmin, async (req, res) => {
  if (!str(req.body?.name)) return res.status(400).json({ error: 'El nombre es obligatorio' });
  const c = cleanCategory(req.body, { id: uid('c') });
  c.slug = uniqueSlug(db.categories, req.body.slug || c.name, c.id);
  db.categories.push(c);
  await saveDb();
  res.json(c);
});
app.put('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  const i = db.categories.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No encontrada' });
  const c = cleanCategory(req.body, db.categories[i]);
  c.slug = uniqueSlug(db.categories, req.body.slug || c.name, c.id);
  db.categories[i] = c;
  await saveDb();
  res.json(c);
});
app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
  if (db.products.some((p) => p.categoryId === req.params.id)) {
    return res.status(400).json({ error: 'La categoría tiene productos. Muévelos o elimínalos antes.' });
  }
  db.categories = db.categories.filter((x) => x.id !== req.params.id);
  await saveDb();
  res.json({ ok: true });
});

// Pedidos
const ORDER_STATUSES = ['nuevo', 'confirmado', 'en reparto', 'entregado', 'cancelado'];
app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'No encontrado' });
  if (req.body.status && ORDER_STATUSES.includes(req.body.status)) o.status = req.body.status;
  if (req.body.adminNotes !== undefined) o.adminNotes = str(req.body.adminNotes, 2000);
  await saveDb();
  res.json(o);
});
app.delete('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  db.orders = db.orders.filter((x) => x.id !== req.params.id);
  await saveDb();
  res.json({ ok: true });
});

// Ajustes
app.put('/api/admin/settings', requireAdmin, async (req, res) => {
  const b = req.body || {};
  const s = { ...db.settings };
  for (const k of ['storeName', 'tagline', 'announcement', 'announcementLink', 'heroTitle', 'heroSubtitle', 'heroImage',
    'heroCta', 'heroCtaLink', 'phone', 'whatsapp', 'email', 'address', 'hours', 'mapsUrl', 'deliveryZips', 'footerText']) {
    if (b[k] !== undefined) s[k] = str(b[k], 2000);
  }
  for (const k of ['giftThreshold', 'giftAmount', 'shippingCost']) if (b[k] !== undefined) s[k] = num(b[k]);
  if (Array.isArray(b.trustStrip)) s.trustStrip = b.trustStrip.map((x) => str(x, 120)).filter(Boolean);
  if (Array.isArray(b.deliveryZones)) s.deliveryZones = b.deliveryZones.map((x) => str(x, 80)).filter(Boolean);
  if (Array.isArray(b.promises)) s.promises = b.promises.map((x) => ({ title: str(x.title, 120), text: str(x.text, 400) })).filter((x) => x.title);
  if (Array.isArray(b.faqs)) s.faqs = b.faqs.map((x) => ({ q: str(x.q, 300), a: str(x.a, 3000) })).filter((x) => x.q);
  db.settings = s;
  await saveDb();
  res.json(s);
});

// Subida de imágenes
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype))
});
app.post('/api/admin/upload', requireAdmin, upload.array('files', 20), async (req, res) => {
  const urls = [];
  for (const f of req.files || []) {
    const id = uid('img') + EXT[f.mimetype];
    await store.saveImage(id, f.mimetype, f.buffer);
    urls.push('/uploads/' + id);
  }
  res.json({ urls });
});

// Copia de seguridad
app.get('/api/admin/export', requireAdmin, async (req, res) => {
  res.set('Content-Disposition', `attachment; filename="moblervia-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(db);
});
app.post('/api/admin/import', requireAdmin, async (req, res) => {
  const b = req.body;
  if (!b || !Array.isArray(b.products) || !Array.isArray(b.categories)) return res.status(400).json({ error: 'Archivo no válido' });
  db = { categories: b.categories, products: b.products, orders: Array.isArray(b.orders) ? b.orders : db.orders, settings: b.settings || db.settings };
  await saveDb();
  res.json({ ok: true });
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public/admin/index.html')));
app.use('/api', (req, res) => res.status(404).json({ error: 'No encontrado' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'La imagen es demasiado grande' : 'Error del servidor' });
});

module.exports = app;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Moblervia en http://localhost:${PORT}  ·  Admin: http://localhost:${PORT}/admin  ·  datos: ${store.kind}`);
    if (!process.env.ADMIN_PASSWORD) console.log('⚠  Usando contraseña de admin por defecto. Define ADMIN_PASSWORD en producción.');
  });
}
