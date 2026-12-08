export const DEFAULT_CATEGORIES = [
  {
    id: 'cat-peluches',
    slug: 'peluches',
    name: 'Peluches',
    description:
      'Ositos, conejitos, pandas y capibaras de felpa suave con lazo satinado y tarjeta dedicatoria lista para sorprender.',
    image_url: '/images/oso-clasico-crema.webp',
    sort_order: 1,
    active: true,
  },
  {
    id: 'cat-llaveros',
    slug: 'llaveros',
    name: 'Llaveros',
    description:
      'Mini peluches con argolla dorada y packs especiales, ideales para mochilas, carteras, parejas o recuerdos.',
    image_url: '/images/llavero-mini-osito.webp',
    sort_order: 2,
    active: true,
  },
];

export const CATEGORIES = ['Todos', 'Peluches', 'Llaveros'];

export const PRODUCT_CATEGORIES = ['Peluches', 'Llaveros'];

export const RIBBON_OPTIONS = [
  { id: 'champagne', name: 'Dorado Champán', hex: '#C38E39' },
  { id: 'ivory', name: 'Marfil Seda', hex: '#EDE7DC' },
  { id: 'charcoal', name: 'Negro Mate', hex: '#222222' },
];

export const HERO_IMAGE = '/images/hero-coleccion.webp';

export const GALLERY_IMAGES = [
  { label: 'Portada Colección (Oso & Conejo)', url: HERO_IMAGE },
  { label: 'Oso Clásico Crema', url: '/images/oso-clasico-crema.webp' },
  { label: 'Conejito Marfil', url: '/images/conejito-marfil.webp' },
  { label: 'Capibara Lazo Dorado', url: '/images/capibara-dorado.webp' },
  { label: 'Panda Minimalista', url: '/images/panda-minimalista.webp' },
  { label: 'Llavero Mini Osito', url: '/images/llavero-mini-osito.webp' },
  { label: 'Pack 3 Llaveros', url: '/images/pack-llaveros-peluche.webp' },
];

export const DEFAULT_SETTINGS = {
  id: 1,
  store_name: 'Aldami Detalles',
  whatsapp_number: import.meta.env.VITE_WHATSAPP_NUMBER || '51942688885',
  whatsapp_greeting:
    '¡Hola Aldami Detalles! Quisiera más información para hacer un regalo especial.',
  announcement_text:
    'Peluches y llaveros exclusivos con lazo dorado y tarjeta incluida • Pedidos directos por WhatsApp',
  schedule_text: 'Lun – Sáb: 9:00 AM a 7:30 PM',
  location_text: 'Atelier & Envíos a Domicilio',
  hero_image_url: HERO_IMAGE,
  legal_name: '[RAZÓN SOCIAL / NOMBRE DEL TITULAR — POR COMPLETAR]',
  ruc: '[RUC — POR COMPLETAR]',
  legal_address: '[DIRECCIÓN FISCAL / DISTRITO, CIUDAD — POR COMPLETAR]',
  contact_email: 'contacto@aldamidetalles.pe',
  coverage_area: '[ZONAS DE COBERTURA DE ENVÍO — POR COMPLETAR]',
  same_day_cutoff: '[HORA LÍMITE, EJ. 3:00 PM]',
  return_window_days: '48 horas',
  tax_receipt_info: 'Boleta de venta electrónica (y Factura según régimen aplicable)',
};

