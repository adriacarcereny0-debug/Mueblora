// Avisos de pedidos al cliente y a la tienda.
// Email: cualquier servidor SMTP (Gmail, Outlook, Brevo, el de tu dominio...).
//   SMTP_HOST, SMTP_PORT (465 o 587), SMTP_USER, SMTP_PASS, MAIL_FROM (opcional)
// SMS: Twilio. TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM (número o nombre remitente)
const env = process.env;

const eur = (n) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(n || 0);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function status() {
  return {
    email: !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
    sms: !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_FROM)
  };
}

// Teléfono a formato internacional (+34 por defecto para números españoles)
function normPhone(p) {
  let s = String(p || '').replace(/[^\d+]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (!s.startsWith('+') && /^[6789]\d{8}$/.test(s)) s = '+34' + s;
  return /^\+\d{8,15}$/.test(s) ? s : '';
}
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || ''));

let transport;
function mailer() {
  if (!transport) {
    const nodemailer = require('nodemailer');
    const port = +env.SMTP_PORT || 465;
    transport = nodemailer.createTransport({
      host: env.SMTP_HOST, port, secure: port === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000
    });
  }
  return transport;
}

async function sendEmail(to, subject, text, html, storeName) {
  const from = env.MAIL_FROM || `"${(storeName || 'Tienda').replace(/"/g, '')}" <${env.SMTP_USER}>`;
  await mailer().sendMail({ from, to, subject, text, html });
}

async function sendSms(to, body) {
  const auth = Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString('base64');
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(env.TWILIO_ACCOUNT_SID)}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ To: to, From: env.TWILIO_FROM, Body: body }),
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(j.message || 'Error ' + r.status);
  }
}

const payText = (o, s) => o.payment === 'stripe'
  ? `Pagado con tarjeta online (${eur(o.total)}).`
  : o.payment === 'bizum'
  ? (s.bizumPhone ? `Pago por Bizum: envía ${eur(o.total)} al ${s.bizumPhone} indicando el pedido ${o.id}.` : 'Pago por Bizum: te enviaremos el número para hacer el Bizum.')
  : `Pago contra reembolso: pagas ${eur(o.total)} al recibir el pedido, en efectivo o con tarjeta.`;

