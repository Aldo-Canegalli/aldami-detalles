import { DEFAULT_CATEGORIES, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from '../data/defaultData';
import { sanitizePhone, slugify } from '../lib/format';
import { convertFileToWebP } from '../lib/image';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const TOKEN_STORAGE_KEY = 'aldami_admin_token';

export const DATA_PROVIDER =
  import.meta.env.VITE_DATA_PROVIDER === 'supabase' && isSupabaseConfigured
    ? 'supabase'
    : 'local';

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignorar en modo restringido
  }
}

async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(path, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let message = 'Error al comunicarse con el servidor local.';
    if (contentType.includes('application/json')) {
      const data = await res.json().catch(() => ({}));
      if (data.error) message = data.error;
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res.text();
}

function normalizeImageUrl(url) {
  const clean = String(url || '').trim();
  if (/^\/images\/.+\.jpe?g$/i.test(clean)) {
    return clean.replace(/\.jpe?g$/i, '.webp');
  }
  return clean || '/images/oso-clasico-crema.webp';
}

function normalizeProduct(p) {
  const parsedStock = Number(p.stock);
  return {
    ...p,
    image_url: normalizeImageUrl(p.image_url),
    price: Number(p.price) || 0,
    original_price:
      p.original_price !== null && p.original_price !== undefined && p.original_price !== ''
        ? Number(p.original_price)
        : null,
    stock: Number.isFinite(parsedStock) ? Math.max(0, Math.floor(parsedStock)) : 0,
    includes: Array.isArray(p.includes) ? p.includes : [],
    active: p.active !== false,
    featured: Boolean(p.featured),
    is_special_price: Boolean(p.is_special_price),
    sort_order: Number(p.sort_order) || 0,
  };
}

function normalizeCategory(c) {
  return {
    ...c,
    image_url: normalizeImageUrl(c.image_url),
    sort_order: Number(c.sort_order) || 0,
    active: c.active !== false,
  };
}

function normalizeSettings(s) {
  if (!s) return DEFAULT_SETTINGS;
  const rawHero = String(s.hero_image_url || '').trim();
  return {
    ...DEFAULT_SETTINGS,
    ...s,
    hero_image_url: rawHero ? normalizeImageUrl(rawHero) : DEFAULT_SETTINGS.hero_image_url,
  };
}

function escapeSql(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function generateClientSqlExport(products, settings, categories = []) {
  const lines = [
    '-- ============================================================================',
    '-- Aldami Detalles — Exportación de datos para Supabase SQL Editor',
    `-- Generado: ${new Date().toISOString()}`,
    '-- ============================================================================',
    '',
  ];

  if (settings) {
    lines.push(
      'INSERT INTO public.store_settings (id, store_name, whatsapp_number, whatsapp_greeting, announcement_text, schedule_text, location_text, hero_image_url, legal_name, ruc, legal_address, contact_email, coverage_area, same_day_cutoff, return_window_days, tax_receipt_info)',
      `VALUES (1, ${escapeSql(settings.store_name)}, ${escapeSql(settings.whatsapp_number)}, ${escapeSql(settings.whatsapp_greeting)}, ${escapeSql(settings.announcement_text)}, ${escapeSql(settings.schedule_text)}, ${escapeSql(settings.location_text)}, ${escapeSql(settings.hero_image_url || DEFAULT_SETTINGS.hero_image_url)}, ${escapeSql(settings.legal_name)}, ${escapeSql(settings.ruc)}, ${escapeSql(settings.legal_address)}, ${escapeSql(settings.contact_email)}, ${escapeSql(settings.coverage_area)}, ${escapeSql(settings.same_day_cutoff)}, ${escapeSql(settings.return_window_days)}, ${escapeSql(settings.tax_receipt_info)})`,
      'ON CONFLICT (id) DO UPDATE SET',
      '  store_name = EXCLUDED.store_name,',
      '  whatsapp_number = EXCLUDED.whatsapp_number,',
      '  whatsapp_greeting = EXCLUDED.whatsapp_greeting,',
      '  announcement_text = EXCLUDED.announcement_text,',
      '  schedule_text = EXCLUDED.schedule_text,',
      '  location_text = EXCLUDED.location_text,',
      '  hero_image_url = EXCLUDED.hero_image_url,',
      '  legal_name = EXCLUDED.legal_name,',
      '  ruc = EXCLUDED.ruc,',
      '  legal_address = EXCLUDED.legal_address,',
      '  contact_email = EXCLUDED.contact_email,',
      '  coverage_area = EXCLUDED.coverage_area,',
      '  same_day_cutoff = EXCLUDED.same_day_cutoff,',
      '  return_window_days = EXCLUDED.return_window_days,',
      '  tax_receipt_info = EXCLUDED.tax_receipt_info;',
      ''
    );
  }

  for (const c of categories) {
    lines.push(
      'INSERT INTO public.categories (slug, name, description, image_url, sort_order, active)',
      `VALUES (${escapeSql(c.slug || slugify(c.name))}, ${escapeSql(c.name)}, ${escapeSql(c.description || '')}, ${escapeSql(c.image_url || '/images/oso-clasico-crema.webp')}, ${Number(c.sort_order) || 0}, ${c.active !== false})`,
      'ON CONFLICT (slug) DO UPDATE SET',
      '  name = EXCLUDED.name,',
      '  description = EXCLUDED.description,',
      '  image_url = EXCLUDED.image_url,',
      '  sort_order = EXCLUDED.sort_order,',
      '  active = EXCLUDED.active;',
      ''
    );
  }

  for (const p of products) {
    const includesJson = JSON.stringify(Array.isArray(p.includes) ? p.includes : []);
    lines.push(
      'INSERT INTO public.products (slug, name, category, price, original_price, is_special_price, badge, stock, stock_note, delivery, image_url, short_desc, includes, active, featured, sort_order)',
      `VALUES (${escapeSql(p.slug || slugify(p.name))}, ${escapeSql(p.name)}, ${escapeSql(p.category)}, ${Number(p.price).toFixed(2)}, ${p.original_price !== null && p.original_price !== undefined ? Number(p.original_price).toFixed(2) : 'NULL'}, ${Boolean(p.is_special_price)}, ${escapeSql(p.badge)}, ${Math.max(0, Math.floor(Number(p.stock) || 0))}, ${escapeSql(p.stock_note)}, ${escapeSql(p.delivery)}, ${escapeSql(p.image_url)}, ${escapeSql(p.short_desc)}, ${escapeSql(includesJson)}::jsonb, ${Boolean(p.active)}, ${Boolean(p.featured)}, ${Number(p.sort_order) || 0})`,
      'ON CONFLICT (slug) DO UPDATE SET',
      '  name = EXCLUDED.name,',
      '  category = EXCLUDED.category,',
      '  price = EXCLUDED.price,',
      '  original_price = EXCLUDED.original_price,',
      '  is_special_price = EXCLUDED.is_special_price,',
      '  badge = EXCLUDED.badge,',
      '  stock = EXCLUDED.stock,',
      '  stock_note = EXCLUDED.stock_note,',
      '  delivery = EXCLUDED.delivery,',
      '  image_url = EXCLUDED.image_url,',
      '  short_desc = EXCLUDED.short_desc,',
      '  includes = EXCLUDED.includes,',
      '  active = EXCLUDED.active,',
      '  featured = EXCLUDED.featured,',
      '  sort_order = EXCLUDED.sort_order;',
      ''
    );
  }

  return lines.join('\n');
}

// ============================================================================
// API UNIFICADA LOCAL (DOCKER POSTGRESQL) / SUPABASE
// ============================================================================
export async function checkHealth() {
  if (DATA_PROVIDER === 'supabase') {
    const { error } = await supabase.from('store_settings').select('id').limit(1);
    return { ok: !error, provider: 'supabase' };
  }

  try {
    const data = await apiRequest('/api/health');
    return { ok: Boolean(data.ok), provider: 'local' };
  } catch {
    return { ok: false, provider: 'local' };
  }
}

export async function getStoreData({ includeInactive = false } = {}) {
  if (DATA_PROVIDER === 'supabase') {
    try {
      let prodQuery = supabase
        .from('products')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });

      let catQuery = supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });

      if (!includeInactive) {
        prodQuery = prodQuery.eq('active', true);
        catQuery = catQuery.eq('active', true);
      }

      const [
        { data: products, error: prodErr },
        { data: categories, error: catErr },
        { data: settingsRow },
      ] = await Promise.all([
        prodQuery,
        catQuery,
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (prodErr) throw prodErr;

      return {
        products: (products || []).map(normalizeProduct),
        categories: !catErr && Array.isArray(categories)
          ? categories.map(normalizeCategory)
          : DEFAULT_CATEGORIES,
        settings: normalizeSettings(settingsRow),
        source: 'supabase',
      };
    } catch {
      return {
        products: DEFAULT_PRODUCTS,
        categories: DEFAULT_CATEGORIES,
        settings: DEFAULT_SETTINGS,
        source: 'fallback',
      };
    }
  }

  try {
    const suffix = includeInactive ? '?includeInactive=true' : '';
    const [products, categories, settings] = await Promise.all([
      apiRequest(`/api/products${suffix}`),
      apiRequest(`/api/categories${suffix}`).catch(() => DEFAULT_CATEGORIES),
      apiRequest('/api/settings'),
    ]);
    return {
      products: (products || []).map(normalizeProduct),
      categories: Array.isArray(categories)
        ? categories.map(normalizeCategory)
        : DEFAULT_CATEGORIES,
      settings: normalizeSettings(settings),
      source: 'local',
    };
  } catch {
    return {
      products: DEFAULT_PRODUCTS,
      categories: DEFAULT_CATEGORIES,
      settings: DEFAULT_SETTINGS,
      source: 'fallback',
    };
  }
}

