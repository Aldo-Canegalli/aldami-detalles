import express from 'express';
import cors from 'cors';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import sharp from 'sharp';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 4000;
const DATABASE_URL =
  process.env.DATABASE_URL ||
  'postgres://aldami:aldami_local_pass@localhost:5432/aldami_detalles';
const JWT_SECRET =
  process.env.JWT_SECRET || 'aldami_local_jwt_secret_cambiar_en_prod';

const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const pool = new pg.Pool({
  connectionString: DATABASE_URL,
});

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(uploadsDir));

// ============================================================================
// UTILIDADES
// ============================================================================
function slugify(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'detalle';
}

function sanitizePhone(value) {
  return String(value || '').replace(/\D/g, '');
}

function escapeSqlString(val) {
  if (val === null || val === undefined) return 'NULL';
  return `'${String(val).replace(/'/g, "''")}'`;
}

function normalizeProductRow(row) {
  const rawImg = String(row.image_url || '').trim();
  const imageUrl = /^\/images\/.+\.jpe?g$/i.test(rawImg)
    ? rawImg.replace(/\.jpe?g$/i, '.webp')
    : rawImg || '/images/oso-clasico-crema.webp';
  const parsedStock = Number(row.stock);

  return {
    ...row,
    image_url: imageUrl,
    price: Number(row.price),
    original_price: row.original_price !== null ? Number(row.original_price) : null,
    stock: Number.isFinite(parsedStock) ? Math.max(0, Math.floor(parsedStock)) : 0,
    includes: Array.isArray(row.includes) ? row.includes : [],
  };
}

function normalizeCategoryRow(row) {
  const rawImg = String(row.image_url || '').trim();
  const imageUrl = /^\/images\/.+\.jpe?g$/i.test(rawImg)
    ? rawImg.replace(/\.jpe?g$/i, '.webp')
    : rawImg || '/images/oso-clasico-crema.webp';

  return {
    ...row,
    image_url: imageUrl,
    sort_order: Number(row.sort_order) || 0,
    active: row.active !== false,
  };
}

function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const token = extractToken(req);
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Sesión inválida o expirada. Inicia sesión nuevamente.' });
  }
  req.admin = decoded;
  return next();
}

async function ensureDefaultAdmin() {
  const username = process.env.DEFAULT_ADMIN_USER || 'admin';
  const email = process.env.DEFAULT_ADMIN_EMAIL || 'admin@aldamidetalles.pe';
  const password = process.env.DEFAULT_ADMIN_PASSWORD || 'Aldami2026!';

  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM public.admin_users');
  if (rows[0].total === 0) {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO public.admin_users (username, email, password_hash, display_name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      [username, email, hash, 'Dueños Aldami']
    );
    console.log(`[Aldami API] Usuario administrador inicial creado (${username} / ${email}).`);
  }
}

// Configuración Multer en memoria para convertir toda imagen subida a WebP
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/webp', 'image/jpeg', 'image/png', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes WebP, JPG, PNG o GIF (se convierten automáticamente a WebP).'));
    }
  },
});

// ============================================================================
// RUTAS PÚBLICAS
// ============================================================================
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'postgresql-docker' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const isAdmin = Boolean(verifyToken(extractToken(req)));
    const showAll = includeInactive && isAdmin;

    const query = showAll
      ? `SELECT * FROM public.categories ORDER BY sort_order ASC, created_at ASC`
      : `SELECT * FROM public.categories WHERE active = true ORDER BY sort_order ASC, created_at ASC`;

    const { rows } = await pool.query(query);
    res.json(rows.map(normalizeCategoryRow));
  } catch (err) {
    console.error('Error GET /api/categories:', err);
    res.status(500).json({ error: 'No se pudieron obtener las categorías.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const isAdmin = Boolean(verifyToken(extractToken(req)));
    const showAll = includeInactive && isAdmin;

    const query = showAll
      ? `SELECT * FROM public.products ORDER BY sort_order ASC, created_at DESC`
      : `SELECT * FROM public.products WHERE active = true ORDER BY sort_order ASC, created_at DESC`;

    const { rows } = await pool.query(query);
    res.json(rows.map(normalizeProductRow));
  } catch (err) {
    console.error('Error GET /api/products:', err);
    res.status(500).json({ error: 'No se pudieron obtener los productos.' });
  }
});