// Textos de cada aviso
function compose(event, o, s, base) {
  const shop = s.storeName || 'la tienda';
  const first = (o.customer.name || '').split(' ')[0];
  const track = base ? `${base}/seguimiento/${o.id}` : '';
  const lines = o.items.map((i) => `${i.qty} x ${i.name}${[i.size, i.finish].filter(Boolean).length ? ` (${[i.size, i.finish].filter(Boolean).join(', ')})` : ''}${i.extras?.length ? ` + ${i.extras.map((e) => e.name).join(', ')}` : ''} — ${eur(i.price * i.qty)}`);
  const T = {
    nuevo: {
      subject: `Pedido ${o.id} recibido`,
      intro: `Hola ${first}, hemos recibido tu pedido ${o.id}. Te llamaremos para acordar el día de entrega.`,
      sms: `${shop}: hemos recibido tu pedido ${o.id} (${eur(o.total)}). ${o.payment === 'bizum' && s.bizumPhone ? `Bizum al ${s.bizumPhone}. ` : ''}Te llamaremos para la entrega.`
    },
    confirmado: {
      subject: `Pedido ${o.id} confirmado`,
      intro: `Hola ${first}, tu pedido ${o.id} está confirmado y lo estamos preparando.`,
      sms: `${shop}: tu pedido ${o.id} está confirmado. Te avisamos cuando salga a reparto.`
    },
    'en reparto': {
      subject: `Tu pedido ${o.id} está en reparto`,
      intro: `Hola ${first}, tu pedido ${o.id} ha salido a reparto. El repartidor te llamará antes de llegar.`,
      sms: `${shop}: tu pedido ${o.id} está en reparto. Te llamaremos antes de llegar.${o.payment === 'contrareembolso' ? ` Importe a pagar: ${eur(o.total)} (efectivo o tarjeta).` : ''}`
    },
    entregado: {
      subject: `Pedido ${o.id} entregado`,
      intro: `Hola ${first}, tu pedido ${o.id} se ha entregado. Gracias por tu compra. Si tienes cualquier problema, contesta a este correo.`,
      sms: `${shop}: tu pedido ${o.id} se ha entregado. ¡Gracias por tu compra!`
    },
    cancelado: {
      subject: `Pedido ${o.id} cancelado`,
      intro: `Hola ${first}, tu pedido ${o.id} se ha cancelado. Si no lo esperabas, escríbenos y lo revisamos.`,
      sms: `${shop}: tu pedido ${o.id} se ha cancelado. Si tienes dudas, llámanos al ${s.phone || ''}.`
    }
  }[event];
  if (!T) return null;
  const contact = [s.phone && `Teléfono: ${s.phone}`, s.email && `Email: ${s.email}`].filter(Boolean).join(' · ');
  const totals = [
    `Subtotal: ${eur(o.subtotal)}`,
    o.discount ? `Descuento${o.coupon ? ` (${o.coupon})` : ''}: -${eur(o.discount)}` : '',
    `Envío: ${o.shipping ? eur(o.shipping) : 'Gratis'}`,
    o.paymentFee ? `Recargo contra reembolso: ${eur(o.paymentFee)}` : '',
    `Total: ${eur(o.total)}`
  ].filter(Boolean);
  const showDetail = event === 'nuevo' || event === 'confirmado';
  const text = [
    T.intro, '',
    ...(showDetail ? [...lines, '', ...totals, '', payText(o, s), '',
      `Entrega en: ${[o.customer.address, o.customer.zip, o.customer.city, o.customer.province].filter(Boolean).join(', ')}`,
      o.eta ? `Plazo estimado: ${o.eta}` : '', ''] : []),
    track ? `Estado del pedido: ${track}` : '', '',
    shop, contact
  ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1b1b1b;font-size:15px;line-height:1.5">
  <p style="font-size:20px;font-weight:bold;letter-spacing:.05em;text-transform:uppercase;margin:0 0 20px">${esc(shop)}</p>
  <p>${esc(T.intro)}</p>
  ${showDetail ? `<table style="width:100%;border-collapse:collapse;margin:16px 0">${o.items.map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e3e3e3">${i.qty} × ${esc(i.name)}<br><span style="color:#6b6b6b;font-size:13px">${esc([i.size, i.finish].filter(Boolean).join(' · '))}${i.extras?.length ? ' + ' + esc(i.extras.map((e) => e.name).join(', ')) : ''}</span></td><td style="padding:8px 0;border-bottom:1px solid #e3e3e3;text-align:right;white-space:nowrap">${eur(i.price * i.qty)}</td></tr>`).join('')}
    ${totals.map((t, k) => `<tr><td style="padding:4px 0;${k === totals.length - 1 ? 'font-weight:bold;font-size:17px' : ''}">${esc(t.split(':')[0])}</td><td style="padding:4px 0;text-align:right;${k === totals.length - 1 ? 'font-weight:bold;font-size:17px' : ''}">${esc(t.split(': ').slice(1).join(': '))}</td></tr>`).join('')}</table>
  <p style="background:#f3f3f1;padding:12px 14px">${esc(payText(o, s))}</p>
  <p><strong>Entrega:</strong> ${esc([o.customer.address, o.customer.zip, o.customer.city, o.customer.province].filter(Boolean).join(', '))}${o.eta ? `<br><strong>Plazo estimado:</strong> ${esc(o.eta)}` : ''}</p>` : ''}
  ${track ? `<p><a href="${esc(track)}" style="display:inline-block;background:#1b1b1b;color:#fff;text-decoration:none;padding:12px 20px;font-weight:bold">Ver estado del pedido</a></p>` : ''}
  <p style="color:#6b6b6b;font-size:13px;margin-top:28px;border-top:1px solid #e3e3e3;padding-top:12px">${esc(shop)}${s.address ? ' · ' + esc(s.address) : ''}<br>${esc(contact)}</p></div>`;
  return { subject: `${T.subject} · ${shop}`, text, html, sms: T.sms.slice(0, 300) };
}

