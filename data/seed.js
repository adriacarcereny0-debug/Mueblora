// Datos iniciales de ejemplo. Se copian a data/db.json la primera vez que arranca el servidor.
// Todo es editable desde /admin.

const categories = [
  { id: 'canapes', name: 'Canapés abatibles', description: 'Gran capacidad de almacenaje bajo la cama, fabricados en madera.' },
  { id: 'colchones', name: 'Colchones', description: 'Viscoelásticos, muelles ensacados y espumas de alta densidad.' },
  { id: 'packs', name: 'Packs', description: 'Canapé o cama + colchón a precio cerrado.' },
  { id: 'camas', name: 'Camas y somieres', description: 'Somieres, bases tapizadas, cabeceros y literas.' },
  { id: 'sofas', name: 'Sofás', description: 'Sofás, chaise longue, rinconeras y sofás cama.' },
  { id: 'dormitorio', name: 'Dormitorio', description: 'Armarios, cómodas y mesitas de noche.' },
  { id: 'salon', name: 'Salón y comedor', description: 'Mesas, aparadores y muebles de TV.' },
  { id: 'ofertas', name: 'Ofertas', description: 'Outlet y últimas unidades con descuento.' }
].map((c, i) => ({ ...c, slug: c.id, image: '', order: i, active: true }));

const bedSizes = (base) => [
  { label: '90x190', price: base },
  { label: '105x190', price: base + 20 },
  { label: '135x190', price: base + 50 },
  { label: '150x190', price: base + 70 },
  { label: '160x200', price: base + 100 }
];
const woodFinishes = ['Blanco', 'Roble natural', 'Wengué', 'Cerezo', 'Gris ártico'];
const sofaFinishes = ['Gris perla', 'Beige arena', 'Azul noche'];

let n = 0;
const p = (o) => {
  n++;
  const slug = o.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return {
    id: 'p' + String(n).padStart(3, '0'),
    slug,
    description: '',
    images: [],
    finishes: [],
    sizes: [],
    comparePrice: null,
    featured: false,
    bestseller: false,
    active: true,
    stock: 20,
    ...o,
    price: o.sizes && o.sizes.length ? Math.min(...o.sizes.map((s) => s.price)) : o.price
  };
};

