-- ============================================================================
-- Aldami Detalles — Esquema PostgreSQL compatible con Supabase
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Tabla de categorías (dinámicas, gestionables desde el Panel Admin)
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '/images/oso-clasico-crema.webp',
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Tabla de productos (precios en Soles S/)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  category text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  original_price numeric(10, 2) CHECK (original_price IS NULL OR original_price >= 0),
  is_special_price boolean NOT NULL DEFAULT false,
  badge text,
  stock integer NOT NULL DEFAULT 10 CHECK (stock >= 0),
  stock_note text,
  delivery text DEFAULT 'Entrega hoy mismo',
  image_url text NOT NULL,
  short_desc text NOT NULL DEFAULT '',
  includes jsonb NOT NULL DEFAULT '[]'::jsonb,
  active boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Tabla de configuración de tienda (fila única id = 1)
CREATE TABLE IF NOT EXISTS public.store_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name text NOT NULL DEFAULT 'Aldami Detalles',
  whatsapp_number text NOT NULL DEFAULT '51942688885',
  whatsapp_greeting text NOT NULL DEFAULT '¡Hola Aldami Detalles! Quisiera consultar por sus peluches y llaveros.',
  announcement_text text NOT NULL DEFAULT 'Detalles exclusivos con tarjeta dedicatoria incluida • Pedidos directos por WhatsApp',
  schedule_text text NOT NULL DEFAULT 'Lun – Sáb: 9:00 AM a 7:30 PM',
  location_text text NOT NULL DEFAULT 'Atelier & Envíos a Domicilio',
  hero_image_url text NOT NULL DEFAULT '/images/hero-coleccion.webp',
  legal_name text NOT NULL DEFAULT '[RAZÓN SOCIAL / NOMBRE DEL TITULAR — POR COMPLETAR]',
  ruc text NOT NULL DEFAULT '[RUC — POR COMPLETAR]',
  legal_address text NOT NULL DEFAULT '[DIRECCIÓN FISCAL / DISTRITO, CIUDAD — POR COMPLETAR]',
  contact_email text NOT NULL DEFAULT 'contacto@aldamidetalles.pe',
  coverage_area text NOT NULL DEFAULT '[ZONAS DE COBERTURA DE ENVÍO — POR COMPLETAR]',
  same_day_cutoff text NOT NULL DEFAULT '[HORA LÍMITE, EJ. 3:00 PM]',
  return_window_days text NOT NULL DEFAULT '48 horas',
  tax_receipt_info text NOT NULL DEFAULT 'Boleta de venta electrónica (y Factura según régimen aplicable)',
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Tabla del Libro de Reclamaciones Virtual (INDECOPI - Perú)
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  type text NOT NULL CHECK (type IN ('Reclamo', 'Queja')),
  consumer_name text NOT NULL,
  document_type text NOT NULL DEFAULT 'DNI',
  document_number text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  is_minor boolean NOT NULL DEFAULT false,
  guardian_name text,
  item_type text NOT NULL DEFAULT 'Producto',
  amount_soles numeric(10, 2),
  item_description text NOT NULL,
  detail text NOT NULL,
  consumer_request text NOT NULL,
  status text NOT NULL DEFAULT 'Pendiente',
  admin_response text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Tabla de administradores locales (para entorno Docker antes de Supabase Auth)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL DEFAULT 'Dueños Aldami',
  created_at timestamptz NOT NULL DEFAULT now()
);
