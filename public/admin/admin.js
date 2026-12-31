/* Moblervia · panel de administración */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n || 0);
const fdate = (d) => new Date(d).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
const STATUSES = ['nuevo', 'confirmado', 'en reparto', 'entregado', 'cancelado'];
const PAY = { contrareembolso: 'Pago al recibir (efectivo o tarjeta)', bizum: 'Bizum', transferencia: 'Transferencia', stripe: 'Tarjeta online (Stripe)' };
const payLabel = (o) => (PAY[o.payment] || o.payment) + (o.payment === 'stripe' ? (o.paymentStatus === 'pagado' ? ' · ✅ PAGADO' : ' · ⏳ sin pagar') : '');

let D = { products: [], categories: [], orders: [], settings: {} };

async function api(url, opts = {}) {
  const r = await fetch(url, { headers: opts.body && !(opts.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}, ...opts });
  if (r.status === 401) { showLogin(); throw new Error('Sesión caducada'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Error');
  return j;
}
function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (err ? ' err' : ''); clearTimeout(t._h); t._h = setTimeout(() => (t.className = 'toast'), 2600); }
const catName = (id) => D.categories.find((c) => c.id === id)?.name || '—';
const pimg = (p) => p.images?.[0] || '/placeholder/mini.svg';

/* ---------- Login ---------- */
function showLogin() { $('#app').hidden = true; $('#login').hidden = false; }
$('#loginForm').onsubmit = async (e) => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  try {
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    boot();
  } catch (ex) { $('#loginError').textContent = ex.message; }
};
$('#logout').onclick = async () => { await fetch('/api/admin/logout', { method: 'POST' }); showLogin(); };
$('#menu').onclick = () => $('#sidebar').classList.toggle('open');

async function reload() {
  D = await api('/api/admin/data');
  $('#newOrders').textContent = D.orders.filter((o) => o.status === 'nuevo').length || '';
  $('#storageWarn').hidden = D._storage?.persistent !== false;
  $('#pendingReviews').textContent = (D.reviews || []).filter((r) => r.status === 'pendiente').length || '';
}
async function boot() {
  try { await reload(); } catch { return; }
  $('#login').hidden = true; $('#app').hidden = false;
  route();
}

/* ---------- Modal ---------- */
function openModal(html) { $('#modalBody').innerHTML = html; const m = $('#modal'); if (!m.open) m.showModal(); }
function closeModal() { $('#modal').close(); }
$('#modal').addEventListener('click', (e) => { if (e.target.closest('[data-dismiss]') || e.target === $('#modal')) closeModal(); });

