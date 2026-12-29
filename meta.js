// Meta (Facebook/Instagram): feed del catálogo de productos y API de Conversiones.
const crypto = require('crypto');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (t) => String(t || '').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/^[-*] /gm, '').replace(/\s+/g, ' ').trim();
const money = (v) => `${(Math.round(Number(v || 0) * 100) / 100).toFixed(2)} EUR`;
const abs = (base, u) => (!u ? '' : /^https?:/.test(u) ? u : base + u);

// Feed XML (formato RSS de Google Merchant, que Meta también acepta)
// Categoría de la taxonomía de Google según el tipo de producto (ayuda a Shopping a clasificarlo)
const GCAT = [
  [/colch[oó]n/i, 'Furniture > Beds & Accessories > Mattresses'],
  [/canap[eé]|somier|base tapizada|litera/i, 'Furniture > Beds & Accessories > Beds & Bed Frames'],
  [/cabecero/i, 'Furniture > Beds & Accessories > Headboards & Footboards'],
  [/sof[aá]/i, 'Furniture > Sofas'],
  [/armario/i, 'Furniture > Cabinets & Storage > Armoires & Wardrobes'],
  [/c[oó]moda/i, 'Furniture > Cabinets & Storage > Dressers'],
  [/mesita/i, 'Furniture > Tables > Nightstands'],
  [/mesa (de )?centro/i, 'Furniture > Tables > Accent Tables > Coffee Tables'],
  [/comedor/i, 'Furniture > Furniture Sets > Kitchen & Dining Furniture Sets'],
  [/almohada/i, 'Home & Garden > Linens & Bedding > Bedding > Pillows']
];
const gcat = (name) => (GCAT.find(([re]) => re.test(name)) || [null, 'Furniture'])[1];

function feed(db, base, opts = {}) {
  const s = db.settings || {};
  const shop = s.storeName || 'Moblervia';
  const cats = Object.fromEntries((db.categories || []).map((c) => [c.id, c.name]));
  const items = (db.products || []).filter((p) => p.active !== false && p.price > 0 && (p.images || []).length).map((p) => {
    const onSale = p.comparePrice > p.price;
    const desc = plain(p.description) || p.name;
    return `<item>
<g:id>${esc(p.id)}</g:id>
<g:title>${esc(p.name.slice(0, 150))}</g:title>
<g:description>${esc(desc.slice(0, 5000))}</g:description>
<g:link>${esc(base + '/p/' + p.slug)}</g:link>
<g:image_link>${esc(abs(base, p.images[0]))}</g:image_link>
${p.images.slice(1, 10).map((u) => `<g:additional_image_link>${esc(abs(base, u))}</g:additional_image_link>`).join('\n')}
<g:brand>${esc(p.brand || shop)}</g:brand>
<g:condition>new</g:condition>
<g:availability>${p.stock > 0 ? 'in stock' : 'out of stock'}</g:availability>
<g:price>${money(onSale ? p.comparePrice : p.price)}</g:price>
${onSale ? `<g:sale_price>${money(p.price)}</g:sale_price>` : ''}
<g:product_type>${esc(cats[p.categoryId] || '')}</g:product_type>
${opts.google ? `<g:google_product_category>${esc(gcat(p.name))}</g:google_product_category>\n<g:identifier_exists>no</g:identifier_exists>${(p.sizes || []).length ? `\n<g:size>${esc(p.sizes[0].label)}</g:size>` : ''}` : '<g:google_product_category>436</g:google_product_category>'}
</item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${esc(shop)}</title>
<link>${esc(base)}</link>
<description>${esc(s.tagline || shop)}</description>
${items.join('\n')}
</channel>
</rss>
`;
}

// ---------- API de Conversiones ----------
const sha = (v) => (v ? crypto.createHash('sha256').update(String(v)).digest('hex') : undefined);
const norm = (v) => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function phone(v) {
  let d = String(v || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 9) d = '34' + d;
  return d || undefined;
}
const cookie = (req, name) => {
  const m = (req.headers.cookie || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : undefined;
};

async function purchase(order, settings, req, base) {
  const pixel = String(settings.metaPixelId || '').trim();
  const token = process.env.META_CAPI_TOKEN || settings.metaCapiToken;
  if (!/^\d{6,20}$/.test(pixel) || !token) return { skipped: true };
  // Solo si el cliente aceptó las cookies de publicidad en el aviso de cookies
  if (order.adsConsent !== true) return { skipped: true, reason: 'sin consentimiento' };
  const c = order.customer || {};
  const [fn, ...ln] = String(c.name || '').trim().split(/\s+/);
  const ud = {
    em: c.email ? [sha(String(c.email).trim().toLowerCase())] : undefined,
    ph: phone(c.phone) ? [sha(phone(c.phone))] : undefined,
    fn: fn ? [sha(norm(fn))] : undefined,
    ln: ln.length ? [sha(norm(ln.join('')))] : undefined,
    ct: c.city ? [sha(norm(c.city))] : undefined,
    zp: c.zip ? [sha(String(c.zip).replace(/\s/g, ''))] : undefined,
    country: [sha('es')],
    external_id: [sha(phone(c.phone) || order.id)],
    client_ip_address: String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim() || undefined,
    client_user_agent: req.headers['user-agent'] || undefined,
    fbp: cookie(req, '_fbp'),
    fbc: cookie(req, '_fbc')
  };
  const body = {
    data: [{
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      event_id: order.id,
      action_source: 'website',
      event_source_url: base + '/checkout',
      user_data: JSON.parse(JSON.stringify(ud)),
      custom_data: {
        currency: 'EUR', value: order.total, order_id: order.id, content_type: 'product',
        content_ids: order.items.map((i) => i.productId),
        contents: order.items.map((i) => ({ id: i.productId, quantity: i.qty, item_price: i.price })),
        num_items: order.items.reduce((a, i) => a + i.qty, 0)
      }
    }],
    ...(settings.metaTestCode ? { test_event_code: settings.metaTestCode } : {})
  };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) console.error('Meta CAPI', r.status, j.error?.message);
    return { ok: r.ok, received: j.events_received };
  } catch (e) { console.error('Meta CAPI', e.message); return { ok: false }; } finally { clearTimeout(t); }
}

module.exports = { feed, purchase };
