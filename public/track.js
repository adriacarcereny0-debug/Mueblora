// Píxel de Meta y Google Analytics, cargados desde un archivo propio (sin código en línea, para la política de seguridad CSP)
(function () {
  var el = document.currentScript, px = el && el.getAttribute('data-px'), ga = el && el.getAttribute('data-ga');
  if (px && /^\d{6,20}$/.test(px)) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', px); fbq('track', 'PageView');
  }
  if (ga && /^G-[A-Z0-9]{4,20}$/.test(ga)) {
    var g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga; document.head.appendChild(g);
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', ga);
  }
})();
