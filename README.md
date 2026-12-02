# Moblervia

Tienda online de muebles y descanso (canapés, colchones, packs, sofás, dormitorio, salón) con panel de administración.

## Arrancar

```bash
npm install
ADMIN_PASSWORD="una-contraseña-segura" npm start
```

- Tienda: http://localhost:3000
- Panel: http://localhost:3000/admin (usuario `admin`; sin `ADMIN_PASSWORD` la contraseña es `moblervia`)

## Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto del servidor |
| `ADMIN_USER` | `admin` | Usuario del panel |
| `ADMIN_PASSWORD` | `moblervia` | Contraseña del panel (**cámbiala en producción**) |
| `SESSION_SECRET` | aleatorio en `data/.secret` | Firma de la sesión |
| `DATABASE_URL` | — | Conexión a Postgres (obligatoria en Vercel) |
| `DATA_DIR` | `./data` | Dónde se guarda `db.json` |
| `UPLOAD_DIR` | `./uploads` | Dónde se guardan las fotos subidas |

## Qué incluye

**Tienda** (`public/`): barra de anuncio, cinta de confianza, menú por categorías, portada, «Compra por categoría», más vendidos, configurador de packs con precio en vivo, test de colchón de 3 preguntas, filas por categoría, bloque de garantías, opiniones, comprobador de código postal, exposición, FAQ, carrito lateral con regalo por importe, checkout con pago contra reembolso, Bizum o transferencia, y botón de WhatsApp.

**Panel /admin**: resumen de ventas, pedidos (estados, notas internas, llamar o escribir por WhatsApp), productos (fotos, medidas con precio, acabados, PVP tachado, stock, visibilidad, duplicar), categorías, todos los textos y ajustes de la tienda, y copia de seguridad (exportar o importar JSON).

## Datos

- **Con `DATABASE_URL`** (Postgres, p. ej. Neon): productos, pedidos, ajustes e imágenes se guardan en la base de datos. Las tablas se crean solas la primera vez, con los productos de ejemplo de `data/seed.js`.
- **Sin `DATABASE_URL`**: se guardan en `data/db.json` y `uploads/` (solo para uso local o un servidor con disco).

## Vercel

El proyecto ya está preparado (`vercel.json` + `api/index.js`). En Vercel define estas variables:

- `DATABASE_URL`: obligatoria para que los datos no se pierdan (en Vercel no hay disco persistente).
- `ADMIN_PASSWORD`: contraseña del panel.
- `SESSION_SECRET`: cualquier texto largo y aleatorio.
