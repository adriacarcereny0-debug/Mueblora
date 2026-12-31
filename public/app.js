/* Moblervia · tienda (SPA con rutas hash) */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n || 0);
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

let S = { settings: {}, categories: [], products: [], pages: [], ratings: {}, sold: {}, reviewsSummary: {}, latestReviews: [] };
const lnk = (u) => String(u || '/').replace(/^#\/?/, '/');
const NOIMG = '/placeholder/sin-imagen.svg', NOIMG_MINI = '/placeholder/mini.svg';
const img = (p, i = 0) => p.images?.[i] || NOIMG;
const thumb = (p) => p.images?.[0] || NOIMG_MINI;
// Fotos propias en WebP a medida (?w=) con srcset y medidas reales (width/height) para que no salte la página
const isUp = (u) => /^\/uploads\/[\w.-]+$/.test(u || '');
const rs = (u, w) => (isUp(u) ? `${u}?w=${w}` : u);
function imgAttrs(u, { w = 640, widths = [320, 480, 640, 960], sizes = '(max-width: 700px) 50vw, 300px' } = {}) {
  const d = (S.imgDims || {})[u];
  return `src="${esc(rs(u, w))}"${isUp(u) ? ` srcset="${widths.map((x) => `${esc(u)}?w=${x} ${x}w`).join(', ')}" sizes="${sizes}"` : ''}${d ? ` width="${d[0]}" height="${d[1]}"` : ''}`;
}
const catById = (id) => S.categories.find((c) => c.id === id);
const discount = (p) => (p.comparePrice && p.comparePrice > p.price ? Math.round((1 - p.price / p.comparePrice) * 100) : 0);
// WhatsApp: solo con el número puesto en el panel. Sin número, los botones se ocultan (no hay número por defecto).
const waNum = () => String(S.settings.whatsapp || '').replace(/\D/g, '');
const wa = (msg = '') => (waNum().length >= 9 ? `https://wa.me/${waNum()}${msg ? '?text=' + encodeURIComponent(msg) : ''}` : '#sin-whatsapp');
// Ofertas: lo que esté en esa categoría y todo lo que tenga precio rebajado
const inCat = (id) => S.products.filter((p) => p.categoryId === id || (id === 'ofertas' && p.comparePrice > p.price));
// Productos de una categoría en el orden elegido en el panel
const sortedCat = (id) => {
  const c = S.categories.find((x) => x.id === id) || {}, ps = inCat(id).slice();
  if (c.sort === 'asc') ps.sort((a, b) => a.price - b.price);
  else if (c.sort === 'desc') ps.sort((a, b) => b.price - a.price);
  else if (c.sort === 'name') ps.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return ps;
};
// Foto que corresponde al acabado/color elegido
const finishImg = (p, finish) => (p.finishImages || {})[finish] || '';
const plain = (t) => String(t || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/^#+\s*/gm, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();
const lowStock = (p) => p.stock > 0 && p.stock <= (S.settings.lowStockThreshold || 0);
const stars = (v) => { const n = Math.round(v); return `<span class="stars" aria-label="${v} de 5">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`; };
const fdate = (d) => new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

// Markdown mínimo y seguro (## títulos, **negrita**, listas con -, párrafos)
function md(text) {
  const out = [];
  let list = false;
  for (const raw of String(text || '').split('\n')) {
    const line = esc(raw.trim()).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((\/[a-z0-9/_\-]*)\)/gi, '<a href="$2">$1</a>');
    if (/^- /.test(raw.trim())) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${line.slice(2)}</li>`); continue; }
    if (list) { out.push('</ul>'); list = false; }
    if (!line) continue;
    if (raw.trim().startsWith('## ')) out.push(`<h3>${line.slice(3)}</h3>`);
    else out.push(`<p>${line}</p>`);
  }
  if (list) out.push('</ul>');
  return out.join('');
}

/* ---------- Carrito ---------- */
const CART_KEY = 'moblervia_cart';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { cart = []; }
let coupon = null;
const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {} coupon = null; renderCart(); };
const sameLine = (a, b) => a.productId === b.productId && a.size === b.size && a.finish === b.finish && (a.extras || []).join('|') === (b.extras || []).join('|');
function linePrice(l) {
  const p = S.products.find((x) => x.id === l.productId);
  if (!p) return null;
  let base = p.price;
  if (p.sizes?.length) { const s = p.sizes.find((x) => x.label === l.size); if (!s) return null; base = s.price; }
  const extras = (p.extras || []).filter((e) => (l.extras || []).includes(e.name)).reduce((a, e) => a + e.price, 0);
  return base + extras;
}
function cartLines() {
  return cart.map((l) => ({ ...l, p: S.products.find((x) => x.id === l.productId), price: linePrice(l) })).filter((l) => l.p && l.price != null);
}
const cartTotal = () => cartLines().reduce((a, l) => a + l.price * l.qty, 0);
// Eventos del píxel de Meta (solo si el píxel está puesto en Ajustes)
const px = (ev, data, opts) => { try { if (window.fbq) window.fbq('track', ev, { currency: 'EUR', ...data }, opts); } catch {} };
let pxRoutes = 0;
function addToCart(productId, size, finish, qty = 1, extras = []) {
  const line = { productId, size, finish, extras: [...extras].sort(), qty };
  const ex = cart.find((l) => sameLine(l, line));
  if (ex) ex.qty += qty; else cart.push(line);
  saveCart();
  const pl = cartLines().find((l) => sameLine(l, line));
  if (pl) px('AddToCart', { content_ids: [productId], content_type: 'product', content_name: pl.p.name, value: Math.round(pl.price * qty * 100) / 100, contents: [{ id: productId, quantity: qty }] });
  openCart();
}
function openCart() { $('#cartDrawer').classList.add('open'); $('#overlay').classList.add('open'); document.body.classList.add('lock'); }
function closeCart() { $('#cartDrawer').classList.remove('open'); $('#overlay').classList.remove('open'); document.body.classList.remove('lock'); }
function progressBox(total) {
  const s = S.settings, out = [];
  const free = Shipping.commonFree(s);
  if (free > 0) {
    out.push(total >= free
      ? 'Tienes el <strong>envío gratis</strong>.'
      : `Te faltan <strong>${eur(free - total)}</strong> para el envío gratis.<div class="bar"><i style="width:${Math.min(100, (total / free) * 100)}%"></i></div>`);
  }
  if (s.giftThreshold > 0) {
    out.push(total >= s.giftThreshold
      ? `Tu pedido incluye un regalo de <strong>${eur(s.giftAmount)}</strong>.`
      : `Te faltan <strong>${eur(s.giftThreshold - total)}</strong> para un regalo de ${eur(s.giftAmount)}.<div class="bar"><i style="width:${Math.min(100, (total / s.giftThreshold) * 100)}%"></i></div>`);
  }
  return out.map((x) => `<div class="gift">${x}</div>`).join('');
}
function upsells(lines, max = 3) {
  const inCart = new Set(lines.map((l) => l.productId));
  const ids = [...new Set(lines.flatMap((l) => l.p.related || []))];
  let list = ids.map((id) => S.products.find((p) => p.id === id)).filter((p) => p && !inCart.has(p.id) && p.stock > 0);
  if (list.length < max) list = list.concat(S.products.filter((p) => !inCart.has(p.id) && p.stock > 0 && p.price <= 90 && !list.includes(p)).sort((a, b) => a.price - b.price));
  return list.slice(0, max);
}
function miniCard(p) {
  const quick = !p.sizes?.length;
  return `<div class="mini"><a href="/p/${esc(p.slug)}" tabindex="-1"><img ${imgAttrs(thumb(p), { w: 160, widths: [160, 320], sizes: '80px' })} alt="" loading="lazy"></a><div><a href="/p/${esc(p.slug)}" class="name">${esc(p.name)}</a><div class="meta">${p.sizes?.length > 1 ? 'desde ' : ''}${eur(p.price)}</div></div>
    ${quick ? `<button class="btn sm" data-quick="${p.id}">Añadir</button>` : `<a class="btn sm outline" href="/p/${esc(p.slug)}">Ver</a>`}</div>`;
}
function renderCart() {
  const lines = cartLines();
  $('#cartCount').textContent = lines.reduce((a, l) => a + l.qty, 0);
  const body = $('#cartBody');
  if (!lines.length) {
    body.innerHTML = `<div class="empty"><p>Tu carrito está vacío.</p><a class="btn" href="/c/ofertas" data-close>Ver ofertas</a></div>`;
    return;
  }
  const total = cartTotal();
  const ups = upsells(lines);
  body.innerHTML = `
    ${progressBox(total)}
    ${lines.map((l, i) => `
      <div class="line-item">
        <img ${imgAttrs(finishImg(l.p, l.finish) || thumb(l.p), { w: 160, widths: [160, 320], sizes: '80px' })} alt="" loading="lazy">
        <div>
          <div class="name">${esc(l.p.name)}</div>
          <div class="meta">${[l.size, l.finish].filter(Boolean).map(esc).join(' · ')}</div>
          ${(l.extras || []).length ? `<div class="meta">+ ${l.extras.map(esc).join(', ')}</div>` : ''}
          <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Menos">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Más">+</button></div>
        </div>
        <div style="text-align:right"><strong>${eur(l.price * l.qty)}</strong><br><button class="remove" data-rm="${i}">Quitar</button></div>
      </div>`).join('')}
    ${ups.length ? `<div class="upsell"><h3>Te puede gustar</h3>${ups.map(miniCard).join('')}</div>` : ''}
    <div class="cart-foot">
      <div class="row total"><span>Subtotal</span><span>${eur(total)}</span></div>
      <p class="muted small">Envío y cupones se calculan en el siguiente paso.</p>
      <a class="btn block" href="/checkout" data-close>Finalizar pedido</a>
    </div>`;
}
document.addEventListener('click', (e) => {
  const q = e.target.closest('[data-q]');
  if (q) { const l = cartLines()[+q.dataset.q]; const real = cart.find((c) => sameLine(c, l)); real.qty = Math.max(1, real.qty + +q.dataset.d); saveCart(); }
  const rm = e.target.closest('[data-rm]');
  if (rm) { const l = cartLines()[+rm.dataset.rm]; cart = cart.filter((c) => !sameLine(c, l)); saveCart(); }
  const qa = e.target.closest('[data-quick]');
  if (qa) { const p = S.products.find((x) => x.id === qa.dataset.quick); addToCart(p.id, '', p.finishes?.[0] || '', 1); }
  if (e.target.closest('[data-close]')) closeCart();
});

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2500); }

/* ---------- Componentes ---------- */
function sizeRange(p) {
  if (!p.sizes?.length) return '';
  return p.sizes.length === 1 ? p.sizes[0].label : `${p.sizes[0].label} – ${p.sizes[p.sizes.length - 1].label}`;
}
function card(p) {
  const d = discount(p);
  const r = S.ratings[p.id];
  const fin = p.finishes?.length ? `${p.finishes.length} acabado${p.finishes.length > 1 ? 's' : ''} · ${p.finishes.join(', ')}` : '';
  return `
  <article class="card">
    <a class="card-img ${p.images?.[1] ? 'has-alt' : ''}" href="/p/${esc(p.slug)}">
      <img ${imgAttrs(img(p))} alt="${esc(p.name)}" loading="lazy" decoding="async">
      ${p.images?.[1] ? `<img class="alt" ${imgAttrs(p.images[1])} alt="" loading="lazy" decoding="async">` : ''}
      ${d ? `<span class="badge">-${d}%</span>` : ''}
      ${p.stock <= 0 ? '<span class="badge dark">Agotado</span>' : lowStock(p) ? `<span class="badge warn">Últimas ${p.stock} uds.</span>` : ''}
    </a>
    <div class="card-body">
      <span class="card-type">${esc(p.type)}</span>
      <a class="card-title" href="/p/${esc(p.slug)}">${esc(p.name)}</a>
      ${r ? `<span class="card-rating">${stars(r.avg)} <small>(${r.count})</small></span>` : ''}
      ${fin ? `<span class="card-finishes" title="${esc(fin)}">${esc(fin)}</span>` : ''}
      ${p.sizes?.length > 1 ? `<span class="card-finishes">Medidas: ${esc(sizeRange(p))}</span>` : ''}
      <div class="price">
        ${p.sizes?.length > 1 ? '<span class="from">desde</span>' : ''}
        <span class="now ${d ? 'sale' : ''}">${eur(p.price)}</span>
        ${d ? `<span class="was">${eur(p.comparePrice)}</span>` : ''}
      </div>
      <a class="btn" href="/p/${esc(p.slug)}">${p.sizes?.length ? 'Elegir medida' : 'Ver producto'}</a>
    </div>
  </article>`;
}
function productRow(title, sub, list, link) {
  if (!list.length) return '';
  return `<section class="block"><div class="wrap">
    <div class="section-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${link ? `<a class="link-more" href="${link}">Ver todo</a>` : ''}</div>
    <div class="row-scroll">${list.map(card).join('')}</div>
  </div></section>`;
}
function newsletterBlock() {
  const s = S.settings;
  return `<section class="block"><div class="wrap"><div class="newsletter">
    <div><h2>${esc(s.newsletterTitle || 'Ofertas')}</h2><p>${esc(s.newsletterText || '')}</p></div>
    <form class="nl-form" data-newsletter><input type="email" name="email" required placeholder="Tu email" aria-label="Tu email"><button class="btn light">Apuntarme</button></form>
  </div></div></section>`;
}
const hasZones = () => (S.settings.shippingZones || []).length > 0;
function provinceChecker(id) {
  if (!hasZones()) return '';
  const prov = Shipping.PROVINCES.map((name) => ({ name }));
  return `<div class="delivery-check">
    <label for="${id}"><strong>Plazo de entrega</strong></label>
    <select id="${id}" data-province><option value="">Elige tu provincia</option>${prov.map((p) => `<option>${esc(p.name)}</option>`).join('')}</select>
    <div class="zip-result" data-province-out aria-live="polite"></div>
  </div>`;
}
function etaText(name) {
  const q = Shipping.quote(S.settings, name, 0);
  if (q.status === 'sin-provincia') return ['', ''];
  if (q.status === 'no') return ['no', `De momento no enviamos a ${name}. Escríbenos por WhatsApp y lo vemos.`];
  if (q.status === 'consultar') return ['no', `Para ${name} te damos el precio del envío por WhatsApp antes de hacer el pedido.`];
  const exp = (q.expressCost != null ? ` · Exprés ${S.settings.expressEta || '24/48 h'}: ${q.expressCost ? eur(q.expressCost) : 'gratis'}` : '')
    + (q.assemblyCost != null ? ` · con montaje: ${eur(q.assemblyCost)}` : '');
  return ['ok', `${name}: ${q.eta ? `entrega en ${q.eta} · ` : ''}envío ${Shipping.rateText(q.zone)}${exp}`];
}
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-province]')) {
    const [cls, txt] = etaText(e.target.value);
    const out = e.target.parentElement.querySelector('[data-province-out]');
    out.className = 'zip-result ' + cls; out.textContent = txt;
  }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-newsletter]');
  if (!f) return;
  e.preventDefault();
  try {
    const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: f.email.value }) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    f.innerHTML = '<p class="nl-ok">Listo. Te escribiremos cuando haya ofertas.</p>';
  } catch (ex) { toast(ex.message || 'No se pudo completar'); }
});

/* ---------- Inicio ---------- */
// "Pack Canapé Abatible de madera + Colchón Royal – ..." → más corto para la portada
const shortName = (n) => String(n).replace(/\s+[–-]\s.*$/, '').replace(/\s+de madera/i, '').slice(0, 70);
// Resalta la primera palabra del título con el color de la marca
const hl = (t) => { const [a, ...r] = String(t || '').split(' '); return `<span>${esc(a)}</span> ${esc(r.join(' '))}`; };
function mountPromo() {
  const tr = $('#promoTrack'), dots = $('#promoDots');
  if (!tr || !dots) return;
  const n = tr.children.length; let i = 0, t;
  const go = (k) => { i = (k + n) % n; tr.scrollTo({ left: tr.clientWidth * i, behavior: 'smooth' }); };
  const restart = () => {
    clearInterval(t);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    t = setInterval(() => { if (document.contains(tr)) go(i + 1); else clearInterval(t); }, 5500);
  };
  dots.onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) { go(+b.dataset.go); restart(); } };
  tr.addEventListener('scroll', () => {
    const k = Math.round(tr.scrollLeft / tr.clientWidth); i = k;
    $$('button', dots).forEach((b, j) => b.classList.toggle('on', j === k));
  }, { passive: true });
  restart();
}
const ARR = '<svg class="arr" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>';
// *texto* en los títulos de la portada → cursiva dorada
const itx = (t) => esc(t).replace(/\*(.+?)\*/g, '<em>$1</em>');
function home() {
  const s = S.settings;
  const rs = S.reviewsSummary || {};
  const promises = s.promises || [];
  // Mosaico: las categorías principales (sin packs ni ofertas), la primera en grande
  const spaces = S.categories.filter((c) => !['packs', 'ofertas'].includes(c.slug) && inCat(c.id).length).slice(0, 5);
  const tiles = spaces.map((c, i) => {
    const pic = c.image || inCat(c.id).find((p) => p.images?.length)?.images[0] || NOIMG_MINI;
    return `<a class="space-tile ${i ? '' : 'big'}" href="/c/${esc(c.slug)}"><img ${imgAttrs(pic, { w: i ? 640 : 960, sizes: i ? '(max-width: 700px) 50vw, 25vw' : '(max-width: 700px) 100vw, 50vw' })} alt="" loading="lazy" decoding="async"><div><small>${String(i + 1).padStart(2, '0')}</small><h3>${esc(c.name)}</h3><p>${esc(c.description || '')}</p></div>${ARR}</a>`;
  }).join('');
  // Ofertas destacadas: packs de más barato a más caro; si faltan, los mayores descuentos
  let offers = sortedCat('packs').filter((p) => p.stock > 0).slice(0, 3);
  if (offers.length < 3) offers = offers.concat(S.products.filter((p) => !offers.includes(p) && p.stock > 0 && discount(p) > 0).sort((a, b) => discount(b) - discount(a))).slice(0, 3);
  const offerCards = offers.map((p) => `<a class="offer" href="/p/${esc(p.slug)}">
      <span class="offer-img"><img ${imgAttrs(img(p))} alt="${esc(p.name)}" loading="lazy" decoding="async">${discount(p) ? `<span class="off">-${discount(p)}%</span>` : ''}</span>
      <span class="kicker">${esc(p.type || catById(p.categoryId)?.name || '')}</span>
      <h3>${esc(shortName(p.name))}</h3>
      <span class="op">${p.sizes?.length > 1 ? '<small>desde</small>' : ''}<strong>${eur(p.price)}</strong>${discount(p) ? `<s>${eur(p.comparePrice)}</s>` : ''}</span>
      <span class="link-u">Ver producto ${ARR}</span>
    </a>`).join('');
  const rows = spaces.slice(0, 4).map((c) => productRow(c.name, '', sortedCat(c.id), `/c/${c.slug}`)).join('');
  return `
  <section class="mhero">
    ${s.heroImage ? `<img ${imgAttrs(s.heroImage, { w: 1280, widths: [640, 960, 1280], sizes: '100vw' })} alt="" fetchpriority="high">` : ''}
    <div class="wrap">
      <span class="kicker">Muebles con envío y montaje a domicilio</span>
      <h1>${itx(s.heroTitle)}</h1>
      <p>${esc(s.heroSubtitle)}</p>
      <a class="btn beige" href="${esc(lnk(s.heroCtaLink || '/c/ofertas'))}">${esc(s.heroCta || 'Ver ofertas')} ${ARR}</a>
    </div>
  </section>
  ${promises.length > 1 ? `<div class="mstrip"><div class="wrap">${promises.slice(1, 4).map((x) => `<span>${esc(x.title)}</span>`).join('')}</div></div>` : ''}

  ${tiles ? `<section class="mblock"><div class="wrap">
    <div class="mhead"><div><span class="kicker">Catálogo</span><h2>Compra por categoría</h2></div></div>
    <div class="space-grid">${tiles}</div>
  </div></section>` : ''}

  ${offerCards ? `<section class="mblock alt"><div class="wrap">
    <div class="mhead"><div><span class="kicker">Precios rebajados</span><h2>Ofertas destacadas</h2></div><p>Los mayores descuentos del catálogo</p></div>
    <div class="offer-grid">${offerCards}</div>
    <div class="center-cta"><a class="btn outline" href="/c/ofertas">Ver todas las ofertas</a></div>
  </div></section>` : ''}

  <section class="split">
    ${s.storyImage ? `<img ${imgAttrs(s.storyImage, { w: 960, widths: [640, 960, 1280], sizes: '(max-width: 900px) 100vw, 50vw' })} alt="" loading="lazy" decoding="async">` : '<span></span>'}
    <div>
      <span class="kicker">Medidas y acabados</span>
      <h2>Todas las medidas y todos los colores</h2>
      <p>Canapés, colchones, cabeceros, mesitas, armarios y sofás en la medida y el acabado que necesitas. Te asesoramos antes de hacer el pedido.</p>
      <a class="link-u" href="${wa('Hola, estoy buscando muebles para mi casa')}" target="_blank" rel="noopener">Cuéntanos qué estás buscando ${ARR}</a>
    </div>
  </section>

  <div class="home-rows">${rows}</div>

  ${promises.length ? `<section class="mblock"><div class="wrap">
    <div class="mhead"><div><span class="kicker">Nuestro servicio</span><h2>Cómo trabajamos</h2></div></div>
    <div class="steps">${promises.slice(0, 4).map((x, i) => `<div><b>${String(i + 1).padStart(2, '0')}</b><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div>
  </div></section>` : ''}

  ${S.latestReviews.length ? `<section class="mblock alt"><div class="wrap">
    <div class="mhead"><div><span class="kicker">Opiniones</span><h2>Lo que dicen nuestros clientes</h2></div>${rs.count ? `<p>${stars(rs.avg)} ${String(rs.avg).replace('.', ',')} de media en ${rs.count} opiniones</p>` : ''}</div>
    <div class="reviews">${S.latestReviews.map((r) => { const p = S.products.find((x) => x.id === r.productId); return `<div class="review">${stars(r.rating)}${r.title ? `<h4>${esc(r.title)}</h4>` : ''}<p>“${esc(r.text)}”</p><small>${esc(r.name)}${p ? ` · <a href="/p/${esc(p.slug)}">${esc(p.name)}</a>` : ''}</small></div>`; }).join('')}</div>
  </div></section>` : ''}

  ${(s.faqs || []).length ? `<section class="mblock alt" id="faq"><div class="wrap faq-split">
    <div class="mhead"><span class="kicker">Ayuda</span><h2>Preguntas frecuentes</h2><p>Pago, entrega, medidas y garantía.</p><a class="link-u" href="${wa('Hola, tengo una pregunta')}" target="_blank" rel="noopener">¿Otra pregunta? Escríbenos ${ARR}</a></div>
    <div class="faq">${s.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
  </div></section>` : ''}

  <section class="cta-band"><div class="wrap">
    <span class="kicker">Atención al cliente</span>
    <h2>¿Necesitas ayuda para elegir?</h2>
    <p>Te asesoramos sobre el modelo, la medida y el acabado antes de hacer tu pedido.</p>
    ${waNum().length >= 9 ? `<a class="btn beige" href="${wa('Hola, quiero información')}" target="_blank" rel="noopener">Escríbenos por WhatsApp ${ARR}</a>` : `<a class="btn beige" href="/#faq" data-faq>Ver preguntas frecuentes ${ARR}</a>`}
  </div></section>`;
}
const blogCard = (b) => `<a class="blog-card" href="/pagina/${esc(b.slug)}">${b.image ? `<img src="${esc(b.image)}" alt="" loading="lazy">` : ''}<div><h3>${esc(b.title)}</h3><p>${esc(b.excerpt || '')}</p><span class="link-more">Leer artículo</span></div></a>`;

function mountConfigurator() {
  const el = $('#config');
  if (!el) return;
  const packs = sortedCat('packs');
  let st = { id: packs[0].id, size: packs[0].sizes?.[0]?.label, finish: packs[0].finishes?.[0] };
  const draw = () => {
    const p = packs.find((x) => x.id === st.id);
    const s = p.sizes?.find((x) => x.label === st.size) || p.sizes?.[0];
    const price = s ? s.price : p.price;
    el.innerHTML = `
      <img ${imgAttrs(finishImg(p, st.finish) || img(p))} alt="${esc(p.name)}">
      <div>
        <div class="field"><label for="cfgPack">Pack</label><select id="cfgPack">${packs.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        ${p.sizes?.length ? `<div class="field"><span class="label">Medida</span><div class="chips">${p.sizes.map((x) => `<button class="chip ${x.label === s.label ? 'on' : ''}" data-size="${esc(x.label)}">${esc(x.label)}</button>`).join('')}</div></div>` : ''}
        ${p.finishes?.length ? `<div class="field"><span class="label">Acabado</span><div class="chips">${p.finishes.map((x) => `<button class="chip ${x === st.finish ? 'on' : ''}" data-finish="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>` : ''}
        <div class="total-line"><span>Total</span><strong>${eur(price)}</strong></div>
        <div class="hero-actions"><button class="btn" id="cfgAdd">Añadir al carrito</button><a class="btn outline" href="/p/${esc(p.slug)}">Ver detalles</a></div>
      </div>`;
    $('#cfgPack', el).onchange = (e) => { const n = packs.find((x) => x.id === e.target.value); st = { id: n.id, size: n.sizes?.[0]?.label, finish: n.finishes?.[0] }; draw(); };
    $$('[data-size]', el).forEach((b) => (b.onclick = () => { st.size = b.dataset.size; draw(); }));
    $$('[data-finish]', el).forEach((b) => (b.onclick = () => { st.finish = b.dataset.finish; draw(); }));
    $('#cfgAdd', el).onclick = () => addToCart(p.id, s?.label || '', st.finish || '');
  };
  draw();
}

function mountQuiz() {
  const el = $('#quiz');
  if (!el) return;
  const Q = [
    { q: '¿Cómo duermes normalmente?', a: ['De lado', 'Boca arriba', 'Boca abajo'] },
    { q: '¿Qué firmeza prefieres?', a: ['Suave', 'Media', 'Firme'] },
    { q: '¿Pasas calor por la noche?', a: ['Sí', 'No'] }
  ];
  const ans = [];
  const draw = () => {
    if (ans.length < Q.length) {
      const step = Q[ans.length];
      el.innerHTML = `<div class="quiz-step">Pregunta ${ans.length + 1} de ${Q.length}</div><h3>${step.q}</h3><div class="chips">${step.a.map((a) => `<button class="chip" data-a="${a}">${a}</button>`).join('')}</div>`;
      $$('[data-a]', el).forEach((b) => (b.onclick = () => { ans.push(b.dataset.a); draw(); }));
      return;
    }
    const ms = inCat('colchones');
    const find = (re) => ms.find((m) => re.test(m.name));
    let pick = ans[2] === 'Sí' ? find(/gel/i) : ans[1] === 'Firme' || ans[0] === 'Boca abajo' ? find(/ortop/i) : ans[1] === 'Suave' ? find(/hotel|muelle/i) : find(/visco/i);
    pick = pick || ms[0];
    el.innerHTML = pick ? `<div class="quiz-step">Tu recomendación</div><h3>${esc(pick.name)}</h3><p class="muted">${esc(plain(pick.description).slice(0, 220))}</p><div class="hero-actions" style="justify-content:center"><a class="btn" href="/p/${esc(pick.slug)}">Ver colchón · desde ${eur(pick.price)}</a><button class="btn outline" id="quizReset">Repetir</button></div>` : '<p>No hay colchones disponibles.</p>';
    const r = $('#quizReset', el); if (r) r.onclick = () => { ans.length = 0; draw(); };
  };
  draw();
}

/* ---------- Listado con filtros ---------- */
function listing(slug) {
  const c = S.categories.find((x) => x.slug === slug);
  if (!c) return notFound();
  return listingShell(`<div class="breadcrumbs"><a href="/">Inicio</a> / ${esc(c.name)}</div>
    <div class="listing-head"><h1>${esc(c.name)}</h1><p class="muted">${esc(c.intro || c.description)}</p></div>`,
    c.guide ? `<section class="guide"><div class="guide-body" id="guideBody">${md(window.PInfo ? PInfo.prices(c.guide, S.products) : c.guide)}</div><button class="btn outline sm" id="guideMore">Ver más</button></section>` : '');
}
function search(q) {
  return listingShell(`<div class="breadcrumbs"><a href="/">Inicio</a> / Buscar</div><div class="listing-head"><h1>Resultados para “${esc(q)}”</h1></div>`, '');
}
const listingShell = (head, after) => `<div class="wrap">${head}
  <div class="toolbar"><span class="muted" id="count"></span><div class="tb-actions"><button class="btn outline sm filter-toggle" id="filterToggle" type="button">Filtrar<span id="fBadge"></span></button>
    <select id="sort" aria-label="Ordenar"><option value="rel">Destacados</option><option value="asc">Precio: menor a mayor</option><option value="desc">Precio: mayor a menor</option><option value="disc">Mayor descuento</option><option value="rating">Mejor valorados</option><option value="name">Nombre A-Z</option></select></div>
  </div>
  <div class="listing"><aside class="filters" id="filters"></aside><div class="grid" id="list"></div></div>
  ${after}
</div>`;

function mountListing(products, defSort) {
  if (defSort && $('#sort')) $('#sort').value = defSort;
  const F = { stock: false, min: '', max: '', sizes: new Set(), finishes: new Set(), specs: {} };
  const uniq = (arr) => [...new Set(arr)].sort((a, b) => String(a).localeCompare(String(b), 'es', { numeric: true }));
  const op = innerWidth > 860 ? 'open' : '';
  const sizes = [...new Set(products.flatMap((p) => (p.sizes || []).map((s) => s.label)))];
  const finishes = uniq(products.flatMap((p) => p.finishes || []));
  const specKeys = uniq(products.flatMap((p) => (p.specs || []).map((s) => s.key)))
    .map((k) => [k, uniq(products.flatMap((p) => (p.specs || []).filter((s) => s.key === k).map((s) => s.value)))])
    .filter(([, vals]) => vals.length > 1 && vals.length <= 12);
  const group = (title, name, vals) => vals.length ? `<details class="fgroup" ${op}><summary>${esc(title)}</summary>${vals.map((v) => `<label class="check"><input type="checkbox" data-f="${esc(name)}" value="${esc(v)}"> ${esc(v)}</label>`).join('')}</details>` : '';
  $('#filters').innerHTML = `
    <div class="fhead"><strong>Filtros</strong><button class="link-btn" id="fClear" type="button">Limpiar</button><button class="icon-btn mobile-close" id="fClose" type="button" aria-label="Cerrar filtros">✕</button></div>
    <details class="fgroup" ${op}><summary>Disponibilidad</summary><label class="check"><input type="checkbox" id="fStock"> Solo en stock</label></details>
    <details class="fgroup" ${op}><summary>Precio</summary><div class="prange"><input type="number" inputmode="numeric" id="fMin" placeholder="Mín €" min="0"><span>–</span><input type="number" inputmode="numeric" id="fMax" placeholder="Máx €" min="0"></div></details>
    ${group('Medida', 'size', sizes)}
    ${group('Acabado / color', 'finish', finishes)}
    ${specKeys.map(([k, vals]) => group(k, 'spec:' + k, vals)).join('')}
    <div class="f-foot mobile-only"><button class="btn block" id="fApply" type="button">Ver resultados</button></div>`;
  const draw = () => {
    const sort = $('#sort').value;
    let ps = products.filter((p) => {
      if (F.stock && p.stock <= 0) return false;
      const prices = p.sizes?.length ? p.sizes.filter((s) => !F.sizes.size || F.sizes.has(s.label)).map((s) => s.price) : [p.price];
      if (!prices.length) return false;
      if (F.min !== '' && Math.max(...prices) < +F.min) return false;
      if (F.max !== '' && Math.min(...prices) > +F.max) return false;
      if (F.finishes.size && !(p.finishes || []).some((f) => F.finishes.has(f))) return false;
      for (const [k, set] of Object.entries(F.specs)) if (set.size && !(p.specs || []).some((s) => s.key === k && set.has(s.value))) return false;
      return true;
    });
    const rt = (p) => S.ratings[p.id]?.avg || 0;
    if (sort === 'asc') ps.sort((a, b) => a.price - b.price);
    if (sort === 'desc') ps.sort((a, b) => b.price - a.price);
    if (sort === 'disc') ps.sort((a, b) => discount(b) - discount(a));
    if (sort === 'rating') ps.sort((a, b) => rt(b) - rt(a));
    if (sort === 'name') ps.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (sort === 'rel') ps.sort((a, b) => (b.featured || b.bestseller) - (a.featured || a.bestseller));
    $('#count').textContent = `${ps.length} producto${ps.length !== 1 ? 's' : ''}`;
    $('#fApply').textContent = `Ver ${ps.length} producto${ps.length !== 1 ? 's' : ''}`;
    const nf = (F.stock ? 1 : 0) + (F.min !== '' ? 1 : 0) + (F.max !== '' ? 1 : 0) + F.sizes.size + F.finishes.size + Object.values(F.specs).reduce((a, x) => a + x.size, 0);
    $('#fBadge').textContent = nf ? ` (${nf})` : '';
    $('#list').innerHTML = ps.length ? ps.map(card).join('') : '<div class="empty">No hay productos con estos filtros.</div>';
  };
  $('#filters').addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'fStock') F.stock = t.checked;
    const f = t.dataset.f;
    if (f) {
      const set = f === 'size' ? F.sizes : f === 'finish' ? F.finishes : (F.specs[f.slice(5)] ||= new Set());
      t.checked ? set.add(t.value) : set.delete(t.value);
    }
    draw();
  });
  $('#fMin').oninput = (e) => { F.min = e.target.value; draw(); };
  $('#fMax').oninput = (e) => { F.max = e.target.value; draw(); };
  $('#fClear').onclick = () => { F.stock = false; F.min = F.max = ''; F.sizes.clear(); F.finishes.clear(); F.specs = {}; $$('#filters input').forEach((i) => (i.type === 'checkbox' ? (i.checked = false) : (i.value = ''))); draw(); };
  const fOpen = (on) => { $('#filters').classList.toggle('open', on); document.body.classList.toggle('lock', on); };
  $('#filterToggle').onclick = () => fOpen(true);
  $('#fApply').onclick = () => { fOpen(false); $('#list').scrollIntoView({ block: 'start' }); scrollBy(0, -140); };
  $('#fClose').onclick = () => fOpen(false);
  $('#sort').onchange = draw;
  const gm = $('#guideMore');
  if (gm) gm.onclick = () => { const open = $('#guideBody').classList.toggle('open'); gm.textContent = open ? 'Ver menos' : 'Ver más'; };
  draw();
}
const searchProducts = (q) => {
  const t = norm(q).split(/\s+/).filter(Boolean);
  return S.products.filter((p) => { const h = norm(`${p.name} ${p.type} ${p.description} ${(p.finishes || []).join(' ')} ${catById(p.categoryId)?.name || ''}`); return t.every((w) => h.includes(w)); });
};

/* ---------- Ficha de producto ---------- */
function product(slug) {
  const p = S.products.find((x) => x.slug === slug);
  if (!p) return notFound();
  const c = catById(p.categoryId);
  const related = S.products.filter((x) => x.categoryId === p.categoryId && x.id !== p.id).slice(0, 8);
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="/">Inicio</a>${c ? ` / <a href="/c/${esc(c.slug)}">${esc(c.name)}</a>` : ''} / ${esc(p.name)}</div>
    <div class="pdp" id="pdp"></div>
    <div id="complete"></div>
    <section class="reviews-section" id="reviews"></section>
  </div>${productRow('Productos relacionados', '', related, c ? '/c/' + c.slug : '')}
  <div class="sticky-buy" id="stickyBuy"></div>`;
}
function mountProduct(slug) {
  const p = S.products.find((x) => x.slug === slug);
  if (!p) return;
  const imgs = p.images?.length ? p.images : [img(p)];
  const st = { img: 0, size: p.sizes?.[0]?.label || '', finish: p.finishes?.[0] || '', qty: 1, extras: new Set() };
  const showFinish = () => { const i = imgs.indexOf(finishImg(p, st.finish)); if (i >= 0) st.img = i; };
  showFinish();
  const el = $('#pdp');
  const r = S.ratings[p.id];
  const sold = S.sold?.[p.id] || 0;
  const s = S.settings;
  const draw = () => {
    const sz = p.sizes?.find((x) => x.label === st.size);
    const base = sz ? sz.price : p.price;
    const cmp = p.comparePrice && sz ? Math.round(p.comparePrice * (base / p.price)) : p.comparePrice;
    const d = cmp && cmp > base ? Math.round((1 - base / cmp) * 100) : 0;
    const extrasTotal = (p.extras || []).filter((e) => st.extras.has(e.name)).reduce((a, e) => a + e.price, 0);
    const unit = base + extrasTotal;
    el.innerHTML = `
      <div class="gallery">
        <div class="gallery-main"><img ${imgAttrs(imgs[st.img], { w: 960, widths: [480, 640, 960, 1280], sizes: '(max-width: 900px) 100vw, 600px' })} alt="${esc(p.name)}${st.img ? ` – foto ${st.img + 1}` : ''}" fetchpriority="high">${d ? `<span class="badge">-${d}%</span>` : ''}</div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((u, i) => `<button class="${i === st.img ? 'on' : ''}" data-img="${i}" aria-label="Imagen ${i + 1}"><img ${imgAttrs(u, { w: 160, widths: [160, 320], sizes: '80px' })} alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      </div>
      <div class="buybox">
        <span class="card-type">${esc(p.type)}</span>
        <h1>${esc(p.name)}</h1>
        ${r ? `<a class="rating-link" href="#reviews" data-scroll="reviews">${stars(r.avg)} ${String(r.avg).replace('.', ',')} · ${r.count} opinión${r.count > 1 ? 'es' : ''}</a>` : ''}
        <div class="price"><span class="now ${d ? 'sale' : ''}">${eur(base)}</span>${d ? `<span class="was">${eur(cmp)}</span><span class="badge" style="position:static">-${d}%</span>` : ''}<small class="vat">IVA incluido</small></div>
        ${p.stock <= 0 ? '<p class="stock out">Agotado temporalmente</p>' : lowStock(p) ? `<p class="stock low">Quedan ${p.stock} unidades</p>` : '<p class="stock ok">En stock</p>'}
        ${sold >= 3 ? `<p class="muted small">${sold} vendidos este mes</p>` : ''}
        ${p.sizes?.length ? `<div class="field"><span class="label">Medida: ${esc(st.size)}</span><div class="chips">${p.sizes.map((x) => `<button class="chip ${x.label === st.size ? 'on' : ''}" data-size="${esc(x.label)}">${esc(x.label)} <small>${eur(x.price)}</small></button>`).join('')}</div></div>` : ''}
        ${p.finishes?.length ? `<div class="field"><span class="label">Acabado: ${esc(st.finish)}</span><div class="chips">${p.finishes.map((x) => `<button class="chip ${x === st.finish ? 'on' : ''}" data-finish="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>` : ''}
        ${p.extras?.length ? `<div class="field"><span class="label">Añade a tu pedido</span><div class="extras">${p.extras.map((e) => `<label class="extra"><input type="checkbox" data-extra="${esc(e.name)}" ${st.extras.has(e.name) ? 'checked' : ''}><span>${esc(e.name)}</span><strong>+${eur(e.price)}</strong></label>`).join('')}</div></div>` : ''}
        ${extrasTotal ? `<div class="total-line"><span>Total por unidad</span><strong>${eur(unit)}</strong></div>` : ''}
        <div class="buy-row">
          <div class="qty"><button data-dq="-1" aria-label="Menos">−</button><span>${st.qty}</span><button data-dq="1" aria-label="Más">+</button></div>
          <button class="btn" id="addBtn" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'Agotado' : 'Añadir al carrito'}</button>
        </div>
        <a class="btn wa block" target="_blank" rel="noopener" href="${wa(`Hola, me interesa: ${p.name}${st.size ? ' ' + st.size : ''}${st.finish ? ' (' + st.finish + ')' : ''}`)}">Consultar por WhatsApp</a>
        ${provinceChecker('pdpProv')}
        ${(s.productPerks || []).length ? `<ul class="perks">${s.productPerks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <div class="accordions">
          ${p.description ? `<details open><summary>Descripción</summary><div class="desc prose">${md(p.description)}</div></details>` : ''}
          ${p.specs?.length ? `<details><summary>Características</summary><table class="specs">${p.specs.map((x) => `<tr><th>${esc(x.key)}</th><td>${esc(x.value)}</td></tr>`).join('')}</table></details>` : ''}
          ${s.shippingInfo ? `<details><summary>Envío y entrega</summary><div class="desc prose">${md(s.shippingInfo)}</div></details>` : ''}
          ${s.returnsInfo ? `<details><summary>Devoluciones y garantía</summary><div class="desc prose">${md(s.returnsInfo)}</div></details>` : ''}
          ${(() => { const fq = window.PInfo ? PInfo.faqs(p, s) : []; return fq.length ? `<details><summary>Preguntas frecuentes</summary><div class="desc prose">${fq.map((f) => `<p><strong>${esc(f.q)}</strong><br>${esc(f.a)}</p>`).join('')}</div></details>` : ''; })()}
        </div>
      </div>`;
    $('#stickyBuy').innerHTML = p.stock > 0 ? `<div class="wrap"><span class="sb-name">${esc(p.name)}</span><strong>${eur(unit * st.qty)}</strong><button class="btn" data-sticky>Añadir</button></div>` : '';
    $$('[data-img]', el).forEach((b) => (b.onclick = () => { st.img = +b.dataset.img; draw(); }));
    $$('[data-size]', el).forEach((b) => (b.onclick = () => { st.size = b.dataset.size; draw(); }));
    $$('[data-finish]', el).forEach((b) => (b.onclick = () => { st.finish = b.dataset.finish; showFinish(); draw(); }));
    $$('[data-extra]', el).forEach((b) => (b.onchange = () => { b.checked ? st.extras.add(b.dataset.extra) : st.extras.delete(b.dataset.extra); draw(); }));
    $$('[data-dq]', el).forEach((b) => (b.onclick = () => { st.qty = Math.max(1, st.qty + +b.dataset.dq); draw(); }));
    const add = () => addToCart(p.id, st.size, st.finish, st.qty, [...st.extras]);
    $('#addBtn', el).onclick = add;
    const sb = $('[data-sticky]'); if (sb) sb.onclick = add;
  };
  draw();
  px('ViewContent', { content_ids: [p.id], content_type: 'product', content_name: p.name, value: p.price });
  const obs = new IntersectionObserver(([e]) => $('#stickyBuy')?.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0));
  obs.observe($('#addBtn').closest('.buy-row'));
  window._pdpObs = obs;

  // Completa tu compra
  let comp = (p.related || []).map((id) => S.products.find((x) => x.id === id)).filter(Boolean);
  if (!comp.length) {
    const want = ['canapes', 'packs', 'ofertas', 'colchones'].includes(p.categoryId) ? ['Cabecero', 'Mesita', 'Somier', 'Base tapizada'] : [];
    comp = S.products.filter((x) => want.includes(x.type) && x.id !== p.id).slice(0, 3);
  }
  if (comp.length) $('#complete').innerHTML = `<section class="complete"><h2>Completa tu compra</h2><div class="mini-grid">${comp.map(miniCard).join('')}</div></section>`;
  mountReviews(p);
}

async function mountReviews(p) {
  const el = $('#reviews');
  let list = [];
  try { list = await (await fetch('/api/reviews/' + encodeURIComponent(p.id))).json(); } catch {}
  let sort = 'new', formOpen = false;
  const draw = () => {
    const n = list.length;
    const avg = n ? list.reduce((a, r) => a + r.rating, 0) / n : 0;
    const dist = [5, 4, 3, 2, 1].map((k) => [k, list.filter((r) => r.rating === k).length]);
    const sorted = list.slice().sort((a, b) => sort === 'best' ? b.rating - a.rating : sort === 'worst' ? a.rating - b.rating : new Date(b.createdAt) - new Date(a.createdAt));
    el.innerHTML = `<h2>Opiniones</h2>
      <div class="rv-top">
        <div class="rv-summary">${n ? `<div class="rv-avg">${avg.toFixed(1).replace('.', ',')}</div>${stars(avg)}<div class="muted">${n} opinión${n > 1 ? 'es' : ''}</div>` : '<p class="muted">Todavía no hay opiniones. ¡Sé el primero!</p>'}</div>
        ${n ? `<div class="rv-dist">${dist.map(([k, c]) => `<div><span>${k} ★</span><div class="bar"><i style="width:${(c / n) * 100}%"></i></div><span>${c}</span></div>`).join('')}</div>` : ''}
        <div><button class="btn outline" id="rvWrite">Escribir una opinión</button></div>
      </div>
      <form class="rv-form panel" id="rvForm" ${formOpen ? '' : 'hidden'}>
        <div class="field"><span class="label">Tu valoración *</span><div class="star-input">${[5, 4, 3, 2, 1].map((k) => `<label title="${k}"><input type="radio" name="rating" value="${k}" required><span>★</span></label>`).join('')}</div></div>
        <div class="form-grid">
          <div class="field"><label for="rvName">Nombre *</label><input id="rvName" name="name" required maxlength="60"></div>
          <div class="field"><label for="rvTitle">Título</label><input id="rvTitle" name="title" maxlength="120"></div>
          <div class="field full"><label for="rvText">Tu opinión *</label><textarea id="rvText" name="text" rows="4" required minlength="5" maxlength="2000"></textarea></div>
        </div>
        <div class="error" id="rvErr"></div>
        <button class="btn">Enviar opinión</button>
      </form>
      ${n ? `<div class="toolbar"><span></span><select id="rvSort" aria-label="Ordenar opiniones"><option value="new" ${sort === 'new' ? 'selected' : ''}>Más recientes</option><option value="best" ${sort === 'best' ? 'selected' : ''}>Mejor valoradas</option><option value="worst" ${sort === 'worst' ? 'selected' : ''}>Peor valoradas</option></select></div>
      <div class="rv-list">${sorted.map((r) => `<div class="review">${stars(r.rating)} ${r.title ? `<strong>${esc(r.title)}</strong>` : ''}<p>${esc(r.text)}</p><small>${esc(r.name)} · ${fdate(r.createdAt)}</small>${r.reply ? `<div class="rv-reply"><strong>Respuesta de ${esc(S.settings.storeName)}:</strong> ${esc(r.reply)}</div>` : ''}</div>`).join('')}</div>` : ''}`;
    $('#rvWrite').onclick = () => { formOpen = !formOpen; $('#rvForm').hidden = !formOpen; };
    const so = $('#rvSort'); if (so) so.onchange = (e) => { sort = e.target.value; draw(); };
    $('#rvForm').onsubmit = async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      try {
        const r = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...d, productId: p.id }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        e.target.outerHTML = '<div class="panel nl-ok">Gracias. Publicaremos tu opinión cuando la revisemos.</div>';
      } catch (ex) { $('#rvErr').textContent = ex.message; }
    };
  };
  draw();
}

/* ---------- Checkout ---------- */
function checkout() {
  const lines = cartLines();
  if (!lines.length) return `<div class="wrap empty"><h2>Tu carrito está vacío</h2><a class="btn" href="/">Seguir comprando</a></div>`;
  const s = S.settings;
  const prov = hasZones() ? Shipping.PROVINCES.map((name) => ({ name, st: Shipping.quote(s, name, 0).status })) : [];
  const cod = s.payCod !== false, biz = s.payBizum !== false, card = s.payStripe === true;
  const cancelled = new URLSearchParams(location.search).get('cancelado');
  return `<div class="wrap checkout">
    <form id="coForm" class="panel" novalidate>
      ${cancelled ? '<p class="panel" role="status">Has cancelado el pago con tarjeta: no se te ha cobrado nada. Tu carrito sigue aquí; puedes volver a intentarlo o elegir pagar al recibir.</p>' : ''}
      <h2>Datos de entrega</h2>
      <div class="form-grid">
        <div class="field full"><label for="f_name">Nombre y apellidos *</label><input id="f_name" name="name" required autocomplete="name"></div>
        <div class="field"><label for="f_phone">Teléfono *</label><input id="f_phone" name="phone" required type="tel" inputmode="tel" autocomplete="tel">${S.notify?.sms ? '<small class="muted">Te avisaremos por SMS del estado del pedido.</small>' : ''}</div>
        <div class="field"><label for="f_email">Email</label><input id="f_email" name="email" type="email" autocomplete="email">${S.notify?.email ? '<small class="muted">Para recibir la confirmación y los avisos del pedido.</small>' : ''}</div>
        <div class="field full"><label for="f_address">Dirección *</label><input id="f_address" name="address" required autocomplete="street-address"></div>
        <div class="field"><label for="f_city">Población</label><input id="f_city" name="city" autocomplete="address-level2"></div>
        <div class="field"><label for="f_zip">Código postal</label><input id="f_zip" name="zip" inputmode="numeric" maxlength="5" autocomplete="postal-code"></div>
        ${prov.length ? `<div class="field full"><label for="f_prov">Provincia *</label><select id="f_prov" name="province" required><option value="">Elige tu provincia</option>${prov.map((p) => `<option value="${esc(p.name)}" ${p.st === 'no' ? 'disabled' : ''}>${esc(p.name)}${p.st === 'no' ? ' (sin envío)' : ''}</option>`).join('')}</select></div>` : ''}
      </div>
      <h3>Envío</h3>
      <div id="shipOpts"></div>
      <h3>Forma de pago</h3>
      ${cod ? `<label class="radio-card"><input type="radio" name="payment" value="contrareembolso" checked><span><strong>Pago al recibir (efectivo o tarjeta)${s.codFee > 0 ? ` · +${eur(s.codFee)}` : ''}</strong><small>Pagas al repartidor cuando llega tu pedido, en efectivo o con tarjeta.${s.codFee > 0 ? ` Tiene un recargo de ${eur(s.codFee)}.` : ''}</small></span></label>` : ''}
      ${card ? `<label class="radio-card"><input type="radio" name="payment" value="stripe" ${cod ? '' : 'checked'}><span><strong>Tarjeta online (pago seguro)</strong><small>Pagas ahora con tarjeta, Apple Pay o Google Pay en la página segura de Stripe. No guardamos los datos de tu tarjeta.</small></span></label>` : ''}
      ${biz ? `<label class="radio-card"><input type="radio" name="payment" value="bizum" ${cod || card ? '' : 'checked'}><span><strong>Bizum</strong><small>Te enviamos el número de Bizum al confirmar el pedido.</small></span></label>` : ''}
      <div class="field"><label for="f_notes">Notas para la entrega</label><textarea id="f_notes" name="notes" rows="3" placeholder="Piso, horario preferido…"></textarea></div>
      <label class="check"><input type="checkbox" name="newsletter" value="1"> Quiero recibir ofertas por email</label>
      <div class="error" id="coError" role="alert"></div>
      <button class="btn block" id="coBtn">Confirmar pedido</button>
    </form>
    <aside class="panel summary">
      <h2>Resumen</h2>
      ${lines.map((l) => `<div class="line-item" style="grid-template-columns:56px 1fr auto"><img src="${esc(rs(finishImg(l.p, l.finish) || thumb(l.p), 160))}" alt="" style="width:56px;height:56px"><div><div class="name">${esc(l.p.name)}</div><div class="meta">${[l.size, l.finish].filter(Boolean).map(esc).join(' · ')} · x${l.qty}</div>${(l.extras || []).length ? `<div class="meta">+ ${l.extras.map(esc).join(', ')}</div>` : ''}</div><strong>${eur(l.price * l.qty)}</strong></div>`).join('')}
      ${S.hasCoupons ? `<form class="coupon" id="couponForm"><input name="code" placeholder="Código de descuento" aria-label="Código de descuento"><button class="btn outline sm">Aplicar</button></form><div class="error" id="couponMsg"></div>` : ''}
      <div class="cart-foot" id="coTotals"></div>
    </aside>
  </div>`;
}
function mountCheckout() {
  const f = $('#coForm');
  if (!f) return;
  const s = S.settings;
  let method = 'standard';
  let blocked = '';
  const totals = () => {
    const sub = cartTotal();
    const disc = coupon ? coupon.discount : 0;
    const prov = f.elements.province?.value || '';
    const zoned = hasZones();
    const std = zoned ? Shipping.quote(s, prov, sub, 'standard') : { status: 'ok', cost: 0, label: s.standardShippingLabel || 'Envío', eta: '' };
    const canExp = std.status === 'ok' && std.expressCost != null;
    const canAsm = std.status === 'ok' && std.assemblyCost != null;
    if ((method === 'express' && !canExp) || (method === 'montaje' && !canAsm)) method = 'standard';
    const ship = std.status !== 'ok' ? 0 : method === 'express' ? std.expressCost : method === 'montaje' ? std.assemblyCost : std.cost;
    blocked = std.status === 'no' ? `De momento no enviamos a ${prov}.` : std.status === 'consultar' ? `Para enviar a ${prov} escríbenos por WhatsApp y te decimos el precio del envío.` : '';
    $('#shipOpts').innerHTML = std.status === 'sin-provincia'
      ? '<p class="muted">Elige tu provincia para ver el precio y el plazo del envío.</p>'
      : blocked
        ? `<div class="panel">${esc(blocked)} <a href="${wa(`Hola, quiero hacer un pedido con envío a ${prov}`)}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>`
        : `<label class="radio-card"><input type="radio" name="ship" value="standard" ${method === 'standard' ? 'checked' : ''}><span><strong>${esc(std.label)} · ${std.cost ? eur(std.cost) : 'Gratis'}</strong><small>${std.eta ? `Plazo a ${esc(prov)}: ${esc(std.eta)}` : 'Te llamamos para acordar el día de entrega.'}</small></span></label>
      ${canExp ? `<label class="radio-card"><input type="radio" name="ship" value="express" ${method === 'express' ? 'checked' : ''}><span><strong>${esc(s.expressShippingLabel || 'Entrega exprés')} · ${std.expressCost ? eur(std.expressCost) : 'Gratis'}</strong><small>Entrega en ${esc(s.expressEta || '24/48 h')}.</small></span></label>` : ''}
      ${canAsm ? `<label class="radio-card"><input type="radio" name="ship" value="montaje" ${method === 'montaje' ? 'checked' : ''}><span><strong>${esc(s.assemblyShippingLabel || 'Envío + montaje')} · ${eur(std.assemblyCost)}</strong><small>Te lo entregamos y te lo dejamos montado.${std.eta ? ` Plazo: ${esc(std.eta)}.` : ''}</small></span></label>` : ''}`;
    $$('[name=ship]').forEach((r) => (r.onchange = () => { method = r.value; totals(); }));
    const fee = f.elements.payment?.value === 'contrareembolso' ? (s.codFee || 0) : 0;
    const total = sub - disc + ship + fee;
    $('#coTotals').innerHTML = `
      <div class="row" style="margin-top:12px"><span>Subtotal</span><span>${eur(sub)}</span></div>
      ${disc ? `<div class="row ok-text"><span>Descuento (${esc(coupon.code)})</span><span>−${eur(disc)}</span></div>` : ''}
      <div class="row"><span>Envío</span><span>${std.status === 'ok' ? (ship ? eur(ship) : 'Gratis') : '—'}</span></div>
      ${fee ? `<div class="row"><span>Recargo pago al recibir</span><span>${eur(fee)}</span></div>` : ''}
      <div class="row total"><span>Total <small class="muted">(IVA incluido)</small></span><span>${eur(total)}</span></div>`;
    $('#coBtn').textContent = `Confirmar pedido · ${eur(total)}`;
    $('#coBtn').disabled = !!blocked;
  };
  if (f.elements.province) f.elements.province.onchange = totals;
  $$('[name=payment]', f).forEach((r) => (r.onchange = totals));
  totals();
  const cf = $('#couponForm');
  if (cf) cf.onsubmit = async (e) => {
    e.preventDefault();
    const msg = $('#couponMsg');
    try {
      const r = await fetch('/api/coupon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: cf.code.value, subtotal: cartTotal() }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      coupon = j; msg.className = 'ok-text'; msg.textContent = `Código ${j.code} aplicado (${j.label})`;
    } catch (ex) { coupon = null; msg.className = 'error'; msg.textContent = ex.message; }
    totals();
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const err = $('#coError');
    if (!d.name?.trim() || !d.phone?.trim() || !d.address?.trim()) { err.textContent = 'Rellena nombre, teléfono y dirección.'; return; }
    if (f.elements.province && !d.province) { err.textContent = 'Elige tu provincia.'; return; }
    if (blocked) { err.textContent = blocked; return; }
    const btn = $('#coBtn'); btn.disabled = true; err.textContent = '';
    try {
      const r = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name: d.name, phone: d.phone, email: d.email, address: d.address, city: d.city, zip: d.zip, province: d.province },
          payment: d.payment, shippingMethod: method, coupon: coupon?.code || '', notes: d.notes, newsletter: d.newsletter || '', adsConsent: !!(window.mbConsent && window.mbConsent.m),
          items: cart.map((l) => ({ productId: l.productId, size: l.size, finish: l.finish, extras: l.extras || [], qty: l.qty }))
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'No se pudo crear el pedido');
      const bought = cartLines();
      if (j.redirect) {
        // Pago con tarjeta: el carrito se vacía cuando Stripe confirma el pago
        try { sessionStorage.setItem('mb_paying', JSON.stringify({ id: j.id, total: j.total, lines: bought.map((l) => ({ id: l.productId, quantity: l.qty })) })); } catch {}
        location.href = j.redirect;
        return;
      }
      px('Purchase', { value: j.total, content_type: 'product', content_ids: bought.map((l) => l.productId), contents: bought.map((l) => ({ id: l.productId, quantity: l.qty })), num_items: bought.reduce((a, l) => a + l.qty, 0) }, { eventID: j.id });
      cart = []; saveCart();
      go(`/ok/${j.id}/${d.payment}`);
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  };
}
function mountStripeOk(id) {
  const sid = new URLSearchParams(location.search).get('s') || '';
  const box = $('#payState');
  let tries = 0;
  const check = async () => {
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(id)}/stripe?s=${encodeURIComponent(sid)}`);
      const j = await r.json();
      if (r.ok && j.paid) {
        box.innerHTML = `<p class="panel"><strong>Pago con tarjeta confirmado</strong> (${eur(j.total)}). ¡Gracias!</p>`;
        let info = null; try { info = JSON.parse(sessionStorage.getItem('mb_paying') || 'null'); sessionStorage.removeItem('mb_paying'); } catch {}
        cart = []; saveCart();
        if (info && info.id === id) px('Purchase', { value: j.total, content_type: 'product', content_ids: info.lines.map((l) => l.id), contents: info.lines, num_items: info.lines.reduce((a, l) => a + l.quantity, 0) }, { eventID: id });
        return;
      }
      if (++tries < 6) return setTimeout(check, 2500);
      box.innerHTML = '<p class="panel">Todavía no hemos recibido la confirmación del pago. Si te han cobrado, no te preocupes: lo verás confirmado en unos minutos. Si tienes dudas, escríbenos por WhatsApp.</p>';
    } catch { box.innerHTML = '<p class="panel">No hemos podido comprobar el pago ahora mismo. Escríbenos por WhatsApp y lo revisamos.</p>'; }
  };
  check();
}
const success = (id, pay) => `<div class="success"><h1>Pedido recibido</h1>
  <p>Tu número de pedido es <strong>${esc(id)}</strong>. Te llamaremos en breve para confirmar la entrega${S.notify?.email || S.notify?.sms ? ` y te avisaremos por ${[S.notify.email && 'email', S.notify.sms && 'SMS'].filter(Boolean).join(' y ')} de cada cambio` : ''}.</p>
  ${pay === 'stripe' ? '<div id="payState"><p class="muted">Comprobando el pago con tarjeta…</p></div>' : pay === 'bizum' ? `<p class="panel">Has elegido <strong>Bizum</strong>: ${S.settings.bizumPhone ? `envía el importe al <strong>${esc(S.settings.bizumPhone)}</strong>` : 'te enviaremos el número al que hacer el pago'}, indicando <strong>${esc(id)}</strong> como concepto.</p>` : '<p class="muted">Pagarás al recibir el pedido, en efectivo o con tarjeta.</p>'}
  <div class="hero-actions" style="justify-content:center"><a class="btn" href="/seguimiento/${esc(id)}">Ver estado del pedido</a><a class="btn wa" target="_blank" rel="noopener" href="${wa('Hola, acabo de hacer el pedido ' + id)}">Avisar por WhatsApp</a></div></div>`;

/* ---------- Seguimiento ---------- */
const STEPS = ['nuevo', 'confirmado', 'en reparto', 'entregado'];
const tracking = (id = '') => `<div class="wrap page"><h1>Estado de mi pedido</h1><p class="muted">Introduce tu número de pedido y el teléfono con el que lo hiciste.</p>
  <form class="panel track-form" id="trackForm"><div class="form-grid"><div class="field"><label for="t_id">Nº de pedido</label><input id="t_id" name="id" value="${esc(id)}" placeholder="MB1001" required></div><div class="field"><label for="t_phone">Teléfono</label><input id="t_phone" name="phone" type="tel" required></div></div><button class="btn">Consultar</button><div class="error" id="trackErr"></div></form>
  <div id="trackOut"></div></div>`;
function mountTracking() {
  $('#trackForm').onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const out = $('#trackOut'), err = $('#trackErr');
    err.textContent = ''; out.innerHTML = '';
    try {
      const r = await fetch(`/api/orders/track?id=${encodeURIComponent(d.id)}&phone=${encodeURIComponent(d.phone)}`);
      const o = await r.json();
      if (!r.ok) throw new Error(o.error);
      const idx = STEPS.indexOf(o.status);
      out.innerHTML = `<div class="panel" style="margin-top:16px"><h2>Pedido ${esc(o.id)}</h2><p class="muted">Realizado el ${fdate(o.createdAt)} · ${eur(o.total)}${o.shippingMethod ? ' · ' + esc(o.shippingMethod) : ''}</p>
        ${o.status === 'cancelado' ? '<p class="stock out">Este pedido está cancelado.</p>' : `<ol class="steps">${STEPS.map((s, i) => `<li class="${i <= idx ? 'done' : ''}">${s[0].toUpperCase() + s.slice(1)}</li>`).join('')}</ol>`}
        <ul>${o.items.map((i) => `<li>${esc(i.name)} ${[i.size, i.finish].filter(Boolean).map(esc).join(' · ')} × ${i.qty}</li>`).join('')}</ul></div>`;
    } catch (ex) { err.textContent = ex.message; }
  };
  if ($('#t_id').value) $('#t_phone').focus();
}

/* ---------- Páginas y blog ---------- */
function blogList() {
  const posts = S.pages.filter((p) => p.kind === 'blog');
  return `<div class="wrap"><div class="listing-head"><h1>Blog y guías</h1></div><div class="blog-grid" style="margin:24px 0 64px">${posts.map(blogCard).join('') || '<div class="empty">Pronto publicaremos guías.</div>'}</div></div>`;
}
function pageView(slug) {
  return `<div class="wrap page" id="pageView"><p class="muted">Cargando…</p></div>`;
}
async function mountPage(slug) {
  const el = $('#pageView');
  try {
    const r = await fetch('/api/pages/' + encodeURIComponent(slug));
    if (!r.ok) throw new Error();
    const p = await r.json();
    setMeta(`${p.title} | ${S.settings.storeName}`, p.excerpt || p.content, '/pagina/' + p.slug);
    el.innerHTML = `<div class="breadcrumbs"><a href="/">Inicio</a>${p.kind === 'blog' ? ' / <a href="/blog">Blog</a>' : ''} / ${esc(p.title)}</div>
      <h1>${esc(p.title)}</h1>${p.image ? `<img class="page-img" src="${esc(p.image)}" alt="">` : ''}<div class="prose">${md(window.PInfo ? PInfo.prices(p.content, S.products) : p.content)}</div>
      ${p.slug === 'contacto' || p.kind === 'info' ? `<div class="panel" style="margin-top:24px"><p><strong>Teléfono / WhatsApp:</strong> ${esc(S.settings.phone)} · <strong>Email:</strong> ${esc(S.settings.email)}</p><a class="btn wa" href="${wa()}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>` : ''}`;
  } catch { el.innerHTML = '<div class="empty"><h2>Página no encontrada</h2><a class="btn" href="/">Ir al inicio</a></div>'; }
}
const notFound = () => `<div class="wrap empty"><h2>Página no encontrada</h2><a class="btn" href="/">Ir al inicio</a></div>`;

/* ---------- Buscador en cabecera ---------- */
function mountSearch() {
  const form = $('#searchForm'), input = $('#searchInput'), drop = $('#searchDrop');
  const show = () => {
    const q = input.value.trim();
    if (!q) {
      const pop = S.settings.popularSearches || [];
      drop.innerHTML = pop.length ? `<div class="sd-title">Búsquedas populares</div>${pop.map((t) => `<a href="/buscar/${encodeURIComponent(t)}" class="sd-pop">${esc(t)}</a>`).join('')}` : '';
    } else {
      const res = searchProducts(q).slice(0, 6);
      drop.innerHTML = res.length ? res.map((p) => `<a href="/p/${esc(p.slug)}" class="sd-item"><img src="${esc(rs(thumb(p), 160))}" alt="" loading="lazy"><span>${esc(p.name)}</span><strong>${eur(p.price)}</strong></a>`).join('') + `<a class="sd-all" href="/buscar/${encodeURIComponent(q)}">Ver todos los resultados</a>` : '<div class="sd-title">No se encontraron resultados</div>';
    }
    drop.hidden = !drop.innerHTML;
  };
  input.addEventListener('focus', show);
  input.addEventListener('input', show);
  document.addEventListener('click', (e) => { if (!form.contains(e.target)) drop.hidden = true; });
  drop.addEventListener('click', () => { drop.hidden = true; input.blur(); });
  form.onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) { go('/buscar/' + encodeURIComponent(input.value.trim())); drop.hidden = true; input.blur(); } };
  $('#searchBtn').onclick = () => { setMenu(false); form.classList.toggle('open'); if (form.classList.contains('open')) input.focus(); else drop.hidden = true; };
}

/* ---------- Layout ---------- */
function chrome() {
  const s = S.settings;
  $('#logoText').textContent = s.storeName;
  $('#announcement').innerHTML = s.announcement ? `<a href="${esc(lnk(s.announcementLink))}">${esc(s.announcement)}</a>` : '';
  const strip = (s.trustStrip || []).filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('');
  $('#topbar').innerHTML = strip ? `<div class="topbar-static">${strip}</div>` : '';
  $('#supportLink').href = wa();
  $('#waFloat').href = wa('Hola, tengo una consulta');
  $('#navInner').innerHTML = S.categories.map((c) => `<a href="/c/${esc(c.slug)}" data-slug="${esc(c.slug)}" class="${c.slug === 'ofertas' ? 'sale' : ''}">${esc(c.name)}</a>`).join('');
  const soc = s.social || {};
  const SOC = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube' };
  const socials = Object.keys(SOC).filter((k) => soc[k]).map((k) => `<a href="${esc(soc[k])}" target="_blank" rel="noopener">${SOC[k]}</a>`).join(' · ');
  const footPages = S.pages.filter((p) => p.footer);
  $('#footer').innerHTML = `<div class="wrap">
    <div class="footer-grid">
      <div><a class="logo" href="/"><img src="/logo.svg" alt="" width="34" height="35"><span>${esc(s.storeName)}</span></a><p>${esc(s.footerText || '')}</p><div class="pay-icons">${s.payCod !== false ? '<span>Efectivo o tarjeta al recibir</span>' : ''}${s.payBizum !== false ? '<span>Bizum</span>' : ''}${s.payStripe === true ? '<span>Tarjeta online</span>' : ''}</div>${socials ? `<p class="socials">${socials}</p>` : ''}</div>
      <div><h4>Tienda</h4><ul>${S.categories.map((c) => `<li><a href="/c/${esc(c.slug)}">${esc(c.name)}</a></li>`).join('')}</ul></div>
      <div><h4>Ayuda</h4><ul><li><a href="/seguimiento">Estado de mi pedido</a></li><li><a href="/" data-faq>Preguntas frecuentes</a></li>${S.pages.some((p) => p.kind === 'blog') ? '<li><a href="/blog">Blog y guías</a></li>' : ''}${footPages.map((p) => `<li><a href="/pagina/${esc(p.slug)}">${esc(p.title)}</a></li>`).join('')}</ul></div>
      <div><h4>Contacto</h4><ul>${s.address ? `<li>${esc(s.address)}</li>` : ''}${s.hours ? `<li>${esc(s.hours)}</li>` : ''}${s.phone ? `<li><a href="tel:${esc(s.phone.replace(/\s/g, ''))}">${esc(s.phone)}</a></li>` : ''}${waNum().length >= 9 ? `<li><a href="${wa()}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}${s.email ? `<li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li>` : ''}<li><a href="/seguimiento">Consultar un pedido</a></li></ul><p class="foot-note">Precios con IVA incluido.</p></div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${esc(s.storeName)}. Todos los derechos reservados.</span><span>${footPages.filter((p) => /privacidad|aviso|terminos|cookies/.test(p.slug)).map((p) => `<a href="/pagina/${esc(p.slug)}">${esc(p.title)}</a>`).join(' · ')} · <a href="#cookies">Configurar cookies</a></span></div>
  </div>`;
}

function route() {
  lastPath = location.pathname;
  const parts = (location.pathname.replace(/^\/+|\/+$/g, '') || '').split('/').map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  const main = $('#main');
  const [r, a, b] = parts;
  setMenu(false);
  closeCart();
  $('#searchForm').classList.remove('open'); $('#searchDrop').hidden = true; $('#searchInput').blur();
  window._pdpObs?.disconnect();
  $$('#navInner a').forEach((x) => x.classList.toggle('active', r === 'c' && x.dataset.slug === a));
  if (pxRoutes++ && window.fbq) window.fbq('track', 'PageView');
  if (!r) { main.innerHTML = home(); }
  else if (r === 'c') { main.innerHTML = listing(a); const c = S.categories.find((x) => x.slug === a); if (c) mountListing(inCat(c.id), c.sort); }
  else if (r === 'p') { main.innerHTML = product(a); mountProduct(a); }
  else if (r === 'buscar') { main.innerHTML = search(a || ''); const found = searchProducts(a || ''); mountListing(found); $('#searchInput').value = a || ''; if (a) px('Search', { search_string: String(a).slice(0, 100), content_ids: found.slice(0, 10).map((p) => p.id), content_type: 'product' }); }
  else if (r === 'checkout') {
    main.innerHTML = checkout(); mountCheckout();
    const ls = cartLines();
    if (ls.length) px('InitiateCheckout', { content_ids: ls.map((l) => l.productId), content_type: 'product', value: Math.round(cartTotal() * 100) / 100, num_items: ls.reduce((a, l) => a + l.qty, 0) });
  }
  else if (r === 'ok') { main.innerHTML = success(a, b); if (b === 'stripe') mountStripeOk(a); }
  else if (r === 'seguimiento') { main.innerHTML = tracking(a); mountTracking(); }
  else if (r === 'blog') main.innerHTML = blogList();
  else if (r === 'pagina' || r === 'info') { main.innerHTML = pageView(a); mountPage(a); }
  else main.innerHTML = notFound();
  document.body.classList.toggle('no-wa', r === 'checkout');
  metaFor(r, a);
  window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  // Meta: cuenta como contacto quien pulsa WhatsApp, llamar o escribir un email (útil para optimizar anuncios)
  { const c = e.target.closest('a[href*="wa.me/"], a[href^="tel:"], a[href^="mailto:"]'); if (c) px('Contact', { content_category: c.href.includes('wa.me') ? 'whatsapp' : c.href.startsWith('tel:') ? 'telefono' : 'email' }); }
  if (e.target.closest('[data-faq]')) { e.preventDefault(); if (location.pathname !== '/') { go('/'); setTimeout(() => $('#faq')?.scrollIntoView(), 50); } else $('#faq')?.scrollIntoView(); return; }
  // Navegación interna sin recargar la página
  const a = e.target.closest('a[href]');
  if (a && !e.defaultPrevented && !a.target && !a.hasAttribute('download') && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    const u = new URL(a.getAttribute('href').replace(/^#\//, '/'), location.href);
    if (u.origin === location.origin && !/^\/(admin|api|uploads|placeholder)\b/.test(u.pathname) && !/\.[a-z0-9]+$/i.test(u.pathname) && (u.pathname !== location.pathname || !u.hash)) {
      e.preventDefault(); go(u.pathname + u.search);
    }
  }
  const sc = e.target.closest('[data-scroll]');
  if (sc) { e.preventDefault(); $('#' + sc.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' }); }
});
$('#cartBtn').onclick = openCart;
$('#cartClose').onclick = closeCart;
$('#overlay').onclick = closeCart;
function setMenu(on) {
  $('#nav').classList.toggle('open', on);
  $('#menuBtn').classList.toggle('on', on);
  $('#menuBtn').setAttribute('aria-expanded', on);
  document.body.classList.toggle('menu-open', on);
}
$('#menuBtn').onclick = () => { const on = !$('#nav').classList.contains('open'); setMenu(on); if (on) { $('#searchForm').classList.remove('open'); $('#searchDrop').hidden = true; } };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCart(); setMenu(false); } });
/* ---------- Título y descripción de cada página (SEO) ---------- */
function shortTitle(name, shop, extra = '') {
  const full = `${name}${extra} | ${shop}`;
  if (full.length <= 60) return full;
  const base = String(name).split(/ [·–—-] /)[0].trim();
  const t = `${base}${extra} | ${shop}`;
  return t.length <= 60 ? t : (`${base} | ${shop}`.length <= 60 ? `${base} | ${shop}` : base.slice(0, 60));
}
function setMeta(title, desc, canonical, noindex) {
  document.title = title;
  const set = (sel, make, attr, val) => { let el = document.head.querySelector(sel); if (!el) { el = make(); document.head.appendChild(el); } el.setAttribute(attr, val); };
  const d = String(desc || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|^#+\s*|^- /gm, '').replace(/\s+/g, ' ').trim();
  const clipped = d.length > 158 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d;
  set('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), 'content', clipped);
  set('meta[property="og:title"]', () => { const m = document.createElement('meta'); m.setAttribute('property', 'og:title'); return m; }, 'content', title);
  set('meta[name="robots"]', () => Object.assign(document.createElement('meta'), { name: 'robots' }), 'content', noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large');
  if (canonical) set('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), 'href', location.origin + canonical);
}
function metaFor(r, a) {
  const s = S.settings, shop = s.storeName;
  const pay = 'Pago al recibir: efectivo, tarjeta o Bizum.';
  if (!r) return setMeta(s.seoTitle || `Canapés, colchones y sofás con montaje | ${shop}`, s.seoDescription || `Canapés abatibles, colchones, sofás, armarios y muebles auxiliares. ${pay}`, '/');
  if (r === 'c') { const c = S.categories.find((x) => x.slug === a); if (c) { const ps = inCat(c.id); const min = ps.length ? Math.min(...ps.map((p) => p.price)) : 0; return setMeta(c.seoTitle || shortTitle(c.name, shop, ps.length ? ` desde ${eur(min)}` : ''), c.seoDescription || `${c.name}: ${c.description} ${ps.length} modelos. ${pay}`, '/c/' + c.slug); } }
  if (r === 'p') { const p = S.products.find((x) => x.slug === a); if (p) return setMeta(p.seoTitle || shortTitle(p.name, shop), p.seoDescription || `${p.name} ${p.sizes?.length > 1 ? 'desde ' : 'por '}${eur(p.price)}. ${p.description} ${pay}`, '/p/' + p.slug); }
  if (r === 'blog') return setMeta(`Blog y guías de compra | ${shop}`, `Guías para elegir colchón, canapé, sofá y muebles de ${shop}.`, '/blog');
  if (r === 'pagina') return; // se fija al cargar el contenido
  const T = { buscar: 'Buscar', checkout: 'Finalizar pedido', ok: 'Pedido recibido', seguimiento: 'Estado de mi pedido' };
  setMeta(`${T[r] || 'Página no encontrada'} | ${shop}`, s.tagline, null, true);
}
function go(path, replace) {
  if (replace) history.replaceState(null, '', path); else history.pushState(null, '', path);
  route();
}
let lastPath = null;
window.addEventListener('popstate', () => { if (location.pathname !== lastPath) route(); });
// Enlaces antiguos con "#/" se convierten a la ruta real
if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1));

fetch('/api/store').then((r) => r.json()).then((d) => {
  S = { ...S, ...d };
  chrome();
  mountSearch();
  renderCart();
  route();
}).catch(() => {
  // Si no se pueden cargar los datos se deja la página que ya mandó el servidor (la que lee Google)
  if (!$('#main').textContent.trim()) $('#main').innerHTML = '<div class="wrap empty">No se pudo cargar la tienda. Inténtalo de nuevo.</div>';
});