app.get('/api/settings', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM public.store_settings WHERE id = 1 LIMIT 1');
    if (rows.length === 0) {
      return res.json({
        id: 1,
        store_name: 'Aldami Detalles',
        whatsapp_number: '51942688885',
        whatsapp_greeting: '¡Hola Aldami Detalles! Quisiera más información para hacer un regalo especial.',
        announcement_text: 'Peluches y llaveros exclusivos con lazo dorado y tarjeta incluida • Pedidos directos por WhatsApp',
        schedule_text: 'Lun – Sáb: 9:00 AM a 7:30 PM',
        location_text: 'Atelier & Envíos a Domicilio',
        hero_image_url: '/images/hero-coleccion.webp',
        legal_name: '[RAZÓN SOCIAL / NOMBRE DEL TITULAR — POR COMPLETAR]',
        ruc: '[RUC — POR COMPLETAR]',
        legal_address: '[DIRECCIÓN FISCAL / DISTRITO, CIUDAD — POR COMPLETAR]',
        contact_email: 'contacto@aldamidetalles.pe',
        coverage_area: '[ZONAS DE COBERTURA DE ENVÍO — POR COMPLETAR]',
        same_day_cutoff: '[HORA LÍMITE, EJ. 3:00 PM]',
        return_window_days: '48 horas',
        tax_receipt_info: 'Boleta de venta electrónica (y Factura según régimen aplicable)',
      });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error('Error GET /api/settings:', err);
    return res.status(500).json({ error: 'No se pudo obtener la configuración.' });
  }
});

// ============================================================================
// AUTENTICACIÓN ADMIN
// ============================================================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Ingresa tu usuario y contraseña.' });
    }

    const { rows } = await pool.query(
      `SELECT id, username, email, password_hash, display_name
       FROM public.admin_users
       WHERE LOWER(username) = $1 OR LOWER(email) = $1
       LIMIT 1`,
      [identifier]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    }

    const payload = {
      id: user.id,
      username: user.username,
      email: user.email,
      display_name: user.display_name,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: payload });
  } catch (err) {
    console.error('Error POST /api/auth/login:', err);
    return res.status(500).json({ error: 'Error al iniciar sesión.' });
  }
});

app.get('/api/auth/me', requireAdmin, (req, res) => {
  res.json({ user: req.admin });
});

app.post('/api/auth/change-password', requireAdmin, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'La nueva contraseña debe tener al menos 6 caracteres.',
      });
    }

    const { rows } = await pool.query(
      'SELECT id, password_hash FROM public.admin_users WHERE id = $1 LIMIT 1',
      [req.admin.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    const matches = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!matches) {
      return res.status(401).json({ error: 'La contraseña actual no es correcta.' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE public.admin_users SET password_hash = $1 WHERE id = $2', [
      newHash,
      req.admin.id,
    ]);

    return res.json({ ok: true });
  } catch (err) {
    console.error('Error POST /api/auth/change-password:', err);
    return res.status(500).json({ error: 'No se pudo actualizar la contraseña.' });
  }
});

