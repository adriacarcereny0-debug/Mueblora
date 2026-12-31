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
const SECRET = crypto.createHmac('sha256', loadSecret()).update('admin-password:' + ADMIN_PASSWORD).digest('hex');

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
app.set('trust proxy', true);
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://connect.facebook.net https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://www.facebook.com https://*.google-analytics.com https://*.googletagmanager.com",
  "connect-src 'self' https://www.facebook.com https://connect.facebook.net https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-src 'none'", "frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", 'upgrade-insecure-requests'
].join('; ');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP,
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin'
  });
  if (req.path.startsWith('/api/admin') || req.path.startsWith('/admin')) res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  next();
});
// Límite de peticiones por IP (por instancia) para los formularios públicos y el panel
const hits = new Map();
const clientIp = (req) => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim();
function limit(name, max, minutes) {
  return (req, res, next) => {
    const k = name + '|' + clientIp(req), now = Date.now();
    const h = hits.get(k);
    if (!h || now - h.t > minutes * 60000) hits.set(k, { n: 1, t: now });
    else if (++h.n > max) return res.status(429).set('Retry-After', String(minutes * 60)).json({ error: 'Demasiadas peticiones. Prueba de nuevo en unos minutos.' });
    if (hits.size > 20000) for (const [key, v] of hits) if (now - v.t > 3600000) hits.delete(key);
    next();
  };
}
// ---------- Stripe (pago online con tarjeta) ----------
// La clave secreta se guarda en el panel (solo escritura) o en la variable STRIPE_SECRET_KEY.
const STRIPE_API = process.env.STRIPE_API_BASE || 'https://api.stripe.com';
const stripeKey = () => process.env.STRIPE_SECRET_KEY || db.settings.stripeSecretKey || '';
const stripeHookSecret = () => process.env.STRIPE_WEBHOOK_SECRET || db.settings.stripeWebhookSecret || '';
const stripeReady = () => db.settings.payStripe === true && /^(sk|rk)_(live|test)_/.test(stripeKey());
function formEncode(obj, prefix = '', out = []) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v && typeof v === 'object') formEncode(v, key, out);
    else if (v !== undefined && v !== null) out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out.join('&');
}
async function stripeCall(method, path, body) {
  const r = await fetch(STRIPE_API + path, {
    method,
    headers: { Authorization: 'Bearer ' + stripeKey(), 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2024-06-20' },
    body: body ? formEncode(body) : undefined,
    signal: AbortSignal.timeout(10000)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || 'Error de Stripe ' + r.status);
  return j;
}
// Marca el pedido como pagado (una sola vez) y lanza los avisos y la compra a Meta
async function markStripePaid(order, session, req) {
  if (order.paymentStatus === 'pagado') return;
  if (session.payment_status !== 'paid' || session.amount_total !== Math.round(order.total * 100) || session.client_reference_id !== order.id) return;
  order.paymentStatus = 'pagado';
  order.paidAt = new Date().toISOString();
  order.stripePaymentIntent = String(session.payment_intent || '').slice(0, 80);
  await saveDb();
  try { if ((await notify.notifyOrder('nuevo', order, db.settings, baseUrl(req))).length) await saveDb(); } catch (e) { console.error(e); }
  try { await require('./meta').purchase(order, db.settings, req, seo.baseUrl(req, db.settings)); } catch (e) { console.error(e); }
}
// Aviso de Stripe (webhook): necesita el cuerpo sin procesar para comprobar la firma
app.post('/api/stripe/webhook', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
  const secret = stripeHookSecret();
  if (!secret) return res.status(400).send('Webhook no configurado');
  const sig = String(req.headers['stripe-signature'] || '');
  const t = (sig.match(/(?:^|,)t=(\d+)/) || [])[1];
  const v1s = [...sig.matchAll(/(?:^|,)v1=([0-9a-f]+)/g)].map((m) => m[1]);
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
  const expected = t ? crypto.createHmac('sha256', secret).update(t + '.' + raw.toString('utf8')).digest('hex') : '';
  const okSig = expected && v1s.some((v) => v.length === expected.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(expected)));
  if (!okSig || Math.abs(Date.now() / 1000 - Number(t)) > 600) return res.status(400).send('Firma no válida');
  let ev; try { ev = JSON.parse(raw.toString('utf8')); } catch { return res.status(400).send('JSON no válido'); }
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
    const s = ev.data?.object || {};
    const order = db.orders.find((o) => o.id === s.client_reference_id && o.stripeSession === s.id);
    if (order) await markStripePaid(order, s, req);
  }
  res.json({ received: true });
});
app.use('/api/admin', express.json({ limit: '5mb' }));
app.use(express.json({ limit: '100kb' }));
app.post('/api/orders', limit('orders', 8, 15));
app.post('/api/reviews', limit('reviews', 5, 15));
app.post('/api/subscribe', limit('subscribe', 5, 15));
app.post('/api/coupon', limit('coupon', 20, 15));
app.get('/api/orders/track', limit('track', 15, 15));
app.get('/api/orders/:id/stripe', limit('stripecheck', 30, 15));
app.use('/api/admin', (req, res, next) => (req.path === '/login' ? next() : limit('admin', 600, 15)(req, res, next)));
// ---------- Redirecciones 301 ----------
// Lista editable en el panel (db.redirects). Siempre se responde con UNA sola 301 al destino final.
function normPath(u) {
  let p = String(u || '').trim();
  p = p.replace(/^https?:\/\/[^/]+/i, '').split('#')[0].split('?')[0];
  try { p = decodeURI(p); } catch {}
  if (!p.startsWith('/')) p = '/' + p;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p.toLowerCase();
}
function liveUrl(p) {
  const m = normPath(p).match(/^\/(p|c|pagina|info)\/([^/]+)$/);
  if (!m) return false;
  if (m[1] === 'p') return db.products.some((x) => x.slug === m[2] && x.active !== false);
  if (m[1] === 'c') return db.categories.some((x) => x.slug === m[2] && x.active !== false);
  return db.pages.some((x) => x.slug === m[2] && x.active !== false);
}
function resolveRedirect(path) {
  const list = db.redirects || [];
  let cur = normPath(path), dest = null;
  const seen = new Set();
  while (!seen.has(cur)) {
    seen.add(cur);
    const r = list.find((x) => x.from === cur);
    if (!r) break;
    dest = r.to;
    if (/^https?:\/\//i.test(r.to)) break;
    cur = normPath(r.to);
    if (liveUrl(cur)) break;
  }
  return dest;
}
function addRedirect(from, to) {
  from = normPath(from);
  if (!to || from === normPath(to)) return;
  db.redirects = (db.redirects || []).filter((x) => x.from !== from);
  // Las que apuntaban a la URL antigua pasan a apuntar directamente al nuevo destino (sin cadenas)
  for (const r of db.redirects) if (normPath(r.to) === from) r.to = to;
  db.redirects.push({ from, to, createdAt: new Date().toISOString() });
}
// (se aplican en el manejador de páginas, más abajo, justo después de cargar los datos)
// ---------- Imágenes: WebP a medida (?w=) y medidas para width/height ----------
let sharp = null;
try { sharp = require('sharp'); sharp.cache(false); } catch { sharp = null; }
const IMG_WIDTHS = [160, 320, 480, 640, 960, 1280];
const imgCache = new Map();
const cacheImg = (k, v) => { imgCache.set(k, v); if (imgCache.size > 300) imgCache.delete(imgCache.keys().next().value); };
async function measureImage(url) {
  if (!sharp || !/^\/uploads\/[\w.-]+$/.test(url)) return null;
  const img = await store.getImage(url.slice(9));
  if (!img) return null;
  const m = await sharp(img.data).metadata();
  const rot = m.orientation >= 5;
  return [rot ? m.height : m.width, rot ? m.width : m.height];
}
async function fillImageDims(limitN = 400) {
  db.imgDims ||= {};
  const urls = new Set();
  for (const p of db.products) for (const u of p.images || []) urls.add(u);
  for (const c of db.categories) if (c.image) urls.add(c.image);
  for (const k of ['heroImage', 'storyImage']) if (db.settings[k]) urls.add(db.settings[k]);
  let n = 0;
  for (const u of urls) {
    if (db.imgDims[u] || n >= limitN) continue;
    try { const d = await measureImage(u); if (d) { db.imgDims[u] = d; n++; } } catch (e) { console.error('medidas', u, e.message); }
  }
  return n;
}
app.get('/uploads/:id', async (req, res, next) => {
  try {
    const w = parseInt(req.query.w, 10);
    const key = req.params.id + ':' + w;
    if (sharp && IMG_WIDTHS.includes(w) && imgCache.has(key)) return res.type('image/webp').set('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable').send(imgCache.get(key));
    const img = await store.getImage(req.params.id);
    if (!img) return res.status(404).end();
    if (sharp && IMG_WIDTHS.includes(w) && /^image\/(jpeg|png|webp)$/.test(img.mime)) {
      const out = await sharp(img.data).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
      cacheImg(key, out);
      return res.type('image/webp').set('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable').send(out);
    }
    res.type(img.mime).set('Cache-Control', 'public, max-age=31536000, s-maxage=31536000, immutable').send(img.data);
  } catch (e) { next(e); }
});
app.get('/og/portada.jpg', async (req, res, next) => {
  try {
    db = await store.load();
    const u = db.settings.heroImage || '';
    if (!sharp || !/^\/uploads\/[\w.-]+$/.test(u)) return res.redirect(302, '/icon-512.png');
    const key = 'og:' + u;
    let out = imgCache.get(key);
    if (!out) {
      const img = await store.getImage(u.slice(9));
      if (!img) return res.redirect(302, '/icon-512.png');
      out = await sharp(img.data).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      cacheImg(key, out);
    }
    res.type('image/jpeg').set('Cache-Control', 'public, max-age=86400, s-maxage=86400').send(out);
  } catch (e) { next(e); }
});
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// Marcador neutro para productos que aún no tienen foto (no inventa ninguna imagen)
const NOIMG_ICON = '<g fill="none" stroke="#b4b1ab" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">' +
  '<rect x="225" y="215" width="150" height="120" rx="6"/><circle cx="262" cy="252" r="11"/><path d="m232 322 46-44 30 28 22-18 38 34"/></g>';
app.get('/placeholder/:text', (req, res) => {
  const mini = /^mini/.test(req.params.text);
  res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#f1f0ed"/>' +
    (mini ? `<g transform="translate(-150 -112.5) scale(1.5)">${NOIMG_ICON}</g>` :
      NOIMG_ICON + '<text x="300" y="385" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="21" letter-spacing="1" fill="#8d8a84">IMAGEN NO DISPONIBLE</text>') +
    '</svg>'
  );
});