/* ---------- Vistas ---------- */
const views = {
  dashboard: { title: 'Resumen', render: dashboard },
  orders: { title: 'Pedidos', render: orders },
  products: { title: 'Productos', render: products },
  categories: { title: 'Categorías', render: categories },
  reviews: { title: 'Opiniones', render: reviews },
  coupons: { title: 'Cupones de descuento', render: coupons },
  subscribers: { title: 'Suscriptores', render: subscribers },
  pages: { title: 'Páginas y blog', render: pages },
  settings: { title: 'Ajustes de la tienda', render: settings },
  redirects: { title: 'Redirecciones 301', render: redirects },
  backup: { title: 'Copia de seguridad', render: backup }
};
function route() {
  const v = views[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  $$('.sidebar nav a').forEach((a) => a.classList.toggle('on', a.dataset.view === v));
  $('#sidebar').classList.remove('open');
  $('#viewTitle').textContent = views[v].title;
  $('#viewActions').innerHTML = '';
  views[v].render($('#view'));
}
window.addEventListener('hashchange', route);

function dashboard(el) {
  const valid = D.orders.filter((o) => o.status !== 'cancelado');
  const month = new Date().toISOString().slice(0, 7);
  const monthOrders = valid.filter((o) => o.createdAt.startsWith(month));
  const sold = {};
  valid.forEach((o) => o.items.forEach((i) => (sold[i.name] = (sold[i.name] || 0) + i.qty)));
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
  el.innerHTML = `
    <div class="stats">
      <div class="stat"><span>Pedidos nuevos</span><strong>${D.orders.filter((o) => o.status === 'nuevo').length}</strong></div>
      <div class="stat"><span>Ventas este mes</span><strong>${eur(monthOrders.reduce((a, o) => a + o.total, 0))}</strong></div>
      <div class="stat"><span>Pedidos este mes</span><strong>${monthOrders.length}</strong></div>
      <div class="stat"><span>Ventas totales</span><strong>${eur(valid.reduce((a, o) => a + o.total, 0))}</strong></div>
      <div class="stat"><span>Productos activos</span><strong>${D.products.filter((p) => p.active !== false).length} / ${D.products.length}</strong></div>
      <div class="stat"><span>Sin stock</span><strong>${D.products.filter((p) => p.stock <= 0).length}</strong></div>
      <div class="stat"><span>Opiniones pendientes</span><strong><a href="#reviews">${(D.reviews || []).filter((r) => r.status === 'pendiente').length}</a></strong></div>
      <div class="stat"><span>Suscriptores</span><strong><a href="#subscribers">${(D.subscribers || []).length}</a></strong></div>
    </div>
    <div class="grid2">
      <div class="card"><h2>Últimos pedidos</h2>${D.orders.length ? `<table><tbody>${D.orders.slice(0, 6).map((o) => `<tr data-order="${o.id}" style="cursor:pointer"><td><strong>${o.id}</strong><br><small class="muted">${fdate(o.createdAt)}</small></td><td>${esc(o.customer.name)}</td><td>${eur(o.total)}</td><td><span class="tag ${o.status.replace(' ', '-')}">${o.status}</span></td></tr>`).join('')}</tbody></table>` : '<p class="empty">Aún no hay pedidos.</p>'}</div>
      <div class="card"><h2>Más vendidos</h2>${top.length ? `<table><tbody>${top.map(([n, q]) => `<tr><td>${esc(n)}</td><td style="text-align:right"><strong>${q}</strong> uds.</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Sin datos todavía.</p>'}</div>
    </div>`;
  $$('[data-order]', el).forEach((r) => (r.onclick = () => orderModal(r.dataset.order)));
}

/* ---------- Pedidos ---------- */
function orders(el) {
  el.innerHTML = `
    <div class="filters">
      <input id="oq" placeholder="Buscar por nº, nombre o teléfono">
      <select id="os"><option value="">Todos los estados</option>${STATUSES.map((s) => `<option>${s}</option>`).join('')}</select>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Teléfono</th><th>Total</th><th>Pago</th><th>Estado</th><th></th></tr></thead><tbody id="otb"></tbody></table></div>`;
  const draw = () => {
    const q = $('#oq').value.toLowerCase(), s = $('#os').value;
    const list = D.orders.filter((o) => (!s || o.status === s) && (!q || `${o.id} ${o.customer.name} ${o.customer.phone}`.toLowerCase().includes(q)));
    $('#otb').innerHTML = list.length ? list.map((o) => `<tr>
      <td><strong>${o.id}</strong></td><td>${fdate(o.createdAt)}</td><td>${esc(o.customer.name)}</td><td>${esc(o.customer.phone)}</td>
      <td><strong>${eur(o.total)}</strong></td><td>${payLabel(o)}</td>
      <td><span class="tag ${o.status.replace(' ', '-')}">${o.status}</span></td>
      <td class="actions"><button class="btn sm" data-open="${o.id}">Ver</button></td></tr>`).join('') : '<tr><td colspan="8" class="empty">No hay pedidos.</td></tr>';
    $$('[data-open]').forEach((b) => (b.onclick = () => orderModal(b.dataset.open)));
  };
  $('#oq').oninput = draw; $('#os').onchange = draw;
  draw();
}
function orderModal(id) {
  const o = D.orders.find((x) => x.id === id);
  if (!o) return;
  const phone = (o.customer.phone || '').replace(/\D/g, '');
  const waPhone = phone.length === 9 ? '34' + phone : phone;
  openModal(`
    <div class="modal-head"><h2>Pedido ${o.id}</h2><button class="btn ghost" data-dismiss>✕</button></div>
    <div class="modal-body stack">
      <div class="grid2">
        <div><h3>Cliente</h3><dl class="kv">
          <dt>Nombre</dt><dd>${esc(o.customer.name)}</dd>
          <dt>Teléfono</dt><dd><a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a> · <a href="https://wa.me/${waPhone}" target="_blank" rel="noopener">WhatsApp</a></dd>
          <dt>Email</dt><dd>${esc(o.customer.email) || '—'}</dd>
          <dt>Dirección</dt><dd>${esc(o.customer.address)}<br>${esc(o.customer.zip)} ${esc(o.customer.city)}${o.customer.province ? ` (${esc(o.customer.province)})` : ''}</dd>
        </dl></div>
        <div><h3>Pedido</h3><dl class="kv">
          <dt>Fecha</dt><dd>${fdate(o.createdAt)}</dd>
          <dt>Pago</dt><dd>${payLabel(o)}${o.payment === 'stripe' && o.paymentStatus !== 'pagado' ? '<br><small class="muted">El cliente abrió el pago con tarjeta pero no lo ha completado. No lo envíes hasta que salga como PAGADO, o llámale.</small>' : ''}${o.payment === 'bizum' ? ` · <a href="https://wa.me/${waPhone}?text=${encodeURIComponent(`Hola ${o.customer.name}, gracias por tu pedido ${o.id} en ${D.settings.storeName}. Puedes hacer el Bizum de ${eur(o.total)}${D.settings.bizumPhone || D.settings.phone ? ` al número ${D.settings.bizumPhone || D.settings.phone}` : ''} indicando ${o.id} como concepto.`)}" target="_blank" rel="noopener">Enviar datos de Bizum</a>` : ''}</dd>
          <dt>Envío</dt><dd>${esc(o.shippingMethod || '—')}${o.eta ? ` · ${esc(o.eta)}` : ''}</dd>
          ${o.assembly ? '<dt>Montaje</dt><dd>Sí</dd>' : ''}
          <dt>Notas</dt><dd>${esc(o.notes) || '—'}</dd>
        </dl></div>
      </div>
      <table class="order-items"><thead><tr><th>Producto</th><th>Medida</th><th>Acabado</th><th>Uds.</th><th>Precio</th></tr></thead>
        <tbody>${o.items.map((i) => `<tr><td>${esc(i.name)}${(i.extras || []).length ? `<br><small class="muted">+ ${i.extras.map((e) => `${esc(e.name)} (${eur(e.price)})`).join(', ')}</small>` : ''}</td><td>${esc(i.size) || '—'}</td><td>${esc(i.finish) || '—'}</td><td>${i.qty}</td><td>${eur(i.price * i.qty)}</td></tr>`).join('')}
        ${o.discount ? `<tr><td colspan="4" style="text-align:right">Descuento (${esc(o.coupon)})</td><td>−${eur(o.discount)}</td></tr>` : ''}
        <tr><td colspan="4" style="text-align:right">Envío</td><td>${eur(o.shipping)}</td></tr>
        ${o.paymentFee ? `<tr><td colspan="4" style="text-align:right">Recargo contra reembolso</td><td>${eur(o.paymentFee)}</td></tr>` : ''}
        <tr><td colspan="4" style="text-align:right"><strong>Total</strong></td><td><strong>${eur(o.total)}</strong></td></tr></tbody></table>
      <div class="grid2">
        <label>Estado<select id="mStatus">${STATUSES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label class="full">Notas internas<textarea id="mNotes" rows="3">${esc(o.adminNotes)}</textarea></label>
      </div>
      <p class="muted small" style="margin:0">Al guardar un cambio de estado se avisa al cliente por email/SMS (según tus ajustes).</p>
      <div><h3>Avisos enviados</h3>${(o.notifications || []).length ? `<ul class="nlog">${o.notifications.slice().reverse().map((n) => `<li><span class="tag ${n.ok ? 'on' : 'nuevo'}">${n.ok ? 'Enviado' : 'Error'}</span> ${esc(n.channel)} · ${esc(n.event)} · ${esc(n.to)} <small class="muted">${fdate(n.at)}</small>${n.error ? `<br><small class="muted">${esc(n.error)}</small>` : ''}</li>`).join('')}</ul>` : '<p class="muted small">Todavía no se ha enviado ningún aviso de este pedido.</p>'}
        <button type="button" class="btn sm" id="mResend">Reenviar aviso del estado actual</button></div>
    </div>
    <div class="modal-foot"><button class="btn danger" id="mDel">Eliminar</button><span style="flex:1"></span><button class="btn" data-dismiss>Cerrar</button><button class="btn primary" id="mSave">Guardar</button></div>`);
  $('#mSave').onclick = async () => {
    try { await api('/api/admin/orders/' + o.id, { method: 'PUT', body: JSON.stringify({ status: $('#mStatus').value, adminNotes: $('#mNotes').value }) }); await reload(); closeModal(); route(); toast('Pedido actualizado'); }
    catch (ex) { toast(ex.message, true); }
  };
  $('#mResend').onclick = async () => {
    try { await api('/api/admin/orders/' + o.id + '/notify', { method: 'POST', body: JSON.stringify({}) }); await reload(); orderModal(o.id); toast('Aviso enviado'); }
    catch (ex) { toast(ex.message, true); }
  };
  $('#mDel').onclick = async () => {
    if (!confirm(`¿Eliminar el pedido ${o.id}? No se puede deshacer.`)) return;
    await api('/api/admin/orders/' + o.id, { method: 'DELETE' }); await reload(); closeModal(); route(); toast('Pedido eliminado');
  };
}

/* ---------- Productos ---------- */
function products(el) {
  $('#viewActions').innerHTML = '<button class="btn primary" id="newP">+ Nuevo producto</button>';
  $('#newP').onclick = () => productModal();
  el.innerHTML = `
    <div class="filters">
      <input id="pq" placeholder="Buscar producto">
      <select id="pc"><option value="">Todas las categorías</option>${D.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      <select id="pa"><option value="">Todos</option><option value="on">Visibles</option><option value="off">Ocultos</option></select>
    </div>
    <div class="table-wrap"><table><thead><tr><th></th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Estado</th><th></th></tr></thead><tbody id="ptb"></tbody></table></div>`;
  const draw = () => {
    const q = $('#pq').value.toLowerCase(), c = $('#pc').value, a = $('#pa').value;
    const list = D.products.filter((p) => (!c || p.categoryId === c) && (!q || `${p.name} ${p.type}`.toLowerCase().includes(q)) &&
      (!a || (a === 'on') === (p.active !== false)));
    $('#ptb').innerHTML = list.length ? list.map((p) => `<tr>
      <td><img class="thumb" src="${esc(pimg(p))}" alt=""></td>
      <td><strong>${esc(p.name)}</strong><br><small class="muted">${esc(p.type)}${p.bestseller ? ' · ⭐ Más vendido' : ''}${p.featured ? ' · Destacado' : ''}${p.images?.length ? '' : ' · <span class="tag off">Sin foto</span>'}</small></td>
      <td>${esc(catName(p.categoryId))}</td>
      <td>${p.sizes?.length > 1 ? '<small class="muted">desde</small> ' : ''}${eur(p.price)}${p.comparePrice ? `<br><small class="muted"><s>${eur(p.comparePrice)}</s></small>` : ''}</td>
      <td>${p.stock <= 0 ? '<span class="tag nuevo">Agotado</span>' : p.stock}</td>
      <td><span class="tag ${p.active !== false ? 'on' : 'off'}">${p.active !== false ? 'Visible' : 'Oculto'}</span></td>
      <td class="actions"><button class="btn sm" data-edit="${p.id}">Editar</button> <button class="btn sm" data-dup="${p.id}" title="Duplicar">⧉</button> <button class="btn sm danger" data-del="${p.id}" title="Eliminar">🗑</button></td></tr>`).join('')
      : '<tr><td colspan="7" class="empty">No hay productos.</td></tr>';
    $$('[data-edit]').forEach((b) => (b.onclick = () => productModal(D.products.find((p) => p.id === b.dataset.edit))));
    $$('[data-dup]').forEach((b) => (b.onclick = () => { const p = D.products.find((x) => x.id === b.dataset.dup); productModal({ ...structuredClone(p), id: undefined, slug: '', name: p.name + ' (copia)' }); }));
    $$('[data-del]').forEach((b) => (b.onclick = async () => {
      const p = D.products.find((x) => x.id === b.dataset.del);
      const cat = D.categories.find((c) => c.id === p.categoryId);
      const to = prompt(`¿Eliminar "${p.name}"?\n\nSu dirección /p/${p.slug} redirigirá (301) a esta página, para no perder visitas ni posicionamiento en Google. Cámbiala si quieres, o déjala vacía para que dé "no encontrada".`, cat ? '/c/' + cat.slug : '/');
      if (to === null) return;
      await api('/api/admin/products/' + p.id + '?redirect=' + encodeURIComponent(to.trim() || 'none'), { method: 'DELETE' }); await reload(); draw(); toast(to.trim() ? `Producto eliminado · /p/${p.slug} → ${to.trim()}` : 'Producto eliminado');
    }));
  };
  $('#pq').oninput = draw; $('#pc').onchange = draw; $('#pa').onchange = draw;
  draw();
}

// Reduce las fotos a 1600 px como máximo antes de subirlas (más rápido y dentro del límite de Vercel)
function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return Promise.resolve(file);
  return new Promise((resolve) => {
    const im = new Image();
    const url = URL.createObjectURL(file);
    im.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, 1600 / Math.max(im.width, im.height));
      if (k === 1 && file.size < 1.5e6) return resolve(file);
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      const ctx = c.getContext('2d');
      if (file.type !== 'image/png') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(im, 0, 0, c.width, c.height);
      const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      c.toBlob((b) => resolve(b ? new File([b], file.name.replace(/\.\w+$/, '') + (type === 'image/png' ? '.png' : '.jpg'), { type }) : file), type, 0.85);
    };
    im.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    im.src = url;
  });
}
async function uploadFiles(files) {
  const urls = [];
  for (const f of [...files]) {
    const fd = new FormData();
    fd.append('files', await shrink(f));
    urls.push(...(await api('/api/admin/upload', { method: 'POST', body: fd })).urls);
  }
  return urls;
}

