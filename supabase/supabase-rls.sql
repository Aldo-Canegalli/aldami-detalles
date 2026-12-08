-- ============================================================================
-- Aldami Detalles — Políticas RLS Endurecidas y Storage para Supabase Cloud
-- Utiliza app_metadata.role = 'admin' (no editable por el usuario final)
-- ============================================================================

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;

-- Categorías
DROP POLICY IF EXISTS "categories_public_select" ON public.categories;
CREATE POLICY "categories_public_select"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (
    active = true
    OR (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  );

DROP POLICY IF EXISTS "categories_admin_insert" ON public.categories;
CREATE POLICY "categories_admin_insert"
  ON public.categories FOR INSERT TO authenticated
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

DROP POLICY IF EXISTS "categories_admin_update" ON public.categories;
CREATE POLICY "categories_admin_update"
  ON public.categories FOR UPDATE TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'))
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

DROP POLICY IF EXISTS "categories_admin_delete" ON public.categories;
CREATE POLICY "categories_admin_delete"
  ON public.categories FOR DELETE TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

-- Productos
DROP POLICY IF EXISTS "products_public_select" ON public.products;
CREATE POLICY "products_public_select"
  ON public.products FOR SELECT TO anon, authenticated
  USING (
    active = true
    OR (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  );

DROP POLICY IF EXISTS "products_admin_insert" ON public.products;
CREATE POLICY "products_admin_insert"
  ON public.products FOR INSERT TO authenticated
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

DROP POLICY IF EXISTS "products_admin_update" ON public.products;
CREATE POLICY "products_admin_update"
  ON public.products FOR UPDATE TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'))
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

DROP POLICY IF EXISTS "products_admin_delete" ON public.products;
CREATE POLICY "products_admin_delete"
  ON public.products FOR DELETE TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

-- Configuración de tienda
DROP POLICY IF EXISTS "store_settings_public_select" ON public.store_settings;
CREATE POLICY "store_settings_public_select"
  ON public.store_settings FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "store_settings_admin_insert" ON public.store_settings;
CREATE POLICY "store_settings_admin_insert"
  ON public.store_settings FOR INSERT TO authenticated
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

DROP POLICY IF EXISTS "store_settings_admin_update" ON public.store_settings;
CREATE POLICY "store_settings_admin_update"
  ON public.store_settings FOR UPDATE TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'))
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

-- Libro de Reclamaciones (PII solo visible/editable por admin)
DROP POLICY IF EXISTS "complaints_public_insert" ON public.complaints;
CREATE POLICY "complaints_public_insert"
  ON public.complaints FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'Pendiente'
    AND admin_response IS NULL
    AND length(trim(consumer_name)) > 0
    AND length(trim(document_number)) > 0
    AND length(trim(email)) > 0
    AND length(trim(detail)) > 0
    AND length(trim(consumer_request)) > 0
  );

DROP POLICY IF EXISTS "complaints_admin_select" ON public.complaints;
CREATE POLICY "complaints_admin_select"
  ON public.complaints FOR SELECT TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

DROP POLICY IF EXISTS "complaints_admin_update" ON public.complaints;
CREATE POLICY "complaints_admin_update"
  ON public.complaints FOR UPDATE TO authenticated
  USING ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'))
  WITH CHECK ((SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'));

-- Bucket Storage (5MB máx., solo WebP/JPG/PNG)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png'];

DROP POLICY IF EXISTS "storage_product_images_public_select" ON storage.objects;
CREATE POLICY "storage_product_images_public_select"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "storage_product_images_admin_insert" ON storage.objects;
CREATE POLICY "storage_product_images_admin_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  );

DROP POLICY IF EXISTS "storage_product_images_admin_update" ON storage.objects;
CREATE POLICY "storage_product_images_admin_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  );

DROP POLICY IF EXISTS "storage_product_images_admin_delete" ON storage.objects;
CREATE POLICY "storage_product_images_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  );

-- Bucket Storage público para tarjetas personalizadas enviadas por WhatsApp (2MB máx., WebP/PNG)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('custom-cards', 'custom-cards', true, 2097152, ARRAY['image/webp', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/webp', 'image/png'];

DROP POLICY IF EXISTS "storage_custom_cards_public_select" ON storage.objects;
CREATE POLICY "storage_custom_cards_public_select"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'custom-cards');

DROP POLICY IF EXISTS "storage_custom_cards_public_insert" ON storage.objects;
CREATE POLICY "storage_custom_cards_public_insert"
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'custom-cards');

DROP POLICY IF EXISTS "storage_custom_cards_admin_delete" ON storage.objects;
CREATE POLICY "storage_custom_cards_admin_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'custom-cards'
    AND (SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin')
  );
