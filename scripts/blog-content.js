// Artículos del blog (SEO). Solo usan datos reales del catálogo; los precios van como {{precio:...}} y se calculan
// en vivo con el precio actual de cada ficha.
// Uso: B=https://www.moblervia.com PW=<contraseña del panel> node scripts/blog-content.js
const B = process.env.B || 'http://localhost:3123';
const PW = process.env.PW;

const ART = [
  {
    slug: 'canape-y-colchon', img: 'canape-parada-frontal',
    title: 'Canapé y colchón: cómo elegir el conjunto y cuánto cuesta',
    excerpt: 'Cómo combinar canapé abatible y colchón en la misma medida, qué altura tendrá la cama y cuánto cuesta cada conjunto.',
    content: `Comprar el canapé y el colchón a la vez tiene dos ventajas: te aseguras de que los dos tienen exactamente la misma medida y te llega todo en una sola entrega, con el montaje incluido en nuestras zonas de reparto. En esta guía te explicamos cómo elegir cada pieza y cuánto cuesta el conjunto con los precios actuales de la tienda.

## 1. Elige primero la medida
El canapé y el colchón tienen que ser de la misma medida. Los [canapés abatibles Parada](/c/canapes) se venden en 90x190, 105x190, 120x190, 135x190, 150x190, 150x200, 160x200 y 180x200 cm, y todos nuestros [colchones](/c/colchones) están disponibles en esas medidas.
Si tu cama es de 140 cm de ancho, el canapé Parada no tiene esa medida; en ese caso puedes combinar el colchón con la [base tapizada Dinastía](/p/base-tapizada-dinastia) o el [somier Morpheo](/p/somier-morpheo), que sí se venden en 140x190 y 140x200.
Si dudas entre dos medidas, tienes más detalles en nuestra guía de [medidas de colchón](/pagina/medidas-de-colchon).

## 2. Elige el canapé: frontal o lateral
Los dos canapés Parada son iguales por dentro: 31 cm de altura total, 29 cm de altura interior útil para guardar, tapa de 22 mm, 4 válvulas de ventilación y 5 acabados (Blanco, Cambrian, Wengué, Cerezo y Ártico). Solo cambia por dónde se abre:
- **[Apertura frontal](/p/canape-parada-frontal):** la tapa se levanta desde los pies de la cama. Es la más habitual.
- **[Apertura lateral](/p/canape-parada-lateral):** se levanta desde un costado. Va mejor si a los pies de la cama tienes un armario, una cómoda o la pared muy cerca.

## 3. Elige el colchón
- **Si pasas calor o duermes en pareja:** un colchón de muelles ensacados, como el [Titanic](/p/colchon-titanic), el [Royal](/p/colchon-royal) o el [Yanis](/p/colchon-yanis).
- **Si buscas que el colchón se adapte al cuerpo:** un viscoelástico, como el [White](/p/colchon-white), el [Grafeno 25](/p/colchon-grafeno-25) o el [Grafeno 30](/p/colchon-grafeno-30).
Te explicamos las diferencias con detalle en [muelles ensacados o viscoelástico](/pagina/muelles-ensacados-o-viscoelastico).

## Cuánto cuesta el conjunto
Precios actuales del canapé Parada (frontal o lateral, mismo precio) más el colchón, IVA incluido:
**En 135x190 cm**
- Canapé Parada + colchón White: {{suma:canape-parada-frontal+colchon-white:135x190}}
- Canapé Parada + colchón Grafeno 25: {{suma:canape-parada-frontal+colchon-grafeno-25:135x190}}
- Canapé Parada + colchón Titanic: {{suma:canape-parada-frontal+colchon-titanic:135x190}}
- Canapé Parada + colchón Yanis: {{suma:canape-parada-frontal+colchon-yanis:135x190}}
**En 150x190 cm**
- Canapé Parada + colchón White: {{suma:canape-parada-frontal+colchon-white:150x190}}
- Canapé Parada + colchón Grafeno 25: {{suma:canape-parada-frontal+colchon-grafeno-25:150x190}}
- Canapé Parada + colchón Titanic: {{suma:canape-parada-frontal+colchon-titanic:150x190}}
- Canapé Parada + colchón Yanis: {{suma:canape-parada-frontal+colchon-yanis:150x190}}
Añade cada pieza al carrito en la misma medida y te las llevamos juntas.

## Qué altura tendrá tu cama
El canapé Parada mide 31 cm de alto. Sumando el colchón, la cama queda así:
- Con el White (22 cm): unos 53 cm.
- Con el Grafeno 25 (25 cm): unos 56 cm.
- Con el Grafeno 30, el Titanic o el Royal (30 cm): unos 61 cm.
- Con el Yanis (34 cm): unos 65 cm.

## Entrega, montaje y pago
Hacemos envío y montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca, y pagas al recibir el pedido. Antes de pedir, comprueba que el canapé pasa por puertas, escalera y ascensor: te contamos qué medir en la [guía de medidas del canapé](/pagina/guia-medidas-canape). Si quieres que nos llevemos el colchón o la cama vieja, se puede, con un coste adicional.`
  },
  {
    slug: 'medidas-de-colchon', img: 'colchon-grafeno-30',
    title: 'Medidas de colchón: 90, 135, 150, 160 o 180 cm',
    excerpt: 'Las medidas de colchón más habituales en España, para quién es cada una y cómo acertar con el largo.',
    content: `En España las medidas de colchón se indican en centímetros, primero el ancho y después el largo: un 135x190 mide 135 cm de ancho y 190 cm de largo. Esta es la guía rápida para elegir la tuya.

## Medidas individuales
- **90x190:** la cama individual estándar. Es la medida de la mayoría de camas de niños y jóvenes, y también la de nuestra [litera metálica](/p/litera-metalica).
- **105x190:** una individual algo más ancha, para quien quiere más espacio sin pasar a una cama de matrimonio.
- **120x190:** cama de 1,20, cómoda para una persona y suficiente para dos de forma ocasional.

## Medidas de matrimonio
- **135x190:** la cama de matrimonio más común en España, sobre todo en dormitorios pequeños.
- **140x190 y 140x200:** 5 cm más de ancho que la de 135.
- **150x190 y 150x200:** la medida de matrimonio más cómoda para dos personas sin ocupar demasiado.
- **160x200:** más espacio para dormir en pareja.
- **180x200:** la más grande que vendemos, para quien duerme con niños o quiere la máxima amplitud.
El colchón [White](/p/colchon-white) también está en 135x180, una medida que se encuentra en algunas camas antiguas.

## 190 o 200 cm de largo
Como orientación, el colchón debería medir unos 15 o 20 cm más que la persona más alta que duerme en él. Si alguien mide más de 1,80 m, mejor elegir 200 cm de largo.

## Mide la base antes de pedir
El colchón tiene que coincidir con la medida interior de tu canapé, somier o cama. Si vas a cambiar también la base, elígela en la misma medida: tienes [canapés, somieres y bases tapizadas](/c/canapes) en las mismas medidas que los colchones. Te explicamos cómo hacerlo en [canapé y colchón: cómo elegir el conjunto](/pagina/canape-y-colchon).

## Precio según la medida
Como ejemplo, estos son los precios actuales de dos de nuestros colchones, IVA incluido:
- **[Colchón White](/p/colchon-white):** {{precio:colchon-white:90x190}} en 90x190, {{precio:colchon-white:135x190}} en 135x190, {{precio:colchon-white:150x190}} en 150x190 y {{precio:colchon-white:180x200}} en 180x200.
- **[Colchón Titanic](/p/colchon-titanic):** {{precio:colchon-titanic:90x190}} en 90x190, {{precio:colchon-titanic:135x190}} en 135x190, {{precio:colchon-titanic:150x190}} en 150x190 y {{precio:colchon-titanic:180x200}} en 180x200.
Puedes ver todos los modelos y medidas en [colchones](/c/colchones).`
  },
  {
    slug: 'muelles-ensacados-o-viscoelastico', img: 'colchon-titanic',
    title: 'Muelles ensacados o viscoelástico: diferencias',
    excerpt: 'Qué diferencia hay entre un colchón de muelles ensacados y uno viscoelástico, y cuál te conviene según cómo duermes.',
    content: `Son los dos tipos de colchón más vendidos. Los dos pueden ser cómodos y duraderos; la diferencia está en cómo se comportan al dormir.

## Colchón de muelles ensacados
Cada muelle va dentro de su propia bolsa de tejido y trabaja por separado. Por eso:
- **Transpira mejor:** el aire circula entre los muelles, una ventaja si pasas calor.
- **Independencia de lechos:** si tu pareja se mueve, lo notas menos que en un colchón de muelles tradicional.
- **Tacto más firme y con rebote**, que facilita darse la vuelta.
Nuestros colchones de muelles ensacados:
- **[Titanic](/p/colchon-titanic):** 30 cm, muelle ensacado y tejido stretch con grafeno. {{precio:colchon-titanic:135x190}} en 135x190.
- **[Royal](/p/colchon-royal):** 30 cm, muelles ensacados independientes. {{precio:colchon-royal:135x190}} en 135x190.
- **[Yanis](/p/colchon-yanis):** 34 cm, muelles ensacados de alta densidad, nuestro modelo más alto. {{precio:colchon-yanis:135x190}} en 135x190.

## Colchón viscoelástico
Tiene una capa de viscoelástica que se adapta poco a poco a la forma del cuerpo. Por eso:
- **Reparte el peso** y reduce la presión en hombros y caderas, algo que suelen notar quienes duermen de lado.
- **Aísla los movimientos:** casi no notas cuando el otro se mueve.
- **Acogida envolvente**, con sensación de hundirse un poco en el colchón.
Nuestros colchones viscoelásticos:
- **[White](/p/colchon-white):** 22 cm, núcleo de espuma HR y viscoelástica. {{precio:colchon-white:135x190}} en 135x190.
- **[Grafeno 25](/p/colchon-grafeno-25):** 25 cm, núcleo Eliocell de alta densidad y capa viscoelástica. {{precio:colchon-grafeno-25:135x190}} en 135x190.
- **[Grafeno 30](/p/colchon-grafeno-30):** 30 cm, viscoelástica con grafeno y plataforma de doble transpiración. {{precio:colchon-grafeno-30:135x190}} en 135x190.

## Cuál te conviene
- **Pasas calor por la noche:** muelles ensacados.
- **Duermes de lado y notas presión en hombros o caderas:** viscoelástico.
- **Duermes en pareja:** los dos funcionan bien; si uno se mueve mucho, el viscoelástico aísla más el movimiento.
- **Prefieres un colchón firme y con rebote:** muelles ensacados.
- **Buscas el mejor precio:** el White y el Grafeno 25 son los más económicos.
Para la firmeza según tu postura al dormir, mira nuestra guía de [cómo elegir colchón](/pagina/como-elegir-colchon). Todos se venden en medidas desde 90x190 hasta 180x200: tienes la lista en [medidas de colchón](/pagina/medidas-de-colchon).`
  },
  {
    slug: 'sofa-chaise-longue-como-elegir', img: 'sofa-oscar',
    title: 'Cómo elegir un sofá chaise longue',
    excerpt: 'Medidas, orientación izquierda o derecha, arcón y asientos deslizantes: lo que hay que mirar antes de comprar un chaise longue.',
    content: `El sofá chaise longue es el favorito para salones donde se ve la tele tumbado. Antes de elegirlo conviene mirar cuatro cosas: la medida, la orientación, qué tiene por dentro y si cabe por tu casa.

## 1. La medida
Mide la pared donde irá el sofá y deja espacio para pasar por delante.
- **[Sofá chaise longue Oscar](/p/sofa-oscar):** 265 x 155 cm, con 90 cm de fondo. Tres plazas más la chaise.
- **[Sofá rinconera Flora](/p/sofa-rinconera-flora):** 345 x 200 cm y 100 cm de alto, para 4 o 5 personas, y además se convierte en cama de 244 x 100 cm.
- Si no tienes sitio para la chaise, el [sofá Imperial](/p/sofa-imperial) mide 265 cm de ancho y 90 de fondo, también con asientos deslizantes y respaldos reclinables.

## 2. Chaise a la izquierda o a la derecha
La chaise tiene que quedar en el lado de la pared o del rincón, nunca tapando el paso. En el Oscar y en el Flora la chaise es reversible, pero indica en el pedido el lado que quieres (chaise a la izquierda o a la derecha) para que te lo montemos así desde el principio. Si tienes dudas sobre qué lado necesitas, consúltanos antes de pedir.

## 3. Qué tiene por dentro
- **Asientos deslizantes y respaldos reclinables:** el Oscar y el Imperial tienen asientos que se deslizan hacia delante y respaldos que se reclinan, para estar más cómodo viendo la tele.
- **Arcón:** la chaise del Oscar tiene arcón para guardar mantas y cojines.
- **Estructura:** el Oscar lleva estructura de madera maciza de pino gallego y asientos de goma de 25 kg con cinchas elásticas.

## 4. Colores
- **Oscar:** gris oscuro, gris claro o beige.
- **Flora:** crema, cemento o negro.
- **Imperial:** crema, cemento, piedra, plomo o negro.

## 5. Comprueba que cabe por tu casa
Un sofá suele entrar de lado, así que compara su fondo (90 cm en el Oscar y el Imperial) y su alto con el ancho y el alto de puertas, pasillos y ascensor. Te contamos qué medir en [qué medir antes de comprar un armario o un sofá](/pagina/que-medir-antes-de-comprar-armario-sofa).

## Precios actuales
- [Sofá chaise longue Oscar](/p/sofa-oscar): {{precio:sofa-oscar}}
- [Sofá Imperial](/p/sofa-imperial): {{precio:sofa-imperial}}
- [Sofá rinconera Flora](/p/sofa-rinconera-flora): {{precio:sofa-rinconera-flora}}
Puedes ver todos los modelos, también los conjuntos 3+2, en [sofás](/c/sofas). Hacemos el envío y el montaje en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca.`
  },
  {
    slug: 'que-medir-antes-de-comprar-armario-sofa', img: 'armario-eco-3-puertas',
    title: 'Qué medir antes de comprar un armario o un sofá',
    excerpt: 'Las medidas que tienes que comprobar en casa antes de pedir un armario, un sofá o una cómoda, para que quepa y se pueda montar.',
    content: `La mayoría de problemas con un mueble grande no vienen del mueble, sino del espacio: un techo un poco bajo, una puerta estrecha o un rodapié. Con un metro y cinco minutos lo evitas.

## Armarios
Nuestros [armarios Eco](/c/dormitorio) miden 200 cm de alto y 50 cm de fondo, en tres anchos: 100 cm ([2 puertas](/p/armario-eco-2-puertas)), 150 cm ([3 puertas](/p/armario-eco-3-puertas)) y 200 cm ([4 puertas](/p/armario-eco-4-puertas)).
- **Alto del techo:** no basta con que mida más de 200 cm. Un armario se suele montar tumbado y después se levanta, y al girarlo ocupa su diagonal: en un armario de 200 x 50 cm son unos 206 cm. Comprueba que el techo tiene al menos esa altura.
- **Ancho de la pared:** mide de pared a pared, a la altura del suelo y a media altura, y descuenta el rodapié si el armario va pegado a él.
- **Espacio delante:** las puertas son batientes y cada una mide aproximadamente 50 cm de ancho. Deja al menos ese espacio libre delante para abrirlas, sin chocar con la cama.
- **Enchufes e interruptores:** comprueba que no quedan tapados.

## Sofás
- **El hueco:** mide la pared y deja espacio para pasar delante del sofá.
- **El acceso:** los sofás entran de lado. Compara el fondo y el alto del sofá con el ancho y el alto de puertas, pasillos y ascensor. Por ejemplo, el [Imperial](/p/sofa-imperial) mide 90 cm de fondo y 105 de alto, y el [Athenea](/p/sofa-athenea) y el [Grecia](/p/sofa-grecia-3-2), 90 de fondo y 100 de alto.
- **La escalera:** si hay giros estrechos, mide el ancho en el punto más estrecho.
- **Chaise longue:** decide de qué lado debe quedar la chaise antes de pedir. Te lo explicamos en [cómo elegir un sofá chaise longue](/pagina/sofa-chaise-longue-como-elegir).

## Cómodas y mesitas
- **[Cómoda Eco 4 cajones](/p/comoda-eco-4-cajones):** 90 cm de ancho, 78 de alto y 36 de fondo.
- **[Mesita Eco 3 cajones](/p/mesita-eco-3-cajones):** 45 cm de ancho, 62 de alto y 31 de fondo.
Deja espacio delante para abrir los cajones por completo.

## Canapés
Un canapé abatible se entrega en una sola pieza grande. Revisa la [guía de medidas del canapé](/pagina/guia-medidas-canape) antes de pedirlo.

Si después de medir te queda alguna duda, consúltanos antes de hacer el pedido: el montaje lo hacemos nosotros en Cataluña, Madrid, Valencia, Tudela y Palma de Mallorca.`
  },
  {
    slug: 'somier-base-tapizada-o-canape', img: 'base-tapizada-dinastia',
    title: 'Somier, base tapizada o canapé: qué base elegir',
    excerpt: 'Diferencias entre somier de láminas, base tapizada y canapé abatible, y cuál elegir según tu dormitorio y tu colchón.',
    content: `La base es la mitad de la cama: sostiene el colchón, influye en cómo transpira y decide si tienes espacio para guardar cosas debajo. Estas son las tres opciones y cuándo elegir cada una.

## Canapé abatible
Cama y almacenaje en una sola pieza: la tapa se levanta y debajo tienes un arcón para guardar ropa de cama, mantas o maletas.
- **Elígelo si:** tu dormitorio es pequeño o te falta espacio de almacenaje.
- **Nuestro modelo:** el canapé Parada, de madera, con 31 cm de altura total y 29 cm de altura útil, tapa de 22 mm, 4 válvulas de ventilación y apertura [frontal](/p/canape-parada-frontal) o [lateral](/p/canape-parada-lateral). Desde {{precio:canape-parada-frontal:90x190}} en 90x190 y {{precio:canape-parada-frontal:135x190}} en 135x190.

## Base tapizada
Una plataforma firme y tapizada sobre patas. Queda más vestida que un somier y no deja ver la estructura.
- **Elígela si:** quieres una base firme y estética y no necesitas almacenaje.
- **Nuestro modelo:** la [base tapizada Dinastía](/p/base-tapizada-dinastia), de 31 cm de altura, con tejido 3D transpirable, refuerzo lateral de doble tubo y 4 patas metálicas. Desde {{precio:base-tapizada-dinastia:90x190}} en 90x190 y {{precio:base-tapizada-dinastia:135x190}} en 135x190.

## Somier de láminas
Una estructura con láminas que deja pasar el aire por debajo del colchón. Es la opción más ligera y la que más ventila.
- **Elígelo si:** quieres la máxima transpiración o vas a poner el colchón dentro de una cama de madera o un cabecero con estructura.
- **[Somier Morpheo](/p/somier-morpheo):** estructura de acero de alta resistencia y lamas de 18 cm con soporte antirruido. Desde {{precio:somier-morpheo:90x190}} en 90x190 y {{precio:somier-morpheo:135x190}} en 135x190.
- **[Somier Basic](/p/somier-basic):** tubo de acero de 30x30 mm y láminas de madera maciza, apto para todos los colchones, también los de látex. 30 cm de alto con patas. Desde {{precio:somier-basic:90x190}} en 90x190 y {{precio:somier-basic:135x190}} en 135x190.

## Resumen
- **Necesitas guardar cosas:** canapé abatible.
- **Quieres una base firme y bonita sin almacenaje:** base tapizada.
- **Quieres ventilación y ligereza:** somier de láminas.
En las tres, elige la misma medida que tu colchón. Si cambias las dos cosas a la vez, mira [canapé y colchón: cómo elegir el conjunto](/pagina/canape-y-colchon). Todas las bases están en [canapés y bases](/c/canapes).`
  }
];

