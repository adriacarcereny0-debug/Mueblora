// Contenido SEO (títulos, descripciones, guías, redirecciones). Se aplica por la API del panel.  Uso: B=https://www.moblervia.com PW=<contraseña del panel> node scripts/seo-content.js
const B = process.env.B, PW = process.env.PW;
if (!B || !PW) { console.error('Falta B o PW'); process.exit(1); }
let ck = '';
const api = async (path, opt = {}) => {
  const r = await fetch(B + path, { ...opt, headers: { 'content-type': 'application/json', cookie: ck, ...(opt.headers || {}) } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${opt.method || 'GET'} ${path} → ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : {};
};

// ---------------- Portada y ajustes ----------------
const SETTINGS = {
  seoTitle: 'Canapés, colchones y sofás con montaje | Moblervia',
  seoDescription: 'Canapés abatibles, colchones, sofás y armarios con envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma. Pagas al recibir. IVA incluido.',
  returnDays: 14
};

// ---------------- Redirecciones 301 (directas, sin cadenas) ----------------
const REDIRECTS = [
  ['/c/packs', '/c/canapes'],
  ['/p/pack-canape-colchon-titanic', '/c/canapes'],
  ['/p/pack-canape-colchon-grafeno-30', '/c/canapes'],
  ['/p/pack-canape-colchon-grafeno-25', '/c/canapes'],
  ['/p/pack-canape-colchon-white', '/c/canapes'],
  ['/p/pack-canape-colchon-yanis', '/c/canapes'],
  ['/p/pack-canape-abatible-de-madera-colchon-royal-muelles-ensacados', '/c/canapes'],
  ['/p/pack-confort-150x190-canape-hr-premium-299', '/c/canapes'],
  ['/p/colchon-yanis-de-muelles-ensacados', '/p/colchon-yanis'],
  ['/p/sofa-cama', '/c/sofas'],
  ['/p/sofa-chaise-longue-paris', '/c/sofas'],
  ['/c/camas', '/c/canapes']
];

// ---------------- Categorías ----------------
const CATS = {
  canapes: {
    seoTitle: 'Canapés abatibles, somieres y bases tapizadas | Moblervia',
    seoDescription: 'Canapés abatibles de apertura frontal o lateral con 29 cm de hueco interior, somieres y bases tapizadas. Montaje a domicilio y pago al recibir.',
    intro: 'Canapés abatibles Parada con apertura frontal o lateral y 29 cm de altura útil para guardar, además de somieres, la base tapizada Dinastía y una litera metálica. Medidas de 90x190 a 180x200 cm y cinco acabados de madera. Te lo llevamos y te lo dejamos montado.',
    guide: `## Canapé abatible frontal o lateral: cuál elegir
Los dos canapés Parada son iguales por dentro: 31 cm de altura total, 29 cm de altura interior útil, tapa de 22 mm con tejido 3D transpirable, 4 válvulas de ventilación y pistones de alta resistencia. Solo cambia por dónde se levanta la tapa.
- **[Apertura frontal](/p/canape-parada-frontal):** la tapa se levanta desde los pies de la cama. Es la opción más habitual cuando la cama tiene espacio libre delante.
- **[Apertura lateral](/p/canape-parada-lateral):** la tapa se levanta desde un costado. Va bien cuando los pies de la cama quedan cerca de un armario o de la pared.

## Medidas disponibles
Los canapés Parada se venden en 90x190, 105x190, 120x190, 135x190, 150x190, 150x200, 160x200 y 180x200 cm. Si tu colchón es de 140 cm de ancho, el Parada no tiene esa medida, pero la [base tapizada Dinastía](/p/base-tapizada-dinastia) y el [somier Morpheo](/p/somier-morpheo) sí (140x190 y 140x200).

## Canapé, somier o base tapizada
- **Canapé abatible:** cama y almacenaje en una sola pieza, ideal para guardar ropa de cama, mantas o maletas.
- **[Base tapizada Dinastía](/p/base-tapizada-dinastia):** 31 cm de altura con patas metálicas y refuerzo lateral de doble tubo, sin almacenaje.
- **Somier de láminas:** el [Morpheo](/p/somier-morpheo) tiene estructura de acero y lamas con soporte antirruido; el [Basic](/p/somier-basic), tubo de acero de 30x30 mm y láminas de madera maciza, y es apto también para colchones de látex.

## Canapé y colchón a juego
Elige el colchón en la misma medida que el canapé. Todos nuestros [colchones](/c/colchones) están en las medidas del Parada, así que puedes pedir los dos juntos y te los llevamos en la misma entrega.

## Preguntas frecuentes
**¿Cuánto se puede guardar en el canapé?** El hueco interior tiene 29 cm de altura útil y ocupa toda la superficie de la cama.

**¿Qué acabados hay?** Blanco, Cambrian, Wengué, Cerezo y Ártico, los mismos que los [armarios, cómodas y mesitas Eco](/c/dormitorio), para que el dormitorio combine.

**¿Me lo montáis?** Sí. Hacemos envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca, y pagas al recibir el pedido.

**¿Y si mi escalera es estrecha?** Mira el apartado de la tapa partida en la ficha del canapé y, si tienes dudas con el acceso, escríbenos por WhatsApp antes de pedirlo.`
  },
  colchones: {
    seoTitle: 'Colchones de muelles ensacados y viscoelásticos | Moblervia',
    seoDescription: 'Seis colchones de 22 a 34 cm, viscoelásticos o de muelles ensacados, de 90x190 a 180x200. Te lo llevamos a casa y lo pagas al recibirlo.',
    intro: 'Seis modelos, del viscoelástico White de 22 cm al Yanis de muelles ensacados de 34 cm. Todos en medidas de 90x190 a 180x200 cm, con entrega a domicilio y pago al recibir.',
    guide: `## Qué colchón elegir
- **[White](/p/colchon-white), 22 cm:** núcleo de espuma HR de alta densidad y viscoelástica, con dos caras (invierno y verano). La opción más económica.
- **[Grafeno 25](/p/colchon-grafeno-25), 25 cm:** núcleo Eliocell de alta densidad y capa viscoelástica. Firmeza media.
- **[Grafeno 30](/p/colchon-grafeno-30), 30 cm:** viscoelástica con grafeno para ayudar a disipar el calor. Firmeza media-alta, pensado para quien duerme caluroso.
- **[Titanic](/p/colchon-titanic), 30 cm:** muelle ensacado con independencia de lechos. Firmeza media-alta, buena opción si duermes en pareja.
- **[Royal](/p/colchon-royal), 30 cm:** muelles ensacados independientes, tejido stretch con grafeno y platabanda nobuck con 4 asas.
- **[Yanis](/p/colchon-yanis), 34 cm:** muelles ensacados de alta densidad y tejido stretch con grafeno. Firmeza alta, nuestro tope de gama.

## Viscoelástico o muelles ensacados
La viscoelástica se adapta al cuerpo y da una acogida envolvente. Los muelles ensacados trabajan cada uno por separado, transmiten menos el movimiento de un lado a otro de la cama y dejan circular más el aire por dentro.

## La firmeza según cómo duermes
- **De lado:** firmeza media, para que hombro y cadera se hundan lo justo.
- **Boca arriba:** media o media-alta.
- **Boca abajo:** alta, para que la zona lumbar no se hunda.

Tienes más consejos en nuestra [guía para elegir colchón](/pagina/como-elegir-colchon).

## Medidas
Todos los colchones están en 90x190, 105x190, 120x190, 135x190, 140x190, 150x190, 150x200, 160x200 y 180x200 cm, y casi todos también en 140x200. Comprueba antes la medida de tu [canapé, somier o base](/c/canapes).

## Preguntas frecuentes
**¿Os lleváis el colchón viejo?** Sí, la retirada se puede hacer con un coste adicional. Pregúntanos el precio al hacer el pedido.

**¿Cómo se paga?** Al recibir el pedido, en efectivo, con tarjeta o por Bizum. Los precios ya llevan el IVA incluido.

**¿Dónde entregáis?** En Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca. Si estás en otra zona, escríbenos por WhatsApp.`
  },
  sofas: {
    seoTitle: 'Sofás chaise longue, rinconeras y conjuntos 3+2 | Moblervia',
    seoDescription: 'Sofás chaise longue con arcón, rinconera de 345 cm y conjuntos 3+2 con asientos deslizantes y respaldos reclinables. Montaje y pago al recibir.',
    intro: 'Chaise longue con arcón, una rinconera de 345 cm que se convierte en cama y conjuntos de 3+2 plazas. Varios colores, entrega con montaje y pago al recibir.',
    guide: `## Qué sofá encaja en tu salón
- **[Chaise longue Oscar](/p/sofa-oscar):** 265 x 155 cm y 90 cm de fondo. La chaise es reversible y tiene arcón; asientos deslizantes y respaldos reclinables.
- **[Sofá Imperial](/p/sofa-imperial):** 265 cm de ancho, 105 de alto y 90 de fondo, con puff movible, asientos deslizantes y respaldos reclinables. Cinco colores.
- **[Rinconera Flora](/p/sofa-rinconera-flora):** 345 x 200 cm para 4 o 5 personas. Se convierte en cama de 244 x 100 cm y la chaise se puede poner a la izquierda o a la derecha.
- **[Conjunto Grecia 3+2](/p/sofa-grecia-3-2):** sofá de 3 plazas (180 cm) y de 2 plazas (140 cm), desenfundable en asientos, respaldos y brazos.
- **[Conjunto Athenea 3+2](/p/sofa-athenea):** 3 plazas de 180 cm y 2 plazas de 160 cm, cojines de espuma HR de 25 kg/m³ y patas de acero inoxidable.

## Antes de pedirlo, mide
Mide el hueco del salón y deja espacio para abrir los asientos deslizantes. Comprueba también puertas, pasillo y ascensor por donde tiene que pasar el sofá.

## Chaise longue a la izquierda o a la derecha
En el Oscar y la Flora eliges la orientación de la chaise al comprar. Mírala de frente: si la chaise queda a tu izquierda, es «chaise a la izquierda».

## Preguntas frecuentes
**¿Me lo montáis?** Sí, hacemos envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca.

**¿Os lleváis el sofá viejo?** Sí, con un coste adicional. Pregúntanos el precio al hacer el pedido.

**¿Cómo se paga?** Al recibir el pedido, en efectivo, con tarjeta o por Bizum. Sin pago a plazos.`
  },
  dormitorio: {
    seoTitle: 'Armarios, cómodas y mesitas de noche Eco | Moblervia',
    seoDescription: 'Armarios Eco de 2, 3 y 4 puertas de 200 cm de alto, cómoda de 4 cajones y mesita de 3 cajones, en 5 acabados. Montaje y pago al recibir.',
    intro: 'La línea Eco para el dormitorio: armarios de 2, 3 y 4 puertas, cómoda de 4 cajones y mesita de 3 cajones, en Blanco, Cambrian, Wengué, Cerezo y Ártico. Te los llevamos montados.',
    guide: `## Qué armario cabe en tu dormitorio
Los tres armarios Eco miden 200 cm de alto y 50 cm de fondo, tienen 2 cajones con tiradores metálicos y barra de colgar de aluminio. Cambia el ancho:
- **[2 puertas](/p/armario-eco-2-puertas):** 100 cm de ancho.
- **[3 puertas](/p/armario-eco-3-puertas):** 150 cm de ancho.
- **[4 puertas](/p/armario-eco-4-puertas):** 200 cm de ancho.

Mide la pared libre y deja sitio para abrir las puertas. Comprueba también la altura del techo.

## Cómoda y mesita a juego
- **[Cómoda Eco 4 cajones](/p/comoda-eco-4-cajones):** 90 cm de ancho, 78 de alto y 36 de fondo.
- **[Mesita Eco 3 cajones](/p/mesita-eco-3-cajones):** 45 cm de ancho, 62 de alto y 31 de fondo.

Todos tienen guías deslizantes y tiradores metálicos.

## Un dormitorio que combina
Los acabados de la línea Eco son los mismos que los de los [canapés abatibles Parada](/c/canapes): Blanco, Cambrian, Wengué, Cerezo y Ártico.

## Preguntas frecuentes
**¿Los montáis?** Sí, hacemos envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca.

**¿Cómo se paga?** Al recibir el pedido, en efectivo, con tarjeta o por Bizum.`
  },
  salon: {
    seoTitle: 'Cabeceros, mesas de centro y comedor | Moblervia',
    seoDescription: 'Cabecero de polipiel Rania, mesa de centro elevable con almacenaje, conjunto de comedor Alba para 6 y almohada de grafeno. Pago al recibir.',
    intro: 'Muebles y complementos para completar la casa: el cabecero Rania de polipiel, una mesa de centro elevable con almacenaje, el conjunto de comedor Alba para 6 personas y la almohada de grafeno.',
    guide: `## Lo que encontrarás
- **[Cabecero Rania](/p/cabecero-rania):** polipiel antimanchas, 120 cm de alto y 8 cm de grosor, en 7 colores. En la tienda, de 135, 150 y 160 cm de ancho.
- **[Mesa de centro elevable Eco](/p/mesa-centro-eco):** 90 x 50 x 50 cm, con tapa elevable y espacio interior para guardar.
- **[Conjunto de comedor Alba](/p/comedor-alba):** mesa de 140 x 80 cm y sillas para 6 personas, fabricado en Europa.
- **[Almohada Grafeno](/p/almohada-grafeno):** copos de viscoelástica con grafeno, lavable en lavadora.

## Preguntas frecuentes
**¿El cabecero vale para mi cama?** Elige el mismo ancho que tu colchón. Si necesitas otro ancho del catálogo, escríbenos por WhatsApp.

**¿Cómo se paga?** Al recibir el pedido, en efectivo, con tarjeta o por Bizum. Los precios llevan el IVA incluido.`
  },
  ofertas: {
    seoTitle: 'Ofertas en canapés, sofás y armarios | Moblervia',
    seoDescription: 'Canapés, sofás, armarios y muebles con descuento, con envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma. Pagas al recibir.'
  }
};

// ---------------- Productos: título y descripción para Google ----------------
const P = {
  'almohada-grafeno': ['Almohada de grafeno viscoelástica | Moblervia', 'Almohada de copos de viscoelástica con grafeno, transpirable, antiestática y lavable en lavadora. Para dormir fresco. Pago al recibir.'],
  'cabecero-rania': ['Cabecero tapizado Rania de polipiel | Moblervia', 'Cabecero de polipiel antimanchas de 120 cm de alto y 8 cm de grosor, en 7 colores y de 135 a 160 cm de ancho. Envío y pago al recibir.'],
  'mesa-centro-eco': ['Mesa de centro elevable Eco con almacenaje | Moblervia', 'Mesa de centro de 90 x 50 x 50 cm con tapa elevable para comer o trabajar en el sofá y espacio interior para guardar. En Cambrian y Blanco.'],
  'comedor-alba': ['Conjunto de comedor Alba para 6 personas | Moblervia', 'Mesa de comedor de 140 x 80 cm con sillas para 6 personas, fabricada en Europa, en blanco, gris o negro. Envío a domicilio y pago al recibir.'],
  'sofa-athenea': ['Sofá Athenea 3+2 plazas | Moblervia', 'Conjunto de sofás de 3 plazas (180 cm) y 2 plazas (160 cm) con cojines de espuma HR de 25 kg y patas de acero inox. Montaje y pago al recibir.'],
  'sofa-rinconera-flora': ['Sofá rinconera Flora de 345 cm convertible | Moblervia', 'Rinconera de 345 x 200 cm para 4-5 personas que se convierte en cama de 244 x 100 cm, con asientos reclinables y deslizantes. Pago al recibir.'],
  'sofa-imperial': ['Sofá Imperial de 265 cm con puff | Moblervia', 'Sofá de 265 cm con asientos deslizantes, respaldos reclinables y puff movible, en 5 colores. Estructura de pino gallego. Montaje y pago al recibir.'],
  'sofa-grecia-3-2': ['Sofás Grecia 3+2 plazas desenfundables | Moblervia', 'Conjunto de sofá de 3 plazas (180 cm) y 2 plazas (140 cm), desenfundable en asientos, respaldos y brazos. En gris oscuro, gris claro o beige.'],
  'sofa-oscar': ['Sofá chaise longue Oscar de 2,65 m | Moblervia', 'Chaise longue de 265 x 155 cm con arcón, chaise reversible, asientos deslizantes y respaldos reclinables. En gris o beige, con montaje en casa.'],
  'mesita-eco-3-cajones': ['Mesita de noche Eco de 3 cajones | Moblervia', 'Mesita de 45 x 62 x 31 cm con 3 cajones, guías deslizantes y tiradores metálicos, en 5 acabados a juego con canapés y armarios Eco.'],
  'comoda-eco-4-cajones': ['Cómoda Eco de 4 cajones | Moblervia', 'Cómoda de 90 x 78 x 36 cm con 4 cajones amplios, guías deslizantes y tiradores metálicos. En Blanco, Cambrian, Wengué, Cerezo o Ártico.'],
  'armario-eco-4-puertas': ['Armario Eco de 4 puertas y 200 cm | Moblervia', 'Armario de 4 puertas y 2 cajones de 200 x 200 x 50 cm, con barra de colgar de aluminio y estantes. En 5 acabados, con montaje a domicilio.'],
  'armario-eco-3-puertas': ['Armario Eco de 3 puertas y 150 cm | Moblervia', 'Armario de 3 puertas y 2 cajones de 150 cm de ancho y 200 de alto, con barra de colgar y estantes laterales. Montaje en casa y pago al recibir.'],
  'armario-eco-2-puertas': ['Armario Eco de 2 puertas y 100 cm | Moblervia', 'Armario de 2 puertas y 2 cajones de 100 cm de ancho, 200 de alto y 50 de fondo, para paredes estrechas. En 5 acabados, con montaje a domicilio.'],
  'colchon-yanis': ['Colchón Yanis de muelles ensacados 34 cm | Moblervia', 'Colchón de 34 cm con muelles ensacados de alta densidad y tejido stretch de grafeno. Firmeza alta, de 90x190 a 180x200. Lo pagas al recibirlo.'],
  'colchon-royal': ['Colchón Royal de muelles ensacados 30 cm | Moblervia', 'Colchón de 30 cm con muelles ensacados independientes, tejido stretch con grafeno y 4 asas. Transmite menos el movimiento. Pago al recibir.'],
  'colchon-titanic': ['Colchón Titanic 30 cm de muelle ensacado | Moblervia', 'Colchón de 30 cm de muelle ensacado con independencia de lechos y tejido de grafeno. Firmeza media-alta, pensado para parejas. Pago al recibir.'],
  'colchon-grafeno-30': ['Colchón viscoelástico Grafeno 30 cm | Moblervia', 'Colchón de 30 cm con viscoelástica con grafeno que ayuda a disipar el calor y firmeza media-alta. De 90x190 a 180x200, con pago al recibir.'],
  'colchon-grafeno-25': ['Colchón viscoelástico Grafeno 25 cm | Moblervia', 'Colchón de 25 cm con núcleo Eliocell de alta densidad y capa viscoelástica, firmeza media. De 90x190 a 180x200, con entrega y pago al recibir.'],
  'colchon-white': ['Colchón viscoelástico White 22 cm | Moblervia', 'Colchón de 22 cm con núcleo HR de 25 kg/m³ y viscoelástica, de doble cara para invierno y verano. Nuestro colchón más económico. Pago al recibir.'],
  'base-tapizada-dinastia': ['Base tapizada Dinastía con patas | Moblervia', 'Base tapizada de 31 cm con refuerzo lateral de doble tubo, 4 patas metálicas y tejido 3D transpirable. De 90x190 a 160x200, también en 140.'],
  'somier-morpheo': ['Somier de láminas Morpheo de acero | Moblervia', 'Somier de acero de alta resistencia con lamas y soportes antirruido y tratamiento anticorrosión, de 90x190 a 160x200. Envío y pago al recibir.'],
  'somier-basic': ['Somier Basic de láminas de madera | Moblervia', 'Somier de tubo de acero de 30x30 mm con láminas de madera maciza y barra central, apto para colchones de látex. De 90x190 a 150x200.'],
  'canape-parada-lateral': ['Canapé abatible Parada de apertura lateral | Moblervia', 'Canapé abatible que se abre desde un costado, con 29 cm de hueco útil, tapa de 22 mm y 4 válvulas. De 90x190 a 180x200 y en 5 acabados.'],
  'canape-parada-frontal': ['Canapé de madera abatible Parada frontal | Moblervia', 'Canapé de madera abatible de apertura frontal con 29 cm de hueco, pistones y tapa 3D transpirable. De 90x190 a 180x200, en 5 acabados.'],
  'litera-metalica': ['Litera metálica Eco de 90x190 | Moblervia', 'Litera metálica de 90x190 cm y 190 cm de alto, con estructura de acero, escalera y barandilla de seguridad. Para habitaciones compartidas.']
};

// ---------------- Productos: descripciones nuevas (solo datos de la ficha y del catálogo) ----------------
const D = {
  'sofa-oscar': `El **sofá chaise longue Oscar** mide 2,65 m de ancho (265 x 155 cm, con 90 cm de fondo) y está pensado para tumbarse a gusto: los asientos se deslizan hacia delante para ganar profundidad y los respaldos se reclinan.
## Lo que lo hace práctico
- **Chaise longue reversible con arcón:** eliges si va a la izquierda o a la derecha y guardas mantas o cojines dentro.
- **Asientos deslizantes** con espuma de 25 kg de densidad, para una sentada firme.
- **Respaldos reclinables** para leer, ver una película o echar la siesta.
- **Estructura de madera maciza de pino gallego** y suspensión de cinchas elásticas.
## Para quién es
Para salones donde cabe un sofá de 2,65 m y para quien quiere un sofá donde tumbarse a lo largo. Si dudas con la orientación, mira la chaise de frente: si queda a tu izquierda, es «chaise a la izquierda».
## Colores
Gris oscuro, gris claro y beige, con la chaise a la izquierda o a la derecha.`,
  'sofa-imperial': `El **sofá Imperial** mide 265 cm de ancho, 105 de alto y 90 de fondo. Sus asientos deslizantes aumentan la profundidad cuando quieres estirarte y los respaldos se reclinan.
## Características
- Estructura de pino gallego y tablero de partículas.
- Suspensión de cinchas elásticas.
- Asientos de goma de alta densidad de 25 kg, deslizantes.
- Respaldos reclinables.
- Puff movible.
- Patas metálicas con acabado inox.
## Colores
Crema, cemento, piedra, plomo y negro.
## Para quién es
Para quien busca un sofá amplio de líneas actuales en el que poder regular la postura, sin chaise longue fija: el puff se coloca donde haga falta.`,
  'sofa-athenea': `El **conjunto Athenea** incluye un sofá de 3 plazas de 180 cm y otro de 2 plazas de 160 cm, los dos con 90 cm de fondo y 100 cm de alto. Equipa el salón de una vez con dos sofás a juego.
## Características
- Estructura de madera de pino gallego y aglomerado reforzado.
- Cojines de asiento de espuma HR de 25 kg/m³ y fibra siliconada.
- Cincha elástica de 6 cm.
- Patas de acero inoxidable de 3 cm.
## Colores
Crema, cemento y negro.
## Para quién es
Para salones donde quieres repartir los asientos en dos sofás en lugar de uno grande, con una sentada firme que mantiene la forma.`,
  'sofa-grecia-3-2': `El **conjunto Grecia** son dos sofás a juego: uno de 3 plazas de 180 cm y otro de 2 plazas de 140 cm, con 90 cm de fondo y 100 cm de alto. Su punto fuerte es que se desenfunda: asientos, respaldos y brazos.
## Características
- Estructura de pino gallego y aglomerado reforzado.
- Asientos de espuma de alta densidad de 25 kg/m³.
- Cincha elástica de 6 cm.
- Desenfundable en asientos, respaldos y brazos.
- Patas metálicas en inox.
## Colores
Gris oscuro, gris claro y beige.
## Para quién es
Para casas con niños o mascotas, o para quien quiere poder lavar las fundas y mantener el sofá como nuevo.`,
  'sofa-rinconera-flora': `La **rinconera Flora** mide 345 x 200 cm y 100 cm de alto, con sitio para 4 o 5 personas. Cuando hace falta se convierte en una cama de 244 x 100 cm.
## Características
- Asientos reclinables y deslizantes en cada plaza.
- Chaise longue reversible: a la izquierda o a la derecha.
- Tapizado en tela Magnolia.
- Estructura de madera maciza reforzada y patas de acero inoxidable.
## Colores
Crema, cemento y negro, con la chaise a la izquierda o a la derecha.
## Para quién es
Para salones grandes y familias que quieren un sofá donde quepan todos y, de vez en cuando, una cama para invitados.`,
  'armario-eco-4-puertas': `El **armario Eco de 4 puertas** mide 200 cm de alto, 200 cm de ancho y 50 cm de fondo. Es el más grande de la línea Eco: 4 puertas y 2 cajones para organizar la ropa de dos personas.
## Por dentro
- Barra de colgar de aluminio.
- Estantes laterales.
- 2 cajones con tiradores metálicos.
## Acabados
Blanco, Cambrian, Wengué, Ártico y Cerezo, los mismos que los canapés Parada, la cómoda y la mesita Eco.
## Antes de pedirlo
Comprueba que tienes 200 cm de pared libre y altura suficiente de techo, y deja espacio delante para abrir las puertas.`,
  'armario-eco-3-puertas': `El **armario Eco de 3 puertas** mide 200 cm de alto, 150 cm de ancho y 50 cm de fondo. Un tamaño intermedio con 3 puertas y 2 cajones.
## Por dentro
- Barra de colgar de aluminio.
- Estantes laterales.
- 2 cajones con tiradores metálicos.
## Acabados
Blanco, Cambrian, Wengué, Cerezo y Ártico, a juego con los canapés Parada, la cómoda y la mesita Eco.
## Antes de pedirlo
Mide la pared (necesitas 150 cm de ancho) y la altura del techo, y deja espacio para abrir las puertas.`,
  'armario-eco-2-puertas': `El **armario Eco de 2 puertas** mide 200 cm de alto, 100 cm de ancho y 50 cm de fondo. Con 2 puertas y 2 cajones, es el más estrecho de la línea Eco.
## Por dentro
- Barra de colgar de aluminio.
- Estantes.
- 2 cajones con tiradores metálicos.
## Acabados
Blanco, Cambrian, Wengué, Cerezo y Ártico, a juego con los canapés Parada, la cómoda y la mesita Eco.
## Para quién es
Para dormitorios con poca pared libre, habitaciones juveniles o de invitados: solo necesita 100 cm de ancho.`,
  'comoda-eco-4-cajones': `La **cómoda Eco** tiene 4 cajones amplios y mide 90 cm de ancho, 78 de alto y 36 de fondo.
## Características
- 4 cajones con guías deslizantes.
- Tiradores metálicos.
- Acabados resistentes y fáciles de limpiar.
## Acabados
Blanco, Cambrian, Wengué, Cerezo y Ártico, a juego con los armarios y la mesita Eco y con los canapés Parada.
## Dónde ponerla
En el dormitorio para la ropa doblada, o en el salón o el recibidor: con 36 cm de fondo ocupa poco.`,
  'mesita-eco-3-cajones': `La **mesita de noche Eco** mide 45 cm de ancho, 62 de alto y 31 de fondo, y tiene 3 cajones para tener a mano lo que necesitas junto a la cama.
## Características
- 3 cajones con guías deslizantes.
- Tiradores metálicos.
- Acabados resistentes y fáciles de limpiar.
## Acabados
Blanco, Cambrian, Wengué, Cerezo y Ártico, los mismos que la cómoda y los armarios Eco y los canapés Parada.`,
  'almohada-grafeno': `**Almohada de copos de viscoelástica con grafeno.** Los copos se adaptan a la cabeza y al cuello, y el grafeno ayuda a mantenerla fresca.
## Características
- Relleno de copos de viscoelástica con grafeno.
- Transpirable, antiestática e indeformable.
- Se lava en lavadora.
## Medidas
En el catálogo hay medidas de 70, 75, 80, 90, 135 y 150 cm. Si necesitas una medida concreta, escríbenos por WhatsApp.`,
  'cabecero-rania': `El **cabecero Rania** está tapizado en polipiel de primera calidad con tejido antimanchas. Mide 120 cm de alto y 8 cm de grosor, así que es cómodo para apoyarte a leer en la cama.
## Características
- Polipiel de primera clase, antimanchas y fácil de limpiar.
- 120 cm de alto y 8 cm de grosor.
## Colores
Gris plata, blanco, cerezo, wengué, cambrian, negro y gris.
## Medidas
En la tienda: 135, 150 y 160 cm de ancho. En el catálogo también hay 90, 105, 120 y 180 cm: si necesitas uno de esos, escríbenos por WhatsApp. Elige el mismo ancho que tu colchón.`,
  'mesa-centro-eco': `La **mesa de centro Eco** tiene la tapa elevable: la subes con su sistema metálico para comer o trabajar desde el sofá, y dentro queda espacio para guardar mandos, revistas o mantas.
## Medidas
- 90 cm de ancho, 50 de fondo y 50 de alto.
- Peso: 22 kg.
- Llega en 1 bulto de 94 x 54 x 12 cm.
## Acabados
Cambrian y blanco.`,
  'comedor-alba': `El **conjunto de comedor Alba** incluye una mesa de 140 x 80 cm (75 cm de alto) y sillas para 6 personas. Está diseñado y fabricado en Europa.
## Medidas
- Mesa: 140 x 80 cm, 75 cm de alto.
- Sillas: 42 x 50 cm, 95 cm de alto, en negro.
## Colores de la mesa
Blanco, gris y negro.
## Para quién es
Para montar el comedor completo en un solo pedido, en salones donde cabe una mesa de 140 cm.`,
  'litera-metalica': `**Litera metálica Eco** para dos colchones de 90 x 190 cm. Mide 190 cm de alto y tiene estructura de acero cuadrado de 30 x 30 mm (40 mm por fuera).
## Incluye
- Escalera.
- Barandilla de seguridad.
- Manual de montaje.
## Para quién es
Para habitaciones infantiles y juveniles compartidas o con poco espacio. Los colchones se compran aparte: cualquiera de nuestros colchones de 90x190 sirve.`,
  'somier-basic': `El **somier Basic** tiene estructura de tubo de acero de 30 x 30 mm con tratamiento anticorrosión, láminas de madera maciza y barra central de refuerzo.
## Características
- Tubo de acero de 30 x 30 mm de alta resistencia.
- Láminas de madera maciza.
- Barra central de refuerzo.
- Altura: 3 cm sin patas y 30 cm con patas.
- Apto para todos los colchones, también los de látex.
## Medidas
De 90x190 a 150x200 cm, también en 140x190 y 140x200.`,
  'somier-morpheo': `El **somier Morpheo** tiene estructura de acero de alta resistencia con tratamiento anticorrosión y antioxidante, y lamas de 18 cm con soporte antirruido para que no cruja.
## Características
- Estructura de acero de alta resistencia.
- Lamas de 18 cm con soporte antirruido.
- Refuerzo de 1 barra en anchos de menos de 100 cm y de 2 barras en los de más.
- Patas opcionales.
## Medidas
De 90x190 a 160x200 cm, también en 140x190 y 140x200.`,
  'colchon-yanis': `El **colchón Yanis** es nuestro tope de gama: 34 cm de altura, muelles ensacados de alta densidad y un tejido stretch con grafeno. Tiene firmeza alta.
## Composición
- Muelles ensacados de alta densidad.
- Tejido superior stretch con grafeno.
- Hilo de plata e hilo de carbono.
- Tejido inferior 3D transpirable.
- Platabanda de nobuck con 4 asas.
## Para quién es
Para quien busca un colchón firme y alto, con la transpirabilidad de los muelles ensacados. No es desenfundable.
## Medidas
De 90x190 a 180x200 cm.`,
  'colchon-titanic': `El **colchón Titanic** tiene 30 cm de altura y núcleo de muelle ensacado: cada muelle trabaja por separado, así que notas menos los movimientos de quien duerme a tu lado.
## Composición
- Muelle ensacado con independencia de lechos.
- Tejido stretch con grafeno premium.
- Acolchado 3D de alto confort.
- Tratamiento antiácaros, antibacteriano y antihongos.
## Para quién es
Para parejas y para quien prefiere muelles a viscoelástica. Firmeza media-alta.
## Medidas
De 90x190 a 180x200 cm.`,
  'colchon-grafeno-30': `El **colchón Grafeno 30** tiene 30 cm de altura y una capa viscoelástica con grafeno que ayuda a disipar el calor y a mantener una temperatura equilibrada durante la noche.
## Composición
- Núcleo Eliocell de alta densidad.
- Capa viscoelástica con grafeno.
- Hilo de plata y carbono en el tejido.
- Tejido stretch de tacto suave y tejido 3D en la parte inferior.
- Platabanda acolchada con doble transpiración.
- Tratamiento antiácaros.
## Para quién es
Para quien quiere la acogida de la viscoelástica y duerme caluroso. Firmeza media-alta.
## Medidas
De 90x190 a 180x200 cm.`,
  'colchon-grafeno-25': `El **colchón Grafeno 25** tiene 25 cm de altura, núcleo Eliocell de alta densidad y una capa superior viscoelástica que se adapta al cuerpo sin perder soporte.
## Composición
- Núcleo Eliocell de alta densidad.
- Capa superior viscoelástica.
- Tejido stretch de alto gramaje y tejido 3D en la parte inferior.
- Platabanda doble 3D transpirable.
- Tratamiento antiácaros.
## Para quién es
Para quien busca un viscoelástico de firmeza media con buena relación entre confort y precio.
## Medidas
De 90x190 a 180x200 cm.`
};

// ---------------- Páginas ----------------
const PAGES = [
  { slug: 'como-elegir-colchon', kind: 'blog', active: true, footer: false, title: 'Cómo elegir colchón: firmeza, material y medida',
    excerpt: 'Firmeza según cómo duermes, viscoelástica o muelles ensacados y qué medida pedir.',
    content: `Elegir colchón es más fácil si lo haces en tres pasos: cómo duermes, qué material prefieres y qué medida necesitas.

## 1. Elige la firmeza según cómo duermes
- **De lado:** firmeza media, para que hombro y cadera se hundan lo justo.
- **Boca arriba:** media o media-alta.
- **Boca abajo:** alta, para que la zona lumbar no se hunda.

En nuestra tienda, el [Grafeno 25](/p/colchon-grafeno-25) es de firmeza media; el [Grafeno 30](/p/colchon-grafeno-30) y el [Titanic](/p/colchon-titanic), media-alta, y el [Yanis](/p/colchon-yanis), alta.

## 2. Viscoelástica o muelles ensacados
La viscoelástica se adapta al cuerpo y aísla movimientos. Los muelles ensacados transpiran más y van bien si pasas calor o duermes en pareja.
- **Viscoelásticos:** [White](/p/colchon-white) (22 cm), [Grafeno 25](/p/colchon-grafeno-25) y [Grafeno 30](/p/colchon-grafeno-30).
- **Muelles ensacados:** [Titanic](/p/colchon-titanic) (30 cm), [Royal](/p/colchon-royal) (30 cm) y [Yanis](/p/colchon-yanis) (34 cm).

## 3. Mide la base
Comprueba la medida de tu canapé o somier antes de pedir. Las más habituales son 135x190 y 150x190. Si vas a cambiar también la base, mira nuestros [canapés y somieres](/c/canapes): pide los dos en la misma medida y te los llevamos juntos.

Puedes ver todos los modelos en [colchones](/c/colchones).` },
  { slug: 'guia-medidas-canape', kind: 'blog', active: true, footer: false, title: 'Guía de medidas del canapé abatible',
    excerpt: 'Qué medir en casa antes de pedir un canapé abatible y qué medidas vendemos.',
    content: `Un canapé abatible se entrega montado en una sola pieza grande, así que antes de pedirlo conviene comprobar que pasa por tu casa.

## Qué medir
- Ancho de puertas y pasillos.
- Giro de la escalera.
- Fondo del ascensor.

## Medidas que vendemos
Los [canapés abatibles Parada](/c/canapes) están en 90x190, 105x190, 120x190, 135x190, 150x190, 150x200, 160x200 y 180x200 cm. Miden 31 cm de alto y tienen 29 cm de altura útil por dentro.

## Frontal o lateral
- **[Apertura frontal](/p/canape-parada-frontal):** se abre desde los pies de la cama.
- **[Apertura lateral](/p/canape-parada-lateral):** se abre desde un costado, útil si delante de la cama tienes poco espacio.

## Si el acceso es estrecho
En la ficha de cada canapé Parada tienes la opción de tapa partida, que divide la tapa en dos piezas. Si tienes dudas con tu escalera o tu ascensor, escríbenos por WhatsApp antes de pedirlo.

Y no olvides el colchón: elige uno de nuestros [colchones](/c/colchones) en la misma medida que el canapé.` },
  // Borradores ocultos: NO se publican hasta revisarlos
  { slug: 'terminos', kind: 'info', active: false, footer: true, title: 'Términos y condiciones (BORRADOR, sin publicar)',
    excerpt: '', content: `**BORRADOR, revísalo y completa los huecos antes de publicarlo.**

## Quién vende
[RAZÓN SOCIAL], con NIF [NIF] y domicilio en [DIRECCIÓN FISCAL]. Contacto: [EMAIL] · [TELÉFONO].

## Precios
Los precios de la web incluyen el IVA (21 %).

## Pago
Puedes pagar al recibir el pedido, en efectivo, con tarjeta o por Bizum. No ofrecemos pago a plazos.

## Envío y montaje
Hacemos envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca. Otras zonas, a consultar. Plazos: [PLAZOS POR ZONA].

## Retirada del mueble viejo
Tiene un coste adicional de [PRECIO O "a consultar"].

## Desistimiento y devoluciones
Dispones de 14 días naturales desde la entrega para desistir de la compra, con el producto sin usar y en su embalaje original. Gastos de recogida: [QUIÉN LOS PAGA]. Reembolso: [PLAZO Y FORMA].

## Garantía
Los productos tienen la garantía legal. Garantía adicional opcional: [CONDICIONES Y PRECIO].

## Ley aplicable
[COMPLETAR]` },
  { slug: 'empresas', kind: 'info', active: false, footer: true, title: 'Muebles para empresas (BORRADOR, sin publicar)',
    excerpt: '', content: `**BORRADOR, revísalo antes de publicarlo.**

¿Equipas pisos de alquiler, residencias u hoteles? [CONFIRMAR SI SE OFRECE ESTE SERVICIO]

## Qué ofrecemos
- Canapés, colchones, sofás, armarios y muebles auxiliares de nuestro catálogo, en todas las medidas y colores.
- Envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca.
- [CONDICIONES PARA EMPRESAS: DESCUENTOS POR VOLUMEN, FACTURA, PLAZOS]

## Contacto
Escríbenos por WhatsApp o a [EMAIL] con lo que necesitas y te preparamos un presupuesto.` }
];

(async () => {
  const l = await fetch(B + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: PW }) });
  if (!l.ok) throw new Error('login ' + l.status);
  ck = l.headers.get('set-cookie').split(';')[0];
  const data = await api('/api/admin/data');

  await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(SETTINGS) });
  console.log('ajustes ok');

  for (const c of data.categories) {
    const x = CATS[c.slug];
    if (!x) continue;
    await api('/api/admin/categories/' + c.id, { method: 'PUT', body: JSON.stringify({ ...c, ...x }) });
  }
  console.log('categorías ok');

  let np = 0;
  for (const p of data.products) {
    const seo = P[p.slug];
    if (!seo) { console.log('SIN TÍTULO:', p.slug); continue; }
    const body = { ...p, seoTitle: seo[0], seoDescription: seo[1] };
    if (D[p.slug]) body.description = D[p.slug];
    if (p.slug === 'sofa-oscar') body.name = 'Sofá chaise longue Oscar 3 plazas 2,65 m';
    await api('/api/admin/products/' + p.id, { method: 'PUT', body: JSON.stringify(body) });
    np++;
  }
  console.log('productos ok', np);

  for (const pg of PAGES) {
    const ex = data.pages.find((x) => x.slug === pg.slug);
    if (ex) await api('/api/admin/pages/' + ex.id, { method: 'PUT', body: JSON.stringify({ ...ex, ...pg }) });
    else await api('/api/admin/pages', { method: 'POST', body: JSON.stringify(pg) });
  }
  console.log('páginas ok');

  const keep = (data.redirects || []).filter((r) => !REDIRECTS.some(([f]) => f === r.from));
  const rr = await api('/api/admin/redirects', { method: 'PUT', body: JSON.stringify({ redirects: [...keep, ...REDIRECTS.map(([from, to]) => ({ from, to }))] }) });
  console.log('redirecciones ok', rr.redirects.length, rr.live.length ? 'OJO, URL viva: ' + rr.live : '');

  const dm = await api('/api/admin/image-dims', { method: 'POST', body: '{}' });
  console.log('medidas de imagen', dm);
})().catch((e) => { console.error(e.message); process.exit(1); });