// ============================================================================
// CRUD DE CATEGORÍAS (SOLO ADMIN)
// ============================================================================
app.post('/api/categories', requireAdmin, async (req, res) => {
  try {
    const {
      name,
      description = '',
      image_url = '/images/oso-clasico-crema.webp',
      sort_order = 0,
      active = true,
    } = req.body;

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
    }

    const dup = await pool.query(
      'SELECT id FROM public.categories WHERE LOWER(name) = LOWER($1) LIMIT 1',
      [cleanName]
    );
    if (dup.rows.length > 0) {
      return res.status(409).json({ error: 'Ya existe una categoría con ese nombre.' });
    }

    const baseSlug = slugify(cleanName);
    let uniqueSlug = baseSlug;
    const existingSlug = await pool.query(
      'SELECT id FROM public.categories WHERE slug = $1 LIMIT 1',
      [uniqueSlug]
    );
    if (existingSlug.rows.length > 0) {
      uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const cleanImage = String(image_url || '').trim() || '/images/oso-clasico-crema.webp';
    const { rows } = await pool.query(
      `INSERT INTO public.categories (slug, name, description, image_url, sort_order, active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        uniqueSlug,
        cleanName,
        String(description || '').trim(),
        cleanImage,
        Number(sort_order) || 0,
        Boolean(active),
      ]
    );

    return res.status(201).json(normalizeCategoryRow(rows[0]));
  } catch (err) {
    console.error('Error POST /api/categories:', err);
    return res.status(500).json({ error: 'No se pudo crear la categoría.' });
  }
});

app.put('/api/categories/:id', requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const {
      name,
      description = '',
      image_url = '/images/oso-clasico-crema.webp',
      sort_order = 0,
      active = true,
    } = req.body;

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'El nombre de la categoría es obligatorio.' });
    }

    await client.query('BEGIN');

    const currentRes = await client.query(
      'SELECT * FROM public.categories WHERE id = $1 LIMIT 1',
      [id]
    );
    if (currentRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Categoría no encontrada.' });
    }
    const oldName = currentRes.rows[0].name;

    const dup = await client.query(
      'SELECT id FROM public.categories WHERE LOWER(name) = LOWER($1) AND id <> $2 LIMIT 1',
      [cleanName, id]
    );
    if (dup.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Ya existe otra categoría con ese nombre.' });
    }

    const cleanImage = String(image_url || '').trim() || '/images/oso-clasico-crema.webp';
    const updatedRes = await client.query(
      `UPDATE public.categories SET
        name = $1,
        description = $2,
        image_url = $3,
        sort_order = $4,
        active = $5
      WHERE id = $6
      RETURNING *`,
      [
        cleanName,
        String(description || '').trim(),
        cleanImage,
        Number(sort_order) || 0,
        Boolean(active),
        id,
      ]
    );

    if (oldName !== cleanName) {
      await client.query(
        'UPDATE public.products SET category = $1 WHERE category = $2',
        [cleanName, oldName]
      );
    }

    await client.query('COMMIT');
    return res.json(normalizeCategoryRow(updatedRes.rows[0]));
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Error PUT /api/categories/:id:', err);
    return res.status(500).json({ error: 'No se pudo actualizar la categoría.' });
  } finally {
    client.release();
  }
});

app.delete('/api/categories/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const catRes = await pool.query('SELECT * FROM public.categories WHERE id = $1 LIMIT 1', [id]);
    if (catRes.rows.length === 0) {
      return res.status(404).json({ error: 'Categoría no encontrada.' });
    }

    const categoryName = catRes.rows[0].name;
    const countRes = await pool.query(
      'SELECT COUNT(*)::int AS total FROM public.products WHERE category = $1',
      [categoryName]
    );
    const totalProducts = countRes.rows[0].total;
    if (totalProducts > 0) {
      return res.status(409).json({
        error: `No se puede eliminar "${categoryName}" porque tiene ${totalProducts} producto(s) asignado(s). Edita o elimina esos productos primero.`,
      });
    }

    await pool.query('DELETE FROM public.categories WHERE id = $1', [id]);
    return res.json({ deleted: true, id });
  } catch (err) {
    console.error('Error DELETE /api/categories/:id:', err);
    return res.status(500).json({ error: 'No se pudo eliminar la categoría.' });
  }
});

// ============================================================================
// CRUD DE PRODUCTOS (SOLO ADMIN)
// ============================================================================
app.post('/api/products', requireAdmin, async (req, res) => {
  try {
    const {
      name,
      category,
      price,
      original_price,
      is_special_price = false,
      badge = '',
      stock = 0,
      stock_note = '',
      delivery = 'Entrega hoy mismo',
      image_url,
      short_desc = '',
      includes = [],
      active = true,
      featured = false,
      sort_order = 0,
    } = req.body;

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
    }
    const cleanCategoryInput = String(category || '').trim();
    const catCheck = await pool.query(
      'SELECT name FROM public.categories WHERE LOWER(name) = LOWER($1) LIMIT 1',
      [cleanCategoryInput]
    );
    if (catCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Selecciona una categoría válida.' });
    }
    const canonicalCategory = catCheck.rows[0].name;

    const numPrice = Number(price);
    if (Number.isNaN(numPrice) || numPrice < 0) {
      return res.status(400).json({ error: 'Ingresa un precio válido en Soles.' });
    }

    const numOriginal =
      original_price !== null && original_price !== undefined && original_price !== ''
        ? Number(original_price)
        : null;
    if (numOriginal !== null && (Number.isNaN(numOriginal) || numOriginal < 0)) {
      return res.status(400).json({ error: 'El precio anterior debe ser un número válido.' });
    }
    const numStock = Number(stock);
    if (!Number.isFinite(numStock) || numStock < 0) {
      return res.status(400).json({ error: 'El stock debe ser un número entero igual o mayor a 0.' });
    }
    const cleanStock = Math.floor(numStock);

    const cleanImage = String(image_url || '').trim() || '/images/oso-clasico-crema.webp';
    const cleanIncludes = Array.isArray(includes)
      ? includes.map((s) => String(s).trim()).filter(Boolean)
      : [];

    // Garantizar slug único
    const baseSlug = slugify(cleanName);
    let uniqueSlug = baseSlug;
    const existingSlug = await pool.query(
      'SELECT id FROM public.products WHERE slug = $1 LIMIT 1',
      [uniqueSlug]
    );
    if (existingSlug.rows.length > 0) {
      uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
    }

    const { rows } = await pool.query(
      `INSERT INTO public.products (
        slug, name, category, price, original_price, is_special_price,
        badge, stock, stock_note, delivery, image_url, short_desc, includes,
        active, featured, sort_order
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16)
      RETURNING *`,
      [
        uniqueSlug,
        cleanName,
        canonicalCategory,
        numPrice,
        numOriginal,
        Boolean(is_special_price),
        String(badge || '').trim() || null,
        cleanStock,
        String(stock_note || '').trim() || null,
        String(delivery || 'Entrega hoy mismo').trim(),
        cleanImage,
        String(short_desc || '').trim(),
        JSON.stringify(cleanIncludes),
        Boolean(active),
        Boolean(featured),
        Number(sort_order) || 0,
      ]
    );

    return res.status(201).json(normalizeProductRow(rows[0]));
  } catch (err) {
    console.error('Error POST /api/products:', err);
    return res.status(500).json({ error: 'No se pudo crear el producto.' });
  }
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      category,
      price,
      original_price,
      is_special_price = false,
      badge = '',
      stock = 0,
      stock_note = '',
      delivery = 'Entrega hoy mismo',
      image_url,
      short_desc = '',
      includes = [],
      active = true,
      featured = false,
      sort_order = 0,
    } = req.body;

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ error: 'El nombre del producto es obligatorio.' });
    }
    const cleanCategoryInput = String(category || '').trim();
    const catCheck = await pool.query(
      'SELECT name FROM public.categories WHERE LOWER(name) = LOWER($1) LIMIT 1',
      [cleanCategoryInput]
    );
    if (catCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Selecciona una categoría válida.' });
    }
    const canonicalCategory = catCheck.rows[0].name;

    const numPrice = Number(price);
    if (Number.isNaN(numPrice) || numPrice < 0) {
      return res.status(400).json({ error: 'Ingresa un precio válido en Soles.' });
    }

    const numOriginal =
      original_price !== null && original_price !== undefined && original_price !== ''
        ? Number(original_price)
        : null;
    if (numOriginal !== null && (Number.isNaN(numOriginal) || numOriginal < 0)) {
      return res.status(400).json({ error: 'El precio anterior debe ser un número válido.' });
    }
    const numStock = Number(stock);
    if (!Number.isFinite(numStock) || numStock < 0) {
      return res.status(400).json({ error: 'El stock debe ser un número entero igual o mayor a 0.' });
    }
    const cleanStock = Math.floor(numStock);

    const cleanIncludes = Array.isArray(includes)
      ? includes.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const { rows } = await pool.query(
      `UPDATE public.products SET
        name = $1,
        category = $2,
        price = $3,
        original_price = $4,
        is_special_price = $5,
        badge = $6,
        stock = $7,
        stock_note = $8,
        delivery = $9,
        image_url = $10,
        short_desc = $11,
        includes = $12::jsonb,
        active = $13,
        featured = $14,
        sort_order = $15
      WHERE id = $16
      RETURNING *`,
      [
        cleanName,
        canonicalCategory,
        numPrice,
        numOriginal,
        Boolean(is_special_price),
        String(badge || '').trim() || null,
        cleanStock,
        String(stock_note || '').trim() || null,
        String(delivery || 'Entrega hoy mismo').trim(),
        String(image_url || '').trim() || '/images/oso-clasico-crema.webp',
        String(short_desc || '').trim(),
        JSON.stringify(cleanIncludes),
        Boolean(active),
        Boolean(featured),
        Number(sort_order) || 0,
        id,
      ]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    return res.json(normalizeProductRow(rows[0]));
  } catch (err) {
    console.error('Error PUT /api/products/:id:', err);
    return res.status(500).json({ error: 'No se pudo actualizar el producto.' });
  }
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query('DELETE FROM public.products WHERE id = $1 RETURNING id', [
      id,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    return res.json({ deleted: true, id });
  } catch (err) {
    console.error('Error DELETE /api/products/:id:', err);
    return res.status(500).json({ error: 'No se pudo eliminar el producto.' });
  }
});

// ============================================================================
// CONFIGURACIÓN DE TIENDA, SUBIDA DE IMÁGENES Y EXPORTACIÓN SQL SUPABASE
// ============================================================================
app.put('/api/settings', requireAdmin, async (req, res) => {
  try {
    const {
      store_name = 'Aldami Detalles',
      whatsapp_number,
      whatsapp_greeting = '',
      announcement_text = '',
      schedule_text = '',
      location_text = '',
      hero_image_url = '/images/hero-coleccion.webp',
      legal_name = '[RAZÓN SOCIAL / NOMBRE DEL TITULAR — POR COMPLETAR]',
      ruc = '[RUC — POR COMPLETAR]',
      legal_address = '[DIRECCIÓN FISCAL / DISTRITO, CIUDAD — POR COMPLETAR]',
      contact_email = 'contacto@aldamidetalles.pe',
      coverage_area = '[ZONAS DE COBERTURA DE ENVÍO — POR COMPLETAR]',
      same_day_cutoff = '[HORA LÍMITE, EJ. 3:00 PM]',
      return_window_days = '48 horas',
      tax_receipt_info = 'Boleta de venta electrónica (y Factura según régimen aplicable)',
    } = req.body;

    const cleanPhone = sanitizePhone(whatsapp_number);
    if (!cleanPhone || cleanPhone.length < 8) {
      return res.status(400).json({
        error: 'Ingresa un número de WhatsApp válido con código de país (ej. 51942688885).',
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO public.store_settings (
        id, store_name, whatsapp_number, whatsapp_greeting,
        announcement_text, schedule_text, location_text, hero_image_url,
        legal_name, ruc, legal_address, contact_email,
        coverage_area, same_day_cutoff, return_window_days, tax_receipt_info
      ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      ON CONFLICT (id) DO UPDATE SET
        store_name = EXCLUDED.store_name,
        whatsapp_number = EXCLUDED.whatsapp_number,
        whatsapp_greeting = EXCLUDED.whatsapp_greeting,
        announcement_text = EXCLUDED.announcement_text,
        schedule_text = EXCLUDED.schedule_text,
        location_text = EXCLUDED.location_text,
        hero_image_url = EXCLUDED.hero_image_url,
        legal_name = EXCLUDED.legal_name,
        ruc = EXCLUDED.ruc,
        legal_address = EXCLUDED.legal_address,
        contact_email = EXCLUDED.contact_email,
        coverage_area = EXCLUDED.coverage_area,
        same_day_cutoff = EXCLUDED.same_day_cutoff,
        return_window_days = EXCLUDED.return_window_days,
        tax_receipt_info = EXCLUDED.tax_receipt_info
      RETURNING *`,
      [
        String(store_name || 'Aldami Detalles').trim(),
        cleanPhone,
        String(whatsapp_greeting || '').trim(),
        String(announcement_text || '').trim(),
        String(schedule_text || '').trim(),
        String(location_text || '').trim(),
        String(hero_image_url || '/images/hero-coleccion.webp').trim() || '/images/hero-coleccion.webp',
        String(legal_name || '').trim(),
        String(ruc || '').trim(),
        String(legal_address || '').trim(),
        String(contact_email || '').trim(),
        String(coverage_area || '').trim(),
        String(same_day_cutoff || '').trim(),
        String(return_window_days || '').trim(),
        String(tax_receipt_info || '').trim(),
      ]
    );

    return res.json(rows[0]);
  } catch (err) {
    console.error('Error PUT /api/settings:', err);
    return res.status(500).json({ error: 'No se pudo guardar la configuración.' });
  }
});

