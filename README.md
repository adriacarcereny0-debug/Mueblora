# Moblervia

Tienda online de muebles y descanso (canapés, colchones, packs, sofás, dormitorio, salón) con panel de administración.

## Arrancar

```bash
npm install
ADMIN_PASSWORD="una-contraseña-segura" npm start
```

- Tienda: http://localhost:3000
- Panel: http://localhost:3000/admin (solo contraseña; sin `ADMIN_PASSWORD` es `moblervia`)

## Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `ADMIN_PASSWORD` | `moblervia` | Contraseña del panel (**cámbiala en producción**) |
| `SESSION_SECRET` | aleatorio en `data/.secret` | Firma de la sesión |
| `DATABASE_URL` | — | Conexión a Postgres (obligatoria en Vercel) |
| `DATA_DIR` | `./data` | Dónde se guarda `db.json` |
| `UPLOAD_DIR` | `./uploads` | Dónde se guardan las fotos subidas |

## Qué incluye

**Tienda** (`public/`): barra de anuncio, cinta de confianza, menú por categorías, portada, «Compra por categoría», más vendidos, configurador de packs con precio en vivo, test de colchón de 3 preguntas, filas por categoría, bloque de garantías, opiniones, comprobador de código postal, exposición, FAQ, carrito lateral con regalo por importe, checkout con pago contra reembolso (efectivo) o Bizum, y botón de WhatsApp.

**Panel /admin**: resumen de ventas, pedidos (estados, notas internas, llamar o escribir por WhatsApp), productos (fotos, medidas con precio, acabados, PVP tachado, stock, visibilidad, duplicar), categorías, todos los textos y ajustes de la tienda, y copia de seguridad (exportar o importar JSON).

## Datos

- **Con `DATABASE_URL`** (Postgres, p. ej. Neon): productos, pedidos, ajustes e imágenes se guardan en la base de datos. Las tablas se crean solas la primera vez, con los productos de ejemplo de `data/seed.js`.
- **Sin `DATABASE_URL`**: se guardan en `data/db.json` y `uploads/` (solo para uso local o un servidor con disco).

## Vercel

El proyecto ya está preparado (`vercel.json` + `api/index.js`). En Vercel define estas variables:

- `DATABASE_URL`: obligatoria para que los datos no se pierdan (en Vercel no hay disco persistente).
- `ADMIN_PASSWORD`: contraseña del panel.
- `SESSION_SECRET`: cualquier texto largo y aleatorio.

## Avisos de pedidos por email y SMS

Cuando un cliente hace un pedido, o cambias su estado en el panel, se le avisa al email y al
teléfono que puso al comprar. También puedes recibir tú un aviso de cada pedido nuevo.
Se activa en **/admin → Ajustes → Avisos de pedidos** y se configura con estas variables en Vercel
(Project → Settings → Environment Variables; después, volver a desplegar):

| Variable | Ejemplo con Gmail | Para qué |
|---|---|---|
| `SMTP_HOST` | `smtp.gmail.com` | Servidor de correo |
| `SMTP_PORT` | `465` | Puerto (465 o 587) |
| `SMTP_USER` | `tucuenta@gmail.com` | Cuenta que envía |
| `SMTP_PASS` | contraseña de aplicación | En Gmail: Cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones |
| `MAIL_FROM` | `"Moblervia" <tucuenta@gmail.com>` | Opcional |
| `TWILIO_ACCOUNT_SID` | `AC…` | SMS con Twilio (twilio.com) |
| `TWILIO_AUTH_TOKEN` | `…` | |
| `TWILIO_FROM` | `Moblervia` o `+34…` | Remitente del SMS |

Si un aviso falla, el pedido se guarda igual y el error aparece en el detalle del pedido.
