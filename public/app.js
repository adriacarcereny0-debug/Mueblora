/* Moblervia · tienda (SPA con rutas hash) */
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n || 0);

let S = { settings: {}, categories: [], products: [] };
const img = (p, i = 0) => p.images?.[i] || `/placeholder/${encodeURIComponent(p.type || p.name)}.svg`;
const catById = (id) => S.categories.find((c) => c.id === id);
const discount = (p) => (p.comparePrice && p.comparePrice > p.price ? Math.round((1 - p.price / p.comparePrice) * 100) : 0);
const wa = (msg = '') => `https://wa.me/${(S.settings.whatsapp || '').replace(/\D/g, '')}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;

/* ---------- Carrito ---------- */
const CART_KEY = 'moblervia_cart';
let cart = [];
try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { cart = []; }
const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {} renderCart(); };
function linePrice(l) {
  const p = S.products.find((x) => x.id === l.productId);
  if (!p) return null;
  if (p.sizes?.length) { const s = p.sizes.find((x) => x.label === l.size); return s ? s.price : null; }
  return p.price;
}
function cartLines() {
  return cart.map((l) => ({ ...l, p: S.products.find((x) => x.id === l.productId), price: linePrice(l) })).filter((l) => l.p && l.price != null);
}
const cartTotal = () => cartLines().reduce((a, l) => a + l.price * l.qty, 0);
function addToCart(productId, size, finish, qty = 1) {
  const ex = cart.find((l) => l.productId === productId && l.size === size && l.finish === finish);
  if (ex) ex.qty += qty; else cart.push({ productId, size, finish, qty });
  saveCart();
  openCart();
}
function openCart() { $('#cartDrawer').classList.add('open'); $('#overlay').classList.add('open'); }
function closeCart() { $('#cartDrawer').classList.remove('open'); $('#overlay').classList.remove('open'); }
function renderCart() {
  const lines = cartLines();
  $('#cartCount').textContent = lines.reduce((a, l) => a + l.qty, 0);
  const body = $('#cartBody');
  if (!lines.length) {
    body.innerHTML = `<div class="empty"><p>Tu carrito está vacío.</p><a class="btn" href="#/c/packs" data-close>Ver packs</a></div>`;
    return;
  }
  const total = cartTotal();
  const { giftThreshold: gt, giftAmount: ga } = S.settings;
  const gift = gt ? (total >= gt
    ? `🎁 ¡Enhorabuena! Tienes un regalo de <strong>${eur(ga)}</strong> en tu pedido.`
    : `Te faltan <strong>${eur(gt - total)}</strong> para conseguir un regalo de ${eur(ga)}.`) : '';
  body.innerHTML = `
    ${gift ? `<div class="gift">${gift}<div class="bar"><i style="width:${Math.min(100, (total / gt) * 100)}%"></i></div></div>` : ''}
    ${lines.map((l, i) => `
      <div class="line-item">
        <img src="${esc(img(l.p))}" alt="">
        <div>
          <div class="name">${esc(l.p.name)}</div>
          <div class="meta">${[l.size, l.finish].filter(Boolean).map(esc).join(' · ')}</div>
          <div class="qty"><button data-q="${i}" data-d="-1" aria-label="Menos">−</button><span>${l.qty}</span><button data-q="${i}" data-d="1" aria-label="Más">+</button></div>
        </div>
        <div style="text-align:right"><strong>${eur(l.price * l.qty)}</strong><br><button class="remove" data-rm="${i}">Quitar</button></div>
      </div>`).join('')}
    <div class="cart-foot">
      <div class="row"><span>Envío</span><span>${S.settings.shippingCost ? eur(S.settings.shippingCost) : 'Gratis'}</span></div>
      <div class="row total"><span>Total</span><span>${eur(total + (S.settings.shippingCost || 0))}</span></div>
      <a class="btn block" href="#/checkout" data-close>Finalizar pedido · pago al recibir</a>
    </div>`;
}
document.addEventListener('click', (e) => {
  const q = e.target.closest('[data-q]');
  if (q) { const l = cartLines()[+q.dataset.q]; const real = cart.find((c) => c.productId === l.productId && c.size === l.size && c.finish === l.finish); real.qty = Math.max(1, real.qty + +q.dataset.d); saveCart(); }
  const rm = e.target.closest('[data-rm]');
  if (rm) { const l = cartLines()[+rm.dataset.rm]; cart = cart.filter((c) => !(c.productId === l.productId && c.size === l.size && c.finish === l.finish)); saveCart(); }
  if (e.target.closest('[data-close]')) closeCart();
});

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2500); }

/* ---------- Componentes ---------- */
function card(p) {
  const d = discount(p);
  const fin = p.finishes?.length ? `${p.finishes.length} acabado${p.finishes.length > 1 ? 's' : ''} · ${p.finishes.join(', ')}` : '';
  return `
  <article class="card">
    <a class="card-img" href="#/p/${esc(p.slug)}">
      <img src="${esc(img(p))}" alt="${esc(p.name)}" loading="lazy">
      ${d ? `<span class="badge">-${d}% Outlet</span>` : ''}
    </a>
    <div class="card-body">
      <span class="card-type">${esc(p.type)}</span>
      <a class="card-title" href="#/p/${esc(p.slug)}">${esc(p.name)}</a>
      ${fin ? `<span class="card-finishes" title="${esc(fin)}">${esc(fin)}</span>` : ''}
      <div class="price">
        ${p.sizes?.length > 1 ? '<span class="from">desde</span>' : ''}
        <span class="now ${d ? 'sale' : ''}">${eur(p.price)}</span>
        ${d ? `<span class="was">PVP ${eur(p.comparePrice)}</span>` : ''}
      </div>
      <a class="btn" href="#/p/${esc(p.slug)}">${p.sizes?.length ? 'Elegir medida' : 'Ver producto'}</a>
    </div>
  </article>`;
}
function productRow(title, sub, list, link) {
  if (!list.length) return '';
  return `<section class="block"><div class="wrap">
    <div class="section-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${link ? `<a class="link-more" href="${link}">Ver todo →</a>` : ''}</div>
    <div class="row-scroll">${list.map(card).join('')}</div>
  </div></section>`;
}
const inCat = (id) => S.products.filter((p) => p.categoryId === id);

/* ---------- Páginas ---------- */
function home() {
  const s = S.settings;
  const cats = S.categories.map((c) => {
    const ps = inCat(c.id);
    const min = ps.length ? Math.min(...ps.map((p) => p.price)) : 0;
    const pic = c.image || (ps[0] ? img(ps[0]) : `/placeholder/${encodeURIComponent(c.name)}.svg`);
    return `<a class="cat-tile" href="#/c/${esc(c.slug)}"><img src="${esc(pic)}" alt="" loading="lazy"><div><h3>${esc(c.name)}</h3><small>${ps.length} modelo${ps.length !== 1 ? 's' : ''}${ps.length ? ` · desde ${eur(min)}` : ''}</small></div></a>`;
  }).join('');
  const best = S.products.filter((p) => p.bestseller);
  const packs = inCat('packs');
  const reviews = [
    { n: 'Laura M.', t: 'Llegó al día siguiente y lo montaron en un momento. El canapé es muy robusto.' },
    { n: 'Javier R.', t: 'Pagué al recibir, sin complicaciones. El colchón es tal cual lo describían.' },
    { n: 'Marta G.', t: 'Fuimos a la exposición y nos asesoraron genial. Repetiremos con el sofá.' }
  ];
  return `
  <section class="hero">
    ${s.heroImage ? `<div class="hero-bg" style="background-image:url('${esc(s.heroImage)}')"></div>` : ''}
    <div class="wrap">
      <span class="hero-badge">100% pago contra reembolso</span>
      <h1>${esc(s.heroTitle)}</h1>
      <p>${esc(s.heroSubtitle)}</p>
      <div class="hero-actions">
        <a class="btn light" href="${esc(s.heroCtaLink || '#/c/packs')}">${esc(s.heroCta || 'Ver productos')}</a>
        <a class="btn outline" href="${wa('Hola, quiero información')}" target="_blank" rel="noopener">Hablar por WhatsApp</a>
      </div>
    </div>
  </section>
  <div class="trust-bar">
    <div><strong>★ 5,0</strong><span>Valoración de clientes</span></div>
    <div><strong>Entrega a domicilio</strong><span>En 24/48 h en zonas de reparto</span></div>
    <div><strong>Pago al recibir</strong><span>Efectivo, Bizum o transferencia</span></div>
    <div><strong>Exposición</strong><span>${esc(s.hours || '')}</span></div>
    <div><strong>Trato directo</strong><span>${esc(s.phone || '')}</span></div>
  </div>

  <section class="block"><div class="wrap">
    <div class="section-head"><div><h2>Compra por categoría</h2><p>Todo lo que necesitas para tu casa.</p></div></div>
    <div class="cat-grid">${cats}</div>
  </div></section>

  ${productRow('Lo más vendido', 'Los packs y colchones que más eligen nuestros clientes.', best, '#/c/packs')}

  ${packs.length ? `<section class="block alt"><div class="wrap">
    <div class="section-head"><div><h2>Configura tu pack</h2><p>Elige pack, medida y acabado. Ves el precio al momento.</p></div></div>
    <div class="config" id="config"></div>
  </div></section>` : ''}

  ${productRow('Canapés abatibles', 'Fabricados en madera, con gran capacidad.', inCat('canapes'), '#/c/canapes')}
  ${productRow('Colchones', 'Encuentra tu firmeza ideal.', inCat('colchones'), '#/c/colchones')}

  <section class="block alt"><div class="wrap">
    <div class="section-head" style="justify-content:center;text-align:center"><div><h2>¿No sabes qué colchón elegir?</h2><p>Responde 3 preguntas y te recomendamos uno.</p></div></div>
    <div class="quiz" id="quiz"></div>
  </div></section>

  ${productRow('Camas, somieres y cabeceros', '', inCat('camas'), '#/c/camas')}
  ${productRow('Sofás', 'Sofás, chaise longue y sofás cama.', inCat('sofas'), '#/c/sofas')}
  ${productRow('Armarios, cómodas y mesitas', '', inCat('dormitorio'), '#/c/dormitorio')}

  <section class="block alt"><div class="wrap">
    <div class="section-head"><div><h2>Así trabajamos</h2></div></div>
    <div class="promises">${(s.promises || []).map((x, i) => `<div class="promise"><div class="ico">${['🚚', '💶', '🛡️', '🔧', '⭐', '📦'][i % 6]}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div>`).join('')}</div>
  </div></section>

  <section class="block"><div class="wrap">
    <div class="section-head"><div><h2>Lo que dicen nuestros clientes</h2></div></div>
    <div class="reviews">${reviews.map((r) => `<div class="review"><div class="stars">★★★★★</div><p>“${esc(r.t)}”</p><small>${esc(r.n)}</small></div>`).join('')}</div>
  </div></section>

  <section class="block alt"><div class="wrap two-col">
    <div class="panel">
      <h2>¿Llegamos a tu casa?</h2>
      <p class="muted">Introduce tu código postal y lo comprobamos.</p>
      <form class="zip-form" id="zipForm"><input id="zipInput" inputmode="numeric" maxlength="5" placeholder="Código postal" aria-label="Código postal"><button class="btn">Comprobar</button></form>
      <div class="zip-result" id="zipResult" aria-live="polite"></div>
      <div class="zones">${(s.deliveryZones || []).map((z) => `<span>${esc(z)}</span>`).join('')}</div>
    </div>
    <div class="panel">
      <h2>Visita nuestra exposición</h2>
      <p><strong>Dirección:</strong> ${esc(s.address)}</p>
      <p><strong>Horario:</strong> ${esc(s.hours)}</p>
      <div class="hero-actions">
        <a class="btn" href="${esc(s.mapsUrl || 'https://maps.google.com/?q=' + encodeURIComponent(s.address || ''))}" target="_blank" rel="noopener">Cómo llegar</a>
        <a class="btn outline" href="${wa('Hola, quiero visitar la exposición')}" target="_blank" rel="noopener">WhatsApp</a>
      </div>
    </div>
  </div></section>

  <section class="block" id="faq"><div class="wrap" style="max-width:820px">
    <h2>Preguntas frecuentes</h2>
    <div class="faq">${(s.faqs || []).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
  </div></section>

  <section class="block"><div class="wrap">
    <div class="cta-band"><h2>¿Tienes dudas? Te ayudamos</h2><p>Escríbenos por WhatsApp y te asesoramos sin compromiso.</p><a class="btn wa" href="${wa('Hola, tengo una consulta')}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>
  </div></section>`;
}

function mountConfigurator() {
  const el = $('#config');
  if (!el) return;
  const packs = inCat('packs');
  let st = { id: packs[0].id, size: packs[0].sizes?.[0]?.label, finish: packs[0].finishes?.[0] };
  const draw = () => {
    const p = packs.find((x) => x.id === st.id);
    const s = p.sizes?.find((x) => x.label === st.size) || p.sizes?.[0];
    const price = s ? s.price : p.price;
    el.innerHTML = `
      <img src="${esc(img(p))}" alt="${esc(p.name)}">
      <div>
        <div class="field"><label for="cfgPack">Pack</label><select id="cfgPack">${packs.map((x) => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
        ${p.sizes?.length ? `<div class="field"><span class="label">Medida</span><div class="chips">${p.sizes.map((x) => `<button class="chip ${x.label === s.label ? 'on' : ''}" data-size="${esc(x.label)}">${esc(x.label)}</button>`).join('')}</div></div>` : ''}
        ${p.finishes?.length ? `<div class="field"><span class="label">Acabado</span><div class="chips">${p.finishes.map((x) => `<button class="chip ${x === st.finish ? 'on' : ''}" data-finish="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>` : ''}
        <div class="total-line"><span>Total</span><strong>${eur(price)}</strong></div>
        <button class="btn block" id="cfgAdd">Añadir al carrito</button>
      </div>`;
    $('#cfgPack', el).onchange = (e) => { const n = packs.find((x) => x.id === e.target.value); st = { id: n.id, size: n.sizes?.[0]?.label, finish: n.finishes?.[0] }; draw(); };
    el.querySelectorAll('[data-size]').forEach((b) => (b.onclick = () => { st.size = b.dataset.size; draw(); }));
    el.querySelectorAll('[data-finish]').forEach((b) => (b.onclick = () => { st.finish = b.dataset.finish; draw(); }));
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
      el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { ans.push(b.dataset.a); draw(); }));
      return;
    }
    const ms = inCat('colchones');
    const find = (re) => ms.find((m) => re.test(m.name));
    let pick = ans[2] === 'Sí' ? find(/gel/i) : ans[1] === 'Firme' ? find(/ortop/i) : ans[1] === 'Suave' ? find(/hotel|muelle/i) : find(/visco/i);
    pick = pick || ms[0];
    el.innerHTML = pick ? `<div class="quiz-step">Tu recomendación</div><h3>${esc(pick.name)}</h3><p class="muted">${esc(pick.description)}</p><div class="hero-actions" style="justify-content:center"><a class="btn" href="#/p/${esc(pick.slug)}">Ver colchón · desde ${eur(pick.price)}</a><button class="btn outline" id="quizReset">Repetir</button></div>` : '<p>No hay colchones disponibles.</p>';
    const r = $('#quizReset', el); if (r) r.onclick = () => { ans.length = 0; draw(); };
  };
  draw();
}

function mountZip() {
  const f = $('#zipForm');
  if (!f) return;
  f.onsubmit = (e) => {
    e.preventDefault();
    const z = $('#zipInput').value.trim();
    const r = $('#zipResult');
    const prefixes = String(S.settings.deliveryZips || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (!/^\d{5}$/.test(z)) { r.className = 'zip-result no'; r.textContent = 'Introduce un código postal de 5 dígitos.'; return; }
    const ok = !prefixes.length || prefixes.some((p) => z.startsWith(p));
    r.className = 'zip-result ' + (ok ? 'ok' : 'no');
    r.textContent = ok ? '✓ ¡Sí! Entregamos en tu zona.' : 'Ahora mismo no llegamos a tu zona. Escríbenos por WhatsApp y lo vemos.';
  };
}

function listing(slug) {
  const c = S.categories.find((x) => x.slug === slug);
  if (!c) return notFound();
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="#/">Inicio</a> / ${esc(c.name)}</div>
    <div class="listing-head"><h1>${esc(c.name)}</h1><p class="muted">${esc(c.description)}</p></div>
    <div class="toolbar"><span class="muted" id="count"></span>
      <select id="sort" aria-label="Ordenar"><option value="rel">Destacados</option><option value="asc">Precio: menor a mayor</option><option value="desc">Precio: mayor a menor</option><option value="disc">Mayor descuento</option></select>
    </div>
    <div class="grid" id="list"></div>
  </div>`;
}
function mountListing(slug) {
  const c = S.categories.find((x) => x.slug === slug);
  if (!c) return;
  const draw = () => {
    const sort = $('#sort').value;
    let ps = inCat(c.id).slice();
    if (sort === 'asc') ps.sort((a, b) => a.price - b.price);
    if (sort === 'desc') ps.sort((a, b) => b.price - a.price);
    if (sort === 'disc') ps.sort((a, b) => discount(b) - discount(a));
    if (sort === 'rel') ps.sort((a, b) => (b.featured || b.bestseller) - (a.featured || a.bestseller));
    $('#count').textContent = `${ps.length} producto${ps.length !== 1 ? 's' : ''}`;
    $('#list').innerHTML = ps.length ? ps.map(card).join('') : '<div class="empty">Todavía no hay productos en esta categoría.</div>';
  };
  $('#sort').onchange = draw;
  draw();
}

function search(q) {
  const t = q.toLowerCase();
  const ps = S.products.filter((p) => (p.name + ' ' + p.type + ' ' + p.description).toLowerCase().includes(t));
  return `<div class="wrap"><div class="listing-head"><h1>Resultados para “${esc(q)}”</h1></div><div class="grid" style="margin:24px 0 64px">${ps.map(card).join('') || '<div class="empty">Sin resultados.</div>'}</div></div>`;
}

function product(slug) {
  const p = S.products.find((x) => x.slug === slug);
  if (!p) return notFound();
  const c = catById(p.categoryId);
  const related = S.products.filter((x) => x.categoryId === p.categoryId && x.id !== p.id).slice(0, 8);
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="#/">Inicio</a>${c ? ` / <a href="#/c/${esc(c.slug)}">${esc(c.name)}</a>` : ''} / ${esc(p.name)}</div>
    <div class="pdp" id="pdp"></div>
  </div>${productRow('También te puede interesar', '', related, c ? '#/c/' + c.slug : '')}`;
}
function mountProduct(slug) {
  const p = S.products.find((x) => x.slug === slug);
  if (!p) return;
  const imgs = p.images?.length ? p.images : [img(p)];
  let st = { img: 0, size: p.sizes?.[0]?.label || '', finish: p.finishes?.[0] || '', qty: 1 };
  const el = $('#pdp');
  const draw = () => {
    const s = p.sizes?.find((x) => x.label === st.size);
    const price = s ? s.price : p.price;
    const cmp = p.comparePrice && s ? Math.round(p.comparePrice * (price / p.price)) : p.comparePrice;
    const d = cmp && cmp > price ? Math.round((1 - price / cmp) * 100) : 0;
    el.innerHTML = `
      <div>
        <div class="gallery-main"><img src="${esc(imgs[st.img])}" alt="${esc(p.name)}"></div>
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((u, i) => `<button class="${i === st.img ? 'on' : ''}" data-img="${i}" aria-label="Imagen ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}
      </div>
      <div>
        <span class="card-type">${esc(p.type)}</span>
        <h1>${esc(p.name)}</h1>
        <div class="price"><span class="now ${d ? 'sale' : ''}">${eur(price)}</span>${d ? `<span class="was">PVP ${eur(cmp)}</span><span class="badge" style="position:static">-${d}%</span>` : ''}</div>
        ${p.sizes?.length ? `<div class="field"><span class="label">Medida: ${esc(st.size)}</span><div class="chips">${p.sizes.map((x) => `<button class="chip ${x.label === st.size ? 'on' : ''}" data-size="${esc(x.label)}">${esc(x.label)}</button>`).join('')}</div></div>` : ''}
        ${p.finishes?.length ? `<div class="field"><span class="label">Acabado: ${esc(st.finish)}</span><div class="chips">${p.finishes.map((x) => `<button class="chip ${x === st.finish ? 'on' : ''}" data-finish="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>` : ''}
        <div class="buy-row">
          <div class="qty"><button data-dq="-1" aria-label="Menos">−</button><span>${st.qty}</span><button data-dq="1" aria-label="Más">+</button></div>
          <button class="btn" id="addBtn" ${p.stock <= 0 ? 'disabled' : ''}>${p.stock <= 0 ? 'Agotado' : 'Añadir al carrito'}</button>
        </div>
        <a class="btn wa block" style="margin-bottom:20px" target="_blank" rel="noopener" href="${wa(`Hola, me interesa: ${p.name}${st.size ? ' ' + st.size : ''}${st.finish ? ' (' + st.finish + ')' : ''}`)}">Consultar por WhatsApp</a>
        <ul class="perks">
          <li>Pago al recibir: efectivo, Bizum o transferencia</li>
          <li>Entrega en 24/48 h en zonas de reparto</li>
          <li>3 años de garantía</li>
          <li>Montaje opcional</li>
        </ul>
        ${p.description ? `<h3>Descripción</h3><p class="desc">${esc(p.description)}</p>` : ''}
      </div>`;
    el.querySelectorAll('[data-img]').forEach((b) => (b.onclick = () => { st.img = +b.dataset.img; draw(); }));
    el.querySelectorAll('[data-size]').forEach((b) => (b.onclick = () => { st.size = b.dataset.size; draw(); }));
    el.querySelectorAll('[data-finish]').forEach((b) => (b.onclick = () => { st.finish = b.dataset.finish; draw(); }));
    el.querySelectorAll('[data-dq]').forEach((b) => (b.onclick = () => { st.qty = Math.max(1, st.qty + +b.dataset.dq); draw(); }));
    $('#addBtn', el).onclick = () => addToCart(p.id, st.size, st.finish, st.qty);
  };
  draw();
}

function checkout() {
  const lines = cartLines();
  if (!lines.length) return `<div class="wrap empty"><h2>Tu carrito está vacío</h2><a class="btn" href="#/">Seguir comprando</a></div>`;
  const ship = S.settings.shippingCost || 0;
  return `<div class="wrap checkout">
    <form id="coForm" class="panel" novalidate>
      <h2>Datos de entrega</h2>
      <div class="form-grid">
        <div class="field full"><label for="f_name">Nombre y apellidos *</label><input id="f_name" name="name" required autocomplete="name"></div>
        <div class="field"><label for="f_phone">Teléfono *</label><input id="f_phone" name="phone" required type="tel" autocomplete="tel"></div>
        <div class="field"><label for="f_email">Email</label><input id="f_email" name="email" type="email" autocomplete="email"></div>
        <div class="field full"><label for="f_address">Dirección *</label><input id="f_address" name="address" required autocomplete="street-address"></div>
        <div class="field"><label for="f_city">Población</label><input id="f_city" name="city" autocomplete="address-level2"></div>
        <div class="field"><label for="f_zip">Código postal</label><input id="f_zip" name="zip" inputmode="numeric" maxlength="5" autocomplete="postal-code"></div>
      </div>
      <h3 style="margin-top:8px">Forma de pago</h3>
      <label class="radio-card"><input type="radio" name="payment" value="contrareembolso" checked><span><strong>Pago al recibir</strong><small>Pagas en efectivo cuando llega tu pedido.</small></span></label>
      <label class="radio-card"><input type="radio" name="payment" value="bizum"><span><strong>Bizum</strong><small>Te enviamos los datos al confirmar el pedido.</small></span></label>
      <label class="radio-card"><input type="radio" name="payment" value="transferencia"><span><strong>Transferencia</strong><small>Te enviamos el número de cuenta al confirmar.</small></span></label>
      <label class="radio-card"><input type="checkbox" name="assembly"><span><strong>Quiero montaje</strong><small>Te confirmamos el precio del montaje por teléfono.</small></span></label>
      <div class="field"><label for="f_notes">Notas para la entrega</label><textarea id="f_notes" name="notes" rows="3" placeholder="Piso, horario preferido…"></textarea></div>
      <div class="error" id="coError" role="alert"></div>
      <button class="btn block" id="coBtn">Confirmar pedido · ${eur(cartTotal() + ship)}</button>
    </form>
    <aside class="panel summary">
      <h2>Resumen</h2>
      ${lines.map((l) => `<div class="line-item" style="grid-template-columns:56px 1fr auto"><img src="${esc(img(l.p))}" alt="" style="width:56px;height:56px"><div><div class="name">${esc(l.p.name)}</div><div class="meta">${[l.size, l.finish].filter(Boolean).map(esc).join(' · ')} · x${l.qty}</div></div><strong>${eur(l.price * l.qty)}</strong></div>`).join('')}
      <div class="cart-foot"><div class="row" style="margin-top:12px"><span>Envío</span><span>${ship ? eur(ship) : 'Gratis'}</span></div><div class="row total"><span>Total</span><span>${eur(cartTotal() + ship)}</span></div></div>
    </aside>
  </div>`;
}
function mountCheckout() {
  const f = $('#coForm');
  if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const err = $('#coError');
    if (!d.name?.trim() || !d.phone?.trim() || !d.address?.trim()) { err.textContent = 'Rellena nombre, teléfono y dirección.'; return; }
    const btn = $('#coBtn'); btn.disabled = true; err.textContent = '';
    try {
      const r = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer: { name: d.name, phone: d.phone, email: d.email, address: d.address, city: d.city, zip: d.zip },
          payment: d.payment, assembly: !!d.assembly, notes: d.notes,
          items: cart.map((l) => ({ productId: l.productId, size: l.size, finish: l.finish, qty: l.qty }))
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'No se pudo crear el pedido');
      cart = []; saveCart();
      location.hash = `#/ok/${j.id}`;
    } catch (ex) { err.textContent = ex.message; btn.disabled = false; }
  };
}
const success = (id) => `<div class="success"><div class="tick">✓</div><h1>¡Pedido recibido!</h1><p>Tu número de pedido es <strong>${esc(id)}</strong>. Te llamaremos en breve para confirmar la entrega.</p><div class="hero-actions" style="justify-content:center"><a class="btn" href="#/">Volver a la tienda</a><a class="btn wa" target="_blank" rel="noopener" href="${wa('Hola, acabo de hacer el pedido ' + id)}">Avisar por WhatsApp</a></div></div>`;
const notFound = () => `<div class="wrap empty"><h2>Página no encontrada</h2><a class="btn" href="#/">Ir al inicio</a></div>`;

const pages = {
  envios: ['Envíos y entregas', (s) => `Realizamos entregas en: ${(s.deliveryZones || []).join(', ')}. El plazo habitual es de 24 a 48 horas laborables en zonas de reparto. Te llamamos antes para acordar la franja horaria.`],
  devoluciones: ['Devoluciones y garantía', () => 'Todos nuestros productos tienen 3 años de garantía. Dispones de 14 días naturales desde la entrega para ejercer tu derecho de desistimiento, siempre que el producto esté en perfecto estado y con su embalaje.'],
  contacto: ['Contacto', (s) => `Teléfono y WhatsApp: ${s.phone}\nEmail: ${s.email}\nDirección: ${s.address}\nHorario: ${s.hours}`],
  terminos: ['Términos y condiciones', (s) => `Las presentes condiciones regulan la compra de productos en ${s.storeName}. Edita este texto con las condiciones legales de tu negocio.`],
  privacidad: ['Política de privacidad', (s) => `${s.storeName} trata tus datos únicamente para gestionar tus pedidos y consultas. Edita este texto con tu política de privacidad.`],
  'aviso-legal': ['Aviso legal', (s) => `Titular: ${s.storeName}. Dirección: ${s.address}. Email: ${s.email}. Edita este texto con los datos fiscales de tu empresa.`]
};
const infoPage = (k) => { const pg = pages[k]; return pg ? `<div class="wrap page"><h1>${esc(pg[0])}</h1><p class="desc">${esc(pg[1](S.settings))}</p></div>` : notFound(); };

/* ---------- Layout ---------- */
function chrome() {
  const s = S.settings;
  document.title = `${s.storeName} · ${s.tagline || 'Muebles y descanso'}`;
  $('#logo').textContent = s.storeName;
  $('#announcement').innerHTML = s.announcement ? `<a href="${esc(s.announcementLink || '#/')}">${esc(s.announcement)}</a>` : '';
  const items = (s.trustStrip || []).map((t) => `<span>${esc(t)}</span>`).join('');
  $('#trustStrip').innerHTML = items + items;
  $('#supportLink').href = wa();
  $('#waFloat').href = wa('Hola, tengo una consulta');
  $('#navInner').innerHTML = S.categories.map((c) => `<a href="#/c/${esc(c.slug)}" data-slug="${esc(c.slug)}" class="${c.slug === 'ofertas' ? 'sale' : ''}">${esc(c.name)}</a>`).join('');
  $('#footer').innerHTML = `<div class="wrap">
    <div class="footer-grid">
      <div><a class="logo" href="#/">${esc(s.storeName)}</a><p>${esc(s.footerText || '')}</p><div class="pay-icons"><span>Contra reembolso</span><span>Bizum</span><span>Transferencia</span></div></div>
      <div><h4>Tienda</h4><ul>${S.categories.map((c) => `<li><a href="#/c/${esc(c.slug)}">${esc(c.name)}</a></li>`).join('')}</ul></div>
      <div><h4>Ayuda</h4><ul><li><a href="#/info/contacto">Contacto</a></li><li><a href="#/" data-faq>Preguntas frecuentes</a></li><li><a href="#/info/envios">Envíos</a></li><li><a href="#/info/devoluciones">Devoluciones y garantía</a></li><li><a href="#/info/terminos">Términos</a></li><li><a href="#/info/privacidad">Privacidad</a></li><li><a href="#/info/aviso-legal">Aviso legal</a></li></ul></div>
      <div><h4>Contacto</h4><ul><li>${esc(s.address)}</li><li>${esc(s.hours)}</li><li><a href="tel:${esc((s.phone || '').replace(/\s/g, ''))}">${esc(s.phone)}</a></li><li><a href="${wa()}" target="_blank" rel="noopener">WhatsApp</a></li><li><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></li></ul></div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} ${esc(s.storeName)}. Todos los derechos reservados.</span><span><a href="#/info/privacidad">Privacidad</a> · <a href="#/info/aviso-legal">Aviso legal</a></span></div>
  </div>`;
}

function route() {
  const parts = (location.hash.replace(/^#\/?/, '') || '').split('/').map(decodeURIComponent);
  const main = $('#main');
  const [r, a] = parts;
  $('#nav').classList.remove('open');
  closeCart();
  document.querySelectorAll('#navInner a').forEach((x) => x.classList.toggle('active', r === 'c' && x.dataset.slug === a));
  if (!r) { main.innerHTML = home(); mountConfigurator(); mountQuiz(); mountZip(); }
  else if (r === 'c') { main.innerHTML = listing(a); mountListing(a); }
  else if (r === 'p') { main.innerHTML = product(a); mountProduct(a); }
  else if (r === 'buscar') main.innerHTML = search(a || '');
  else if (r === 'checkout') { main.innerHTML = checkout(); mountCheckout(); }
  else if (r === 'ok') main.innerHTML = success(a);
  else if (r === 'info') main.innerHTML = infoPage(a);
  else main.innerHTML = notFound();
  window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-faq]')) { e.preventDefault(); if (location.hash.replace(/^#\/?/, '')) { location.hash = '#/'; setTimeout(() => $('#faq')?.scrollIntoView(), 50); } else $('#faq')?.scrollIntoView(); }
});
$('#cartBtn').onclick = openCart;
$('#cartClose').onclick = closeCart;
$('#overlay').onclick = closeCart;
$('#menuBtn').onclick = () => $('#nav').classList.toggle('open');
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeCart());
window.addEventListener('hashchange', route);

fetch('/api/store').then((r) => r.json()).then((d) => {
  S = d;
  chrome();
  renderCart();
  route();
}).catch(() => { $('#main').innerHTML = '<div class="wrap empty">No se pudo cargar la tienda. Inténtalo de nuevo.</div>'; });