// ============================================================================
// LIBRO DE RECLAMACIONES VIRTUAL (INDECOPI - PERÚ)
// ============================================================================
app.post('/api/complaints', async (req, res) => {
  try {
    const {
      type = 'Reclamo',
      consumer_name = '',
      document_type = 'DNI',
      document_number = '',
      email = '',
      phone = '',
      address = '',
      is_minor = false,
      guardian_name = '',
      item_type = 'Producto',
      amount_soles = null,
      item_description = '',
      detail = '',
      consumer_request = '',
    } = req.body;

    if (!['Reclamo', 'Queja'].includes(type)) {
      return res.status(400).json({ error: 'El tipo debe ser Reclamo o Queja.' });
    }
    if (
      !String(consumer_name).trim() ||
      !String(document_number).trim() ||
      !String(email).trim() ||
      !String(phone).trim() ||
      !String(address).trim() ||
      !String(item_description).trim() ||
      !String(detail).trim() ||
      !String(consumer_request).trim()
    ) {
      return res.status(400).json({ error: 'Completa todos los campos obligatorios del formulario.' });
    }
    if (Boolean(is_minor) && !String(guardian_name).trim()) {
      return res.status(400).json({ error: 'Indica el nombre del padre, madre o apoderado.' });
    }

    const numAmount =
      amount_soles !== null && amount_soles !== undefined && amount_soles !== ''
        ? Number(amount_soles)
        : null;
    if (numAmount !== null && (Number.isNaN(numAmount) || numAmount < 0)) {
      return res.status(400).json({ error: 'Ingresa un monto válido en Soles.' });
    }

    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const code = `LR-${year}-${randomSuffix}`;

    const { rows } = await pool.query(
      `INSERT INTO public.complaints (
        code, type, consumer_name, document_type, document_number,
        email, phone, address, is_minor, guardian_name,
        item_type, amount_soles, item_description, detail, consumer_request
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
      RETURNING *`,
      [
        code,
        type,
        String(consumer_name).trim(),
        String(document_type || 'DNI').trim(),
        String(document_number).trim(),
        String(email).trim(),
        String(phone).trim(),
        String(address).trim(),
        Boolean(is_minor),
        Boolean(is_minor) ? String(guardian_name).trim() : null,
        String(item_type || 'Producto').trim(),
        numAmount,
        String(item_description).trim(),
        String(detail).trim(),
        String(consumer_request).trim(),
      ]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error('Error POST /api/complaints:', err);
    return res.status(500).json({ error: 'No se pudo registrar la hoja de reclamación.' });
  }
});

app.get('/api/complaints', requireAdmin, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM public.complaints ORDER BY created_at DESC'
    );
    return res.json(rows);
  } catch (err) {
    console.error('Error GET /api/complaints:', err);
    return res.status(500).json({ error: 'No se pudieron obtener las reclamaciones.' });
  }
});

