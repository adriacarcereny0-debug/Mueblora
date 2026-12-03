// Cálculo de envíos por zonas. Lo usan la tienda, el panel y el servidor,
// así el precio que ve el cliente es siempre el mismo que se cobra.
(function (root) {
  const PROVINCES = ['A Coruña', 'Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Barcelona', 'Bizkaia',
    'Burgos', 'Cáceres', 'Cádiz', 'Cantabria', 'Castellón', 'Ceuta', 'Ciudad Real', 'Córdoba', 'Cuenca', 'Gipuzkoa', 'Girona',
    'Granada', 'Guadalajara', 'Huelva', 'Huesca', 'Illes Balears', 'Jaén', 'La Rioja', 'Las Palmas', 'León', 'Lleida', 'Lugo',
    'Madrid', 'Málaga', 'Melilla', 'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife',
    'Segovia', 'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Zamora', 'Zaragoza'];
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.round(x * 100) / 100 : 0; };
  const eur = (v) => Number(v || 0).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });

  const zones = (s) => (Array.isArray(s.shippingZones) ? s.shippingZones : []);
  const zoneFor = (s, province) => (province ? zones(s).find((z) => (z.provinces || []).some((p) => norm(p) === norm(province))) : null) || null;
  const sortedRates = (z) => (z.rates || []).map((r) => ({ from: n(r.from), cost: n(r.cost) })).sort((a, b) => a.from - b.from);

  function rateFor(z, subtotal) {
    const rs = sortedRates(z);
    let cost = rs.length ? rs[0].cost : 0;
    for (const r of rs) if (subtotal >= r.from) cost = r.cost;
    return cost;
  }

  // Texto tipo "20,00 € · 30,00 € en pedidos desde 300,00 €"
  function rateText(z) {
    const rs = sortedRates(z);
    if (!rs.length || rs.every((r) => r.cost === 0)) return 'gratis';
    return rs.map((r, i) => {
      const c = r.cost ? eur(r.cost) : 'gratis';
      return i === 0 && r.from === 0 ? c : `${c} en pedidos desde ${eur(r.from)}`;
    }).join(' · ');
  }

  // Estado del envío a una provincia: ok | consultar | no | sin-provincia
  function quote(s, province, subtotal, method) {
    if (!province) return { status: 'sin-provincia' };
    const z = zoneFor(s, province);
    if (!z || z.mode === 'no') return { status: 'no', zone: z };
    if (z.mode === 'consultar') return { status: 'consultar', zone: z };
    const opt = (v) => (v === '' || v == null ? null : n(v));
    const expressCost = opt(z.expressCost), assemblyCost = opt(z.assemblyCost);
    const extra = { expressCost, assemblyCost };
    if (method === 'express' && expressCost != null) {
      return { status: 'ok', zone: z, method: 'express', cost: expressCost, label: s.expressShippingLabel || 'Entrega exprés', eta: s.expressEta || '24/48 h', ...extra };
    }
    if (method === 'montaje' && assemblyCost != null) {
      return { status: 'ok', zone: z, method: 'montaje', cost: assemblyCost, label: s.assemblyShippingLabel || 'Envío + montaje', eta: z.eta || '', ...extra };
    }
    return { status: 'ok', zone: z, method: 'standard', cost: rateFor(z, subtotal), label: s.standardShippingLabel || 'Envío estándar', eta: z.eta || '', ...extra };
  }

  // Si todas las zonas con envío regalan el envío desde el mismo importe, lo devuelve (para la barra del carrito)
  function commonFree(s) {
    const zs = zones(s).filter((z) => z.mode === 'envio' && (z.provinces || []).length);
    if (!zs.length) return 0;
    const fr = zs.map((z) => { const rs = sortedRates(z); const f = rs.find((r) => r.cost === 0 && r.from > 0); return rs.some((r) => r.cost > 0) ? (f ? f.from : -1) : 0; });
    const paid = fr.filter((x) => x !== 0);
    return paid.length && paid.every((x) => x > 0 && x === paid[0]) ? paid[0] : 0;
  }

  // Convierte los ajustes antiguos (un precio único + plazo por provincia) en zonas
  function zonesFromLegacy(s) {
    const exp = s.expressEnabled ? String(s.expressZones || '').split(',').map(norm).filter(Boolean) : [];
    const rates = [{ from: 0, cost: n(s.standardShippingCost) }];
    if (n(s.freeShippingFrom) > 0 && n(s.standardShippingCost) > 0) rates.push({ from: n(s.freeShippingFrom), cost: 0 });
    const groups = new Map();
    const provs = Array.isArray(s.provinces) && s.provinces.length ? s.provinces : PROVINCES.map((name) => ({ name, eta: '' }));
    for (const p of provs) {
      const no = p.eta === 'no';
      const hasExp = !no && (exp.length ? exp.includes(norm(p.name)) : !!s.expressEnabled);
      const key = no ? 'no' : `${p.eta}|${hasExp}`;
      if (!groups.has(key)) groups.set(key, { eta: no ? '' : p.eta, no, hasExp, provinces: [] });
      groups.get(key).provinces.push(p.name);
    }
    let i = 0;
    return [...groups.values()].map((g) => ({
      id: 'z' + (++i),
      name: g.no ? 'Sin envío' : g.provinces.length === 1 ? g.provinces[0] : `Envío ${g.eta || 'estándar'}`,
      mode: g.no ? 'no' : 'envio',
      eta: g.eta,
      rates: g.no ? [] : rates.map((r) => ({ ...r })),
      expressCost: g.hasExp ? n(s.expressShippingCost) : null,
      provinces: g.provinces
    }));
  }

  const api = { PROVINCES, norm, eur, zoneFor, rateFor, rateText, quote, commonFree, zonesFromLegacy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Shipping = api;
})(typeof window !== 'undefined' ? window : globalThis);