// Enlaces desde las guías existentes hacia los artículos nuevos (enlazado interno)
const LINKS = {
  pages: {
    'como-elegir-colchon': '\n\nTe puede interesar: [muelles ensacados o viscoelástico](/pagina/muelles-ensacados-o-viscoelastico) y [medidas de colchón](/pagina/medidas-de-colchon).',
    'guia-medidas-canape': '\n\nTe puede interesar: [canapé y colchón: cómo elegir el conjunto](/pagina/canape-y-colchon) y [somier, base tapizada o canapé](/pagina/somier-base-tapizada-o-canape).'
  },
  categories: {
    canapes: '\n\n## Más guías\n- [Canapé y colchón: cómo elegir el conjunto y cuánto cuesta](/pagina/canape-y-colchon)\n- [Somier, base tapizada o canapé: qué base elegir](/pagina/somier-base-tapizada-o-canape)',
    colchones: '\n\n## Más guías\n- [Medidas de colchón: 90, 135, 150, 160 o 180 cm](/pagina/medidas-de-colchon)\n- [Muelles ensacados o viscoelástico: diferencias](/pagina/muelles-ensacados-o-viscoelastico)',
    sofas: '\n\n## Más guías\n- [Cómo elegir un sofá chaise longue](/pagina/sofa-chaise-longue-como-elegir)\n- [Qué medir antes de comprar un armario o un sofá](/pagina/que-medir-antes-de-comprar-armario-sofa)',
    dormitorio: '\n\n## Más guías\n- [Qué medir antes de comprar un armario o un sofá](/pagina/que-medir-antes-de-comprar-armario-sofa)'
  }
};