app.put('/api/complaints/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status = 'Pendiente', admin_response = '' } = req.body;
    if (!['Pendiente', 'En revisión', 'Respondido'].includes(status)) {
      return res.status(400).json({ error: 'Estado inválido.' });
    }

    const { rows } = await pool.query(
      `UPDATE public.complaints
       SET status = $1, admin_response = $2
       WHERE id = $3
       RETURNING *`,
      [status, String(admin_response || '').trim() || null, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Reclamación no encontrada.' });
    }
    return res.json(rows[0]);
  } catch (err) {
    console.error('Error PUT /api/complaints/:id:', err);
    return res.status(500).json({ error: 'No se pudo actualizar la reclamación.' });
  }
});

app.post('/api/upload', requireAdmin, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Error al subir imagen.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió ningún archivo de imagen.' });
    }
    try {
      const ext = path.extname(req.file.originalname || '');
      const base = slugify(path.basename(req.file.originalname || 'producto', ext)).slice(0, 40);
      const filename = `${Date.now()}-${base}.webp`;
      const outputPath = path.join(uploadsDir, filename);

      await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 1400, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toFile(outputPath);

      return res.status(201).json({ url: `/uploads/${filename}` });
    } catch (convErr) {
      console.error('Error convirtiendo imagen a WebP:', convErr);
      return res.status(500).json({ error: 'No se pudo procesar y convertir la imagen a WebP.' });
    }
  });
});

