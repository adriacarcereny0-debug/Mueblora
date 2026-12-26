// Comprobación SEO de la tienda.  Uso: BASE=https://www.moblervia.com npm test   (por defecto http://localhost:3000)
// Revisa redirecciones, sitemap, títulos, descripciones, canonical, H1, JSON-LD, imágenes y 404.
const BASE = (process.env.BASE || 'http://localhost:3000').replace(/\/+$/, '');
let fails = 0, warns = 0;
const bad = (m) => { fails++; console.log('  ✗ ' + m); };
const warn = (m) => { warns++; console.log('  ! ' + m); };
const get = (u, opt = {}) => fetch(u.startsWith('http') ? u : BASE + u, { redirect: 'manual', headers: { 'user-agent': 'moblervia-check' }, ...opt });
const attr = (html, re) => (html.match(re) || [])[1];
const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

const REDIRECTS = {
  '/c/packs': '/c/canapes',
  '/p/pack-canape-colchon-titanic': '/c/canapes',
  '/p/pack-canape-colchon-grafeno-30': '/c/canapes',
  '/p/pack-canape-colchon-grafeno-25': '/c/canapes',
  '/p/pack-canape-colchon-white': '/c/canapes',
  '/p/pack-canape-colchon-yanis': '/c/canapes',
  '/p/pack-canape-abatible-de-madera-colchon-royal-muelles-ensacados': '/c/canapes',
  '/p/pack-confort-150x190-canape-hr-premium-299': '/c/canapes',
  '/p/colchon-yanis-de-muelles-ensacados': '/p/colchon-yanis',
  '/p/sofa-cama': '/c/sofas',
  '/p/sofa-chaise-longue-paris': '/c/sofas',
  '/c/camas': '/c/canapes'
};
const MUST_200 = ['/', '/c/canapes', '/c/colchones', '/c/sofas', '/c/dormitorio', '/c/salon', '/blog', '/pagina/como-elegir-colchon', '/pagina/guia-medidas-canape', '/robots.txt', '/sitemap.xml'];
const MUST_404 = ['/pagina/terminos', '/pagina/empresas', '/p/esto-no-existe', '/c/no-existe'];