function productModal(p = {}) {
  const st = {
    images: [...(p.images || [])],
    finishes: [...(p.finishes || [])],
    sizes: (p.sizes || []).map((s) => ({ ...s })),
    extras: (p.extras || []).map((e) => ({ ...e })),
    specs: (p.specs || []).map((e) => ({ ...e })),
    related: new Set(p.related || []),
    finishImages: { ...(p.finishImages || {}) }
  };
  openModal(`
    <form id="pf">
      <div class="modal-head"><h2>${p.id ? 'Editar producto' : 'Nuevo producto'}</h2><button type="button" class="btn ghost" data-dismiss>✕</button></div>
      <div class="modal-body">
        <fieldset><legend>Información</legend><div class="grid2">
          <label class="full">Nombre *<input name="name" required value="${esc(p.name)}"></label>
          <label>Tipo (etiqueta)<input name="type" value="${esc(p.type)}" placeholder="Canapé abatible, Colchón, Sofá…"></label>
          <label>Categoría<select name="categoryId">${D.categories.map((c) => `<option value="${c.id}" ${c.id === p.categoryId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
          <label class="full">Descripción<textarea name="description" rows="5">${esc(p.description)}</textarea></label>
          <label>URL (slug)<input name="slug" value="${esc(p.slug)}" placeholder="se genera automáticamente"></label>
          <label>Stock<input name="stock" type="number" min="0" value="${p.stock ?? 20}"></label>
        </div></fieldset>

        <fieldset><legend>Imágenes</legend>
          <div class="images" id="imgs"></div>
          <div style="display:flex;gap:8px;margin-top:10px"><input id="imgUrl" placeholder="…o pega la URL de una imagen"><button type="button" class="btn" id="imgUrlAdd">Añadir</button></div>
          <input type="file" id="imgFile" accept="image/*" multiple hidden>
        </fieldset>

        <fieldset><legend>Precio</legend>
          <div class="grid2">
            <label>Precio (si no hay medidas)<input name="price" type="number" step="0.01" min="0" value="${p.sizes?.length ? '' : (p.price ?? '')}"></label>
            <label>PVP anterior / tachado (opcional)<input name="comparePrice" type="number" step="0.01" min="0" value="${p.comparePrice ?? ''}"></label>
          </div>
          <p class="muted" style="margin:12px 0 6px">Medidas: si añades medidas, cada una tiene su precio y el producto muestra «desde» el más bajo.</p>
          <div class="rows" id="sizes"></div>
          <button type="button" class="btn sm" id="addSize" style="margin-top:8px">+ Añadir medida</button>
        </fieldset>

        <fieldset><legend>Acabados / colores</legend>
          <div class="chips" id="fins"></div>
          <div style="display:flex;gap:8px"><input id="finIn" placeholder="Ej. Roble natural"><button type="button" class="btn" id="finAdd">Añadir</button></div>
          <div id="finImgs" class="fin-imgs"></div>
        </fieldset>

        <fieldset><legend>Extras opcionales (montaje, retirada, tapa partida…)</legend>
          <p class="muted" style="margin:0 0 8px">El cliente los marca en la ficha y se suman al precio.</p>
          <div class="rows" id="extras"></div>
          <button type="button" class="btn sm" id="addExtra" style="margin-top:8px">+ Añadir extra</button>
        </fieldset>

        <fieldset><legend>Características (se usan también como filtros)</legend>
          <div class="rows" id="specs"></div>
          <button type="button" class="btn sm" id="addSpec" style="margin-top:8px">+ Añadir característica</button>
        </fieldset>

        <fieldset><legend>«Completa tu compra» (productos recomendados)</legend>
          <input id="relQ" placeholder="Buscar producto para recomendar">
          <div class="rel-list" id="rel"></div>
        </fieldset>

<fieldset><legend>Google (SEO)</legend><div class="grid2">
          <label class="full">Título en Google <small class="muted">(vacío = automático · ideal hasta 60 caracteres)</small><input name="seoTitle" maxlength="120" value="${esc(p.seoTitle)}" data-count="60"></label>
          <label class="full">Descripción en Google <small class="muted">(vacío = automática · ideal 120-158 caracteres)</small><textarea name="seoDescription" rows="2" maxlength="300" data-count="158">${esc(p.seoDescription)}</textarea></label>
        </div></fieldset>
        <fieldset><legend>Visibilidad</legend><div class="grid3">
          <label class="check"><input type="checkbox" name="active" ${p.active !== false ? 'checked' : ''}> Visible en la tienda</label>
          <label class="check"><input type="checkbox" name="bestseller" ${p.bestseller ? 'checked' : ''}> Lo más vendido</label>
          <label class="check"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> Destacado</label>
        </div></fieldset>
        <div class="error" id="pfErr"></div>
      </div>
      <div class="modal-foot"><button type="button" class="btn" data-dismiss>Cancelar</button><button class="btn primary">Guardar</button></div>
    </form>`);

  const drawImgs = () => {
    $('#imgs').innerHTML = st.images.map((u, i) => `<div class="img-item">${i === 0 ? '<span class="first">Principal</span>' : ''}<img src="${esc(u)}" alt=""><div class="ctl"><button type="button" data-l="${i}" title="Mover">◀</button><button type="button" data-x="${i}" title="Quitar">✕</button><button type="button" data-r="${i}" title="Mover">▶</button></div></div>`).join('') +
      '<label class="upload-box" for="imgFile">＋<br>Subir fotos</label>';
    $$('[data-x]', $('#imgs')).forEach((b) => (b.onclick = () => { st.images.splice(+b.dataset.x, 1); drawImgs(); }));
    $$('[data-l]', $('#imgs')).forEach((b) => (b.onclick = () => { const i = +b.dataset.l; if (i > 0) [st.images[i - 1], st.images[i]] = [st.images[i], st.images[i - 1]]; drawImgs(); }));
    $$('[data-r]', $('#imgs')).forEach((b) => (b.onclick = () => { const i = +b.dataset.r; if (i < st.images.length - 1) [st.images[i + 1], st.images[i]] = [st.images[i], st.images[i + 1]]; drawImgs(); }));
    if ($('#finImgs')) drawFinImgs();
  };
  // Elegir qué foto se muestra al seleccionar cada acabado/color
  const drawFinImgs = () => {
    const box = $('#finImgs');
    if (!st.finishes.length || !st.images.length) { box.innerHTML = st.finishes.length ? '<p class="muted small">Sube fotos para poder asignar una a cada acabado.</p>' : ''; return; }
    box.innerHTML = '<p class="muted small" style="margin:12px 0 4px">Foto que se muestra al elegir cada acabado (opcional):</p>' + st.finishes.map((f) => `<div class="fin-row"><strong>${esc(f)}</strong>
      <button type="button" class="none ${st.finishImages[f] ? '' : 'on'}" data-fi="${esc(f)}" data-u="">Ninguna</button>
      ${st.images.map((u) => `<button type="button" class="${st.finishImages[f] === u ? 'on' : ''}" data-fi="${esc(f)}" data-u="${esc(u)}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>`).join('');
    $$('[data-fi]', box).forEach((b) => (b.onclick = () => { if (b.dataset.u) st.finishImages[b.dataset.fi] = b.dataset.u; else delete st.finishImages[b.dataset.fi]; drawFinImgs(); }));
  };
  const drawSizes = () => {
    $('#sizes').innerHTML = st.sizes.map((s, i) => `<div class="row-item"><input data-sl="${i}" value="${esc(s.label)}" placeholder="Ej. 135x190"><input data-sp="${i}" type="number" step="0.01" min="0" value="${s.price}" placeholder="Precio €"><button type="button" class="btn sm danger" data-sx="${i}">✕</button></div>`).join('');
    $$('[data-sl]').forEach((i) => (i.oninput = () => (st.sizes[+i.dataset.sl].label = i.value)));
    $$('[data-sp]').forEach((i) => (i.oninput = () => (st.sizes[+i.dataset.sp].price = i.value)));
    $$('[data-sx]').forEach((b) => (b.onclick = () => { st.sizes.splice(+b.dataset.sx, 1); drawSizes(); }));
  };
  const drawFins = () => {
    $('#fins').innerHTML = st.finishes.map((f, i) => `<span class="chip">${esc(f)}<button type="button" data-fx="${i}" aria-label="Quitar">✕</button></span>`).join('') || '<span class="muted">Sin acabados</span>';
    $$('[data-fx]').forEach((b) => (b.onclick = () => { st.finishes.splice(+b.dataset.fx, 1); drawFins(); }));
    drawFinImgs();
  };
  const pairRows = (key, elId, a, b, pa, pb, typeB = 'text') => {
    const box = $('#' + elId);
    box.innerHTML = st[key].map((x, i) => `<div class="row-item"><input data-pa="${i}" value="${esc(x[a])}" placeholder="${pa}"><input data-pb="${i}" type="${typeB}" ${typeB === 'number' ? 'step="0.01" min="0"' : ''} value="${esc(x[b])}" placeholder="${pb}"><button type="button" class="btn sm danger" data-px="${i}">✕</button></div>`).join('');
    $$('[data-pa]', box).forEach((i) => (i.oninput = () => (st[key][+i.dataset.pa][a] = i.value)));
    $$('[data-pb]', box).forEach((i) => (i.oninput = () => (st[key][+i.dataset.pb][b] = i.value)));
    $$('[data-px]', box).forEach((btn) => (btn.onclick = () => { st[key].splice(+btn.dataset.px, 1); pairRows(key, elId, a, b, pa, pb, typeB); }));
  };
  const drawExtras = () => pairRows('extras', 'extras', 'name', 'price', 'Ej. Montaje en casa', 'Precio €', 'number');
  const drawSpecs = () => pairRows('specs', 'specs', 'key', 'value', 'Ej. Firmeza', 'Ej. Media');
  const drawRel = () => {
    const q = ($('#relQ').value || '').toLowerCase();
    const list = D.products.filter((x) => x.id !== p.id && (st.related.has(x.id) || (q && x.name.toLowerCase().includes(q))));
    $('#rel').innerHTML = list.map((x) => `<label class="check"><input type="checkbox" data-rel="${x.id}" ${st.related.has(x.id) ? 'checked' : ''}> ${esc(x.name)}</label>`).join('') || '<span class="muted">Busca un producto para añadirlo. Si no eliges ninguno se muestran complementos automáticamente.</span>';
    $$('[data-rel]').forEach((c) => (c.onchange = () => { c.checked ? st.related.add(c.dataset.rel) : st.related.delete(c.dataset.rel); }));
  };
  $('#relQ').oninput = drawRel;
  $('#addExtra').onclick = () => { st.extras.push({ name: '', price: '' }); drawExtras(); };
  $('#addSpec').onclick = () => { st.specs.push({ key: '', value: '' }); drawSpecs(); };
  drawImgs(); drawSizes(); drawFins(); drawExtras(); drawSpecs(); drawRel();

  $('#imgFile').onchange = async (e) => {
    try { st.images.push(...(await uploadFiles(e.target.files))); drawImgs(); toast('Imágenes subidas'); } catch (ex) { toast(ex.message, true); }
    e.target.value = '';
  };
  $('#imgUrlAdd').onclick = () => { const u = $('#imgUrl').value.trim(); if (u) { st.images.push(u); $('#imgUrl').value = ''; drawImgs(); } };
  $('#addSize').onclick = () => { st.sizes.push({ label: '', price: '' }); drawSizes(); };
  const addFin = () => { const v = $('#finIn').value.trim(); if (v && !st.finishes.includes(v)) st.finishes.push(v); $('#finIn').value = ''; drawFins(); };
  $('#finAdd').onclick = addFin;
  $('#finIn').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addFin(); } };

  $('#pf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = {
      name: f.elements.name.value, type: f.elements.type.value, categoryId: f.elements.categoryId.value, description: f.elements.description.value,
      slug: f.elements.slug.value, stock: f.elements.stock.value, price: f.elements.price.value, comparePrice: f.elements.comparePrice.value,
      active: f.elements.active.checked, bestseller: f.elements.bestseller.checked, featured: f.elements.featured.checked,
      seoTitle: f.elements.seoTitle.value, seoDescription: f.elements.seoDescription.value,
      images: st.images, finishes: st.finishes, finishImages: st.finishImages, sizes: st.sizes.filter((s) => s.label),
      extras: st.extras.filter((x) => x.name), specs: st.specs.filter((x) => x.key && x.value), related: [...st.related]
    };
    if (!body.sizes.length && body.price === '') { $('#pfErr').textContent = 'Indica un precio o añade al menos una medida.'; return; }
    try {
      await api(p.id ? '/api/admin/products/' + p.id : '/api/admin/products', { method: p.id ? 'PUT' : 'POST', body: JSON.stringify(body) });
      await reload(); closeModal(); route(); toast('Producto guardado');
    } catch (ex) { $('#pfErr').textContent = ex.message; }
  };
}