app.post('/api/cards/upload', (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Error al subir la tarjeta.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió la imagen de la tarjeta.' });
    }
    if (req.file.size > 2 * 1024 * 1024) {
      return res.status(400).json({ error: 'La imagen de la tarjeta supera el límite de 2 MB.' });
    }
    try {
      const filename = `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
      const outputPath = path.join(uploadsDir, filename);

      await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 90 })
        .toFile(outputPath);

      return res.status(201).json({ url: `/uploads/${filename}` });
    } catch (convErr) {
      console.error('Error procesando tarjeta personalizada:', convErr);
      return res.status(500).json({ error: 'No se pudo exportar la imagen de la tarjeta.' });
    }
  });
});

app.get('/api/admin/export-sql', requireAdmin, async (_req, res) => {
  try {
    const categoriesResult = await pool.query(
      'SELECT * FROM public.categories ORDER BY sort_order ASC, created_at ASC'
    );
    const productsResult = await pool.query(
      'SELECT * FROM public.products ORDER BY sort_order ASC, created_at ASC'
    );
    const settingsResult = await pool.query(
      'SELECT * FROM public.store_settings WHERE id = 1 LIMIT 1'
    );

    const lines = [
      '-- ============================================================================',
      '-- Aldami Detalles — Exportación de datos para Supabase SQL Editor',
      `-- Generado: ${new Date().toISOString()}`,
      '-- ============================================================================',
      '',
    ];

    if (settingsResult.rows.length > 0) {
      const s = settingsResult.rows[0];
      lines.push(
        `INSERT INTO public.store_settings (id, store_name, whatsapp_number, whatsapp_greeting, announcement_text, schedule_text, location_text, hero_image_url, legal_name, ruc, legal_address, contact_email, coverage_area, same_day_cutoff, return_window_days, tax_receipt_info)`,
        `VALUES (1, ${escapeSqlString(s.store_name)}, ${escapeSqlString(s.whatsapp_number)}, ${escapeSqlString(s.whatsapp_greeting)}, ${escapeSqlString(s.announcement_text)}, ${escapeSqlString(s.schedule_text)}, ${escapeSqlString(s.location_text)}, ${escapeSqlString(s.hero_image_url || '/images/hero-coleccion.webp')}, ${escapeSqlString(s.legal_name)}, ${escapeSqlString(s.ruc)}, ${escapeSqlString(s.legal_address)}, ${escapeSqlString(s.contact_email)}, ${escapeSqlString(s.coverage_area)}, ${escapeSqlString(s.same_day_cutoff)}, ${escapeSqlString(s.return_window_days)}, ${escapeSqlString(s.tax_receipt_info)})`,
        `ON CONFLICT (id) DO UPDATE SET`,
        `  store_name = EXCLUDED.store_name,`,
        `  whatsapp_number = EXCLUDED.whatsapp_number,`,
        `  whatsapp_greeting = EXCLUDED.whatsapp_greeting,`,
        `  announcement_text = EXCLUDED.announcement_text,`,
        `  schedule_text = EXCLUDED.schedule_text,`,
        `  location_text = EXCLUDED.location_text,`,
        `  hero_image_url = EXCLUDED.hero_image_url,`,
        `  legal_name = EXCLUDED.legal_name,`,
        `  ruc = EXCLUDED.ruc,`,
        `  legal_address = EXCLUDED.legal_address,`,
        `  contact_email = EXCLUDED.contact_email,`,
        `  coverage_area = EXCLUDED.coverage_area,`,
        `  same_day_cutoff = EXCLUDED.same_day_cutoff,`,
        `  return_window_days = EXCLUDED.return_window_days,`,
        `  tax_receipt_info = EXCLUDED.tax_receipt_info;`,
        ''
      );
    }

    for (const c of categoriesResult.rows) {
      lines.push(
        `INSERT INTO public.categories (slug, name, description, image_url, sort_order, active)`,
        `VALUES (${escapeSqlString(c.slug)}, ${escapeSqlString(c.name)}, ${escapeSqlString(c.description)}, ${escapeSqlString(c.image_url)}, ${Number(c.sort_order) || 0}, ${Boolean(c.active)})`,
        `ON CONFLICT (slug) DO UPDATE SET`,
        `  name = EXCLUDED.name,`,
        `  description = EXCLUDED.description,`,
        `  image_url = EXCLUDED.image_url,`,
        `  sort_order = EXCLUDED.sort_order,`,
        `  active = EXCLUDED.active;`,
        ''
      );
    }

    for (const p of productsResult.rows) {
      const includesJson = JSON.stringify(Array.isArray(p.includes) ? p.includes : []);
      lines.push(
        `INSERT INTO public.products (slug, name, category, price, original_price, is_special_price, badge, stock, stock_note, delivery, image_url, short_desc, includes, active, featured, sort_order)`,
        `VALUES (${escapeSqlString(p.slug)}, ${escapeSqlString(p.name)}, ${escapeSqlString(p.category)}, ${Number(p.price).toFixed(2)}, ${p.original_price !== null ? Number(p.original_price).toFixed(2) : 'NULL'}, ${Boolean(p.is_special_price)}, ${escapeSqlString(p.badge)}, ${Math.max(0, Math.floor(Number(p.stock) || 0))}, ${escapeSqlString(p.stock_note)}, ${escapeSqlString(p.delivery)}, ${escapeSqlString(p.image_url)}, ${escapeSqlString(p.short_desc)}, ${escapeSqlString(includesJson)}::jsonb, ${Boolean(p.active)}, ${Boolean(p.featured)}, ${Number(p.sort_order) || 0})`,
        `ON CONFLICT (slug) DO UPDATE SET`,
        `  name = EXCLUDED.name,`,
        `  category = EXCLUDED.category,`,
        `  price = EXCLUDED.price,`,
        `  original_price = EXCLUDED.original_price,`,
        `  is_special_price = EXCLUDED.is_special_price,`,
        `  badge = EXCLUDED.badge,`,
        `  stock = EXCLUDED.stock,`,
        `  stock_note = EXCLUDED.stock_note,`,
        `  delivery = EXCLUDED.delivery,`,
        `  image_url = EXCLUDED.image_url,`,
        `  short_desc = EXCLUDED.short_desc,`,
        `  includes = EXCLUDED.includes,`,
        `  active = EXCLUDED.active,`,
        `  featured = EXCLUDED.featured,`,
        `  sort_order = EXCLUDED.sort_order;`,
        ''
      );
    }

    res.setHeader('Content-Type', 'application/sql; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="aldami-supabase-export.sql"');
    return res.send(lines.join('\n'));
  } catch (err) {
    console.error('Error GET /api/admin/export-sql:', err);
    return res.status(500).json({ error: 'No se pudo generar la exportación SQL.' });
  }
});

// ============================================================================
// ARRANQUE DEL SERVIDOR
// ============================================================================
async function ensureLegalSchema() {
  await pool.query(`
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

    DO $$
    DECLARE r record;
    BEGIN
      FOR r IN
        SELECT conname
        FROM pg_constraint
        WHERE conrelid = 'public.products'::regclass
          AND contype = 'c'
          AND pg_get_constraintdef(oid) ILIKE '%category%'
      LOOP
        EXECUTE format('ALTER TABLE public.products DROP CONSTRAINT IF EXISTS %I', r.conname);
      END LOOP;
    END $$;

    ALTER TABLE public.products
      ADD COLUMN IF NOT EXISTS stock integer NOT NULL DEFAULT 10 CHECK (stock >= 0);

    ALTER TABLE public.store_settings
      ADD COLUMN IF NOT EXISTS hero_image_url text NOT NULL DEFAULT '/images/hero-coleccion.webp',
      ADD COLUMN IF NOT EXISTS legal_name text NOT NULL DEFAULT '[RAZÓN SOCIAL / NOMBRE DEL TITULAR — POR COMPLETAR]',
      ADD COLUMN IF NOT EXISTS ruc text NOT NULL DEFAULT '[RUC — POR COMPLETAR]',
      ADD COLUMN IF NOT EXISTS legal_address text NOT NULL DEFAULT '[DIRECCIÓN FISCAL / DISTRITO, CIUDAD — POR COMPLETAR]',
      ADD COLUMN IF NOT EXISTS contact_email text NOT NULL DEFAULT 'contacto@aldamidetalles.pe',
      ADD COLUMN IF NOT EXISTS coverage_area text NOT NULL DEFAULT '[ZONAS DE COBERTURA DE ENVÍO — POR COMPLETAR]',
      ADD COLUMN IF NOT EXISTS same_day_cutoff text NOT NULL DEFAULT '[HORA LÍMITE, EJ. 3:00 PM]',
      ADD COLUMN IF NOT EXISTS return_window_days text NOT NULL DEFAULT '48 horas',
      ADD COLUMN IF NOT EXISTS tax_receipt_info text NOT NULL DEFAULT 'Boleta de venta electrónica (y Factura según régimen aplicable)';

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
  `);

  const catCount = await pool.query('SELECT COUNT(*)::int AS total FROM public.categories');
  if (catCount.rows[0].total === 0) {
    await pool.query(`
      INSERT INTO public.categories (slug, name, description, image_url, sort_order, active)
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
    `);
  }
}

async function startServer() {
  try {
    await pool.query('SELECT 1');
    await ensureDefaultAdmin();
    await ensureLegalSchema();
    await pool.query(
      `UPDATE public.products
       SET image_url = REPLACE(image_url, '.jpg', '.webp')
       WHERE image_url LIKE '/images/%.jpg'`
    );
  } catch (err) {
    console.warn('[Aldami API] Advertencia inicializando PostgreSQL:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`[Aldami API] Servidor ejecutándose en http://localhost:${PORT}`);
  });
}

startServer();
