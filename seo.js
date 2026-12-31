// SEO: cada dirección de la tienda se sirve con su título, descripción, enlaces canónicos,
// Open Graph, datos estructurados (schema.org) y el contenido principal ya en el HTML,
// para que Google lo lea sin depender de JavaScript. Incluye sitemap.xml y robots.txt.
const fs = require('fs');
const path = require('path');

const TPL = fs.readFileSync(path.join(__dirname, 'views', 'index.html'), 'utf8');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n || 0);
const plain = (t) => String(t || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();
const clip = (t, n = 158) => { t = plain(t); if (t.length <= n) return t; const c = t.slice(0, n - 1); return c.slice(0, c.lastIndexOf(' ') > n * 0.6 ? c.lastIndexOf(' ') : n - 1).replace(/[,.;:\s]+$/, '') + '…'; };
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const lnk = (u) => String(u || '/').replace(/^#\/?/, '/');

function md(text) {
  const out = [];
  let list = false;
  for (const raw of String(text || '').split('\n')) {
    const line = esc(raw.trim()).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((\/[a-z0-9/_\-]*)\)/gi, '<a href="$2">$1</a>');
    if (/^- /.test(raw.trim())) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${line.slice(2)}</li>`); continue; }
    if (list) { out.push('</ul>'); list = false; }
    if (!line) continue;
    out.push(raw.trim().startsWith('## ') ? `<h2>${line.slice(3)}</h2>` : `<p>${line}</p>`);
  }
  if (list) out.push('</ul>');
  return out.join('');
}

function baseUrl(req, s) {
  if (s.siteUrl && /^https?:\/\//.test(s.siteUrl)) return s.siteUrl.replace(/\/+$/, '');
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0];
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

const visible = (db) => ({
  cats: db.categories.filter((c) => c.active !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  prods: db.products.filter((p) => p.active !== false),
  pages: db.pages.filter((p) => p.active !== false)
});
const inCat = (db, id) => db.products.filter((p) => p.active !== false && (p.categoryId === id || (id === 'ofertas' && p.comparePrice > p.price)));
const sortCat = (ps, mode) => {
  const a = ps.slice();
  if (mode === 'asc') a.sort((x, y) => x.price - y.price);
  else if (mode === 'desc') a.sort((x, y) => y.price - x.price);
  else if (mode === 'name') a.sort((x, y) => x.name.localeCompare(y.name, 'es'));
  else if (mode === 'disc') a.sort((x, y) => discount(y) - discount(x));
  return a;
};
const discount = (p) => (p.comparePrice > p.price ? Math.round((1 - p.price / p.comparePrice) * 100) : 0);
const maxPrice = (p) => (p.sizes?.length ? Math.max(...p.sizes.map((s) => s.price)) : p.price);
const absImg = (base, u) => (!u ? '' : /^https?:/.test(u) ? u : base + u);
const ratingOf = (db, id) => {
  const rs = (db.reviews || []).filter((r) => r.status === 'aprobada' && r.productId === id);
  return rs.length ? { avg: Math.round((rs.reduce((a, r) => a + r.rating, 0) / rs.length) * 10) / 10, count: rs.length, list: rs } : null;
};

// Imágenes: versión WebP a medida (?w=) para las fotos propias y width/height reales para evitar saltos
let DIMS = {};
const isUp = (u) => /^\/uploads\/[\w.-]+$/.test(u || '');
function imgTag(u, alt, { sizes = '(max-width: 700px) 50vw, 300px', w = 640, lazy = true, widths = [320, 480, 640, 960], cls = '' } = {}) {
  const src = u || '/placeholder/sin-imagen.svg';
  const d = DIMS[src];
  const set = isUp(src) ? ` srcset="${widths.map((x) => `${esc(src)}?w=${x} ${x}w`).join(', ')}" sizes="${sizes}"` : '';
  const wh = d ? ` width="${d[0]}" height="${d[1]}"` : '';
  return `<img${cls ? ` class="${cls}"` : ''} src="${esc(isUp(src) ? `${src}?w=${w}` : src)}"${set} alt="${esc(alt)}"${wh}${lazy ? ' loading="lazy" decoding="async"' : ' fetchpriority="high"'}>`;
}
// Título corto: si no cabe en ~60 caracteres, usa la parte del nombre antes de " · " o " – "
function shortTitle(name, shop, extra = '') {
  const full = `${name}${extra} | ${shop}`;
  if (full.length <= 60) return full;
  const base = String(name).split(/ [·–—-] /)[0].trim();
  const t = `${base}${extra} | ${shop}`;
  return t.length <= 60 ? t : (`${base} | ${shop}`.length <= 60 ? `${base} | ${shop}` : base.slice(0, 60));
}
const PInfo = require('./public/pinfo.js');
const Ship = require('./public/shipping.js');

// Contenido HTML sencillo (se sustituye por la versión interactiva cuando carga el JavaScript)
const cardHtml = (p) => `<article class="card"><a class="card-img" href="/p/${esc(p.slug)}">${imgTag(p.images?.[0], p.name)}</a>
  <div class="card-body"><span class="card-type">${esc(p.type)}</span><a class="card-title" href="/p/${esc(p.slug)}">${esc(p.name)}</a>
  <div class="price">${p.sizes?.length > 1 ? '<span class="from">desde</span>' : ''}<span class="now ${discount(p) ? 'sale' : ''}">${eur(p.price)}</span>${discount(p) ? `<span class="was">${eur(p.comparePrice)}</span>` : ''}</div></div></article>`;
const crumbs = (items) => `<nav class="breadcrumbs" aria-label="Migas de pan">${items.map(([n, u]) => (u ? `<a href="${esc(u)}">${esc(n)}</a>` : `<span>${esc(n)}</span>`)).join(' / ')}</nav>`;
const crumbsLd = (base, items) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, ...(u || i === items.length - 1 ? { item: base + (u || '') } : {}) })) });

function storeLd(s, base) {
  const soc = Object.values(s.social || {}).filter(Boolean);
  return {
    '@context': 'https://schema.org', '@type': 'FurnitureStore', '@id': base + '/#tienda',
    name: s.storeName, url: base + '/', logo: base + '/icon-512.png', image: base + '/icon-512.png',
    description: s.seoDescription || s.tagline || undefined,
    telephone: s.phone || undefined, email: s.email || undefined,
    address: s.address ? { '@type': 'PostalAddress', streetAddress: s.address, addressCountry: 'ES' } : undefined,
    priceRange: '€€', currenciesAccepted: 'EUR', paymentAccepted: 'Efectivo, Tarjeta, Bizum',
    ...(soc.length ? { sameAs: soc } : {})
  };
}

// Códigos postales de cada provincia (para shippingDestination)
const CP = { 'A Coruña': '15', 'Álava': '01', 'Albacete': '02', 'Alicante': '03', 'Almería': '04', 'Asturias': '33', 'Ávila': '05', 'Badajoz': '06', 'Barcelona': '08', 'Bizkaia': '48',
  'Burgos': '09', 'Cáceres': '10', 'Cádiz': '11', 'Cantabria': '39', 'Castellón': '12', 'Ceuta': '51', 'Ciudad Real': '13', 'Córdoba': '14', 'Cuenca': '16', 'Gipuzkoa': '20', 'Girona': '17',
  'Granada': '18', 'Guadalajara': '19', 'Huelva': '21', 'Huesca': '22', 'Illes Balears': '07', 'Jaén': '23', 'La Rioja': '26', 'Las Palmas': '35', 'León': '24', 'Lleida': '25', 'Lugo': '27',
  'Madrid': '28', 'Málaga': '29', 'Melilla': '52', 'Murcia': '30', 'Navarra': '31', 'Ourense': '32', 'Palencia': '34', 'Pontevedra': '36', 'Salamanca': '37', 'Santa Cruz de Tenerife': '38',
  'Segovia': '40', 'Sevilla': '41', 'Soria': '42', 'Tarragona': '43', 'Teruel': '44', 'Toledo': '45', 'Valencia': '46', 'Valladolid': '47', 'Zamora': '49', 'Zaragoza': '50' };
// Plazo "24/48 h" → 1-2 días. Sin plazo configurado no se indica plazo.
function etaDays(eta) {
  const h = String(eta || '').match(/(\d+)\s*\/\s*(\d+)\s*h/i);
  if (h) return [Math.max(1, Math.round(+h[1] / 24)), Math.max(1, Math.round(+h[2] / 24))];
  const d = String(eta || '').match(/(\d+)\s*(?:-|a)\s*(\d+)\s*d/i);
  return d ? [+d[1], +d[2]] : null;
}
// Solo zonas con envío (no "consultar"), con su precio real calculado por el mismo módulo que el checkout
function shippingLd(s) {
  return (s.shippingZones || []).filter((z) => z.mode === 'envio' && (z.provinces || []).length).map((z) => {
    const cost = Ship.rateFor(z, 0);
    const days = etaDays(z.eta);
    return {
      '@type': 'OfferShippingDetails',
      shippingLabel: z.name,
      shippingRate: { '@type': 'MonetaryAmount', value: cost, currency: 'EUR' },
      shippingDestination: z.provinces.filter((p) => CP[p]).map((p) => ({ '@type': 'DefinedRegion', addressCountry: 'ES', postalCodeRange: { '@type': 'PostalCodeRangeSpecification', postalCodeBegin: CP[p] + '000', postalCodeEnd: CP[p] + '999' } })),
      ...(days ? { deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 0, unitCode: 'DAY' }, transitTime: { '@type': 'QuantitativeValue', minValue: days[0], maxValue: days[1], unitCode: 'DAY' } } } : {})
    };
  });
}
// Política de devolución: solo lo que dice la página de devoluciones (14 días de desistimiento)
function returnLd(s) {
  if (!(s.returnDays > 0)) return null;
  return { '@type': 'MerchantReturnPolicy', applicableCountry: 'ES', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: s.returnDays };
}

// Calcula título, descripción, datos estructurados y contenido de cada dirección
function pageFor(db, pathname, base) {
  DIMS = db.imgDims || {};
  const s = db.settings, shop = s.storeName || 'Tienda';
  const { cats, prods, pages } = visible(db);
  const parts = pathname.replace(/^\/+|\/+$/g, '').split('/').map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  const [r, a] = parts;
  const payNote = 'Pago al recibir: efectivo, tarjeta o Bizum';
  const free = require('./public/shipping.js').commonFree(s);
  const ship = free > 0 ? `envío gratis desde ${eur(free)}` : 'entrega a domicilio';

  if (!r) {
    const flagged = prods.filter((p) => p.bestseller || p.featured);
    // Si no hay destacados, una muestra de cada categoría (lo mismo que enseña la portada interactiva)
    const best = (flagged.length ? flagged : cats.flatMap((c) => inCat(db, c.id).filter((p) => p.categoryId === c.id).slice(0, 2))).slice(0, 12);
    const faqs = (s.faqs || []).filter((f) => f.q && f.a);
    return {
      title: s.seoTitle || `Canapés, colchones y sofás con montaje | ${shop}`,
      desc: s.seoDescription || clip(`Tienda de muebles y descanso: canapés abatibles, colchones, sofás, armarios y muebles auxiliares. ${payNote}, ${ship}.`),
      canonical: '/', type: 'website', image: s.heroImage ? '/og/portada.jpg' : '', imageSize: s.heroImage ? [1200, 630] : null,
      ld: [storeLd(s, base), { '@context': 'https://schema.org', '@type': 'WebSite', name: shop, url: base + '/', potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: base + '/buscar/{search_term_string}' }, 'query-input': 'required name=search_term_string' } },
        ...(faqs.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : [])],
      main: `<section class="hero"><div class="wrap"><h1>${esc(s.heroTitle)}</h1><p>${esc(s.heroSubtitle)}</p></div></section>
        <section class="block"><div class="wrap"><h2>Categorías</h2><ul class="seo-links">${cats.map((c) => `<li><a href="/c/${esc(c.slug)}">${esc(c.name)}</a> — ${esc(c.description)}</li>`).join('')}</ul></div></section>
        ${best.length ? `<section class="block"><div class="wrap"><h2>${flagged.length ? 'Lo más vendido' : 'Nuestros productos'}</h2><div class="grid">${best.map(cardHtml).join('')}</div></div></section>` : ''}
        ${faqs.length ? `<section class="block" id="faq"><div class="wrap"><h2>Preguntas frecuentes</h2>${faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}</div></section>` : ''}`
    };
  }

  if (r === 'c') {
    const c = cats.find((x) => x.slug === a);
    if (!c) return null;
    const ps = sortCat(inCat(db, c.id), c.sort);
    const min = ps.length ? Math.min(...ps.map((p) => p.price)) : 0;
    const items = [['Inicio', '/'], [c.name, '/c/' + c.slug]];
    return {
      title: c.seoTitle || shortTitle(c.name, shop, ps.length ? ` desde ${eur(min)}` : ''),
      desc: c.seoDescription || clip(`${c.name}: ${c.description} ${ps.length} modelo${ps.length !== 1 ? 's' : ''}${ps.length ? ` desde ${eur(min)}` : ''}. ${payNote}, ${ship}.`),
      canonical: '/c/' + c.slug, type: 'website', image: c.image || ps.find((p) => p.images?.length)?.images[0],
      ld: [crumbsLd(base, items), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, description: c.description, url: base + '/c/' + c.slug,
        mainEntity: { '@type': 'ItemList', numberOfItems: ps.length, itemListElement: ps.slice(0, 50).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: base + '/p/' + p.slug, name: p.name })) } }],
      main: `<div class="wrap">${crumbs(items)}<div class="listing-head"><h1>${esc(c.name)}</h1><p class="muted">${esc(c.intro || c.description)}</p></div>
        <div class="grid">${ps.map(cardHtml).join('')}</div>${c.guide ? `<section class="guide prose">${md(PInfo.prices(c.guide, db.products))}</section>` : ''}</div>`
    };
  }

  if (r === 'p') {
    const p = prods.find((x) => x.slug === a);
    if (!p) return null;
    const c = cats.find((x) => x.id === p.categoryId);
    const items = [['Inicio', '/'], ...(c ? [[c.name, '/c/' + c.slug]] : []), [p.name, '/p/' + p.slug]];
    const rt = ratingOf(db, p.id);
    const pfaq = PInfo.faqs(p, s);
    const rel = prods.filter((x) => x.categoryId === p.categoryId && x.id !== p.id).slice(0, 8);
    const avail = p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock';
    const imgs = (p.images || []).map((u) => absImg(base, u));
    const hi = maxPrice(p);
    const d = discount(p);
    const extra = { shippingDetails: shippingLd(s), hasMerchantReturnPolicy: returnLd(s) };
    if (!extra.shippingDetails.length) delete extra.shippingDetails;
    if (!extra.hasMerchantReturnPolicy) delete extra.hasMerchantReturnPolicy;
    const one = (price, more = {}) => ({ '@type': 'Offer', priceCurrency: 'EUR', price, availability: avail, itemCondition: 'https://schema.org/NewCondition', url: base + '/p/' + p.slug, seller: { '@id': base + '/#tienda' }, ...more, ...extra });
    // Una oferta por medida, con el mismo precio que se ve en la lista de medidas de la ficha
    const offer = p.sizes?.length > 1 ? p.sizes.map((x) => one(x.price, { name: x.label, sku: `${p.id}-${x.label}` })) : one(p.price);
    void hi;
    return {
      title: p.seoTitle || shortTitle(p.name, shop),
      desc: p.seoDescription || clip(`${p.name} ${p.sizes?.length > 1 ? 'desde ' : 'por '}${eur(p.price)}${d ? ` (-${d}%)` : ''}. ${plain(p.description)} ${payNote}.`),
      canonical: '/p/' + p.slug, type: 'product', image: p.images?.[0], price: p.price,
      ld: [crumbsLd(base, items), {
        '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: plain(p.description) || p.name, sku: p.id,
        ...(imgs.length ? { image: imgs } : {}), brand: { '@type': 'Brand', name: shop }, category: p.type || c?.name,
        ...(p.finishes?.length ? { color: p.finishes.join(', ') } : {}),
        ...(p.specs?.length ? { additionalProperty: p.specs.map((x) => ({ '@type': 'PropertyValue', name: x.key, value: x.value })) } : {}),
        offers: offer,
        ...(rt ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rt.avg, reviewCount: rt.count, bestRating: 5, worstRating: 1 },
          review: rt.list.slice(0, 5).map((x) => ({ '@type': 'Review', author: { '@type': 'Person', name: x.name }, datePublished: String(x.createdAt || '').slice(0, 10), reviewRating: { '@type': 'Rating', ratingValue: x.rating, bestRating: 5 }, reviewBody: x.text })) } : {})
      }],
      main: `<div class="wrap">${crumbs(items)}<div class="pdp"><div>${imgTag(p.images?.[0], p.name, { lazy: false, w: 960, sizes: '(max-width: 900px) 100vw, 600px', widths: [480, 640, 960, 1280] })}</div>
        <div><span class="card-type">${esc(p.type)}</span><h1>${esc(p.name)}</h1>
        <div class="price">${p.sizes?.length > 1 ? '<span class="from">desde</span>' : ''}<span class="now">${eur(p.price)}</span>${d ? `<span class="was">${eur(p.comparePrice)}</span>` : ''}</div>
        <p class="stock">${p.stock > 0 ? 'En stock' : 'Agotado temporalmente'}</p>
        ${p.sizes?.length ? `<h2>Medidas</h2><ul>${p.sizes.map((x) => `<li>${esc(x.label)}: ${eur(x.price)}</li>`).join('')}</ul>` : ''}
        ${p.finishes?.length ? `<h2>Acabados</h2><p>${esc(p.finishes.join(', '))}</p>` : ''}
        <h2>Descripción</h2>${md(p.description)}
        ${p.specs?.length ? `<h2>Características</h2><table class="specs">${p.specs.map((x) => `<tr><th>${esc(x.key)}</th><td>${esc(x.value)}</td></tr>`).join('')}</table>` : ''}
        ${pfaq.length ? `<h2>Preguntas frecuentes</h2>${pfaq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}` : ''}
        ${c ? `<p><a href="/c/${esc(c.slug)}">Ver más ${esc(c.name.toLowerCase())}</a></p>` : ''}</div></div>
        ${rel.length ? `<section class="block"><h2>Productos relacionados</h2><div class="grid">${rel.map(cardHtml).join('')}</div></section>` : ''}</div>`
    };
  }

  if (r === 'blog' && !a) {
    const posts = pages.filter((x) => x.kind === 'blog');
    return {
      title: `Blog y guías de compra | ${shop}`,
      desc: clip(`Guías para elegir colchón, canapé abatible, sofá y muebles: medidas, materiales y consejos de compra de ${shop}.`),
      canonical: '/blog', type: 'website',
      ld: [crumbsLd(base, [['Inicio', '/'], ['Blog', '/blog']])],
      main: `<div class="wrap page"><h1>Blog y guías de compra</h1><ul class="seo-links">${posts.map((b) => `<li><a href="/pagina/${esc(b.slug)}">${esc(b.title)}</a> — ${esc(b.excerpt)}</li>`).join('')}</ul></div>`
    };
  }

  if (r === 'pagina' || r === 'info') {
    const pg = pages.find((x) => x.slug === a);
    if (!pg) return null;
    const isBlog = pg.kind === 'blog';
    const items = [['Inicio', '/'], ...(isBlog ? [['Blog', '/blog']] : []), [pg.title, '/pagina/' + pg.slug]];
    return {
      title: shortTitle(pg.title, shop),
      desc: clip(pg.excerpt || pg.content),
      canonical: '/pagina/' + pg.slug, type: isBlog ? 'article' : 'website', image: pg.image,
      ld: [crumbsLd(base, items), ...(isBlog ? [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: pg.title, description: plain(pg.excerpt || ''), datePublished: pg.createdAt, dateModified: pg.updatedAt || pg.createdAt,
        author: { '@type': 'Organization', name: shop }, publisher: { '@id': base + '/#tienda' }, mainEntityOfPage: base + '/pagina/' + pg.slug, ...(pg.image ? { image: absImg(base, pg.image) } : {}) }] : [])],
      main: `<div class="wrap page">${crumbs(items)}<article class="prose"><h1>${esc(pg.title)}</h1>${md(PInfo.prices(pg.content, db.products))}</article></div>`
    };
  }

  const noindex = { buscar: 'Buscar', checkout: 'Finalizar pedido', ok: 'Pedido recibido', seguimiento: 'Estado de mi pedido' };
  if (noindex[r]) return { title: `${noindex[r]} | ${shop}`, desc: s.seoDescription || s.tagline || '', canonical: '/' + r, robots: 'noindex, follow', type: 'website', ld: [], main: '' };
  return null;
}

function render(db, req) {
  const s = db.settings, shop = s.storeName || 'Tienda';
  const base = baseUrl(req, s);
  let pg = pageFor(db, req.path, base), status = 200;
  if (!pg) { status = 404; pg = { title: `Página no encontrada | ${shop}`, desc: '', robots: 'noindex, follow', type: 'website', ld: [], main: '<div class="wrap empty"><h1>Página no encontrada</h1><p><a href="/">Ir al inicio</a></p></div>' }; }
  const url = base + (pg.canonical || req.path);
  if (!pg.image && s.heroImage) { pg.image = '/og/portada.jpg'; pg.imageSize = [1200, 630]; }
  const img = absImg(base, pg.image) || base + '/icon-512.png';
  const head = [
    `<title>${esc(pg.title)}</title>`,
    pg.desc ? `<meta name="description" content="${esc(pg.desc)}">` : '',
    `<meta name="robots" content="${pg.robots || 'index, follow, max-image-preview:large'}">`,
    pg.canonical ? `<link rel="canonical" href="${esc(url)}">` : '',
    `<meta property="og:site_name" content="${esc(shop)}">`,
    `<meta property="og:locale" content="es_ES">`,
    `<meta property="og:type" content="${pg.type === 'product' ? 'product' : pg.type === 'article' ? 'article' : 'website'}">`,
    `<meta property="og:title" content="${esc(pg.title)}">`,
    pg.desc ? `<meta property="og:description" content="${esc(pg.desc)}">` : '',
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(img)}">`,
    (pg.imageSize || DIMS[pg.image]) ? `<meta property="og:image:width" content="${(pg.imageSize || DIMS[pg.image])[0]}"><meta property="og:image:height" content="${(pg.imageSize || DIMS[pg.image])[1]}">` : '',
    `<meta property="og:image:alt" content="${esc(pg.title)}">`,
    pg.price != null ? `<meta property="product:price:amount" content="${pg.price}"><meta property="product:price:currency" content="EUR">` : '',
    `<meta name="twitter:card" content="${pg.image ? 'summary_large_image' : 'summary'}">`,
    s.googleVerification ? `<meta name="google-site-verification" content="${esc(s.googleVerification)}">` : '',
    /^[a-z0-9]{10,60}$/i.test(s.metaDomainVerification || '') ? `<meta name="facebook-domain-verification" content="${esc(s.metaDomainVerification)}">` : '',
    (/^\d{6,20}$/.test(s.metaPixelId || '') || /^G-[A-Z0-9]{4,20}$/.test(s.gaId || '')) ? `<script src="/track.js" data-px="${/^\d{6,20}$/.test(s.metaPixelId || '') ? s.metaPixelId : ''}" data-ga="${/^G-[A-Z0-9]{4,20}$/.test(s.gaId || '') ? s.gaId : ''}"></script>` : '',
    ...pg.ld.map((o) => `<script type="application/ld+json">${json(o)}</script>`)
  ].filter(Boolean).join('\n  ');
  const { cats, pages } = visible(db);
  const nav = cats.map((c) => `<a href="/c/${esc(c.slug)}">${esc(c.name)}</a>`).join('');
  const footer = `<div class="wrap"><nav aria-label="Pie de página"><ul class="seo-links">${cats.map((c) => `<li><a href="/c/${esc(c.slug)}">${esc(c.name)}</a></li>`).join('')}${pages.some((p) => p.kind === 'blog') ? '<li><a href="/blog">Blog y guías</a></li>' : ''}${pages.filter((p) => p.footer).map((p) => `<li><a href="/pagina/${esc(p.slug)}">${esc(p.title)}</a></li>`).join('')}</ul></nav>
    <p>${esc(shop)}${s.address ? ' · ' + esc(s.address) : ''}${s.phone ? ' · ' + esc(s.phone) : ''}</p></div>`;
  const html = TPL.replace('<!--HEAD-->', head).replace('<!--MAIN-->', pg.main).replace('<!--NAV-->', nav).replace('<!--FOOTER-->', footer);
  return { status, html };
}

function sitemap(db, req) {
  const base = baseUrl(req, db.settings);
  const { cats, prods, pages } = visible(db);
  const day = (d) => (d ? `<lastmod>${String(d).slice(0, 10)}</lastmod>` : '');
  // Fecha real: la más reciente entre la propia página y lo que muestra (productos de la categoría, etc.)
  const latest = (...ds) => ds.flat().filter(Boolean).sort().pop();
  const catDate = (c) => latest(c.updatedAt, inCat(db, c.id).map((p) => p.updatedAt));
  const posts = pages.filter((p) => p.kind === 'blog');
  const urls = [
    `<url><loc>${base}/</loc>${day(latest(db.settings.updatedAt, cats.map(catDate)))}<changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...cats.filter((c) => inCat(db, c.id).length).map((c) => `<url><loc>${base}/c/${esc(c.slug)}</loc>${day(catDate(c))}<changefreq>daily</changefreq><priority>0.8</priority></url>`),
    ...prods.map((p) => `<url><loc>${base}/p/${esc(p.slug)}</loc>${day(p.updatedAt)}<changefreq>weekly</changefreq><priority>0.7</priority>${(p.images || []).slice(0, 5).map((u) => `<image:image><image:loc>${esc(absImg(base, u))}</image:loc><image:title>${esc(p.name)}</image:title></image:image>`).join('')}</url>`),
    ...(posts.length ? [`<url><loc>${base}/blog</loc>${day(latest(posts.map((p) => p.updatedAt || p.createdAt)))}<changefreq>weekly</changefreq><priority>0.5</priority></url>`] : []),
    ...pages.map((p) => `<url><loc>${base}/pagina/${esc(p.slug)}</loc>${day(p.updatedAt || p.createdAt)}<priority>${p.kind === 'blog' ? '0.6' : '0.3'}</priority></url>`)
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}

function robots(db, req) {
  const base = baseUrl(req, db.settings);
  return `User-agent: *\nAllow: /\nAllow: /api/store\nAllow: /api/reviews/\nDisallow: /admin\nDisallow: /api/\nDisallow: /checkout\nDisallow: /ok/\nDisallow: /seguimiento\nDisallow: /buscar/\n\nSitemap: ${base}/sitemap.xml\n`;
}

module.exports = { render, sitemap, robots, lnk, baseUrl };