export async function loginAdmin(identifier, password) {
  if (DATA_PROVIDER === 'supabase') {
    const rawId = String(identifier || '').trim();
    const defaultAdminEmail =
      import.meta.env.VITE_SUPABASE_ADMIN_EMAIL || 'aldo.lucciano.canegalli@gmail.com';
    const email = rawId.includes('@')
      ? rawId
      : rawId.toLowerCase() === 'admin'
        ? defaultAdminEmail
        : rawId;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error('Usuario o contraseña incorrectos.');
    if (data.user?.app_metadata?.role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('Esta cuenta no tiene permisos de administrador.');
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email,
        username: data.user.email,
        display_name: data.user.user_metadata?.display_name || 'Dueños Aldami',
      },
    };
  }

  const data = await apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  setStoredToken(data.token);
  return data;
}

export async function getCurrentAdmin() {
  if (DATA_PROVIDER === 'supabase') {
    const { data } = await supabase.auth.getUser();
    if (!data?.user || data.user.app_metadata?.role !== 'admin') return null;
    return {
      id: data.user.id,
      email: data.user.email,
      username: data.user.email,
      display_name: data.user.user_metadata?.display_name || 'Dueños Aldami',
    };
  }

  const token = getStoredToken();
  if (!token) return null;

  try {
    const data = await apiRequest('/api/auth/me');
    return data.user;
  } catch {
    setStoredToken('');
    return null;
  }
}