const products = [
  // Canapés
  p({ name: 'Canapé abatible Nórdico de madera', type: 'Canapé abatible', categoryId: 'canapes', sizes: bedSizes(159), comparePrice: 199, finishes: woodFinishes, featured: true,
      description: 'Canapé abatible fabricado en tablero de madera de 25 mm, con apertura asistida por pistones de gas y fondo transpirable. Se entrega montado.' }),
  p({ name: 'Canapé abatible Maxi gran capacidad', type: 'Canapé abatible', categoryId: 'canapes', sizes: bedSizes(189), comparePrice: 239, finishes: woodFinishes,
      description: 'Altura de 35 cm de almacenaje útil, tapa de 3D transpirable y esquinas reforzadas.' }),
  // Colchones
  p({ name: 'Colchón Viscoelástico Essential', type: 'Colchón', categoryId: 'colchones', sizes: bedSizes(99), comparePrice: 149, bestseller: true,
      description: 'Colchón de 20 cm con capa viscoelástica de 3 cm, firmeza media y tejido stretch.' }),
  p({ name: 'Colchón Ortopédico 30 cm', type: 'Colchón', categoryId: 'colchones', sizes: bedSizes(129), comparePrice: 189,
      description: 'Núcleo de espuma HR de alta densidad, firmeza alta, ideal para espaldas que necesitan apoyo.' }),
  p({ name: 'Colchón Muelles Ensacados Confort', type: 'Colchón', categoryId: 'colchones', sizes: bedSizes(169), comparePrice: 229,
      description: 'Muelles ensacados independientes con 7 zonas de descanso y acolchado viscoelástico.' }),
  p({ name: 'Colchón Gel Fresh', type: 'Colchón', categoryId: 'colchones', sizes: bedSizes(149), comparePrice: 199,
      description: 'Viscoelástica con gel termorregulador para un descanso más fresco.' }),
  p({ name: 'Colchón Hotel Premium 32 cm', type: 'Colchón', categoryId: 'colchones', sizes: bedSizes(239), comparePrice: 329,
      description: 'Doble cara con pillow top, muelles ensacados y bordes reforzados.' }),
  p({ name: 'Colchón Juvenil Espuma HR', type: 'Colchón', categoryId: 'colchones', sizes: bedSizes(109),
      description: 'Colchón juvenil de espuma HR, firmeza media-alta, perfecto para camas nido y literas.' }),
  // Packs
  p({ name: 'Pack Canapé Nórdico + Colchón Essential', type: 'Pack', categoryId: 'packs', sizes: bedSizes(209), comparePrice: 300, finishes: woodFinishes, bestseller: true, featured: true,
      description: 'Canapé abatible de madera y colchón viscoelástico Essential a precio cerrado.' }),
  p({ name: 'Pack Canapé Nórdico + Colchón Ortopédico', type: 'Pack', categoryId: 'packs', sizes: bedSizes(239), comparePrice: 340, finishes: woodFinishes, bestseller: true,
      description: 'El pack más firme: canapé de madera y colchón ortopédico de 30 cm.' }),
  p({ name: 'Pack Canapé Maxi + Colchón Muelles Confort', type: 'Pack', categoryId: 'packs', sizes: bedSizes(299), comparePrice: 389, finishes: woodFinishes, bestseller: true,
      description: 'Máximo almacenaje y el confort de los muelles ensacados.' }),
  p({ name: 'Pack Somier + Colchón Gel Fresh', type: 'Pack', categoryId: 'packs', sizes: bedSizes(219), comparePrice: 310, bestseller: true,
      description: 'Somier de láminas con patas y colchón Gel Fresh.' }),
  p({ name: 'Pack Base Tapizada + Colchón Hotel', type: 'Pack', categoryId: 'packs', sizes: bedSizes(289), comparePrice: 379, bestseller: true,
      description: 'Base tapizada en 3D transpirable con patas y colchón Hotel Premium.' }),
  // Camas y somieres
  p({ name: 'Somier de láminas reforzado', type: 'Somier', categoryId: 'camas', sizes: bedSizes(59),
      description: 'Estructura de acero de 40x30 mm con láminas de haya y reguladores lumbares.' }),
  p({ name: 'Base tapizada 3D con patas', type: 'Base tapizada', categoryId: 'camas', sizes: bedSizes(79),
      description: 'Base tapizada en tejido 3D transpirable, incluye 6 patas.' }),
  p({ name: 'Cabecero tapizado Luna', type: 'Cabecero', categoryId: 'camas', sizes: [{ label: '135 cm', price: 60 }, { label: '150 cm', price: 70 }, { label: '160 cm', price: 80 }], finishes: ['Gris', 'Beige', 'Blanco'],
      description: 'Cabecero acolchado en polipiel o tela, con herrajes de anclaje a pared.' }),
  p({ name: 'Litera metálica Urban', type: 'Litera', categoryId: 'camas', price: 220, finishes: ['Negro', 'Blanco'],
      description: 'Litera de 90x190 en acero con escalera integrada y barandillas de seguridad.' }),
  // Sofás
  p({ name: 'Sofá cama Clic-clac Dream', type: 'Sofá cama', categoryId: 'sofas', price: 219, comparePrice: 299, finishes: sofaFinishes, featured: true,
      description: 'Sofá cama con sistema clic-clac, cama de 190x135 cm.' }),
  p({ name: 'Sofá 3 plazas Oslo', type: 'Sofá', categoryId: 'sofas', price: 349, comparePrice: 449, finishes: sofaFinishes,
      description: 'Sofá de 3 plazas con asientos deslizantes y respaldos reclinables.' }),
  p({ name: 'Chaise longue Milano', type: 'Chaise longue', categoryId: 'sofas', price: 499, comparePrice: 699, finishes: sofaFinishes, featured: true,
      description: 'Chaise longue reversible de 260 cm con arcón de almacenaje.' }),
  p({ name: 'Rinconera Flora', type: 'Sofá rinconera', categoryId: 'sofas', price: 799, comparePrice: 1099, finishes: sofaFinishes,
      description: 'Sofá rinconera de 5 plazas, espuma de alta densidad y tejido antimanchas.' }),
  p({ name: 'Sofá 2 plazas Mini', type: 'Sofá', categoryId: 'sofas', price: 259, finishes: sofaFinishes,
      description: 'Sofá compacto ideal para espacios pequeños.' }),
  p({ name: 'Sillón relax Berna', type: 'Sillón', categoryId: 'sofas', price: 279, comparePrice: 349, finishes: sofaFinishes,
      description: 'Sillón relax con reclinación manual y reposapiés.' }),
  p({ name: 'Sofá cama Italiano Roma', type: 'Sofá cama', categoryId: 'sofas', price: 599, comparePrice: 799, finishes: sofaFinishes,
      description: 'Apertura italiana con colchón de 14 cm, uso diario.' }),
  // Dormitorio
  p({ name: 'Armario 2 puertas Basic', type: 'Armario', categoryId: 'dormitorio', price: 199, finishes: woodFinishes,
      description: 'Armario de 2 puertas batientes con barra y balda superior.' }),
  p({ name: 'Armario 3 puertas con espejo', type: 'Armario', categoryId: 'dormitorio', price: 259, comparePrice: 319, finishes: woodFinishes,
      description: 'Armario de 3 puertas, una de ellas con espejo, y 2 cajones.' }),
  p({ name: 'Cómoda 6 cajones', type: 'Cómoda', categoryId: 'dormitorio', price: 135, finishes: woodFinishes,
      description: 'Cómoda de 6 cajones con guías metálicas.' }),
  p({ name: 'Mesita de noche Duo', type: 'Mesita', categoryId: 'dormitorio', price: 35, finishes: woodFinishes,
      description: 'Mesita de noche de 2 cajones.' }),
  p({ name: 'Zapatero 3 trampones', type: 'Zapatero', categoryId: 'dormitorio', price: 79, finishes: woodFinishes,
      description: 'Zapatero de 3 trampones con capacidad para 18 pares.' }),
  // Salón
  p({ name: 'Mueble TV Lineal 180', type: 'Mueble TV', categoryId: 'salon', price: 149, comparePrice: 189, finishes: woodFinishes,
      description: 'Mueble de TV de 180 cm con 2 puertas y hueco central.' }),
  p({ name: 'Mesa comedor extensible', type: 'Mesa', categoryId: 'salon', price: 189, finishes: woodFinishes,
      description: 'Mesa extensible de 140 a 180 cm.' }),
  // Ofertas
  p({ name: 'Canapé abatible Outlet', type: 'Canapé abatible', categoryId: 'ofertas', sizes: bedSizes(129), comparePrice: 299, finishes: ['Blanco', 'Wengué'],
      description: 'Últimas unidades de exposición con pequeños detalles estéticos.' })
];

