-- ============================================================================
-- Aldami Detalles — Datos iniciales (Semilla)
-- ============================================================================

INSERT INTO public.store_settings (
  id,
  store_name,
  whatsapp_number,
  whatsapp_greeting,
  announcement_text,
  schedule_text,
  location_text,
  hero_image_url,
  legal_name,
  ruc,
  legal_address,
  contact_email,
  coverage_area,
  same_day_cutoff,
  return_window_days,
  tax_receipt_info
)
VALUES (
  1,
  'Aldami Detalles',
  '51942688885',
  '¡Hola Aldami Detalles! Quisiera más información para hacer un regalo especial.',
  'Peluches y llaveros exclusivos con lazo dorado y tarjeta incluida • Pedidos directos por WhatsApp',
  'Lun – Sáb: 9:00 AM a 7:30 PM',
  'Atelier & Envíos a Domicilio',
  '/images/hero-coleccion.webp',
  '[RAZÓN SOCIAL / NOMBRE DEL TITULAR — POR COMPLETAR]',
  '[RUC — POR COMPLETAR]',
  '[DIRECCIÓN FISCAL / DISTRITO, CIUDAD — POR COMPLETAR]',
  'contacto@aldamidetalles.pe',
  '[ZONAS DE COBERTURA DE ENVÍO — POR COMPLETAR]',
  '[HORA LÍMITE, EJ. 3:00 PM]',
  '48 horas',
  'Boleta de venta electrónica (y Factura según régimen aplicable)'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admin_users (
  username,
  email,
  password_hash,
  display_name
)
VALUES (
  'admin',
  'admin@aldamidetalles.pe',
  crypt('Aldami2026!', gen_salt('bf', 10)),
  'Dueños Aldami'
)
ON CONFLICT (username) DO NOTHING;

INSERT INTO public.categories (
  slug,
  name,
  description,
  image_url,
  sort_order,
  active
)
VALUES
  (
    'peluches',
    'Peluches',
    'Ositos, conejitos, pandas y capibaras de felpa suave con lazo satinado y tarjeta dedicatoria lista para sorprender.',
    '/images/oso-clasico-crema.webp',
    1,
    true
  ),
  (
    'llaveros',
    'Llaveros',
    'Mini peluches con argolla dorada y packs especiales, ideales para mochilas, carteras, parejas o recuerdos.',
    '/images/llavero-mini-osito.webp',
    2,
    true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  slug,
  name,
  category,
  price,
  original_price,
  is_special_price,
  badge,
  stock,
  stock_note,
  delivery,
  image_url,
  short_desc,
  includes,
  active,
  featured,
  sort_order
)
VALUES
  (
    'oso-clasico-crema',
    'Oso de Peluche Clásico Crema',
    'Peluches',
    89.00,
    99.00,
    false,
    'Más vendido',
    8,
    '45 cm · Felpa hipoalergénica',
    'Entrega hoy mismo',
    '/images/oso-clasico-crema.webp',
    'Osito ultrasuave de 45 cm en tono crema con lazo de satén dorado, ideal para abrazar y regalar en cualquier ocasión especial.',
    '["Oso de peluche de 45 cm con relleno siliconado antialérgico","Lazo satinado removible en el color que elijas","Bolsa de tela protectora blanca Aldami","Tarjeta de dedicatoria personalizada incluida"]'::jsonb,
    true,
    true,
    1
  ),
  (
    'conejito-marfil',
    'Conejito Orejas Largas Marfil',
    'Peluches',
    68.00,
    NULL,
    false,
    'Favorito',
    6,
    '35 cm · Textura nube',
    'Entrega hoy mismo',
    '/images/conejito-marfil.webp',
    'Tierno conejito marfil de orejas caídas y felpa extrafina con moño champán, listo para sorprender con un detalle inolvidable.',
    '["Conejito de peluche de 35 cm con costuras reforzadas","Moño satinado dorado champán hecho a mano","Envoltura en papel seda blanco con sticker dorado","Tarjeta de dedicatoria escrita a tu gusto"]'::jsonb,
    true,
    true,
    2
  ),
  (
    'capibara-lazo-dorado',
    'Capibara Suave con Lazo Dorado',
    'Peluches',
    64.00,
    NULL,
    false,
    'Tendencia',
    5,
    '30 cm · Relleno esponjoso',
    'Entrega hoy mismo',
    '/images/capibara-dorado.webp',
    'El detalle favorito del momento: capibara gordito y ultrasuave con lazo de satén champán y empaque de boutique.',
    '["Peluche capibara de 30 cm en felpa suave color avellana","Lazo satinado dorado anudado al cuello","Bolsa de regalo Aldami con papel seda","Tarjeta de dedicatoria incluida sin costo"]'::jsonb,
    true,
    true,
    3
  ),
  (
    'panda-blanco-carbon',
    'Panda Minimalista Blanco & Carbón',
    'Peluches',
    49.00,
    75.00,
    true,
    'Especial -35%',
    3,
    '38 cm · Últimas 3 unidades',
    'Entrega hoy mismo',
    '/images/panda-minimalista.webp',
    'Peluche panda de 38 cm en tonos crema y carbón con lazo dorado y precio especial de colección listo para regalar.',
    '["Peluche panda de 38 cm con felpa suave y lavable","Lazo satinado champán al cuello","Empaque de regalo Aldami con tarjeta incluida","Precio especial por últimas unidades disponibles"]'::jsonb,
    true,
    false,
    4
  ),
  (
    'llavero-mini-osito',
    'Llavero Mini Osito Peluche Dorado',
    'Llaveros',
    14.90,
    25.00,
    true,
    'Especial -40%',
    6,
    '12 cm · Últimas 6 unidades',
    'Entrega hoy mismo',
    '/images/llavero-mini-osito.webp',
    'Mini osito de peluche crema con argolla y mosquetón metálico dorado para cartera, mochila o llaves.',
    '["Mini peluche osito de 12 cm con moño satinado","Argolla y broche mosquetón en acabado oro cepillado","Bolsita de organza blanca para regalo","Precio especial por tiempo limitado"]'::jsonb,
    true,
    true,
    5
  ),
  (
    'pack-llaveros-peluche',
    'Pack 3 Llaveros Mini Peluches Surtidos',
    'Llaveros',
    32.00,
    54.00,
    true,
    'Pack -41%',
    4,
    '3 × 11 cm · Últimas 4 unidades',
    'Entrega en 24h',
    '/images/pack-llaveros-peluche.webp',
    'Trío de llaveros mini peluche (osito crema, conejito marfil y osito caramelo) con herrajes dorados en pack especial.',
    '["3 llaveros de peluche (11 cm c/u): osito crema, conejito y osito café","Argollas y mosquetones metálicos dorados resistentes","Ideal para compartir con amigas, pareja o recuerdos","Presentación en bolsita blanca Aldami con tarjeta"]'::jsonb,
    true,
    false,
    6
  )
ON CONFLICT (slug) DO NOTHING;