(async () => {
  const L = await fetch(B + '/api/admin/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: PW }) });
  if (!L.ok) throw new Error('login ' + L.status);
  const ck = L.headers.get('set-cookie').split(';')[0];
  const H = { 'content-type': 'application/json', cookie: ck };
  const d = await (await fetch(B + '/api/admin/data', { headers: { cookie: ck } })).json();
  const img = (slug) => (d.products.find((p) => p.slug === slug)?.images || [])[0] || '';

  for (const a of ART) {
    const ex = d.pages.find((p) => p.slug === a.slug);
    const body = { title: a.title, slug: a.slug, kind: 'blog', excerpt: a.excerpt, content: a.content, image: img(a.img), footer: false, active: true };
    const r = ex
      ? await fetch(B + '/api/admin/pages/' + ex.id, { method: 'PUT', headers: H, body: JSON.stringify({ ...ex, ...body }) })
      : await fetch(B + '/api/admin/pages', { method: 'POST', headers: H, body: JSON.stringify(body) });
    console.log('artículo', a.slug, r.status);
  }
  for (const [slug, add] of Object.entries(LINKS.pages)) {
    const p = d.pages.find((x) => x.slug === slug);
    if (!p) continue;
    let content = (p.content || '').replace(/escríbenos por WhatsApp antes de pedirlo/g, 'consúltanos antes de pedirlo');
    if (!content.includes(add.trim())) content += add;
    const r = await fetch(B + '/api/admin/pages/' + p.id, { method: 'PUT', headers: H, body: JSON.stringify({ ...p, content }) });
    console.log('enlaces en', slug, r.status);
  }
  for (const [id, add] of Object.entries(LINKS.categories)) {
    const c = d.categories.find((x) => x.id === id);
    if (!c || (c.guide || '').includes('## Más guías')) continue;
    const r = await fetch(B + '/api/admin/categories/' + c.id, { method: 'PUT', headers: H, body: JSON.stringify({ ...c, guide: (c.guide || '') + add }) });
    console.log('enlaces en categoría', id, r.status);
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