const settings = {
  storeName: 'Moblervia',
  tagline: 'Muebles y descanso con entrega a domicilio',
  announcement: 'BLACK FRIDAY · Hasta -50% en canapés y colchones',
  announcementLink: '/c/ofertas',
  trustStrip: ['Pago al recibir: efectivo o Bizum', 'Envío gratis desde 99 €', 'Exposición en Valencia'],
  heroTitle: 'Canapés, colchones y sofás',
  heroSubtitle: 'Entrega a domicilio en toda la Península. Pagas al recibir, en efectivo o por Bizum.',
  heroImage: '',
  heroCta: 'Ver packs',
  heroCtaLink: '/c/packs',
  phone: '600 000 000',
  whatsapp: '34600000000',
  email: 'hola@moblervia.com',
  address: 'Calle Ejemplo 1, 46000 Valencia',
  hours: 'Lunes a sábado de 10:00 a 14:00 y de 17:00 a 20:30',
  mapsUrl: '',
  giftThreshold: 1400,
  giftAmount: 150,
  shippingCost: 0,
  deliveryZones: ['Valencia', 'Torrent', 'Paterna', 'Mislata', 'Burjassot', 'Manises', 'Alaquàs', 'Xirivella'],
  deliveryZips: '46',
  promises: [
    { title: 'Entrega 24/48 h', text: 'En Valencia y alrededores.' },
    { title: 'Pago al recibir', text: 'En efectivo al recibirlo (contra reembolso) o por Bizum.' },
    { title: '3 años de garantía', text: 'En todos nuestros productos.' },
    { title: 'Montaje opcional', text: 'Lo montamos y nos llevamos el embalaje.' }
  ],
  faqs: [
    { q: '¿Cómo puedo pagar?', a: 'Puedes pagar en efectivo al recibir el pedido (contra reembolso) o por Bizum.' },
    { q: '¿A qué zonas entregáis?', a: 'Repartimos en la provincia de Valencia. Introduce tu código postal en la web para comprobarlo.' },
    { q: '¿Los canapés son de madera?', a: 'Sí, fabricamos los canapés con tablero de madera de 25 mm, más resistente que el aglomerado fino.' },
    { q: '¿Puedo ver los productos antes de comprar?', a: 'Claro, visita nuestra exposición en el horario indicado.' }
  ],
  footerText: 'Tienda de muebles y descanso en Valencia.',
  // Envíos
  freeShippingFrom: 99,
  standardShippingCost: 25,
  standardShippingLabel: 'Envío estándar',
  expressEnabled: true,
  expressShippingCost: 29,
  expressShippingLabel: 'Entrega exprés 24/48 h (zonas seleccionadas)',
  expressZones: 'Valencia',
  provinces: provinces(),
  lowStockThreshold: 5,
  popularSearches: ['canapé abatible', 'colchón viscoelástico', 'pack canapé + colchón', 'sofá cama'],
  shippingInfo: 'Te llamamos antes de la entrega para acordar día y franja horaria. Entregamos en la habitación que elijas y, si lo contratas, lo dejamos montado y nos llevamos el embalaje.',
  returnsInfo: 'Tienes 14 días naturales desde la entrega para devolver el producto si está sin usar y con su embalaje. Todos los productos tienen 3 años de garantía. Si algo llega dañado, escríbenos por WhatsApp con una foto en las primeras 24 h y lo solucionamos.',
  social: { instagram: '', tiktok: '', facebook: '', youtube: '' },
  // SEO
  seoTitle: '',
  seoDescription: '',
  siteUrl: '',
  googleVerification: '',
  // Avisos de pedidos (email/SMS). Se configuran en Vercel: ver README
  notifyEmail: true,
  notifySms: true,
  notifyStatuses: ['nuevo', 'confirmado', 'en reparto', 'entregado', 'cancelado'],
  ownerNotifyEmail: '',
  ownerNotifySms: '',
  bizumPhone: '',
  newsletterTitle: 'Ofertas por email',
  newsletterText: 'Te escribimos cuando bajamos precios o entran últimas unidades. Nada más.'
};