const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('Tiempo de espera agotado')), ms))]);

// Envía los avisos de un pedido y los anota en order.notifications
async function notifyOrder(event, o, s, base) {
  const cfg = status();
  const statuses = s.notifyStatuses || [];
  const jobs = [];
  const msg = compose(event, o, s, base);
  if (msg && statuses.includes(event)) {
    if (s.notifyEmail !== false && cfg.email && validEmail(o.customer.email)) jobs.push(['email', o.customer.email, () => sendEmail(o.customer.email, msg.subject, msg.text, msg.html, s.storeName)]);
    const ph = normPhone(o.customer.phone);
    if (s.notifySms !== false && cfg.sms && ph) jobs.push(['sms', ph, () => sendSms(ph, msg.sms)]);
  }
  // Aviso a la tienda de pedido nuevo
  if (event === 'nuevo') {
    const subj = `Nuevo pedido ${o.id} · ${eur(o.total)} · ${o.payment === 'stripe' ? 'PAGADO con tarjeta online' : o.payment === 'bizum' ? 'Bizum' : 'Pago al recibir'}`;
    const body = [`Pedido ${o.id} de ${o.customer.name} (${o.customer.phone}${o.customer.email ? ', ' + o.customer.email : ''})`, '',
      ...o.items.map((i) => `${i.qty} x ${i.name} ${[i.size, i.finish].filter(Boolean).join(' ')}${i.extras?.length ? ' + ' + i.extras.map((e) => e.name).join(', ') : ''}`), '',
      `Total: ${eur(o.total)} · Envío: ${o.shippingMethod || ''}`,
      `Dirección: ${[o.customer.address, o.customer.zip, o.customer.city, o.customer.province].filter(Boolean).join(', ')}`,
      o.notes ? `Notas: ${o.notes}` : '', base ? `Panel: ${base}/admin#orders` : ''].filter((x) => x !== undefined).join('\n');
    const oe = s.ownerNotifyEmail || '';
    if (cfg.email && validEmail(oe)) jobs.push(['email-tienda', oe, () => sendEmail(oe, subj, body, undefined, s.storeName)]);
    const op = normPhone(s.ownerNotifySms);
    if (cfg.sms && op) jobs.push(['sms-tienda', op, () => sendSms(op, `${s.storeName || 'Tienda'}: nuevo pedido ${o.id} de ${o.customer.name}, ${eur(o.total)} (${o.payment === 'stripe' ? 'pagado con tarjeta' : o.payment === 'bizum' ? 'Bizum' : 'reembolso'}).`)]);
  }
  if (!jobs.length) return [];
  const results = await Promise.all(jobs.map(async ([channel, to, fn]) => {
    try { await withTimeout(fn(), 9000); return { at: new Date().toISOString(), event, channel, to, ok: true }; }
    catch (e) { console.error('Aviso', channel, to, e.message); return { at: new Date().toISOString(), event, channel, to, ok: false, error: String(e.message).slice(0, 200) }; }
  }));
  o.notifications = [...(o.notifications || []), ...results].slice(-30);
  return results;
}

async function sendTest(channel, to, s) {
  const shop = s.storeName || 'Tienda';
  if (channel === 'email') {
    if (!status().email) throw new Error('El email no está configurado (faltan SMTP_HOST, SMTP_USER y SMTP_PASS en Vercel).');
    if (!validEmail(to)) throw new Error('Email no válido');
    await withTimeout(sendEmail(to, `Prueba de avisos · ${shop}`, `Si lees esto, los avisos por email de ${shop} funcionan.`, undefined, shop), 10000);
  } else {
    if (!status().sms) throw new Error('El SMS no está configurado (faltan TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN y TWILIO_FROM en Vercel).');
    const ph = normPhone(to);
    if (!ph) throw new Error('Teléfono no válido');
    await withTimeout(sendSms(ph, `${shop}: prueba de avisos por SMS. Funciona.`), 10000);
  }
}

module.exports = { status, notifyOrder, sendTest, compose, normPhone };
