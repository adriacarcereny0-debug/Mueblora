// Textos legales: Política de cookies (nueva) y Política de privacidad. Se aplican por la API del panel.
// Uso: B=https://www.moblervia.com PW=<contraseña del panel> node scripts/legal-content.js
// No contienen datos de empresa inventados: remiten al Aviso legal para el titular y el contacto.
const B = process.env.B || 'http://localhost:3123';
const PW = process.env.PW;

const COOKIES = `Esta página explica qué cookies y tecnologías parecidas usa esta tienda, para qué sirven y cómo puedes aceptarlas, rechazarlas o cambiar tu elección en cualquier momento.

## ¿Qué son las cookies?
Son pequeños archivos o datos que una web guarda en tu navegador para recordar información entre una página y otra o entre visitas. Algunas son imprescindibles para que la tienda funcione; otras solo se usan si das tu consentimiento.

## Cookies necesarias (no requieren consentimiento)
Se usan para prestar el servicio que pides y no se usan para publicidad.
- **moblervia_cart** (almacenamiento local del navegador): guarda los productos de tu carrito. Se conserva hasta que vacías el carrito o borras los datos del navegador.
- **mb_consent** (almacenamiento local): recuerda si has aceptado o rechazado las cookies opcionales, para no volver a preguntarte. Se conserva hasta que borras los datos del navegador.
- **mb_paying** (almacenamiento de sesión): solo cuando pagas con tarjeta, para mostrarte la confirmación del pedido al volver de la pasarela de pago. Se borra al cerrar la pestaña.

## Cookies de publicidad (solo con tu consentimiento)
Si las aceptas, cargamos el **píxel de Meta** (Facebook e Instagram), de Meta Platforms Ireland Ltd. Sirve para medir los resultados de nuestros anuncios y mostrarte publicidad de nuestros productos en esas redes.
- **_fbp** (propia, creada por el píxel de Meta): identifica el navegador para medir visitas y anuncios. Duración: 3 meses.
- **_fbc** (propia, creada por el píxel de Meta): solo si llegas desde un anuncio; guarda el identificador del clic. Duración: 3 meses.
- **fr** y otras del dominio facebook.com (de terceros): publicidad y medición de Meta. Duración: hasta 3 meses.
Cuando haces un pedido y has aceptado estas cookies, también comunicamos a Meta la compra (importe, productos y tus datos de contacto cifrados) para medir los anuncios. Si las rechazas, no enviamos nada a Meta.
Meta puede tratar estos datos fuera del Espacio Económico Europeo. Más información en la política de privacidad de Meta: facebook.com/privacy/policy.

## Pago con tarjeta
Si eliges pagar con tarjeta online, te enviamos a la página de pago de Stripe, que usa sus propias cookies necesarias para procesar el pago de forma segura y prevenir el fraude. Puedes consultarlas en stripe.com/es/cookies-policy.

## Cómo aceptar, rechazar o cambiar tu elección
La primera vez que entras te mostramos un aviso con tres opciones: **Aceptar todas**, **Rechazar** o **Configurar**. Rechazar es igual de fácil que aceptar y la tienda funciona igual.
Puedes cambiar tu elección cuando quieras con el enlace **Configurar cookies** que está al pie de todas las páginas. Si retiras tu consentimiento, borramos las cookies de publicidad propias y dejamos de cargar el píxel.
También puedes borrar o bloquear las cookies desde la configuración de tu navegador (Chrome, Safari, Firefox, Edge). Si bloqueas también el almacenamiento local, el carrito no funcionará.

## Más información
El responsable de esta web y sus datos de contacto figuran en el [Aviso legal](/pagina/aviso-legal). Sobre cómo tratamos tus datos personales, consulta la [Política de privacidad](/pagina/privacidad).
Podemos actualizar esta política si cambian las cookies que usamos; si añadimos cookies opcionales nuevas, te volveremos a pedir el consentimiento.`;