function provinces() {
  const near = ['Alicante', 'Castellón', 'Albacete', 'Cuenca', 'Teruel', 'Murcia'];
  const no = ['Illes Balears', 'Las Palmas', 'Santa Cruz de Tenerife', 'Ceuta', 'Melilla'];
  const all = ['A Coruña', 'Álava', 'Albacete', 'Alicante', 'Almería', 'Asturias', 'Ávila', 'Badajoz', 'Barcelona', 'Burgos', 'Cáceres',
    'Cádiz', 'Cantabria', 'Castellón', 'Ceuta', 'Ciudad Real', 'Córdoba', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa',
    'Huelva', 'Huesca', 'Illes Balears', 'Jaén', 'La Rioja', 'Las Palmas', 'León', 'Lleida', 'Lugo', 'Madrid', 'Málaga', 'Melilla',
    'Murcia', 'Navarra', 'Ourense', 'Palencia', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife', 'Segovia', 'Sevilla', 'Soria',
    'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza'];
  return all.map((name) => ({ name, eta: name === 'Valencia' ? '24/48 h' : near.includes(name) ? '2-4 días laborables' : no.includes(name) ? 'no' : '4-8 días laborables' }));
}

// Extras y características de ejemplo
const EXTRAS = {
  canape: [{ name: 'Montaje en casa', price: 25 }, { name: 'Retirada del canapé o somier viejo', price: 30 }, { name: 'Tapa partida (para escaleras estrechas)', price: 79 }],
  sofa: [{ name: 'Montaje en casa', price: 20 }, { name: 'Retirada del sofá viejo', price: 35 }],
  mueble: [{ name: 'Montaje en casa', price: 30 }],
  colchon: [{ name: 'Retirada del colchón viejo', price: 20 }]
};
const FIRMNESS = { p003: 'Media', p004: 'Alta', p005: 'Media', p006: 'Media', p007: 'Media-alta', p008: 'Media-alta', p009: 'Media', p010: 'Alta', p011: 'Media', p012: 'Media', p013: 'Media-alta' };
const HEIGHT = { p003: '20 cm', p004: '30 cm', p005: '26 cm', p006: '24 cm', p007: '32 cm', p008: '18 cm' };
for (const p of products) {
  if (p.categoryId === 'canapes' || p.categoryId === 'packs' || p.categoryId === 'ofertas') p.extras = EXTRAS.canape;
  else if (p.categoryId === 'sofas') p.extras = EXTRAS.sofa;
  else if (p.categoryId === 'dormitorio' || p.categoryId === 'salon') p.extras = EXTRAS.mueble;
  else if (p.categoryId === 'colchones') p.extras = EXTRAS.colchon;
  else p.extras = [];
  p.specs = [];
  if (FIRMNESS[p.id]) p.specs.push({ key: 'Firmeza', value: FIRMNESS[p.id] });
  if (HEIGHT[p.id]) p.specs.push({ key: 'Altura', value: HEIGHT[p.id] });
  if (/Canapé/.test(p.type) || /Canapé/.test(p.name)) p.specs.push({ key: 'Material', value: 'Madera 25 mm' }, { key: 'Apertura', value: 'Pistones de gas' });
  p.related = [];
}
products.find((p) => p.id === 'p001').related = ['p003', 'p004', 'p016'];
products.find((p) => p.id === 'p009').related = ['p016', 'p028'];

