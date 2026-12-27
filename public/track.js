// Cookies: aviso de consentimiento y carga del píxel de Meta y Google Analytics SOLO si el visitante lo acepta.
// Archivo propio, sin código en línea (política de seguridad CSP). El consentimiento se guarda en este navegador (localStorage).
(function () {
  var el = document.currentScript;
  var px = el && el.getAttribute('data-px'), ga = el && el.getAttribute('data-ga');
  var hasPx = !!(px && /^\d{6,20}$/.test(px)), hasGa = !!(ga && /^G-[A-Z0-9]{4,20}$/.test(ga));
  var KEY = 'mb_consent', VERSION = 1, loaded = { m: false, a: false };

  function read() { try { var c = JSON.parse(localStorage.getItem(KEY) || 'null'); return c && c.v === VERSION ? c : null; } catch (e) { return null; } }
  function save(a, m) {
    var prev = read(), c = { v: VERSION, a: !!a, m: !!m, t: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    window.mbConsent = c;
    // Si retira un permiso ya dado, borramos sus cookies propias y recargamos para descargar los scripts
    if (prev && ((prev.m && !c.m) || (prev.a && !c.a))) { wipe(prev.m && !c.m, prev.a && !c.a); location.reload(); return; }
    apply(c);
  }
  function wipe(meta, analytics) {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (k) {
      var n = k.split('=')[0].trim();
      if ((meta && /^_fb[pc]$/.test(n)) || (analytics && /^_ga/.test(n))) {
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; });
      }
    });
  }
  function apply(c) {
    if (c.m && hasPx && !loaded.m) {
      loaded.m = true;
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', px); fbq('track', 'PageView');
    }
    if (c.a && hasGa && !loaded.a) {
      loaded.a = true;
      var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga; document.head.appendChild(g);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', ga);
    }
  }

  var box = null;
  function close() { if (box) { box.remove(); box = null; } }
  function open(settings) {
    close();
    var c = read() || { a: false, m: false };
    box = document.createElement('div');
    box.className = 'ck';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Preferencias de cookies');
    box.innerHTML =
      '<div class="ck-in">' +
      '<p class="ck-t">Tu privacidad</p>' +
      '<p>Usamos cookies propias necesarias para que la tienda funcione' + (hasPx || hasGa ? ' y, solo si lo aceptas, cookies de terceros para ' + (hasGa ? 'medir las visitas' : '') + (hasGa && hasPx ? ' y ' : '') + (hasPx ? 'medir y mostrarte publicidad de nuestros productos (Meta)' : '') : '') + '. Puedes aceptarlas, rechazarlas o elegir cuáles. <a href="/pagina/politica-cookies">Política de cookies</a></p>' +
      '<div class="ck-opts"' + (settings ? '' : ' hidden') + '>' +
      '<label><input type="checkbox" checked disabled> <span><b>Necesarias</b> Carrito y funcionamiento de la web. Siempre activas.</span></label>' +
      (hasGa ? '<label><input type="checkbox" data-k="a"' + (c.a ? ' checked' : '') + '> <span><b>Analítica</b> Google Analytics: cuántas personas visitan la web y qué páginas ven.</span></label>' : '') +
      (hasPx ? '<label><input type="checkbox" data-k="m"' + (c.m ? ' checked' : '') + '> <span><b>Publicidad</b> Píxel de Meta (Facebook e Instagram): medir los anuncios y mostrarte publicidad de nuestros productos.</span></label>' : '') +
      '</div>' +
      '<div class="ck-btns">' +
      '<button type="button" class="ck-b" data-act="no">Rechazar</button>' +
      '<button type="button" class="ck-b" data-act="cfg"' + (settings ? ' hidden' : '') + '>Configurar</button>' +
      '<button type="button" class="ck-b" data-act="save"' + (settings ? '' : ' hidden') + '>Guardar selección</button>' +
      '<button type="button" class="ck-b" data-act="yes">Aceptar todas</button>' +
      '</div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'cfg') { box.querySelector('.ck-opts').hidden = false; b.hidden = true; box.querySelector('[data-act="save"]').hidden = false; return; }
      if (act === 'yes') save(true, true);
      else if (act === 'no') save(false, false);
      else if (act === 'save') {
        var a = box.querySelector('[data-k="a"]'), m = box.querySelector('[data-k="m"]');
        save(a ? a.checked : false, m ? m.checked : false);
      }
      close();
    });
  }

  window.mbCookies = function () { open(true); };
  // Enlace "Configurar cookies" del pie (la web es una SPA: delegamos el clic)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#cookies"]');
    if (a) { e.preventDefault(); open(true); }
  });

  var c = read();
  window.mbConsent = c;
  if (c) apply(c);
  else if (hasPx || hasGa) {
    if (document.body) open(false); else document.addEventListener('DOMContentLoaded', function () { open(false); });
  }
})();