const PRIVACIDAD = `En esta página te explicamos qué datos personales tratamos cuando compras o navegas en esta tienda, para qué los usamos y qué derechos tienes, de acuerdo con el Reglamento General de Protección de Datos (RGPD) y la Ley Orgánica 3/2018 (LOPDGDD).

## Responsable del tratamiento
El responsable es el titular de esta tienda, cuyos datos identificativos y de contacto figuran en el [Aviso legal](/pagina/aviso-legal).

## Qué datos tratamos
- **Pedidos:** nombre, teléfono, email, dirección de entrega, provincia, los productos que compras, la forma de pago y las notas que nos dejes.
- **Pagos con tarjeta online:** los datos de la tarjeta los introduces directamente en la pasarela de Stripe; nosotros no los vemos ni los guardamos.
- **Newsletter:** tu email, solo si marcas la casilla para recibir ofertas.
- **Navegación:** las cookies que aceptes, según la [Política de cookies](/pagina/politica-cookies).

## Para qué los usamos y con qué base legal
- **Gestionar tu pedido** (preparación, entrega, montaje, cobro, avisos del estado del pedido y atención de incidencias, devoluciones y garantía). Base legal: la ejecución del contrato de compra.
- **Cumplir obligaciones legales**, como las fiscales y contables. Base legal: obligación legal.
- **Enviarte ofertas por email**, solo si te suscribes. Base legal: tu consentimiento, que puedes retirar en cualquier momento.
- **Medir nuestros anuncios en Meta**, solo si aceptas las cookies de publicidad. Base legal: tu consentimiento.
No tomamos decisiones automatizadas ni elaboramos perfiles con efectos jurídicos sobre ti.

## Cuánto tiempo los conservamos
Los datos de los pedidos se conservan mientras sean necesarios para la entrega, la garantía y las posibles reclamaciones y, después, durante los plazos que exige la ley (por ejemplo, 6 años para la documentación contable). Los datos de la newsletter se conservan hasta que te des de baja.

## A quién se comunican
No vendemos tus datos. Solo los comunicamos a quien los necesita para prestar el servicio:
- Los profesionales de transporte y montaje que entregan tu pedido.
- Los proveedores técnicos de la tienda: alojamiento web (Vercel), base de datos (Neon), envío de emails y SMS de aviso del pedido, y la pasarela de pago Stripe si pagas con tarjeta.
- Meta, solo si aceptas las cookies de publicidad.
- Las administraciones públicas cuando lo exija la ley.
Algunos de estos proveedores pueden tratar datos fuera del Espacio Económico Europeo; en ese caso lo hacen con las garantías previstas en el RGPD, como las cláusulas contractuales tipo de la Comisión Europea.

## Tus derechos
Puedes pedir el acceso, la rectificación o la supresión de tus datos, oponerte a su tratamiento, solicitar su limitación o su portabilidad y retirar tu consentimiento en cualquier momento, escribiéndonos a los datos de contacto que figuran en el [Aviso legal](/pagina/aviso-legal). Te responderemos en el plazo máximo de un mes.
Si consideras que no hemos atendido bien tu solicitud, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (aepd.es).`;

(async () => {
  const L = await fetch(B + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: PW }) });
  if (!L.ok) throw new Error('login ' + L.status);
  const ck = L.headers.get('set-cookie').split(';')[0];
  const H = { 'content-type': 'application/json', cookie: ck };
  const d = await (await fetch(B + '/api/admin/data', { headers: { cookie: ck } })).json();

  const priv = d.pages.find((p) => p.slug === 'privacidad');
  if (priv) {
    const r = await fetch(B + '/api/admin/pages/' + priv.id, { method: 'PUT', headers: H, body: JSON.stringify({ ...priv, title: 'Política de privacidad', content: PRIVACIDAD, footer: true, active: true }) });
    console.log('privacidad', r.status);
  }
  const ex = d.pages.find((p) => p.slug === 'politica-cookies');
  const body = { title: 'Política de cookies', slug: 'politica-cookies', kind: 'info', content: COOKIES, footer: true, active: true };
  const r = ex
    ? await fetch(B + '/api/admin/pages/' + ex.id, { method: 'PUT', headers: H, body: JSON.stringify({ ...ex, ...body }) })
    : await fetch(B + '/api/admin/pages', { method: 'POST', headers: H, body: JSON.stringify(body) });
  console.log('politica-cookies', r.status);
})().catch((e) => { console.error(e.message); process.exit(1); });