const pages = [
  { id: 'envios', slug: 'envios', kind: 'info', title: 'Envíos y entregas', footer: true,
    content: 'Entregamos en toda la Península. El plazo depende de tu provincia: puedes consultarlo en la ficha de cada producto.\n\n## Entrega exprés\nEn zonas seleccionadas entregamos en 24/48 h.\n\n## Cómo es la entrega\nTe llamamos antes para acordar día y franja horaria. Subimos el pedido a la habitación que elijas.\n\n- Baleares, Canarias, Ceuta y Melilla: de momento no enviamos.\n- Envío gratis en pedidos a partir del importe indicado en la tienda.' },
  { id: 'devoluciones', slug: 'devoluciones', kind: 'info', title: 'Devoluciones y garantía', footer: true,
    content: 'Todos nuestros productos tienen **3 años de garantía**.\n\nDispones de **14 días naturales** desde la entrega para desistir de la compra, siempre que el producto esté sin usar y con su embalaje original.\n\nSi tu pedido llega dañado, escríbenos por WhatsApp con fotos en las primeras 24 horas.' },
  { id: 'empresas', slug: 'empresas', kind: 'info', title: 'Muebles para empresas', footer: true,
    content: '¿Equipas apartamentos turísticos, residencias u hoteles? Te hacemos un presupuesto por volumen.\n\nEscríbenos por WhatsApp o email indicando productos, medidas y cantidades.' },
  { id: 'terminos', slug: 'terminos', kind: 'info', title: 'Términos y condiciones', footer: true,
    content: 'Edita este texto desde el panel con las condiciones de venta de tu negocio.' },
  { id: 'privacidad', slug: 'privacidad', kind: 'info', title: 'Política de privacidad', footer: true,
    content: 'Tratamos tus datos únicamente para gestionar tus pedidos, consultas y, si te suscribes, enviarte ofertas. Edita este texto desde el panel con tu política completa.' },
  { id: 'aviso-legal', slug: 'aviso-legal', kind: 'info', title: 'Aviso legal', footer: true,
    content: 'Edita este texto desde el panel con el titular, NIF y domicilio de tu empresa.' },
  { id: 'blog-elegir-colchon', slug: 'como-elegir-colchon', kind: 'blog', title: 'Cómo elegir colchón: guía rápida', footer: false, image: '',
    excerpt: 'Firmeza, materiales y medida: lo que de verdad importa antes de comprar.',
    content: '## 1. Elige la firmeza según cómo duermes\n- **De lado:** firmeza media, para que hombro y cadera se hundan lo justo.\n- **Boca arriba:** media o media-alta.\n- **Boca abajo:** alta, para que la zona lumbar no se hunda.\n\n## 2. Viscoelástica o muelles\nLa viscoelástica se adapta al cuerpo y aísla movimientos. Los muelles ensacados transpiran más y son ideales si pasas calor.\n\n## 3. Mide la base\nComprueba la medida de tu canapé o somier antes de pedir. Las más habituales son 135x190 y 150x190.' },
  { id: 'blog-medidas-canape', slug: 'guia-medidas-canape', kind: 'blog', title: 'Canapé abatible: medidas y consejos', footer: false, image: '',
    excerpt: 'Antes de pedir un canapé, mide la puerta, la escalera y el ascensor.',
    content: 'Un canapé se entrega montado, así que tiene que pasar por tu casa.\n\n## Qué medir\n- Ancho de puertas y pasillos.\n- Giro de la escalera.\n- Fondo del ascensor.\n\nSi la escalera es estrecha, elige la opción de **tapa partida**: el canapé llega en dos piezas.' }
];

// Envíos por zonas, pagos y frases de la ficha (todo editable en Ajustes → Envíos, pagos y devoluciones)
settings.shippingZones = require('../public/shipping.js').zonesFromLegacy(settings);
Object.assign(settings, {
  expressEta: '24/48 h',
  payCod: true,
  payBizum: true,
  codFee: 0,
  productPerks: ['Pago contra reembolso en efectivo o por Bizum', 'Envío gratis en pedidos desde 99 €', '3 años de garantía']
});

module.exports = { categories, products, settings, orders: [], pages, reviews: [], coupons: [], subscribers: [] };