(async () => {
  console.log(`Comprobando ${BASE}\n\n1. Redirecciones (una sola 301 al destino)`);
  for (const [from, to] of Object.entries(REDIRECTS)) {
    const r = await get(from);
    const loc = r.headers.get('location') || '';
    const path = loc.replace(/^https?:\/\/[^/]+/, '');
    if (r.status !== 301) { bad(`${from} → ${r.status} (esperaba 301)`); continue; }
    if (path !== to) { bad(`${from} → ${loc} (esperaba ${to})`); continue; }
    const r2 = await get(path);
    if (r2.status !== 200) bad(`${from} → ${to} responde ${r2.status} (cadena o error)`);
    else console.log(`  ✓ ${from} → 301 → ${to} (200)`);
  }

  console.log('\n2. Páginas que deben dar 200 y 404 reales');
  for (const u of MUST_200) { const r = await get(u); r.status === 200 ? console.log(`  ✓ ${u} 200`) : bad(`${u} → ${r.status}`); }
  for (const u of MUST_404) { const r = await get(u); r.status === 404 ? console.log(`  ✓ ${u} 404`) : bad(`${u} → ${r.status} (esperaba 404)`); }

  console.log('\n3. Sitemap: cada URL 200, con título, descripción, canonical, un H1 y JSON-LD válido');
  const sm = await (await get('/sitemap.xml')).text();
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const mods = [...sm.matchAll(/<url><loc>[^<]+<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => m[1]).filter(Boolean);
  console.log(`  ${locs.length} URLs · ${new Set(mods).size} fechas distintas`);
  const titles = {}, descs = {};
  for (const loc of locs) {
    const path = loc.replace(/^https?:\/\/[^/]+/, '');
    const r = await get(path);
    if (r.status !== 200) { bad(`${path} → ${r.status}`); continue; }
    const h = await r.text();
    const title = decode(attr(h, /<title>([^<]*)<\/title>/));
    const desc = decode(attr(h, /<meta name="description" content="([^"]*)"/));
    const canon = attr(h, /<link rel="canonical" href="([^"]*)"/);
    const robots = attr(h, /<meta name="robots" content="([^"]*)"/) || '';
    const h1 = (h.match(/<h1[\s>]/g) || []).length;
    const issues = [];
    if (!title) issues.push('sin título'); else if (title.length > 60) issues.push(`título de ${title.length} caracteres`);
    if (!desc) issues.push('sin descripción'); else if (desc.length > 160) issues.push(`descripción de ${desc.length} caracteres`);
    if (!canon) issues.push('sin canonical'); else if (canon.replace(/^https?:\/\/[^/]+/, '') !== path) issues.push(`canonical ${canon}`);
    if (/noindex/.test(robots)) issues.push('noindex en el sitemap');
    if (h1 !== 1) issues.push(`${h1} H1`);
    for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      let o; try { o = JSON.parse(m[1]); } catch (e) { issues.push('JSON-LD inválido: ' + e.message); continue; }
      if (o['@type'] === 'Product') {
        const offers = [].concat(o.offers || []);
        if (!offers.length) issues.push('Product sin offers');
        for (const of of offers) {
          if (!(of.price > 0)) issues.push('oferta sin precio');
          if (!of.shippingDetails?.length) issues.push('oferta sin shippingDetails');
          if (!of.hasMerchantReturnPolicy) issues.push('oferta sin hasMerchantReturnPolicy');
          // el precio del JSON-LD tiene que verse en la página
          const shown = Number(of.price).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          if (!h.includes(shown)) issues.push(`precio ${of.price} no visible en la página`);
          const stock = /Agotado/.test(h) ? 'OutOfStock' : 'InStock';
          if (!String(of.availability).endsWith(stock)) issues.push(`disponibilidad ${of.availability} ≠ página`);
        }
        if (o.aggregateRating && !/reviewCount/.test(JSON.stringify(o.aggregateRating))) issues.push('valoración sin recuento');
      }
    }
    const img = attr(h, /<meta property="og:image" content="([^"]*)"/);
    if (!img || /icon-512/.test(img)) issues.push('og:image genérica');
    const imgs = [...h.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    if (imgs.some((t) => !/\balt="/.test(t))) issues.push('imagen sin alt');
    if (imgs.some((t) => /\/uploads\//.test(t) && !/\bwidth="\d+"/.test(t))) issues.push('foto sin width/height');
    if (title) (titles[title] ||= []).push(path);
    if (desc) (descs[desc] ||= []).push(path);
    issues.length ? bad(`${path}: ${issues.join(' · ')}`) : console.log(`  ✓ ${path}  «${title}» (${title.length})`);
  }
  for (const [t, ps] of Object.entries(titles)) if (ps.length > 1) bad(`título repetido «${t}»: ${ps.join(', ')}`);
  for (const [t, ps] of Object.entries(descs)) if (ps.length > 1) bad(`descripción repetida en ${ps.join(', ')}`);

  console.log('\n4. Imágenes y redes');
  const home = await (await get('/')).text();
  const og = attr(home, /<meta property="og:image" content="([^"]*)"/) || '';
  const ogr = await get(og.replace(/^https?:\/\/[^/]+/, ''));
  const ogw = attr(home, /og:image:width" content="(\d+)"/), ogh = attr(home, /og:image:height" content="(\d+)"/);
  ogr.status === 200 && /image/.test(ogr.headers.get('content-type')) && ogw === '1200' && ogh === '630' ? console.log(`  ✓ imagen para compartir de la portada ${og} (1200x630)`) : bad(`imagen para compartir de la portada: ${og} ${ogr.status} ${ogw}x${ogh}`);
  const up = attr(home, /src="(\/uploads\/[\w.-]+)\?w=\d+"/);
  if (up) { const r = await get(up + '?w=640'); r.headers.get('content-type') === 'image/webp' ? console.log(`  ✓ ${up}?w=640 se sirve en WebP`) : bad(`${up}?w=640 → ${r.headers.get('content-type')}`); }
  else warn('no hay fotos con ?w= en la portada');

  console.log(`\n${fails ? `✗ ${fails} fallos` : '✓ Todo correcto'}${warns ? ` · ${warns} avisos` : ''}`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