/* ---------- Categorías ---------- */
function categories(el) {
  $('#viewActions').innerHTML = '<button class="btn primary" id="newC">+ Nueva categoría</button>';
  $('#newC').onclick = () => categoryModal();
  const list = D.categories.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Orden</th><th>Nombre</th><th>URL</th><th>Productos</th><th>Estado</th><th></th></tr></thead><tbody>
    ${list.map((c) => `<tr><td>${c.order ?? 0}</td><td><strong>${esc(c.name)}</strong><br><small class="muted">${esc(c.description)}</small></td><td>/c/${esc(c.slug)}</td>
      <td>${D.products.filter((p) => p.categoryId === c.id).length}</td>
      <td><span class="tag ${c.active !== false ? 'on' : 'off'}">${c.active !== false ? 'Visible' : 'Oculta'}</span></td>
      <td class="actions"><button class="btn sm" data-edit="${c.id}">Editar</button> <button class="btn sm danger" data-del="${c.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sin categorías.</td></tr>'}
  </tbody></table></div><p class="muted">Las categorías aparecen en el menú principal y en «Compra por categoría» en el orden indicado.</p>`;
  $$('[data-edit]', el).forEach((b) => (b.onclick = () => categoryModal(D.categories.find((c) => c.id === b.dataset.edit))));
  $$('[data-del]', el).forEach((b) => (b.onclick = async () => {
    const c = D.categories.find((x) => x.id === b.dataset.del);
    if (!confirm(`¿Eliminar la categoría "${c.name}"?`)) return;
    try { await api('/api/admin/categories/' + c.id, { method: 'DELETE' }); await reload(); route(); toast('Categoría eliminada'); } catch (ex) { toast(ex.message, true); }
  }));
}
function categoryModal(c = {}) {
  openModal(`<form id="cf">
    <div class="modal-head"><h2>${c.id ? 'Editar categoría' : 'Nueva categoría'}</h2><button type="button" class="btn ghost" data-dismiss>✕</button></div>
    <div class="modal-body"><div class="grid2">
      <label class="full">Nombre *<input name="name" required value="${esc(c.name)}"></label>
      <label class="full">Descripción corta (menú y portada)<textarea name="description" rows="2">${esc(c.description)}</textarea></label>
      <label class="full">Introducción (sale arriba, bajo el título de la categoría; vacío = la descripción corta)<textarea name="intro" rows="3">${esc(c.intro)}</textarea></label>
      <label>URL (slug)<input name="slug" value="${esc(c.slug)}" placeholder="automático"></label>
      <label>Posición en el menú<input name="order" type="number" value="${c.order ?? D.categories.length}"></label>
      <label class="full">Orden de los productos en esta categoría<select name="sort">${[['rel', 'Destacados primero'], ['asc', 'Precio: del más barato al más caro'], ['desc', 'Precio: del más caro al más barato'], ['disc', 'Mayor descuento primero'], ['name', 'Por nombre (A-Z)']].map(([v, t]) => `<option value="${v}" ${(c.sort || 'rel') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="full">Imagen (URL)<div style="display:flex;gap:8px"><input name="image" value="${esc(c.image)}" placeholder="Vacío = foto del primer producto"><label class="btn" style="display:inline-flex">Subir<input type="file" id="cImg" accept="image/*" hidden></label></div></label>
      <label class="full">Guía de compra (aparece bajo los productos, con «Ver más»)<textarea name="guide" rows="8" placeholder="## Título&#10;Texto del párrafo&#10;- Punto de lista">${esc(c.guide)}</textarea><small class="muted">Formato: «## » para títulos, «- » para listas, **texto** para negrita.</small></label>
      <div class="full"><fieldset><legend>Google (SEO)</legend><div class="grid2">
          <label class="full">Título en Google <small class="muted">(vacío = automático · ideal hasta 60 caracteres)</small><input name="seoTitle" maxlength="120" value="${esc(c.seoTitle)}" data-count="60"></label>
          <label class="full">Descripción en Google <small class="muted">(vacío = automática · ideal 120-158 caracteres)</small><textarea name="seoDescription" rows="2" maxlength="300" data-count="158">${esc(c.seoDescription)}</textarea></label>
        </div></fieldset></div>
      <label class="check"><input type="checkbox" name="active" ${c.active !== false ? 'checked' : ''}> Visible</label>
    </div><div class="error" id="cfErr"></div></div>
    <div class="modal-foot"><button type="button" class="btn" data-dismiss>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
  $('#cImg').onchange = async (e) => { try { const [u] = await uploadFiles(e.target.files); $("#cf").elements.image.value = u; } catch (ex) { toast(ex.message, true); } };
  $('#cf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const body = { name: f.elements.name.value, description: f.elements.description.value, slug: f.elements.slug.value, order: f.elements.order.value, sort: f.elements.sort.value, image: f.elements.image.value, guide: f.elements.guide.value, intro: f.elements.intro.value, seoTitle: f.elements.seoTitle.value, seoDescription: f.elements.seoDescription.value, active: f.elements.active.checked };
    try { await api(c.id ? '/api/admin/categories/' + c.id : '/api/admin/categories', { method: c.id ? 'PUT' : 'POST', body: JSON.stringify(body) }); await reload(); closeModal(); route(); toast('Categoría guardada'); }
    catch (ex) { $('#cfErr').textContent = ex.message; }
  };
}

/* ---------- Ajustes ---------- */
function settings(el) {
  const s = D.settings;
  const st = { promises: structuredClone(s.promises || []), faqs: structuredClone(s.faqs || []), zones: structuredClone(s.shippingZones || []) };
  const inp = (k, label, extra = '') => `<label>${label}<input name="${k}" value="${esc(s[k])}" ${extra}></label>`;
  el.innerHTML = `<form id="sf">
    <div class="card"><h2>Mantenimiento</h2><div class="grid2">
      <label class="check full"><input type="checkbox" name="maintenance" ${s.maintenance ? 'checked' : ''}> <strong>Web en mantenimiento</strong> (los clientes ven un aviso y no pueden comprar; tú, con la sesión del panel abierta, sigues viendo la tienda)</label>
      <label class="full">Mensaje para los clientes <small class="muted">(vacío = mensaje por defecto)</small><input name="maintenanceText" value="${esc(s.maintenanceText)}" placeholder="Moblervia vuelve muy pronto. Estamos haciendo mejoras en la tienda."></label>
    </div></div>

    <div class="card"><h2>General</h2><div class="grid2">
      ${inp('storeName', 'Nombre de la tienda')}${inp('tagline', 'Eslogan')}
      ${inp('announcement', 'Barra de anuncio superior')}${inp('announcementLink', 'Enlace del anuncio', 'placeholder="/c/ofertas"')}
      <label class="full">Frases de la cinta de confianza (una por línea)<textarea name="trustStrip" rows="4">${esc((s.trustStrip || []).join('\n'))}</textarea></label>
      <label class="full">Texto del pie de página<input name="footerText" value="${esc(s.footerText)}"></label>
    </div></div>

    <div class="card"><h2>Portada (hero)</h2><div class="grid2">
      ${inp('heroTitle', 'Título')}${inp('heroSubtitle', 'Subtítulo')}
      ${inp('heroCta', 'Texto del botón')}${inp('heroCtaLink', 'Enlace del botón')}
      <label class="full">Imagen de fondo<div style="display:flex;gap:8px"><input name="heroImage" value="${esc(s.heroImage)}" placeholder="Vacío = fondo liso"><label class="btn">Subir<input type="file" id="heroUp" accept="image/*" hidden></label></div></label>
      <label class="full">Foto del bloque «Todas las medidas»<div style="display:flex;gap:8px"><input name="storyImage" value="${esc(s.storyImage)}" placeholder="Vacío = sin foto"><label class="btn">Subir<input type="file" id="storyUp" accept="image/*" hidden></label></div></label>
      <p class="muted full" style="margin:0">Consejo: escribe una parte del título entre asteriscos (*así*) para que salga en cursiva dorada.</p>
    </div></div>

    <div class="card"><h2>Google (SEO)</h2><div class="grid2">
      <label class="full">Título de la portada en Google <small class="muted">(vacío = automático)</small><input name="seoTitle" maxlength="120" value="${esc(s.seoTitle)}" data-count="60"></label>
      <label class="full">Descripción de la portada en Google <small class="muted">(vacío = automática)</small><textarea name="seoDescription" rows="2" maxlength="300" data-count="158">${esc(s.seoDescription)}</textarea></label>
      ${inp('siteUrl', 'Dirección principal de la web (cuando tengas dominio)', 'placeholder="https://moblervia.com"')}
      ${inp('googleVerification', 'Código de verificación de Google Search Console', 'placeholder="solo el código del content=…"')}
      ${inp('gaId', 'ID de Google Analytics 4', 'placeholder="G-XXXXXXXXXX"')}
      <p class="muted small full">El mapa del sitio para Google está en <a href="/sitemap.xml" target="_blank">/sitemap.xml</a>.</p>
    </div></div>

    <div class="card"><h2>Meta (Facebook e Instagram)</h2><div class="grid2">
      ${inp('metaPixelId', 'ID del píxel (conjunto de datos)', 'placeholder="solo números" inputmode="numeric"')}
      ${inp('metaDomainVerification', 'Verificación del dominio <small class="muted">(Business → Seguridad de la marca → Dominios → etiqueta meta: solo el código del content=…)</small>', 'placeholder="p. ej. abc123xyz..."')}
      ${inp('metaTestCode', 'Código de prueba de eventos <small class="muted">(solo para probar, luego vacío)</small>', 'placeholder="TEST12345"')}
      <label class="full">Token de la API de Conversiones <small class="muted">(Administrador de eventos → Configuración → Generar token)</small><input name="metaCapiToken" type="password" autocomplete="off" value="${esc(s.metaCapiToken)}"></label>
      <p class="muted small full">Catálogo de productos para Meta: <a href="/feed/meta.xml" target="_blank">/feed/meta.xml</a> · para Google Merchant Center: <a href="/feed/google.xml" target="_blank">/feed/google.xml</a> — se actualiza solo con los cambios del panel.</p>
    </div></div>

    <div class="card"><h2>Contacto y exposición</h2><div class="grid2">
      ${inp('phone', 'Teléfono')}${inp('whatsapp', 'WhatsApp (con prefijo, ej. 34600000000)')}
      ${inp('email', 'Email')}${inp('hours', 'Horario')}
      ${inp('address', 'Dirección')}${inp('mapsUrl', 'Enlace de Google Maps')}
    </div></div>

    <div class="card" id="notifyCard"><h2>Avisos de pedidos</h2>
      <p class="muted">Cuando un cliente hace un pedido o cambias su estado, le avisamos por email y SMS al correo y teléfono que puso al comprar.</p>
      <div class="notify-status">
        <span class="tag ${D._notify?.email ? 'on' : 'off'}">Email ${D._notify?.email ? 'conectado' : 'sin configurar'}</span>
        <span class="tag ${D._notify?.sms ? 'on' : 'off'}">SMS ${D._notify?.sms ? 'conectado' : 'sin configurar'}</span>
      </div>
      ${!D._notify?.email || !D._notify?.sms ? '<p class="muted small">Para activarlos hay que añadir los datos del servicio de correo (SMTP) y de SMS (Twilio) en Vercel. Mira las instrucciones en el README del proyecto.</p>' : ''}
      <div class="grid2" style="margin-top:12px">
        <label class="check"><input type="checkbox" name="notifyEmail" ${s.notifyEmail !== false ? 'checked' : ''}> Enviar avisos por email al cliente</label>
        <label class="check"><input type="checkbox" name="notifySms" ${s.notifySms !== false ? 'checked' : ''}> Enviar avisos por SMS al cliente</label>
        <div class="full"><strong style="font-size:13px">Avisar cuando el pedido pase a:</strong><div class="chips" style="margin-top:6px">${STATUSES.map((x) => `<label class="check" style="margin-right:12px"><input type="checkbox" name="ns" value="${x}" ${(s.notifyStatuses || []).includes(x) ? 'checked' : ''}> ${x === 'nuevo' ? 'nuevo (confirmación de compra)' : x}</label>`).join('')}</div></div>
        ${inp('ownerNotifyEmail', 'Tu email para recibir los pedidos nuevos', 'type="email" placeholder="tu@email.com"')}
        ${inp('ownerNotifySms', 'Tu móvil para recibir SMS de pedidos nuevos', 'type="tel" placeholder="600 000 000"')}
        ${inp('bizumPhone', 'Número de Bizum (se envía al cliente que paga por Bizum)', 'type="tel" placeholder="600 000 000"')}
      </div>
      <div class="grid2" style="margin-top:12px;align-items:end">
        <label>Enviar prueba a (email o móvil)<input id="ntTo" placeholder="tu@email.com o 600000000"></label>
        <div style="display:flex;gap:8px"><button type="button" class="btn" id="ntEmail">Probar email</button><button type="button" class="btn" id="ntSms">Probar SMS</button></div>
      </div>
    </div>

    <div class="card" id="shipCard"><h2>Envíos</h2>
      <p class="muted">Agrupa las provincias en zonas. En cada zona eliges si se envía, el precio según el importe del pedido y el plazo. Una provincia que no esté en ninguna zona no recibe envíos.</p>
      <div class="grid3">
        ${inp('standardShippingLabel', 'Nombre del envío normal')}
        ${inp('expressShippingLabel', 'Nombre de la entrega exprés')}
        ${inp('expressEta', 'Plazo de la entrega exprés', 'placeholder="24/48 h"')}
        ${inp('assemblyShippingLabel', 'Nombre del envío con montaje', 'placeholder="Envío + montaje"')}
      </div>
      <div id="zones"></div>
      <p class="zone-warn" id="zoneWarn"></p>
      <button type="button" class="btn sm" id="addZone">+ Añadir zona</button>
    </div>

    <div class="card"><h2>Formas de pago</h2><div class="grid3">
      <label class="check"><input type="checkbox" name="payCod" ${s.payCod !== false ? 'checked' : ''}> Aceptar pago al recibir (efectivo o tarjeta)</label>
      <label class="check"><input type="checkbox" name="payBizum" ${s.payBizum !== false ? 'checked' : ''}> Aceptar Bizum</label>
      <label>Recargo por contra reembolso (€, 0 = sin recargo)<input name="codFee" type="number" step="0.01" min="0" value="${s.codFee ?? 0}"></label>
    </div>
    <h3 style="margin-top:18px">Tarjeta online (Stripe)</h3>
    <p class="muted">Estado: ${D._stripe?.key ? `clave guardada (${D._stripe.mode === 'test' ? 'modo PRUEBAS' : 'modo real'})` : 'sin clave'} · aviso automático (webhook): ${D._stripe?.webhook ? 'configurado' : 'sin configurar (opcional)'} · ${D._stripe?.ready ? '<strong>activo en la tienda</strong>' : 'no visible en la tienda'}</p>
    <div class="grid2">
      <label class="check full"><input type="checkbox" name="payStripe" ${s.payStripe === true ? 'checked' : ''}> Aceptar pago online con tarjeta (Stripe)</label>
      <label>Clave secreta de Stripe <small class="muted">(Stripe → Desarrolladores → Claves de API → "Clave secreta", empieza por sk_live_)</small><input name="stripeSecretKey" type="password" autocomplete="off" placeholder="${D._stripe?.key ? '•••••• guardada (escribe una nueva para cambiarla, o - para borrarla)' : 'sk_live_…'}"></label>
      <label>Secreto del webhook <small class="muted">(opcional, empieza por whsec_; URL del webhook: ${esc(location.origin)}/api/stripe/webhook, evento checkout.session.completed)</small><input name="stripeWebhookSecret" type="password" autocomplete="off" placeholder="${D._stripe?.webhook ? '•••••• guardado' : 'whsec_…'}"></label>
    </div></div>

    <div class="card"><h2>Devoluciones, garantía y textos de la ficha</h2><div class="grid2">
      <label class="full">Frases bajo el botón de compra (una por línea)<textarea name="productPerks" rows="3">${esc((s.productPerks || []).join('\n'))}</textarea></label>
      <label class="full">Texto «Envío y entrega» de cada ficha<textarea name="shippingInfo" rows="5">${esc(s.shippingInfo)}</textarea></label>
      <label class="full">Texto «Devoluciones y garantía» de cada ficha<textarea name="returnsInfo" rows="5">${esc(s.returnsInfo)}</textarea></label>
      <p class="muted small full">En estos textos puedes usar <code>## Título</code>, <code>- elemento de lista</code> y <code>**negrita**</code>. Las páginas completas de Envíos y de Devoluciones se editan en <a href="#pages" data-view="pages">Páginas y blog</a>.</p>
    </div></div>

    <div class="card"><h2>Promociones y ficha de producto</h2><div class="grid3">
      <label>Regalo a partir de (€, 0 = sin regalo)<input name="giftThreshold" type="number" step="0.01" min="0" value="${s.giftThreshold ?? 0}"></label>
      <label>Valor del regalo (€)<input name="giftAmount" type="number" step="0.01" min="0" value="${s.giftAmount ?? 0}"></label>
      <label>Avisar «quedan pocas» con stock ≤<input name="lowStockThreshold" type="number" min="0" value="${s.lowStockThreshold ?? 0}"></label>
      <label class="full">Búsquedas populares (una por línea)<textarea name="popularSearches" rows="3">${esc((s.popularSearches || []).join('\n'))}</textarea></label>
    </div></div>

    <div class="card"><h2>Newsletter y redes sociales</h2><div class="grid2">
      ${inp('newsletterTitle', 'Título del bloque newsletter')}${inp('newsletterText', 'Texto del bloque newsletter')}
      ${['instagram', 'tiktok', 'facebook', 'youtube'].map((k) => `<label>${k[0].toUpperCase() + k.slice(1)} (URL)<input name="social_${k}" value="${esc(s.social?.[k])}" placeholder="https://"></label>`).join('')}
    </div></div>

    <div class="card"><h2>Bloque «Así trabajamos»</h2><div class="rows" id="proms"></div><button type="button" class="btn sm" id="addProm" style="margin-top:8px">+ Añadir</button></div>
    <div class="card"><h2>Preguntas frecuentes</h2><div class="rows" id="faqs"></div><button type="button" class="btn sm" id="addFaq" style="margin-top:8px">+ Añadir pregunta</button></div>
    <div style="position:sticky;bottom:12px;text-align:right"><button class="btn primary">Guardar ajustes</button></div>
  </form>`;
  const drawList = (key, el, a, b, pa, pb) => {
    el.innerHTML = st[key].map((x, i) => `<div class="row-item wide"><input data-k="${a}" data-i="${i}" value="${esc(x[a])}" placeholder="${pa}"><textarea data-k="${b}" data-i="${i}" rows="2" placeholder="${pb}">${esc(x[b])}</textarea><button type="button" class="btn sm danger" data-x="${i}">✕</button></div>`).join('');
    $$('[data-k]', el).forEach((inp) => (inp.oninput = () => (st[key][+inp.dataset.i][inp.dataset.k] = inp.value)));
    $$('[data-x]', el).forEach((btn) => (btn.onclick = () => { st[key].splice(+btn.dataset.x, 1); drawList(key, el, a, b, pa, pb); }));
  };
  const dp = () => drawList('promises', $('#proms'), 'title', 'text', 'Título', 'Texto');
  const df = () => drawList('faqs', $('#faqs'), 'q', 'a', 'Pregunta', 'Respuesta');
  dp(); df(); drawZones(st);
  $('#addProm').onclick = () => { st.promises.push({ title: '', text: '' }); dp(); };
  $('#addFaq').onclick = () => { st.faqs.push({ q: '', a: '' }); df(); };
  const test = async (channel) => {
    const to = $('#ntTo').value.trim();
    if (!to) return toast('Escribe un email o móvil para la prueba', true);
    try { await api('/api/admin/notify-test', { method: 'POST', body: JSON.stringify({ channel, to }) }); toast(channel === 'sms' ? 'SMS de prueba enviado' : 'Email de prueba enviado'); }
    catch (ex) { toast(ex.message, true); }
  };
  $('#ntEmail').onclick = () => test('email');
  $('#ntSms').onclick = () => test('sms');
  $('#heroUp').onchange = async (e) => { try { const [u] = await uploadFiles(e.target.files); $("#sf").elements.heroImage.value = u; toast('Imagen subida'); } catch (ex) { toast(ex.message, true); } };
  $('#storyUp').onchange = async (e) => { try { const [u] = await uploadFiles(e.target.files); $("#sf").elements.storyImage.value = u; toast('Imagen subida'); } catch (ex) { toast(ex.message, true); } };
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
    d.trustStrip = lines(d.trustStrip); d.popularSearches = lines(d.popularSearches);
    d.payCod = e.target.elements.payCod.checked;
    d.payBizum = e.target.elements.payBizum.checked;
    d.payStripe = e.target.elements.payStripe.checked;
    d.maintenance = e.target.elements.maintenance.checked;
    d.productPerks = lines(d.productPerks);
    d.shippingZones = st.zones;
    d.notifyEmail = e.target.elements.notifyEmail.checked;
    d.notifySms = e.target.elements.notifySms.checked;
    d.notifyStatuses = $$('[name="ns"]:checked', e.target).map((x) => x.value);
    d.ns = undefined;
    d.social = {}; for (const k of ['instagram', 'tiktok', 'facebook', 'youtube']) { d.social[k] = d['social_' + k] || ''; delete d['social_' + k]; }
    d.promises = st.promises; d.faqs = st.faqs;
    try { await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(d) }); await reload(); toast('Ajustes guardados'); } catch (ex) { toast(ex.message, true); }
  };
}

/* ---------- Zonas de envío ---------- */
function drawZones(st) {
  const box = $('#zones');
  if (!box) return;
  const owner = (prov) => st.zones.findIndex((z) => (z.provinces || []).includes(prov));
  const MODES = { envio: 'Se envía', consultar: 'Consultar precio por WhatsApp', no: 'No se envía' };
  box.innerHTML = st.zones.map((z, i) => `<div class="zone" data-z="${i}">
    <div class="grid3">
      <label>Nombre de la zona<input data-zf="name" value="${esc(z.name)}"></label>
      <label>Envíos a esta zona<select data-zf="mode">${Object.entries(MODES).map(([k, v]) => `<option value="${k}" ${z.mode === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      ${z.mode === 'envio' ? `<label>Plazo de entrega<input data-zf="eta" value="${esc(z.eta)}" placeholder="2-4 días laborables"></label>` : '<span></span>'}
    </div>
    ${z.mode === 'envio' ? `<div class="rates"><strong class="small">Precio del envío según el importe del pedido</strong>
      ${(z.rates || []).map((r, k) => `<div class="rate-row"><span>Pedidos desde</span><input type="number" min="0" step="0.01" data-rf="from" data-r="${k}" value="${r.from}"><span>€ → envío</span><input type="number" min="0" step="0.01" data-rf="cost" data-r="${k}" value="${r.cost}"><span>€</span><button type="button" class="btn sm danger" data-rdel="${k}" aria-label="Quitar tramo">✕</button></div>`).join('')}
      <button type="button" class="btn sm" data-radd>+ Añadir tramo</button>
      <p class="muted small" data-sum>Resumen: ${esc(Shipping.rateText(z))}${z.expressCost != null && z.expressCost !== '' ? ` · exprés ${Shipping.eur(z.expressCost)}` : ''}${z.assemblyCost != null && z.assemblyCost !== '' ? ` · con montaje ${Shipping.eur(z.assemblyCost)}` : ''}</p>
      <div class="grid2" style="max-width:720px"><label class="exp">Entrega exprés en esta zona (€, vacío = no se ofrece)<input type="number" min="0" step="0.01" data-zf="expressCost" value="${z.expressCost ?? ''}"></label>
      <label class="exp">Envío + montaje en esta zona (€, vacío = no se ofrece)<input type="number" min="0" step="0.01" data-zf="assemblyCost" value="${z.assemblyCost ?? ''}"></label></div>
    </div>` : z.mode === 'consultar' ? '<p class="muted small">El cliente ve un aviso para pedir precio por WhatsApp y no puede terminar el pedido en la web.</p>' : '<p class="muted small">El cliente no puede hacer pedidos con envío a estas provincias.</p>'}
    <details><summary>Provincias de esta zona (${(z.provinces || []).length})</summary>
      <div class="prov-grid">${Shipping.PROVINCES.map((p) => { const o = owner(p); return `<label class="check"><input type="checkbox" data-prov="${esc(p)}" ${o === i ? 'checked' : ''}> ${esc(p)}${o >= 0 && o !== i ? ` <small class="muted">(${esc(st.zones[o].name)})</small>` : ''}</label>`; }).join('')}</div>
    </details>
    <button type="button" class="btn sm danger" data-zdel>Eliminar zona</button>
  </div>`).join('');
  const free = Shipping.PROVINCES.filter((p) => owner(p) < 0);
  $('#zoneWarn').innerHTML = free.length ? `<strong>Sin zona (no se envía):</strong> ${free.map(esc).join(', ')}` : '';
  $$('.zone', box).forEach((el) => {
    const z = st.zones[+el.dataset.z];
    const sum = () => { const p = $('[data-sum]', el); if (p) p.textContent = `Resumen: ${Shipping.rateText(z)}${z.expressCost != null && z.expressCost !== '' ? ` · exprés ${Shipping.eur(z.expressCost)}` : ''}${z.assemblyCost != null && z.assemblyCost !== '' ? ` · con montaje ${Shipping.eur(z.assemblyCost)}` : ''}`; };
    $$('[data-zf]', el).forEach((inp) => (inp.oninput = inp.onchange = () => {
      const k = inp.dataset.zf;
      z[k] = k === 'expressCost' || k === 'assemblyCost' ? (inp.value === '' ? null : +inp.value) : inp.value;
      if (k === 'mode' && inp.type !== 'text') { if (z.mode === 'envio' && !(z.rates || []).length) z.rates = [{ from: 0, cost: 0 }]; drawZones(st); } else sum();
    }));
    $$('[data-rf]', el).forEach((inp) => (inp.oninput = () => { z.rates[+inp.dataset.r][inp.dataset.rf] = +inp.value || 0; sum(); }));
    $$('[data-rdel]', el).forEach((b) => (b.onclick = () => { z.rates.splice(+b.dataset.rdel, 1); drawZones(st); }));
    const ra = $('[data-radd]', el);
    if (ra) ra.onclick = () => { const last = (z.rates || []).slice(-1)[0]; (z.rates ||= []).push({ from: last ? last.from + 100 : 0, cost: 0 }); drawZones(st); };
    $$('[data-prov]', el).forEach((cb) => (cb.onchange = () => {
      const p = cb.dataset.prov;
      st.zones.forEach((x) => (x.provinces = (x.provinces || []).filter((y) => y !== p)));
      if (cb.checked) z.provinces.push(p);
      drawZones(st);
      $(`.zone[data-z="${el.dataset.z}"] details`).open = true;
    }));
    $('[data-zdel]', el).onclick = () => { if (confirm(`¿Eliminar la zona «${z.name}»? Sus provincias se quedarán sin envío.`)) { st.zones.splice(+el.dataset.z, 1); drawZones(st); } };
  });
  $('#addZone').onclick = () => { st.zones.push({ id: 'z' + Date.now().toString(36), name: 'Nueva zona', mode: 'envio', eta: '', rates: [{ from: 0, cost: 0 }], expressCost: null, assemblyCost: null, provinces: [] }); drawZones(st); $('.zone:last-of-type details').open = true; };
}

/* ---------- Opiniones ---------- */
const RSTAT = ['pendiente', 'aprobada', 'rechazada'];
function reviews(el) {
  el.innerHTML = `<p class="muted">Los clientes dejan opiniones en cada producto. Solo se publican las que apruebas.</p>
    <div class="filters"><select id="rs"><option value="pendiente">Pendientes</option><option value="aprobada">Aprobadas</option><option value="rechazada">Rechazadas</option><option value="">Todas</option></select></div>
    <div id="rlist"></div>`;
  const draw = () => {
    const f = $('#rs').value;
    const list = (D.reviews || []).filter((r) => !f || r.status === f);
    $('#rlist').innerHTML = list.length ? list.map((r) => `<div class="card review-card">
      <div class="rc-head"><strong>${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</strong> <span class="tag ${r.status === 'aprobada' ? 'on' : r.status === 'pendiente' ? 'nuevo' : 'off'}">${r.status}</span>
        <span class="muted">${esc(r.name)} · ${fdate(r.createdAt)} · ${esc(r.productName || '')}</span></div>
      ${r.title ? `<h3>${esc(r.title)}</h3>` : ''}<p>${esc(r.text)}</p>
      <label>Respuesta pública (opcional)<textarea data-reply="${r.id}" rows="2">${esc(r.reply)}</textarea></label>
      <div class="rc-actions">
        ${r.status !== 'aprobada' ? `<button class="btn sm primary" data-st="aprobada" data-id="${r.id}">Aprobar</button>` : ''}
        ${r.status !== 'rechazada' ? `<button class="btn sm" data-st="rechazada" data-id="${r.id}">Rechazar</button>` : ''}
        <button class="btn sm" data-save="${r.id}">Guardar respuesta</button>
        <button class="btn sm danger" data-del="${r.id}">Eliminar</button>
      </div></div>`).join('') : '<p class="empty">No hay opiniones en esta lista.</p>';
    const upd = async (id, body, msg) => { try { await api('/api/admin/reviews/' + id, { method: 'PUT', body: JSON.stringify(body) }); await reload(); draw(); toast(msg); } catch (ex) { toast(ex.message, true); } };
    $$('[data-st]', el).forEach((b) => (b.onclick = () => upd(b.dataset.id, { status: b.dataset.st, reply: $(`[data-reply="${b.dataset.id}"]`).value }, b.dataset.st === 'aprobada' ? 'Opinión publicada' : 'Opinión rechazada')));
    $$('[data-save]', el).forEach((b) => (b.onclick = () => upd(b.dataset.save, { reply: $(`[data-reply="${b.dataset.save}"]`).value }, 'Respuesta guardada')));
    $$('[data-del]', el).forEach((b) => (b.onclick = async () => { if (!confirm('¿Eliminar esta opinión?')) return; await api('/api/admin/reviews/' + b.dataset.del, { method: 'DELETE' }); await reload(); draw(); toast('Opinión eliminada'); }));
  };
  $('#rs').onchange = draw;
  draw();
}

/* ---------- Cupones ---------- */
function coupons(el) {
  $('#viewActions').innerHTML = '<button class="btn primary" id="newCp">+ Nuevo cupón</button>';
  $('#newCp').onclick = () => couponModal();
  const list = D.coupons || [];
  el.innerHTML = `<p class="muted">Si hay al menos un cupón activo, aparece el campo «Código de descuento» en el pago.</p>
  <div class="table-wrap"><table><thead><tr><th>Código</th><th>Descuento</th><th>Pedido mínimo</th><th>Usos</th><th>Caduca</th><th>Estado</th><th></th></tr></thead><tbody>
    ${list.map((c) => `<tr><td><strong>${esc(c.code)}</strong></td><td>${c.type === 'percent' ? c.value + ' %' : eur(c.value)}</td><td>${c.minAmount ? eur(c.minAmount) : '—'}</td>
      <td>${c.uses || 0}${c.maxUses ? ' / ' + c.maxUses : ''}</td><td>${c.expires || '—'}</td>
      <td><span class="tag ${c.active !== false ? 'on' : 'off'}">${c.active !== false ? 'Activo' : 'Inactivo'}</span></td>
      <td class="actions"><button class="btn sm" data-edit="${c.id}">Editar</button> <button class="btn sm danger" data-del="${c.id}">🗑</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Aún no hay cupones.</td></tr>'}
  </tbody></table></div>`;
  $$('[data-edit]', el).forEach((b) => (b.onclick = () => couponModal(list.find((c) => c.id === b.dataset.edit))));
  $$('[data-del]', el).forEach((b) => (b.onclick = async () => { if (!confirm('¿Eliminar este cupón?')) return; await api('/api/admin/coupons/' + b.dataset.del, { method: 'DELETE' }); await reload(); route(); toast('Cupón eliminado'); }));
}
function couponModal(c = {}) {
  openModal(`<form id="cpf">
    <div class="modal-head"><h2>${c.id ? 'Editar cupón' : 'Nuevo cupón'}</h2><button type="button" class="btn ghost" data-dismiss>✕</button></div>
    <div class="modal-body"><div class="grid2">
      <label>Código *<input name="code" required value="${esc(c.code)}" placeholder="BIENVENIDA10" style="text-transform:uppercase"></label>
      <label>Tipo<select name="type"><option value="percent" ${c.type !== 'fixed' ? 'selected' : ''}>Porcentaje (%)</option><option value="fixed" ${c.type === 'fixed' ? 'selected' : ''}>Importe fijo (€)</option></select></label>
      <label>Valor *<input name="value" type="number" step="0.01" min="0" required value="${c.value ?? ''}"></label>
      <label>Pedido mínimo (€)<input name="minAmount" type="number" step="0.01" min="0" value="${c.minAmount || ''}"></label>
      <label>Usos máximos (vacío = ilimitado)<input name="maxUses" type="number" min="0" value="${c.maxUses || ''}"></label>
      <label>Caduca el<input name="expires" type="date" value="${esc(c.expires)}"></label>
      <label class="check"><input type="checkbox" name="active" ${c.active !== false ? 'checked' : ''}> Activo</label>
    </div><div class="error" id="cpErr"></div></div>
    <div class="modal-foot"><button type="button" class="btn" data-dismiss>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
  $('#cpf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const body = { code: f.code.value, type: f.type.value, value: f.value.value, minAmount: f.minAmount.value, maxUses: f.maxUses.value, expires: f.expires.value, active: f.active.checked };
    try { await api(c.id ? '/api/admin/coupons/' + c.id : '/api/admin/coupons', { method: c.id ? 'PUT' : 'POST', body: JSON.stringify(body) }); await reload(); closeModal(); route(); toast('Cupón guardado'); }
    catch (ex) { $('#cpErr').textContent = ex.message; }
  };
}

/* ---------- Suscriptores ---------- */
function subscribers(el) {
  const list = D.subscribers || [];
  $('#viewActions').innerHTML = list.length ? '<a class="btn primary" href="/api/admin/subscribers.csv">Descargar CSV</a>' : '';
  el.innerHTML = `<p class="muted">Personas que se han apuntado a las ofertas desde la web o al hacer un pedido.</p>
  <div class="table-wrap"><table><thead><tr><th>Email</th><th>Fecha</th><th></th></tr></thead><tbody>
    ${list.map((s) => `<tr><td>${esc(s.email)}</td><td>${fdate(s.createdAt)}</td><td class="actions"><button class="btn sm danger" data-del="${esc(s.email)}">Quitar</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">Aún no hay suscriptores.</td></tr>'}
  </tbody></table></div>`;
  $$('[data-del]', el).forEach((b) => (b.onclick = async () => { if (!confirm(`¿Quitar ${b.dataset.del}?`)) return; await api('/api/admin/subscribers/' + encodeURIComponent(b.dataset.del), { method: 'DELETE' }); await reload(); route(); }));
}

/* ---------- Redirecciones 301 ---------- */
function redirects(el) {
  let list = (D.redirects || []).map((r) => ({ ...r }));
  $('#viewActions').innerHTML = '<button class="btn primary" id="rdAdd">+ Añadir redirección</button>';
  const draw = () => {
    el.innerHTML = `<div class="card"><p class="muted">Cuando una dirección deja de existir (un producto borrado, una URL cambiada…), la redirección 301 manda a las visitas y a Google a la página nueva sin perder el posicionamiento. Al borrar un producto o cambiar su URL se crea sola.</p>
      <div class="table-wrap"><table><thead><tr><th>Dirección antigua</th><th>Redirige a</th><th></th></tr></thead><tbody>
      ${list.map((r, i) => `<tr><td><input data-i="${i}" data-k="from" value="${esc(r.from)}" placeholder="/p/antigua"></td><td><input data-i="${i}" data-k="to" value="${esc(r.to)}" placeholder="/c/nueva"></td><td class="actions"><a class="btn sm" href="${esc(r.from)}" target="_blank">Probar</a> <button class="btn sm danger" data-rdel="${i}">🗑</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">No hay redirecciones.</td></tr>'}
      </tbody></table></div><button class="btn primary" id="rdSave">Guardar redirecciones</button></div>`;
    $$('input[data-i]', el).forEach((x) => (x.oninput = () => { list[+x.dataset.i][x.dataset.k] = x.value; }));
    $$('[data-rdel]', el).forEach((b) => (b.onclick = () => { list.splice(+b.dataset.rdel, 1); draw(); }));
    $('#rdSave', el).onclick = async () => {
      try {
        const r = await api('/api/admin/redirects', { method: 'PUT', body: JSON.stringify({ redirects: list.filter((x) => x.from && x.to) }) });
        await reload(); list = (D.redirects || []).map((x) => ({ ...x })); draw();
        toast(r.live?.length ? `Guardado. Ojo: ${r.live.join(', ')} existe y se muestra la página, no la redirección.` : 'Redirecciones guardadas');
      } catch (ex) { toast(ex.message, true); }
    };
  };
  $('#rdAdd').onclick = () => { list.push({ from: '', to: '' }); draw(); };
  draw();
}

/* ---------- Páginas y blog ---------- */
function pages(el) {
  $('#viewActions').innerHTML = '<button class="btn primary" id="newPg">+ Nueva página</button> <button class="btn" id="newPost">+ Nueva entrada de blog</button>';
  $('#newPg').onclick = () => pageModal({ kind: 'info', footer: true });
  $('#newPost').onclick = () => pageModal({ kind: 'blog' });
  const list = D.pages || [];
  const row = (p) => `<tr><td><strong>${esc(p.title)}</strong><br><small class="muted">/pagina/${esc(p.slug)}</small></td><td>${p.kind === 'blog' ? 'Blog' : 'Página'}${p.footer ? ' · en el pie' : ''}</td>
    <td><span class="tag ${p.active !== false ? 'on' : 'off'}">${p.active !== false ? 'Publicada' : 'Oculta'}</span></td>
    <td class="actions"><a class="btn sm" href="/pagina/${esc(p.slug)}" target="_blank">Ver</a> <button class="btn sm" data-edit="${p.id}">Editar</button> <button class="btn sm danger" data-del="${p.id}">🗑</button></td></tr>`;
  el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Título</th><th>Tipo</th><th>Estado</th><th></th></tr></thead><tbody>${list.map(row).join('') || '<tr><td colspan="4" class="empty">Sin páginas.</td></tr>'}</tbody></table></div>
    <p class="muted">Las páginas legales (privacidad, aviso legal, términos) traen un texto de ejemplo: edítalas con los datos de tu empresa.</p>`;
  $$('[data-edit]', el).forEach((b) => (b.onclick = () => pageModal(list.find((p) => p.id === b.dataset.edit))));
  $$('[data-del]', el).forEach((b) => (b.onclick = async () => { if (!confirm('¿Eliminar esta página?')) return; await api('/api/admin/pages/' + b.dataset.del, { method: 'DELETE' }); await reload(); route(); toast('Página eliminada'); }));
}
function pageModal(p = {}) {
  openModal(`<form id="pgf">
    <div class="modal-head"><h2>${p.id ? 'Editar' : 'Nueva'} ${p.kind === 'blog' ? 'entrada de blog' : 'página'}</h2><button type="button" class="btn ghost" data-dismiss>✕</button></div>
    <div class="modal-body"><div class="grid2">
      <label class="full">Título *<input name="title" required value="${esc(p.title)}"></label>
      <label>Tipo<select name="kind"><option value="info" ${p.kind !== 'blog' ? 'selected' : ''}>Página</option><option value="blog" ${p.kind === 'blog' ? 'selected' : ''}>Blog</option></select></label>
      <label>URL (slug)<input name="slug" value="${esc(p.slug)}" placeholder="automático"></label>
      <label class="full">Resumen (para el listado del blog)<input name="excerpt" value="${esc(p.excerpt)}"></label>
      <label class="full">Imagen<div style="display:flex;gap:8px"><input name="image" value="${esc(p.image)}" placeholder="URL (opcional)"><label class="btn">Subir<input type="file" id="pgImg" accept="image/*" hidden></label></div></label>
      <label class="full">Contenido<textarea name="content" rows="14">${esc(p.content)}</textarea><small class="muted">Formato: «## » para títulos, «- » para listas, **texto** para negrita.</small></label>
      <label class="check"><input type="checkbox" name="footer" ${p.footer ? 'checked' : ''}> Enlazar en el pie de página</label>
      <label class="check"><input type="checkbox" name="active" ${p.active !== false ? 'checked' : ''}> Publicada</label>
    </div><div class="error" id="pgErr"></div></div>
    <div class="modal-foot"><button type="button" class="btn" data-dismiss>Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
  $('#pgImg').onchange = async (e) => { try { const [u] = await uploadFiles(e.target.files); $('#pgf').elements.image.value = u; } catch (ex) { toast(ex.message, true); } };
  $('#pgf').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target.elements;
    const body = { title: f.title.value, kind: f.kind.value, slug: f.slug.value, excerpt: f.excerpt.value, image: f.image.value, content: f.content.value, footer: f.footer.checked, active: f.active.checked };
    try { await api(p.id ? '/api/admin/pages/' + p.id : '/api/admin/pages', { method: p.id ? 'PUT' : 'POST', body: JSON.stringify(body) }); await reload(); closeModal(); route(); toast('Página guardada'); }
    catch (ex) { $('#pgErr').textContent = ex.message; }
  };
}

/* ---------- Copia de seguridad ---------- */
function backup(el) {
  el.innerHTML = `<div class="card"><h2>Exportar</h2><p class="muted">Descarga todos los productos, categorías, pedidos y ajustes en un archivo JSON.</p><a class="btn primary" href="/api/admin/export">Descargar copia</a></div>
  <div class="card"><h2>Importar</h2><p class="muted">Sustituye los datos actuales por los de un archivo de copia. Las imágenes subidas no se incluyen en el archivo.</p><input type="file" id="imp" accept="application/json"></div>`;
  $('#imp').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file || !confirm('Esto reemplazará los productos, categorías y ajustes actuales. ¿Continuar?')) return;
    try { await api('/api/admin/import', { method: 'POST', body: await file.text() }); await reload(); toast('Datos importados'); } catch (ex) { toast(ex.message, true); }
  };
}

boot();

// En móvil las tablas se muestran como tarjetas: cada celda lleva el nombre de su columna
function labelTables(root) {
  root.querySelectorAll('.table-wrap table').forEach((t) => {
    const heads = [...t.querySelectorAll('thead th')].map((th) => th.textContent.trim());
    t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (heads[i] && !td.hasAttribute('colspan')) td.dataset.label = heads[i]; }));
  });
}
new MutationObserver(() => labelTables(document)).observe(document.getElementById('view'), { childList: true, subtree: true });

// Contador de caracteres en los campos de Google
document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t.dataset || !t.dataset.count) return;
  let c = t.parentElement.querySelector('.count');
  if (!c) { c = document.createElement('small'); c.className = 'count muted'; t.after(c); }
  const n = t.value.length, max = +t.dataset.count;
  c.textContent = `${n} caracteres${n > max ? ' · Google puede cortarlo' : ''}`;
});