// Carga los datos en cada petición a la API (varias instancias en Vercel comparten la base de datos)
app.use('/api', async (req, res, next) => {
  try { db = await store.load(); next(); } catch (e) { next(e); }
});

// ---------- Modo mantenimiento: la tienda se cierra al público, el panel sigue funcionando ----------
const isAdminReq = (req) => !!verify(getCookie(req, 'mb_admin'));
app.use('/api', (req, res, next) => {
  if (!db.settings.maintenance || /^\/admin(\/|$)/.test(req.path) || isAdminReq(req)) return next();
  res.status(503).set({ 'Retry-After': '3600', 'Cache-Control': 'no-store' }).json({ error: 'La tienda está en mantenimiento. Vuelve en un rato.' });
});
function maintenancePage(s) {
  const e = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const wa = String(s.whatsapp || '').replace(/\D/g, '');
  const name = s.storeName || 'Moblervia';
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${e(name)} · En mantenimiento</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f6f4f0;color:#2b2a27;padding:24px;box-sizing:border-box}
main{max-width:460px;text-align:center}img{width:56px;height:58px}h1{font-size:1.6rem;margin:18px 0 8px}p{color:#5f5c56;line-height:1.55;margin:0 0 22px}
a.btn{display:inline-block;background:#25d366;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600}</style></head>
<body><main><img src="/logo.svg" alt=""><h1>Estamos en mantenimiento</h1>
<p>${e(s.maintenanceText || `${name} vuelve muy pronto. Estamos haciendo mejoras en la tienda.`)}</p>
${wa ? `<a class="btn" href="https://wa.me/${wa}">Escríbenos por WhatsApp</a>` : ''}</main></body></html>`;
}

// ---------- API pública ----------
const approved = () => db.reviews.filter((r) => r.status === 'aprobada');
function reviewStats() {
  const m = {};
  for (const r of approved()) { (m[r.productId] ||= { sum: 0, count: 0 }); m[r.productId].sum += r.rating; m[r.productId].count++; }
  for (const k in m) m[k] = { avg: Math.round((m[k].sum / m[k].count) * 10) / 10, count: m[k].count };
  return m;
}
function soldThisMonth() {
  const month = new Date().toISOString().slice(0, 7), m = {};
  for (const o of db.orders) if (o.status !== 'cancelado' && o.createdAt.startsWith(month)) for (const i of o.items) m[i.productId] = (m[i.productId] || 0) + i.qty;
  return m;
}
const PRIVATE_SETTINGS = ['ownerNotifyEmail', 'ownerNotifySms', 'metaCapiToken', 'metaTestCode', 'stripeSecretKey', 'stripeWebhookSecret'];
const publicSettings = () => ({ ...Object.fromEntries(Object.entries(db.settings).filter(([k]) => !PRIVATE_SETTINGS.includes(k))), payStripe: stripeReady() });

app.get('/api/store', async (req, res) => {
  const all = approved();
  const avg = all.length ? Math.round((all.reduce((a, r) => a + r.rating, 0) / all.length) * 10) / 10 : 0;
  res.json({
    settings: publicSettings(),
    categories: db.categories.filter((c) => c.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    products: db.products.filter((p) => p.active !== false),
    pages: db.pages.filter((p) => p.active !== false).map(({ content, ...p }) => p),
    ratings: reviewStats(),
    sold: soldThisMonth(),
    reviewsSummary: { avg, count: all.length },
    latestReviews: all.filter((r) => r.rating >= 4).slice(0, 6).map(({ name, rating, title, text, productId, createdAt }) => ({ name, rating, title, text, productId, createdAt })),
    hasCoupons: db.coupons.some((c) => c.active !== false),
    imgDims: db.imgDims || {},
    notify: (() => { const n = require('./notify').status(); return { email: n.email && db.settings.notifyEmail !== false, sms: n.sms && db.settings.notifySms !== false }; })()
  });
});

app.get('/api/pages/:slug', async (req, res) => {
  const p = db.pages.find((x) => x.slug === req.params.slug && x.active !== false);
  if (!p) return res.status(404).json({ error: 'Página no encontrada' });
  res.json(p);
});

app.get('/api/reviews/:productId', async (req, res) => {
  res.json(approved().filter((r) => r.productId === req.params.productId)
    .map(({ name, rating, title, text, createdAt, reply }) => ({ name, rating, title, text, createdAt, reply })));
});
app.post('/api/reviews', async (req, res) => {
  const b = req.body || {};
  const p = db.products.find((x) => x.id === b.productId);
  const rating = parseInt(b.rating, 10);
  if (!p) return res.status(400).json({ error: 'Producto no válido' });
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'Elige de 1 a 5 estrellas' });
  if (!str(b.name) || str(b.text).length < 5) return res.status(400).json({ error: 'Escribe tu nombre y tu opinión' });
  if (db.reviews.filter((r) => r.status === 'pendiente').length > 500) return res.status(429).json({ error: 'Inténtalo más tarde' });
  db.reviews.unshift({
    id: uid('r'), productId: p.id, productName: p.name, name: str(b.name, 60), rating,
    title: str(b.title, 120), text: str(b.text, 2000), orderId: str(b.orderId, 20),
    createdAt: new Date().toISOString(), status: 'pendiente', reply: ''
  });
  await saveDb();
  res.json({ ok: true });
});

function findCoupon(code, subtotal) {
  const c = db.coupons.find((x) => x.active !== false && x.code.toUpperCase() === String(code || '').trim().toUpperCase());
  if (!c) return { error: 'Código no válido' };
  if (c.expires && new Date(c.expires + 'T23:59:59') < new Date()) return { error: 'Este código ha caducado' };
  if (c.maxUses && (c.uses || 0) >= c.maxUses) return { error: 'Este código ya se ha agotado' };
  if (c.minAmount && subtotal < c.minAmount) return { error: `Válido para pedidos desde ${c.minAmount} €` };
  const discount = Math.min(subtotal, c.type === 'percent' ? Math.round(subtotal * c.value) / 100 : c.value);
  return { coupon: c, discount: Math.round(discount * 100) / 100 };
}
app.post('/api/coupon', async (req, res) => {
  const r = findCoupon(req.body?.code, num(req.body?.subtotal));
  if (r.error) return res.status(400).json({ error: r.error });
  res.json({ code: r.coupon.code, discount: r.discount, label: r.coupon.type === 'percent' ? `-${r.coupon.value}%` : `-${r.coupon.value} €` });
});

app.post('/api/subscribe', async (req, res) => {
  const email = str(req.body?.email, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email no válido' });
  if (!db.subscribers.some((s) => s.email === email)) {
    db.subscribers.unshift({ email, createdAt: new Date().toISOString() });
    await saveDb();
  }
  res.json({ ok: true });
});

app.get('/api/orders/track', async (req, res) => {
  const id = str(req.query.id, 20).toUpperCase();
  const phone = str(req.query.phone, 40).replace(/\D/g, '');
  const o = db.orders.find((x) => x.id === id);
  if (!o || !phone || o.customer.phone.replace(/\D/g, '').slice(-6) !== phone.slice(-6)) {
    return res.status(404).json({ error: 'No encontramos ningún pedido con esos datos' });
  }
  res.json({ id: o.id, createdAt: o.createdAt, status: o.status, total: o.total, shippingMethod: o.shippingMethod,
    items: o.items.map((i) => ({ name: i.name, size: i.size, finish: i.finish, qty: i.qty })) });
});

const Shipping = require('./public/shipping.js');
const payEnabled = (s, m) => (m === 'stripe' ? stripeReady() : m === 'bizum' ? s.payBizum !== false : s.payCod !== false);

app.post('/api/orders', async (req, res) => {
  const b = req.body || {};
  const c = b.customer || {};
  if (!str(c.name) || !str(c.phone) || !str(c.address)) return res.status(400).json({ error: 'Faltan datos de contacto o dirección' });
  if (!Array.isArray(b.items) || !b.items.length) return res.status(400).json({ error: 'El carrito está vacío' });
  const province = str(c.province, 60);
  const hasZones = (db.settings.shippingZones || []).length > 0;
  if (hasZones) {
    const q = Shipping.quote(db.settings, province, 0);
    if (q.status === 'sin-provincia') return res.status(400).json({ error: 'Elige tu provincia' });
    if (q.status === 'no') return res.status(400).json({ error: `De momento no enviamos a ${province}` });
    if (q.status === 'consultar') return res.status(400).json({ error: `Para enviar a ${province} escríbenos por WhatsApp y te decimos el precio del envío` });
  }
  const payment = ['contrareembolso', 'bizum', 'stripe'].includes(b.payment) ? b.payment : (db.settings.payCod !== false ? 'contrareembolso' : 'bizum');
  if (!payEnabled(db.settings, payment)) return res.status(400).json({ error: 'Esa forma de pago no está disponible' });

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
    const extras = (p.extras || []).filter((e) => Array.isArray(it.extras) && it.extras.includes(e.name)).map((e) => ({ name: e.name, price: num(e.price) }));
    const qty = Math.max(1, Math.min(20, parseInt(it.qty, 10) || 1));
    if (p.stock <= 0) return res.status(400).json({ error: `${p.name} está agotado` });
    items.push({ productId: p.id, name: p.name, size, finish, extras, qty, price: price + extras.reduce((a, e) => a + e.price, 0) });
  }
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  let discount = 0, couponCode = '';
  if (str(b.coupon)) {
    const r = findCoupon(b.coupon, subtotal);
    if (r.error) return res.status(400).json({ error: r.error });
    discount = r.discount; couponCode = r.coupon.code; r.coupon.uses = (r.coupon.uses || 0) + 1;
  }
  const q = hasZones ? Shipping.quote(db.settings, province, subtotal, b.shippingMethod) : { method: 'standard', cost: 0, label: db.settings.standardShippingLabel || 'Envío', eta: '' };
  const ship = { method: q.method, cost: q.cost, label: q.label };
  const paymentFee = payment === 'contrareembolso' ? num(db.settings.codFee) : 0;
  const maxN = db.orders.reduce((m, o) => Math.max(m, parseInt(String(o.id).replace(/\D/g, ''), 10) || 0), 1000);
  const order = {
    id: 'MB' + (maxN + 1),
    adsConsent: req.body.adsConsent === true,
    createdAt: new Date().toISOString(),
    status: 'nuevo',
    customer: {
      name: str(c.name, 120), phone: str(c.phone, 40), email: str(c.email, 120),
      address: str(c.address, 300), city: str(c.city, 120), zip: str(c.zip, 10), province
    },
    items, subtotal, discount, coupon: couponCode,
    shippingMethod: ship.label, shipping: ship.cost, paymentFee,
    total: Math.round((subtotal - discount + ship.cost + paymentFee) * 100) / 100,
    eta: q.eta || '', assembly: q.method === 'montaje',
    payment, notes: str(b.notes, 1000), adminNotes: '',
    ...(payment === 'stripe' ? { paymentStatus: 'pendiente' } : {})
  };
  for (const i of items) { const p = db.products.find((x) => x.id === i.productId); if (p) p.stock = Math.max(0, (p.stock || 0) - i.qty); }
  if (str(b.newsletter) && /^[^\s@]+@[^\s@]+$/.test(order.customer.email) && !db.subscribers.some((s) => s.email === order.customer.email.toLowerCase())) {
    db.subscribers.unshift({ email: order.customer.email.toLowerCase(), createdAt: order.createdAt });
  }
  if (payment === 'stripe') {
    // Pago online: se crea la página de pago de Stripe; los avisos salen cuando Stripe confirma el cobro
    const base = seo.baseUrl(req, db.settings);
    let session;
    try {
      session = await stripeCall('POST', '/v1/checkout/sessions', {
        mode: 'payment', locale: 'es', client_reference_id: order.id,
        customer_email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.customer.email) ? order.customer.email : undefined,
        line_items: { 0: { quantity: 1, price_data: { currency: 'eur', unit_amount: Math.round(order.total * 100),
          product_data: { name: `Pedido ${order.id} · ${db.settings.storeName || 'Moblervia'}`, description: items.map((i) => `${i.qty}× ${i.name}${i.size ? ' ' + i.size : ''}`).join(', ').slice(0, 480) } } } },
        payment_method_types: { 0: 'card' },
        metadata: { order_id: order.id },
        payment_intent_data: { metadata: { order_id: order.id }, description: `Pedido ${order.id}` },
        success_url: `${base}/ok/${order.id}/stripe?s={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/checkout?cancelado=${order.id}`,
        expires_at: Math.floor(Date.now() / 1000) + 3600
      });
    } catch (e) {
      console.error('Stripe', e.message);
      for (const i of items) { const p = db.products.find((x) => x.id === i.productId); if (p) p.stock = (p.stock || 0) + i.qty; }
      if (couponCode) { const cp = db.coupons.find((x) => x.code === couponCode); if (cp) cp.uses = Math.max(0, (cp.uses || 1) - 1); }
      return res.status(502).json({ error: 'No hemos podido abrir el pago con tarjeta. Prueba otra vez o elige pagar al recibir.' });
    }
    order.stripeSession = session.id;
    db.orders.unshift(order);
    await saveDb();
    return res.json({ ok: true, id: order.id, total: order.total, redirect: session.url });
  }
  db.orders.unshift(order);
  await saveDb();
  // Avisos por email/SMS al cliente y a la tienda (no bloquean el pedido si fallan)
  try { if ((await notify.notifyOrder('nuevo', order, db.settings, baseUrl(req))).length) await saveDb(); } catch (e) { console.error(e); }
  // Compra a Meta por el servidor (cuenta aunque el navegador bloquee el píxel)
  try { await require('./meta').purchase(order, db.settings, req, seo.baseUrl(req, db.settings)); } catch (e) { console.error(e); }
  res.json({ ok: true, id: order.id, total: order.total });
});

app.get('/api/orders/:id/stripe', async (req, res) => {
  const order = db.orders.find((o) => o.id === str(req.params.id, 20).toUpperCase() && o.payment === 'stripe');
  const sid = str(req.query.s, 200);
  if (!order || !sid || sid !== order.stripeSession) return res.status(404).json({ error: 'Pedido no encontrado' });
  if (order.paymentStatus !== 'pagado') {
    try { await markStripePaid(order, await stripeCall('GET', '/v1/checkout/sessions/' + encodeURIComponent(sid)), req); } catch (e) { console.error('Stripe', e.message); }
  }
  res.json({ id: order.id, total: order.total, paid: order.paymentStatus === 'pagado' });
});

const notify = require('./notify');
const ORDER_STATUSES = ['nuevo', 'confirmado', 'en reparto', 'entregado', 'cancelado'];
const baseUrl = (req) => `${String(req.headers['x-forwarded-proto'] || req.protocol).split(',')[0]}://${req.headers['x-forwarded-host'] || req.headers.host}`;

// ---------- API admin ----------
const loginFails = {};
app.post('/api/admin/login', async (req, res) => {
  const ip = clientIp(req);
  const now = Date.now(), f = (loginFails[ip] ||= { n: 0, t: now }), g = (loginFails['*'] ||= { n: 0, t: now });
  for (const x of [f, g]) if (now - x.t > 15 * 60 * 1000) { x.n = 0; x.t = now; }
  if (f.n >= 5 || g.n >= 40) return res.status(429).json({ error: 'Demasiados intentos. Prueba de nuevo en 15 minutos.' });
  const { password } = req.body || {};
  if (!safeEq(password || '', ADMIN_PASSWORD)) {
    f.n++; g.n++;
    await new Promise((r) => setTimeout(r, 1000));
    return res.status(401).json({ error: 'Contraseña incorrecta' });
  }
  f.n = 0;
  const token = sign({ u: ADMIN_USER, exp: Date.now() + 1000 * 60 * 60 * 8 });
  const secure = req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.set('Set-Cookie', `mb_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`);
  res.json({ ok: true });
});
app.post('/api/admin/logout', async (req, res) => {
  res.set('Set-Cookie', 'mb_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
  res.json({ ok: true });
});
app.get('/api/admin/me', requireAdmin, (req, res) => res.json({ user: req.admin.u, storage: store.kind, persistent: store.persistent, notify: notify.status() }));
app.get('/api/admin/data', requireAdmin, (req, res) => res.json({ ...db, settings: { ...db.settings, stripeSecretKey: '', stripeWebhookSecret: '' }, _stripe: { key: !!stripeKey(), mode: stripeKey().includes('_test_') ? 'test' : 'live', webhook: !!stripeHookSecret(), ready: stripeReady() }, _storage: { kind: store.kind, persistent: store.persistent }, _notify: notify.status() }));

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
    stock: parseInt(b.stock, 10) || 0,
    extras: (Array.isArray(b.extras) ? b.extras : []).map((e) => ({ name: str(e.name, 120), price: num(e.price) })).filter((e) => e.name),
    specs: (Array.isArray(b.specs) ? b.specs : []).map((e) => ({ key: str(e.key, 60), value: str(e.value, 200) })).filter((e) => e.key && e.value),
    seoTitle: str(b.seoTitle, 120),
    seoDescription: str(b.seoDescription, 300),
    related: (Array.isArray(b.related) ? b.related : []).map((x) => str(x, 60)).filter((x) => db.products.some((p) => p.id === x)).slice(0, 12)
  };
  p.price = sizes.length ? Math.min(...sizes.map((s) => s.price)) : num(b.price);
  // Foto de cada acabado/color (solo acabados y fotos que existan en el producto)
  const fi = b.finishImages && typeof b.finishImages === 'object' ? b.finishImages : {};
  p.finishImages = Object.fromEntries(Object.entries(fi).map(([k, v]) => [str(k, 60), str(v, 500)]).filter(([k, v]) => p.finishes.includes(k) && p.images.includes(v)));
  p.updatedAt = new Date().toISOString();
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
  const oldSlug = db.products[i].slug;
  p.slug = uniqueSlug(db.products, req.body.slug || p.name, p.id);
  if (oldSlug && oldSlug !== p.slug) addRedirect('/p/' + oldSlug, '/p/' + p.slug);
  db.products[i] = p;
  await saveDb();
  res.json(p);
});
app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const gone = db.products.find((x) => x.id === req.params.id);
  if (gone?.slug) {
    // Por defecto, 301 a su categoría; ?redirect=/ruta para elegir otra; ?redirect=none para dejar 404
    const cat = db.categories.find((c) => c.id === gone.categoryId && c.active !== false);
    const want = str(req.query.redirect, 300);
    const to = want === 'none' ? '' : want ? (want.startsWith('/') ? want : '') : (cat ? '/c/' + cat.slug : '/');
    if (to) addRedirect('/p/' + gone.slug, to);
  }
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
    guide: str(b.guide, 20000),
    intro: str(b.intro, 2000),
    image: str(b.image, 500),
    order: parseInt(b.order, 10) || 0,
    sort: ['rel', 'asc', 'desc', 'disc', 'name'].includes(b.sort) ? b.sort : 'rel',
    seoTitle: str(b.seoTitle, 120),
    seoDescription: str(b.seoDescription, 300),
    active: b.active !== false,
    updatedAt: new Date().toISOString()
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
  const oldSlug = db.categories[i].slug;
  c.slug = uniqueSlug(db.categories, req.body.slug || c.name, c.id);
  if (oldSlug && oldSlug !== c.slug) addRedirect('/c/' + oldSlug, '/c/' + c.slug);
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
app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'No encontrado' });
  const prev = o.status;
  if (req.body.status && ORDER_STATUSES.includes(req.body.status)) o.status = req.body.status;
  if (req.body.adminNotes !== undefined) o.adminNotes = str(req.body.adminNotes, 2000);
  if (o.status !== prev) await notify.notifyOrder(o.status, o, db.settings, baseUrl(req)).catch((e) => console.error(e));
  await saveDb();
  res.json(o);
});
// Reenviar el aviso del estado actual (o del que se indique)
app.post('/api/admin/orders/:id/notify', requireAdmin, async (req, res) => {
  const o = db.orders.find((x) => x.id === req.params.id);
  if (!o) return res.status(404).json({ error: 'No encontrado' });
  const ev = ORDER_STATUSES.includes(req.body?.event) ? req.body.event : o.status;
  const s = { ...db.settings, notifyStatuses: ORDER_STATUSES };
  const r = await notify.notifyOrder(ev, o, s, baseUrl(req));
  if (!r.length) return res.status(400).json({ error: 'No se ha enviado nada: revisa que el email/SMS estén configurados y que el cliente tenga email o teléfono válido.' });
  await saveDb();
  res.json(o);
});
app.post('/api/admin/notify-test', requireAdmin, async (req, res) => {
  try { await notify.sendTest(req.body?.channel === 'sms' ? 'sms' : 'email', str(req.body?.to, 120), db.settings); res.json({ ok: true }); }
  catch (e) { res.status(400).json({ error: e.message }); }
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
  for (const k of ['storeName', 'tagline', 'announcement', 'announcementLink', 'heroTitle', 'heroSubtitle', 'heroImage', 'storyImage',
    'heroCta', 'heroCtaLink', 'phone', 'whatsapp', 'email', 'address', 'hours', 'mapsUrl', 'deliveryZips', 'footerText',
    'standardShippingLabel', 'expressShippingLabel', 'expressZones', 'shippingInfo', 'returnsInfo', 'newsletterTitle', 'newsletterText',
    'bizumPhone', 'expressEta', 'assemblyShippingLabel', 'ownerNotifyEmail', 'ownerNotifySms', 'seoTitle', 'seoDescription', 'siteUrl', 'googleVerification', 'metaDomainVerification', 'gaId', 'metaPixelId', 'metaCapiToken', 'metaTestCode', 'maintenanceText']) {
    if (b[k] !== undefined) s[k] = str(b[k], 2000);
  }
  // Claves de Stripe: solo escritura; vacío = se mantiene la guardada, "-" = se borra
  if (b.stripeSecretKey !== undefined && str(b.stripeSecretKey)) {
    const v = str(b.stripeSecretKey, 300);
    if (v === '-') s.stripeSecretKey = '';
    else if (/^(sk|rk)_(live|test)_[A-Za-z0-9]+$/.test(v)) s.stripeSecretKey = v;
    else return res.status(400).json({ error: 'La clave secreta de Stripe debe empezar por sk_live_ (o sk_test_ para pruebas)' });
  }
  if (b.stripeWebhookSecret !== undefined && str(b.stripeWebhookSecret)) {
    const v = str(b.stripeWebhookSecret, 300);
    if (v === '-') s.stripeWebhookSecret = '';
    else if (/^whsec_[A-Za-z0-9]+$/.test(v)) s.stripeWebhookSecret = v;
    else return res.status(400).json({ error: 'El secreto del webhook de Stripe debe empezar por whsec_' });
  }
  for (const k of ['giftThreshold', 'giftAmount', 'freeShippingFrom', 'standardShippingCost', 'expressShippingCost', 'lowStockThreshold', 'codFee', 'returnDays']) if (b[k] !== undefined) s[k] = num(b[k]);
  if (b.expressEnabled !== undefined) s.expressEnabled = !!b.expressEnabled;
  for (const k of ['notifyEmail', 'notifySms', 'payCod', 'payBizum', 'payStripe', 'maintenance']) if (b[k] !== undefined) s[k] = !!b[k];
  s.updatedAt = new Date().toISOString();
  if (s.payStripe === true && !/^(sk|rk)_(live|test)_/.test(process.env.STRIPE_SECRET_KEY || s.stripeSecretKey || '')) return res.status(400).json({ error: 'Para activar Stripe, pega primero tu clave secreta de Stripe' });
  if (s.payCod === false && s.payBizum === false && s.payStripe !== true) return res.status(400).json({ error: 'Deja al menos una forma de pago activada' });
  if (Array.isArray(b.productPerks)) s.productPerks = b.productPerks.map((x) => str(x, 140)).filter(Boolean).slice(0, 8);
  if (Array.isArray(b.shippingZones)) {
    const taken = new Set();
    s.shippingZones = b.shippingZones.slice(0, 30).map((z, i) => ({
      id: str(z.id, 20) || 'z' + (i + 1),
      name: str(z.name, 80) || 'Zona ' + (i + 1),
      mode: ['envio', 'consultar', 'no'].includes(z.mode) ? z.mode : 'envio',
      eta: str(z.eta, 60),
      rates: (Array.isArray(z.rates) ? z.rates : []).slice(0, 10).map((r) => ({ from: num(r.from), cost: num(r.cost) })),
      expressCost: z.expressCost === '' || z.expressCost == null ? null : num(z.expressCost),
      assemblyCost: z.assemblyCost === '' || z.assemblyCost == null ? null : num(z.assemblyCost),
      // cada provincia solo puede estar en una zona
      provinces: (Array.isArray(z.provinces) ? z.provinces : []).filter((p) => Shipping.PROVINCES.includes(p) && !taken.has(p) && taken.add(p))
    }));
  }
  if (Array.isArray(b.notifyStatuses)) s.notifyStatuses = b.notifyStatuses.filter((x) => ORDER_STATUSES.includes(x));
  if (Array.isArray(b.popularSearches)) s.popularSearches = b.popularSearches.map((x) => str(x, 60)).filter(Boolean).slice(0, 10);
  if (Array.isArray(b.provinces)) s.provinces = b.provinces.map((x) => ({ name: str(x.name, 60), eta: str(x.eta, 60) })).filter((x) => x.name);
  if (b.social && typeof b.social === 'object') s.social = Object.fromEntries(['instagram', 'tiktok', 'facebook', 'youtube'].map((k) => [k, str(b.social[k], 300)]));
  if (Array.isArray(b.trustStrip)) s.trustStrip = b.trustStrip.map((x) => str(x, 120)).filter(Boolean);
  if (Array.isArray(b.deliveryZones)) s.deliveryZones = b.deliveryZones.map((x) => str(x, 80)).filter(Boolean);
  if (Array.isArray(b.promises)) s.promises = b.promises.map((x) => ({ title: str(x.title, 120), text: str(x.text, 400) })).filter((x) => x.title);
  if (Array.isArray(b.faqs)) s.faqs = b.faqs.map((x) => ({ q: str(x.q, 300), a: str(x.a, 3000) })).filter((x) => x.q);
  db.settings = s;
  await saveDb();
  res.json({ ...s, stripeSecretKey: '', stripeWebhookSecret: '' });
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
  const MAGIC = { 'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
    'image/png': (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/gif': (b) => b.slice(0, 4).toString('latin1') === 'GIF8',
    'image/webp': (b) => b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP' };
  if ((req.files || []).some((f) => !MAGIC[f.mimetype] || !MAGIC[f.mimetype](f.buffer))) return res.status(400).json({ error: 'Solo se admiten imágenes JPG, PNG, WebP o GIF' });
  for (const f of req.files || []) {
    const id = uid('img') + EXT[f.mimetype];
    await store.saveImage(id, f.mimetype, f.buffer);
    urls.push('/uploads/' + id);
    try { if (sharp) { const m = await sharp(f.buffer).metadata(); db.imgDims ||= {}; db.imgDims['/uploads/' + id] = m.orientation >= 5 ? [m.height, m.width] : [m.width, m.height]; } } catch {}
  }
  if (db.imgDims) await saveDb();
  res.json({ urls });
});

// Opiniones
app.put('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  const r = db.reviews.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: 'No encontrada' });
  const b = req.body || {};
  if (['pendiente', 'aprobada', 'rechazada'].includes(b.status)) r.status = b.status;
  if (b.reply !== undefined) r.reply = str(b.reply, 2000);
  await saveDb();
  res.json(r);
});
app.delete('/api/admin/reviews/:id', requireAdmin, async (req, res) => {
  db.reviews = db.reviews.filter((x) => x.id !== req.params.id);
  await saveDb();
  res.json({ ok: true });
});

// Cupones
function cleanCoupon(b, existing = {}) {
  return {
    ...existing,
    code: str(b.code, 40).toUpperCase().replace(/\s+/g, ''),
    type: b.type === 'fixed' ? 'fixed' : 'percent',
    value: num(b.value),
    minAmount: num(b.minAmount),
    maxUses: parseInt(b.maxUses, 10) || 0,
    expires: /^\d{4}-\d{2}-\d{2}$/.test(b.expires || '') ? b.expires : '',
    active: b.active !== false,
    uses: existing.uses || 0
  };
}
app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
  const c = cleanCoupon(req.body || {}, { id: uid('cp') });
  if (!c.code || !(c.value > 0)) return res.status(400).json({ error: 'Indica código y valor' });
  if (db.coupons.some((x) => x.code === c.code)) return res.status(400).json({ error: 'Ese código ya existe' });
  db.coupons.unshift(c);
  await saveDb();
  res.json(c);
});
app.put('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
  const i = db.coupons.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No encontrado' });
  const c = cleanCoupon(req.body || {}, db.coupons[i]);
  if (!c.code || !(c.value > 0)) return res.status(400).json({ error: 'Indica código y valor' });
  if (db.coupons.some((x) => x.code === c.code && x.id !== c.id)) return res.status(400).json({ error: 'Ese código ya existe' });
  db.coupons[i] = c;
  await saveDb();
  res.json(c);
});
app.delete('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
  db.coupons = db.coupons.filter((x) => x.id !== req.params.id);
  await saveDb();
  res.json({ ok: true });
});