export const DEFAULT_PRODUCTS = [
  {
    id: 'oso-clasico-crema',
    slug: 'oso-clasico-crema',
    name: 'Oso de Peluche Clásico Crema',
    category: 'Peluches',
    price: 89.0,
    original_price: 99.0,
    is_special_price: false,
    badge: 'Más vendido',
    stock: 8,
    stock_note: '45 cm · Felpa hipoalergénica',
    delivery: 'Entrega hoy mismo',
    image_url: '/images/oso-clasico-crema.webp',
    short_desc:
      'Osito ultrasuave de 45 cm en tono crema con lazo de satén dorado, ideal para abrazar y regalar en cualquier ocasión especial.',
    includes: [
      'Oso de peluche de 45 cm con relleno siliconado antialérgico',
      'Lazo satinado removible en el color que elijas',
      'Bolsa de tela protectora blanca Aldami',
      'Tarjeta de dedicatoria personalizada incluida',
    ],
    active: true,
    featured: true,
    sort_order: 1,
  },
  {
    id: 'conejito-marfil',
    slug: 'conejito-marfil',
    name: 'Conejito Orejas Largas Marfil',
    category: 'Peluches',
    price: 68.0,
    original_price: null,
    is_special_price: false,
    badge: 'Favorito',
    stock: 6,
    stock_note: '35 cm · Textura nube',
    delivery: 'Entrega hoy mismo',
    image_url: '/images/conejito-marfil.webp',
    short_desc:
      'Tierno conejito marfil de orejas caídas y felpa extrafina con moño champán, listo para sorprender con un detalle inolvidable.',
    includes: [
      'Conejito de peluche de 35 cm con costuras reforzadas',
      'Moño satinado dorado champán hecho a mano',
      'Envoltura en papel seda blanco con sticker dorado',
      'Tarjeta de dedicatoria escrita a tu gusto',
    ],
    active: true,
    featured: true,
    sort_order: 2,
  },
  {
    id: 'capibara-lazo-dorado',
    slug: 'capibara-lazo-dorado',
    name: 'Capibara Suave con Lazo Dorado',
    category: 'Peluches',
    price: 64.0,
    original_price: null,
    is_special_price: false,
    badge: 'Tendencia',
    stock: 5,
    stock_note: '30 cm · Relleno esponjoso',
    delivery: 'Entrega hoy mismo',
    image_url: '/images/capibara-dorado.webp',
    short_desc:
      'El detalle favorito del momento: capibara gordito y ultrasuave con lazo de satén champán y empaque de boutique.',
    includes: [
      'Peluche capibara de 30 cm en felpa suave color avellana',
      'Lazo satinado dorado anudado al cuello',
      'Bolsa de regalo Aldami con papel seda',
      'Tarjeta de dedicatoria incluida sin costo',
    ],
    active: true,
    featured: true,
    sort_order: 3,
  },
  {
    id: 'panda-blanco-carbon',
    slug: 'panda-blanco-carbon',
    name: 'Panda Minimalista Blanco & Carbón',
    category: 'Peluches',
    price: 49.0,
    original_price: 75.0,
    is_special_price: true,
    badge: 'Especial -35%',
    stock: 3,
    stock_note: '38 cm · Últimas 3 unidades',
    delivery: 'Entrega hoy mismo',
    image_url: '/images/panda-minimalista.webp',
    short_desc:
      'Peluche panda de 38 cm en tonos crema y carbón con lazo dorado y precio especial de colección listo para regalar.',
    includes: [
      'Peluche panda de 38 cm con felpa suave y lavable',
      'Lazo satinado champán al cuello',
      'Empaque de regalo Aldami con tarjeta incluida',
      'Precio especial por últimas unidades disponibles',
    ],
    active: true,
    featured: false,
    sort_order: 4,
  },
  {
    id: 'llavero-mini-osito',
    slug: 'llavero-mini-osito',
    name: 'Llavero Mini Osito Peluche Dorado',
    category: 'Llaveros',
    price: 14.9,
    original_price: 25.0,
    is_special_price: true,
    badge: 'Especial -40%',
    stock: 6,
    stock_note: '12 cm · Últimas 6 unidades',
    delivery: 'Entrega hoy mismo',
    image_url: '/images/llavero-mini-osito.webp',
    short_desc:
      'Mini osito de peluche crema con argolla y mosquetón metálico dorado para cartera, mochila o llaves.',
    includes: [
      'Mini peluche osito de 12 cm con moño satinado',
      'Argolla y broche mosquetón en acabado oro cepillado',
      'Bolsita de organza blanca para regalo',
      'Precio especial por tiempo limitado',
    ],
    active: true,
    featured: true,
    sort_order: 5,
  },
  {
    id: 'pack-llaveros-peluche',
    slug: 'pack-llaveros-peluche',
    name: 'Pack 3 Llaveros Mini Peluches Surtidos',
    category: 'Llaveros',
    price: 32.0,
    original_price: 54.0,
    is_special_price: true,
    badge: 'Pack -41%',
    stock: 4,
    stock_note: '3 × 11 cm · Últimas 4 unidades',
    delivery: 'Entrega en 24h',
    image_url: '/images/pack-llaveros-peluche.webp',
    short_desc:
      'Trío de llaveros mini peluche (osito crema, conejito marfil y osito caramelo) con herrajes dorados en pack especial.',
    includes: [
      '3 llaveros de peluche (11 cm c/u): osito crema, conejito y osito café',
      'Argollas y mosquetones metálicos dorados resistentes',
      'Ideal para compartir con amigas, pareja o recuerdos',
      'Presentación en bolsita blanca Aldami con tarjeta',
    ],
    active: true,
    featured: false,
    sort_order: 6,
  },
];
