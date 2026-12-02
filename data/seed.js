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
  announcementLink: '#/c/ofertas',
  trustStrip: ['Pago contra reembolso', 'Paga con Bizum', 'Canapés de madera', 'Exposición física', 'Atención por WhatsApp'],
  heroTitle: 'Descansa como mereces',
  heroSubtitle: 'Canapés, colchones y sofás con entrega en 24/48 h y pago al recibir.',
  heroImage: '',
  heroCta: 'Ver packs',
  heroCtaLink: '#/c/packs',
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
    { title: 'Entrega 24/48 h', text: 'En las zonas de reparto habituales.' },
    { title: 'Pago al recibir', text: 'En efectivo al recibirlo (contra reembolso) o por Bizum.' },
    { title: '3 años de garantía', text: 'En todos nuestros productos.' },
    { title: 'Montaje opcional', text: 'Te lo dejamos todo montado.' }
  ],
  faqs: [
    { q: '¿Cómo puedo pagar?', a: 'Puedes pagar en efectivo al recibir el pedido (contra reembolso) o por Bizum.' },
    { q: '¿A qué zonas entregáis?', a: 'Repartimos en la provincia de Valencia. Introduce tu código postal en la web para comprobarlo.' },
    { q: '¿Los canapés son de madera?', a: 'Sí, fabricamos los canapés con tablero de madera de 25 mm, más resistente que el aglomerado fino.' },
    { q: '¿Puedo ver los productos antes de comprar?', a: 'Claro, visita nuestra exposición en el horario indicado.' }
  ],
  footerText: 'Tienda de muebles y descanso en Valencia.'
};

module.exports = { categories, products, settings, orders: [] };