export async function logoutAdmin() {
  if (DATA_PROVIDER === 'supabase') {
    await supabase.auth.signOut();
    return;
  }
  setStoredToken('');
}

export async function changeAdminPassword(currentPassword, newPassword) {
  if (DATA_PROVIDER === 'supabase') {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    return { ok: true };
  }

  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function createProduct(payload) {
  if (DATA_PROVIDER === 'supabase') {
    const slug = `${slugify(payload.name)}-${Date.now().toString().slice(-4)}`;
    const { data, error } = await supabase
      .from('products')
      .insert([{ ...payload, slug }])
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalizeProduct(data);
  }

  const data = await apiRequest('/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return normalizeProduct(data);
}

export async function updateProduct(id, payload) {
  if (DATA_PROVIDER === 'supabase') {
    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalizeProduct(data);
  }

  const data = await apiRequest(`/api/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return normalizeProduct(data);
}

export async function deleteProduct(id) {
  if (DATA_PROVIDER === 'supabase') {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  return apiRequest(`/api/products/${id}`, {
    method: 'DELETE',
  });
}

// ============================================================================
// CRUD DE CATEGORÍAS
// ============================================================================
export async function createCategory(payload) {
  if (DATA_PROVIDER === 'supabase') {
    const slug = `${slugify(payload.name)}-${Date.now().toString().slice(-4)}`;
    const { data, error } = await supabase
      .from('categories')
      .insert([{ ...payload, slug }])
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalizeCategory(data);
  }

  const data = await apiRequest('/api/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return normalizeCategory(data);
}

export async function updateCategory(id, payload) {
  if (DATA_PROVIDER === 'supabase') {
    const { data: existing } = await supabase
      .from('categories')
      .select('name')
      .eq('id', id)
      .maybeSingle();

    const { data, error } = await supabase
      .from('categories')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    if (existing?.name && existing.name !== data.name) {
      await supabase
        .from('products')
        .update({ category: data.name })
        .eq('category', existing.name);
    }

    return normalizeCategory(data);
  }

  const data = await apiRequest(`/api/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return normalizeCategory(data);
}

export async function deleteCategory(id) {
  if (DATA_PROVIDER === 'supabase') {
    const { data: cat } = await supabase
      .from('categories')
      .select('name')
      .eq('id', id)
      .maybeSingle();

    if (cat?.name) {
      const { count } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('category', cat.name);
      if (count > 0) {
        throw new Error(
          `No se puede eliminar "${cat.name}" porque tiene ${count} producto(s) asignado(s). Edita o elimina esos productos primero.`
        );
      }
    }

    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { deleted: true };
  }

  return apiRequest(`/api/categories/${id}`, {
    method: 'DELETE',
  });
}

export async function updateStoreSettings(payload) {
  const rawHero = String(payload.hero_image_url || '').trim();
  const cleanPayload = {
    ...payload,
    whatsapp_number: sanitizePhone(payload.whatsapp_number),
    hero_image_url: rawHero
      ? normalizeImageUrl(rawHero)
      : DEFAULT_SETTINGS.hero_image_url,
  };

  if (DATA_PROVIDER === 'supabase') {
    const { data, error } = await supabase
      .from('store_settings')
      .upsert({ id: 1, ...cleanPayload })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return normalizeSettings(data);
  }

  const data = await apiRequest('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(cleanPayload),
  });
  return normalizeSettings(data);
}

export async function uploadProductImage(file) {
  const webpFile = await convertFileToWebP(file);

  if (DATA_PROVIDER === 'supabase') {
    const baseName = slugify(webpFile.name.replace(/\.[^/.]+$/, ''));
    const fileName = `${Date.now()}-${baseName}.webp`;
    const { error } = await supabase.storage
      .from('product-images')
      .upload(fileName, webpFile, {
        upsert: true,
        contentType: webpFile.type || 'image/webp',
      });
    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from('product-images').getPublicUrl(fileName);
    return { url: data.publicUrl };
  }

  const formData = new FormData();
  formData.append('image', webpFile);
  return apiRequest('/api/upload', {
    method: 'POST',
    body: formData,
  });
}

export async function uploadCustomCardImage(blob, fileName = 'tarjeta-aldami.webp') {
  if (!blob) throw new Error('No se generó la imagen de la tarjeta.');

  const isPng = blob.type === 'image/png';
  const ext = isPng ? 'png' : 'webp';
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  if (DATA_PROVIDER === 'supabase') {
    const { error } = await supabase.storage
      .from('custom-cards')
      .upload(uniqueName, blob, {
        upsert: false,
        contentType: blob.type || 'image/webp',
      });
    if (error) throw new Error(error.message);

    const { data } = supabase.storage.from('custom-cards').getPublicUrl(uniqueName);
    return { url: data.publicUrl };
  }

  const file = new File([blob], fileName || uniqueName, {
    type: blob.type || 'image/webp',
  });
  const formData = new FormData();
  formData.append('image', file);
  const res = await apiRequest('/api/cards/upload', {
    method: 'POST',
    body: formData,
  });
  return { url: new URL(res.url, window.location.origin).toString() };
}

export async function exportSupabaseSql(
  fallbackProducts = [],
  fallbackSettings = DEFAULT_SETTINGS,
  fallbackCategories = DEFAULT_CATEGORIES
) {
  if (DATA_PROVIDER === 'local') {
    try {
      return await apiRequest('/api/admin/export-sql');
    } catch {
      return generateClientSqlExport(fallbackProducts, fallbackSettings, fallbackCategories);
    }
  }
  return generateClientSqlExport(fallbackProducts, fallbackSettings, fallbackCategories);
}

// ============================================================================
// LIBRO DE RECLAMACIONES VIRTUAL
// ============================================================================
export async function submitComplaint(payload) {
  if (DATA_PROVIDER === 'supabase') {
    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const code = `LR-${year}-${randomSuffix}`;
    const row = {
      ...payload,
      code,
      status: 'Pendiente',
      admin_response: null,
    };
    const { error } = await supabase.from('complaints').insert([row]);
    if (error) throw new Error(error.message);
    return {
      ...row,
      created_at: new Date().toISOString(),
    };
  }

  return apiRequest('/api/complaints', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getComplaints() {
  if (DATA_PROVIDER === 'supabase') {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }

  return apiRequest('/api/complaints');
}

export async function updateComplaint(id, payload) {
  if (DATA_PROVIDER === 'supabase') {
    const { data, error } = await supabase
      .from('complaints')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  return apiRequest(`/api/complaints/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