// Suscriptores
app.delete('/api/admin/subscribers/:email', requireAdmin, async (req, res) => {
  db.subscribers = db.subscribers.filter((x) => x.email !== req.params.email);
  await saveDb();
  res.json({ ok: true });
});
app.get('/api/admin/subscribers.csv', requireAdmin, async (req, res) => {
  res.set('Content-Disposition', 'attachment; filename="suscriptores.csv"').type('text/csv');
  res.send('email,fecha\n' + db.subscribers.map((s) => `${s.email},${s.createdAt.slice(0, 10)}`).join('\n'));
});

// Páginas y blog
function cleanPage(b, existing = {}) {
  return {
    ...existing,
    title: str(b.title, 200),
    kind: b.kind === 'blog' ? 'blog' : 'info',
    excerpt: str(b.excerpt, 400),
    image: str(b.image, 500),
    content: str(b.content, 50000),
    footer: !!b.footer,
    active: b.active !== false,
    createdAt: existing.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}
app.post('/api/admin/pages', requireAdmin, async (req, res) => {
  if (!str(req.body?.title)) return res.status(400).json({ error: 'El título es obligatorio' });
  const p = cleanPage(req.body, { id: uid('pg') });
  p.slug = uniqueSlug(db.pages, req.body.slug || p.title, p.id);
  db.pages.push(p);
  await saveDb();
  res.json(p);
});
app.put('/api/admin/pages/:id', requireAdmin, async (req, res) => {
  const i = db.pages.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No encontrada' });
  if (!str(req.body?.title)) return res.status(400).json({ error: 'El título es obligatorio' });
  const p = cleanPage(req.body, db.pages[i]);
  const oldSlug = db.pages[i].slug;
  p.slug = uniqueSlug(db.pages, req.body.slug || p.title, p.id);
  if (oldSlug && oldSlug !== p.slug) addRedirect('/pagina/' + oldSlug, '/pagina/' + p.slug);
  db.pages[i] = p;
  await saveDb();
  res.json(p);
});
app.delete('/api/admin/pages/:id', requireAdmin, async (req, res) => {
  const gone = db.pages.find((x) => x.id === req.params.id);
  const want = str(req.query.redirect, 300);
  if (gone?.slug && want.startsWith('/')) addRedirect('/pagina/' + gone.slug, want);
  db.pages = db.pages.filter((x) => x.id !== req.params.id);
  await saveDb();
  res.json({ ok: true });
});

// Redirecciones 301 (lista completa)
app.put('/api/admin/redirects', requireAdmin, async (req, res) => {
  const list = Array.isArray(req.body?.redirects) ? req.body.redirects : null;
  if (!list) return res.status(400).json({ error: 'Lista no válida' });
  const out = [], seen = new Set();
  for (const r of list.slice(0, 2000)) {
    const from = normPath(r.from);
    let to = str(r.to, 500);
    if (!to) continue;
    if (!/^https?:\/\//i.test(to)) to = to.startsWith('/') ? to : '/' + to;
    if (from === '/' || /^\/(api|admin|uploads)(\/|$)/.test(from)) return res.status(400).json({ error: `No se puede redirigir ${from}` });
    if (from === normPath(to)) return res.status(400).json({ error: `${from} apunta a sí misma` });
    if (seen.has(from)) continue;
    seen.add(from);
    out.push({ from, to, createdAt: r.createdAt || new Date().toISOString() });
  }
  db.redirects = out;
  for (const r of db.redirects) { const fin = resolveRedirect(r.to); if (fin && !/^https?:/i.test(r.to)) r.to = fin; } // sin cadenas
  await saveDb();
  res.json({ redirects: db.redirects, live: db.redirects.filter((r) => liveUrl(r.from)).map((r) => r.from) });
});
app.post('/api/admin/image-dims', requireAdmin, async (req, res) => {
  const n = await fillImageDims();
  if (n) await saveDb();
  res.json({ measured: n, total: Object.keys(db.imgDims || {}).length, sharp: !!sharp });
});

// Copia de seguridad
app.get('/api/admin/export', requireAdmin, async (req, res) => {
  res.set('Content-Disposition', `attachment; filename="moblervia-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(db);
});
app.post('/api/admin/import', requireAdmin, async (req, res) => {
  const b = req.body;
  if (!b || !Array.isArray(b.products) || !Array.isArray(b.categories)) return res.status(400).json({ error: 'Archivo no válido' });
  const keep = (k) => (Array.isArray(b[k]) ? b[k] : db[k]);
  db = { categories: b.categories, products: b.products, settings: b.settings || db.settings,
    orders: keep('orders'), pages: keep('pages'), reviews: keep('reviews'), coupons: keep('coupons'), subscribers: keep('subscribers') };
  await saveDb();
  res.json({ ok: true });
});

app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public/admin/index.html')));
app.use('/api', (req, res) => res.status(404).json({ error: 'No encontrado' }));

// ---------- Páginas de la tienda (SEO) ----------
const seo = require('./seo');
const sendSeo = (type, fn) => async (req, res, next) => {
  try { db = await store.load(); res.type(type).set('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600').send(fn(db, req)); } catch (e) { next(e); }
};
app.get('/sitemap.xml', sendSeo('application/xml', seo.sitemap));
app.get('/robots.txt', sendSeo('text/plain', seo.robots));
app.get('/feed/meta.xml', sendSeo('application/xml', (d, req) => require('./meta').feed(d, seo.baseUrl(req, d.settings))));
// Feed para Google Merchant Center (fichas gratuitas en Shopping y anuncios de Shopping)
app.get('/feed/google.xml', sendSeo('application/xml', (d, req) => require('./meta').feed(d, seo.baseUrl(req, d.settings), { google: true })));
app.use(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (/^\/(api|admin|uploads|placeholder)(\/|$)/.test(req.path) || /\.[a-z0-9]{2,5}$/i.test(req.path)) return next();
  try {
    db = await store.load();
    // Redirección 301 si la dirección ya no existe y tiene destino asignado (nunca tapa una página viva)
    if ((db.redirects || []).length && !liveUrl(req.path)) {
      const to = resolveRedirect(req.path);
      if (to) return res.set('Cache-Control', 'public, max-age=3600, s-maxage=3600').redirect(301, to);
    }
    if (db.settings.maintenance) {
      // En mantenimiento nada se guarda en caché: así el admin ve la tienda y el público no
      res.set('Cache-Control', 'no-store');
      if (!isAdminReq(req)) return res.status(503).set('Retry-After', '3600').type('html').send(maintenancePage(db.settings));
      const { status, html } = seo.render(db, req);
      return res.status(status).type('html').send(html);
    }
    const { status, html } = seo.render(db, req);
    res.status(status).type('html').set('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600').send(html);
  } catch (e) { next(e); }
});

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
