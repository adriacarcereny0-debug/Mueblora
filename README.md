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
| `DATA_DIR` | `./data` | Dónde se guarda `db.json` |
| `UPLOAD_DIR` | `./uploads` | Dónde se guardan las fotos subidas |

## Qué incluye

**Tienda** (`public/`): barra de anuncio, cinta de confianza, menú por categorías, portada, «Compra por categoría», más vendidos, configurador de packs con precio en vivo, test de colchón de 3 preguntas, filas por categoría, bloque de garantías, opiniones, comprobador de código postal, exposición, FAQ, carrito lateral con regalo por importe, checkout con pago contra reembolso, Bizum o transferencia, y botón de WhatsApp.

**Panel /admin**: resumen de ventas, pedidos (estados, notas internas, llamar o escribir por WhatsApp), productos (fotos, medidas con precio, acabados, PVP tachado, stock, visibilidad, duplicar), categorías, todos los textos y ajustes de la tienda, y copia de seguridad (exportar o importar JSON).

Los datos se guardan en `data/db.json`, que se crea la primera vez a partir de `data/seed.js` (productos de ejemplo). Para desplegar hace falta un hosting con disco persistente (VPS, Railway, Render con disco, etc.).
