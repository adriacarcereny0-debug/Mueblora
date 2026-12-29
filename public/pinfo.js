// Preguntas frecuentes de cada ficha, generadas SOLO con datos reales del producto y de los ajustes
// (medidas, acabados, zonas de envío, formas de pago y preguntas generales de la tienda).
// Lo usan la tienda (navegador) y el servidor (HTML para Google), así el texto es el mismo en los dos.
(function (root) {
  const Shipping = typeof module === 'object' && module.exports ? require('./shipping.js') : root.Shipping;
  const join = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0] || '');
  const spec = (p, re) => (p.specs || []).find((x) => re.test(x.key))?.value || '';
  const general = (s, re) => (s.faqs || []).find((f) => f.q && f.a && re.test(f.q))?.a || '';

  function zonesText(s) {
    const zs = (s.shippingZones || []).filter((z) => z.mode === 'envio' && (z.provinces || []).length);
    if (!zs.length) return '';
    return zs.map((z) => {
      const free = Shipping ? Shipping.rateFor(z, 0) === 0 && Shipping.rateFor(z, 100000) === 0 : false;
      // Si el nombre de la zona no es un lugar ("Envío y montaje 24/48 h"), se usan sus provincias
      const label = /\d|env[ií]o|zona/i.test(z.name) ? join(z.provinces) : z.name;
      return `${label}${z.eta ? `, con entrega en ${z.eta}` : ''}${free ? ', sin coste de envío' : ''}`;
    }).join('; ');
  }
  function payText(s) {
    const m = [];
    if (s.payCod !== false) m.push('al recibir el pedido, en efectivo o con tarjeta (datáfono)');
    if (s.payStripe === true) m.push('con tarjeta online al hacer el pedido');
    if (s.payBizum !== false) m.push('por Bizum');
    return m.length ? `Puedes pagar ${join(m)}. No ofrecemos pago a plazos.` : '';
  }

  function faqs(p, s) {
    const out = [];
    const medidas = spec(p, /^medidas$/i);
    if (p.sizes?.length > 1) out.push({ q: `¿En qué medidas está disponible el ${p.type ? p.type.toLowerCase() : 'producto'}?`, a: `En ${join(p.sizes.map((x) => x.label))}. El precio cambia según la medida y lo ves al elegirla.` });
    else if (medidas) out.push({ q: '¿Qué medidas tiene?', a: medidas + '.' });
    if (p.finishes?.length > 1) {
      // "Gris · Chaise a la izquierda" → colores por un lado y orientación por otro
      const col = [...new Set(p.finishes.map((f) => f.split(' · ')[0]))];
      const ori = [...new Set(p.finishes.map((f) => f.split(' · ')[1]).filter(Boolean))].map((o) => o.toLowerCase());
      out.push({ q: '¿Qué acabados o colores hay?', a: `${join(col)}.${ori.length > 1 ? ` Puedes elegirlo con ${ori.join(' o ')}.` : ''}` });
    }
    const z = zonesText(s);
    if (z) out.push({ q: '¿Hacéis el envío y el montaje en mi zona?', a: `Hacemos envío y montaje en: ${z}. Si estás en otra provincia, consúltanos y lo miramos.` });
    const pay = payText(s);
    if (pay) out.push({ q: '¿Cómo se paga?', a: pay });
    const old = general(s, /viejo|retir/i);
    if (old) out.push({ q: '¿Os lleváis el mueble o el colchón viejo?', a: old });
    const g = general(s, /garant/i);
    if (g) out.push({ q: '¿Qué garantía tiene?', a: g });
    if (s.returnDays > 0) out.push({ q: '¿Puedo devolverlo?', a: `Sí, tienes ${s.returnDays} días naturales desde la entrega para desistir de la compra, con el producto sin usar y en su embalaje original.` });
    return out;
  }

  // Precios vivos en guías y artículos: {{precio:slug}}, {{precio:slug:135x190}} y {{suma:slugA+slugB:135x190}}.
  // Se calculan con el precio actual de cada ficha, así un artículo nunca muestra un precio desfasado.
  const eur = (n) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';
  function priceOf(products, slug, size) {
    const p = (products || []).find((x) => x.slug === slug && x.active !== false);
    if (!p) return null;
    if (!size) return +p.price || null;
    const z = (p.sizes || []).find((x) => String(x.label).toLowerCase() === String(size).toLowerCase());
    return z ? +z.price || null : null;
  }
  function prices(text, products) {
    return String(text || '')
      .replace(/\{\{precio:([a-z0-9-]+)(?::([0-9x]+))?\}\}/gi, (m, slug, size) => { const v = priceOf(products, slug, size); return v ? eur(v) : 'consultar precio'; })
      .replace(/\{\{suma:([a-z0-9+-]+):([0-9x]+)\}\}/gi, (m, list, size) => {
        const vs = list.split('+').map((sl) => priceOf(products, sl, size));
        return vs.every(Boolean) ? eur(vs.reduce((a, b) => a + b, 0)) : 'consultar precio';
      });
  }

  const api = { faqs, zonesText, payText, prices };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PInfo = api;
})(typeof window !== 'undefined' ? window : globalThis);
