import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Trash2,
  Search,
  LogOut,
  ExternalLink,
  Upload,
  Image as ImageIcon,
  Settings,
  Package,
  Database,
  Download,
  Check,
  X,
  AlertTriangle,
  MessageCircle,
  KeyRound,
  Sparkles,
  ArrowLeft,
  BookOpen,
  FileText,
  Tags,
  Minus,
} from 'lucide-react';
import AldamiLogo from '../components/AldamiLogo';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  GALLERY_IMAGES,
  HERO_IMAGE,
} from '../data/defaultData';
import { formatPrice } from '../lib/format';
import { buildGeneralInquiryMessage, buildWhatsAppUrl } from '../lib/whatsapp';
import {
  DATA_PROVIDER,
  changeAdminPassword,
  checkHealth,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  exportSupabaseSql,
  getComplaints,
  getCurrentAdmin,
  getStoreData,
  loginAdmin,
  logoutAdmin,
  updateCategory,
  updateComplaint,
  updateProduct,
  updateStoreSettings,
  uploadProductImage,
} from '../services/dataService';

const EMPTY_CATEGORY_FORM = {
  name: '',
  description: '',
  image_url: '/images/oso-clasico-crema.webp',
  sort_order: 0,
  active: true,
};

const EMPTY_PRODUCT_FORM = {
  name: '',
  category: 'Peluches',
  price: '',
  original_price: '',
  is_special_price: false,
  badge: '',
  stock: '10',
  stock_note: '',
  delivery: 'Entrega hoy mismo',
  image_url: '/images/oso-clasico-crema.webp',
  short_desc: '',
  includes: ['Tarjeta de dedicatoria personalizada incluida', 'Empaque de regalo Aldami'],
  active: true,
  featured: false,
  sort_order: 0,
};

export default function AdminPage() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [adminUser, setAdminUser] = useState(null);
  const [health, setHealth] = useState({ ok: true, provider: DATA_PROVIDER });

  // Login
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard data
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'categories' | 'settings' | 'complaints'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [complaints, setComplaints] = useState([]);
  const [complaintDrafts, setComplaintDrafts] = useState({});
  const [savingComplaintId, setSavingComplaintId] = useState(null);
  const [loadingData, setLoadingData] = useState(false);

  // Filtros productos
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todos');

  // Modal producto CRUD
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  const [imageMode, setImageMode] = useState('gallery'); // 'upload' | 'url' | 'gallery'
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formError, setFormError] = useState('');

  // Modal categoría CRUD
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY_FORM);
  const [catImageMode, setCatImageMode] = useState('gallery');
  const [uploadingCatImage, setUploadingCatImage] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [catFormError, setCatFormError] = useState('');

  // Confirmar eliminación
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteCatTarget, setDeleteCatTarget] = useState(null);
  const [deletingCat, setDeletingCat] = useState(false);
  const [deleteCatError, setDeleteCatError] = useState('');

  // Configuración y contraseña
  const [settingsForm, setSettingsForm] = useState(DEFAULT_SETTINGS);
  const [heroImageMode, setHeroImageMode] = useState('upload'); // 'upload' | 'gallery' | 'url'
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [exportingSql, setExportingSql] = useState(false);

  const [toast, setToast] = useState(null);
  const showToast = (msg) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  async function refreshDashboardData() {
    setLoadingData(true);
    const [h, data, complaintsList] = await Promise.all([
      checkHealth(),
      getStoreData({ includeInactive: true }),
      getComplaints().catch(() => []),
    ]);
    setHealth(h);
    setProducts(data.products || []);
    setCategories(
      Array.isArray(data.categories) && data.categories.length > 0
        ? data.categories
        : DEFAULT_CATEGORIES
    );
    const s = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
    setSettings(s);
    setSettingsForm(s);
    setComplaints(Array.isArray(complaintsList) ? complaintsList : []);
    setLoadingData(false);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      const [h, user] = await Promise.all([checkHealth(), getCurrentAdmin()]);
      if (!active) return;
      setHealth(h);
      if (user) {
        setAdminUser(user);
        await refreshDashboardData();
      }
      setCheckingSession(false);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!identifier.trim() || !password) {
      setLoginError('Ingresa tu usuario o correo y tu contraseña.');
      return;
    }

    setLoggingIn(true);
    try {
      const data = await loginAdmin(identifier.trim(), password);
      setAdminUser(data.user);
      setPassword('');
      await refreshDashboardData();
      showToast('Bienvenido al Panel de Administración Aldami');
    } catch (err) {
      setLoginError(err.message || 'Credenciales incorrectas.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setAdminUser(null);
    setProducts([]);
  };

  const pendingComplaintsCount = useMemo(
    () => complaints.filter((c) => c.status === 'Pendiente').length,
    [complaints]
  );

  const handleSaveComplaint = async (complaint) => {
    const draft = complaintDrafts[complaint.id] || {
      status: complaint.status,
      admin_response: complaint.admin_response || '',
    };
    setSavingComplaintId(complaint.id);
    try {
      const updated = await updateComplaint(complaint.id, draft);
      setComplaints((prev) => prev.map((c) => (c.id === complaint.id ? updated : c)));
      showToast(`Hoja ${complaint.code} actualizada`);
    } catch (err) {
      showToast(err.message || 'No se pudo actualizar el reclamo');
    } finally {
      setSavingComplaintId(null);
    }
  };

  // ---- KPIs y listado filtrado ----
  const categoryNames = useMemo(() => categories.map((c) => c.name), [categories]);
  const filterCategories = useMemo(() => ['Todos', ...categoryNames], [categoryNames]);

  const productCountsByCategory = useMemo(() => {
    const counts = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [products]);

  const kpis = useMemo(() => {
    return {
      total: products.length,
      categoriesCount: categories.length,
      activeProducts: products.filter((p) => p.active !== false).length,
      outOfStock: products.filter((p) => Math.max(0, Number(p.stock ?? 0)) <= 0).length,
    };
  }, [products, categories]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = categoryFilter === 'Todos' || p.category === categoryFilter;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.badge || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [products, searchTerm, categoryFilter]);

  // ---- Abrir modal crear/editar producto ----
  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PRODUCT_FORM,
      category: categoryNames[0] || 'Peluches',
    });
    setImageMode('gallery');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name || '',
      category: categoryNames.includes(product.category)
        ? product.category
        : categoryNames[0] || product.category || 'Peluches',
      price: String(product.price ?? ''),
      original_price:
        product.original_price !== null && product.original_price !== undefined
          ? String(product.original_price)
          : '',
      is_special_price: Boolean(product.is_special_price),
      badge: product.badge || '',
      stock: String(Math.max(0, Math.floor(Number(product.stock ?? 0)))),
      stock_note: product.stock_note || '',
      delivery: product.delivery || 'Entrega hoy mismo',
      image_url: product.image_url || '/images/oso-clasico-crema.webp',
      short_desc: product.short_desc || '',
      includes:
        Array.isArray(product.includes) && product.includes.length > 0
          ? product.includes
          : ['Tarjeta de dedicatoria personalizada incluida'],
      active: product.active !== false,
      featured: Boolean(product.featured),
      sort_order: Number(product.sort_order) || 0,
    });
    const inGallery = GALLERY_IMAGES.some((g) => g.url === product.image_url);
    setImageMode(inGallery ? 'gallery' : 'url');
    setFormError('');
    setModalOpen(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFormError('');
    try {
      const res = await uploadProductImage(file);
      setForm((prev) => ({ ...prev, image_url: res.url }));
      showToast('Imagen subida correctamente');
    } catch (err) {
      setFormError(err.message || 'No se pudo subir la imagen.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.name.trim()) {
      setFormError('El nombre del producto es obligatorio.');
      return;
    }
    const priceNum = Number(form.price);
    if (form.price === '' || Number.isNaN(priceNum) || priceNum < 0) {
      setFormError('Ingresa un precio válido en Soles (S/).');
      return;
    }

    const origNum =
      form.original_price !== '' && form.original_price !== null
        ? Number(form.original_price)
        : null;
    if (origNum !== null && (Number.isNaN(origNum) || origNum < 0)) {
      setFormError('El precio anterior debe ser un número válido.');
      return;
    }

    const stockNum = Number(form.stock);
    if (form.stock === '' || !Number.isInteger(stockNum) || stockNum < 0) {
      setFormError('Ingresa un stock válido (número entero igual o mayor a 0).');
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category || categoryNames[0] || 'Peluches',
      price: priceNum,
      original_price: origNum,
      is_special_price: Boolean(form.is_special_price),
      badge: form.badge.trim(),
      stock: stockNum,
      stock_note: form.stock_note.trim(),
      delivery: form.delivery.trim() || 'Entrega hoy mismo',
      image_url: form.image_url.trim() || '/images/oso-clasico-crema.webp',
      short_desc: form.short_desc.trim(),
      includes: form.includes.map((line) => line.trim()).filter(Boolean),
      active: Boolean(form.active),
      featured: Boolean(form.featured),
      sort_order: Number(form.sort_order) || 0,
    };

    setSavingProduct(true);
    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setProducts((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
        showToast('Producto actualizado');
      } else {
        const created = await createProduct(payload);
        setProducts((prev) => [created, ...prev]);
        showToast('Producto añadido al catálogo');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'No se pudo guardar el producto.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleActive = async (product) => {
    try {
      const updated = await updateProduct(product.id, {
        ...product,
        active: !product.active,
      });
      setProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
      showToast(updated.active ? 'Producto visible en la tienda' : 'Producto ocultado de la tienda');
    } catch (err) {
      showToast(err.message || 'Error al cambiar visibilidad');
    }
  };

  const handleAdjustStock = async (product, delta) => {
    const nextStock = Math.max(0, Math.floor(Number(product.stock ?? 0)) + delta);
    try {
      const updated = await updateProduct(product.id, {
        ...product,
        stock: nextStock,
      });
      setProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
      showToast(`Stock de "${product.name}": ${updated.stock} u.`);
    } catch (err) {
      showToast(err.message || 'No se pudo actualizar el stock');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Producto eliminado correctamente');
    } catch (err) {
      showToast(err.message || 'No se pudo eliminar el producto');
    } finally {
      setDeleting(false);
    }
  };

  // ---- CRUD de Categorías ----
  const openCreateCategoryModal = () => {
    setEditingCatId(null);
    setCatForm({
      ...EMPTY_CATEGORY_FORM,
      sort_order: categories.length + 1,
    });
    setCatImageMode('gallery');
    setCatFormError('');
    setCatModalOpen(true);
  };

  const openEditCategoryModal = (cat) => {
    setEditingCatId(cat.id);
    setCatForm({
      name: cat.name || '',
      description: cat.description || '',
      image_url: cat.image_url || '/images/oso-clasico-crema.webp',
      sort_order: Number(cat.sort_order) || 0,
      active: cat.active !== false,
    });
    const inGallery = GALLERY_IMAGES.some((g) => g.url === cat.image_url);
    setCatImageMode(inGallery ? 'gallery' : 'url');
    setCatFormError('');
    setCatModalOpen(true);
  };

  const handleCatFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCatImage(true);
    setCatFormError('');
    try {
      const res = await uploadProductImage(file);
      setCatForm((prev) => ({ ...prev, image_url: res.url }));
      showToast('Imagen de categoría subida correctamente');
    } catch (err) {
      setCatFormError(err.message || 'No se pudo subir la imagen.');
    } finally {
      setUploadingCatImage(false);
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setCatFormError('');
    const cleanName = catForm.name.trim();
    if (!cleanName) {
      setCatFormError('El nombre de la categoría es obligatorio.');
      return;
    }

    const payload = {
      name: cleanName,
      description: catForm.description.trim(),
      image_url: catForm.image_url.trim() || '/images/oso-clasico-crema.webp',
      sort_order: Number(catForm.sort_order) || 0,
      active: Boolean(catForm.active),
    };

    setSavingCategory(true);
    try {
      if (editingCatId) {
        const previousCat = categories.find((c) => c.id === editingCatId);
        const updated = await updateCategory(editingCatId, payload);
        setCategories((prev) => prev.map((c) => (c.id === editingCatId ? updated : c)));
        if (previousCat && previousCat.name !== updated.name) {
          setProducts((prev) =>
            prev.map((p) =>
              p.category === previousCat.name ? { ...p, category: updated.name } : p
            )
          );
          if (categoryFilter === previousCat.name) {
            setCategoryFilter(updated.name);
          }
        }
        showToast('Categoría actualizada');
      } else {
        const created = await createCategory(payload);
        setCategories((prev) => [...prev, created]);
        showToast('Categoría creada correctamente');
      }
      setCatModalOpen(false);
    } catch (err) {
      setCatFormError(err.message || 'No se pudo guardar la categoría.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleToggleCategoryActive = async (cat) => {
    try {
      const updated = await updateCategory(cat.id, {
        ...cat,
        active: !cat.active,
      });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
      showToast(
        updated.active ? 'Categoría visible en tienda' : 'Categoría ocultada de la tienda'
      );
    } catch (err) {
      showToast(err.message || 'Error al cambiar visibilidad');
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deleteCatTarget) return;
    setDeletingCat(true);
    setDeleteCatError('');
    try {
      await deleteCategory(deleteCatTarget.id);
      setCategories((prev) => prev.filter((c) => c.id !== deleteCatTarget.id));
      if (categoryFilter === deleteCatTarget.name) {
        setCategoryFilter('Todos');
      }
      setDeleteCatTarget(null);
      showToast('Categoría eliminada correctamente');
    } catch (err) {
      setDeleteCatError(err.message || 'No se pudo eliminar la categoría.');
    } finally {
      setDeletingCat(false);
    }
  };

  // ---- Guardar configuración ----
  const handleHeroImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHeroImage(true);
    try {
      const res = await uploadProductImage(file);
      setSettingsForm((prev) => ({ ...prev, hero_image_url: res.url }));
      showToast('Foto de portada lista. Haz clic en “Guardar portada” para aplicarla.');
    } catch (err) {
      showToast(err.message || 'No se pudo subir la imagen de portada.');
    } finally {
      setUploadingHeroImage(false);
      e.target.value = '';
    }
  };

  const handleSaveHeroImage = async (overrideUrl) => {
    const nextUrl =
      String(overrideUrl !== undefined ? overrideUrl : settingsForm.hero_image_url || HERO_IMAGE).trim() ||
      HERO_IMAGE;
    const nextPayload = { ...settingsForm, hero_image_url: nextUrl };
    setSettingsForm(nextPayload);
    setSavingSettings(true);
    try {
      const updated = await updateStoreSettings(nextPayload);
      setSettings(updated);
      setSettingsForm(updated);
      showToast('Imagen principal de portada actualizada en la tienda');
    } catch (err) {
      showToast(err.message || 'No se pudo guardar la imagen de portada');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const updated = await updateStoreSettings(settingsForm);
      setSettings(updated);
      setSettingsForm(updated);
      showToast('Configuración y número de WhatsApp actualizados');
    } catch (err) {
      showToast(err.message || 'No se pudo guardar la configuración');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('Las contraseñas nuevas no coinciden');
      return;
    }

    setSavingPassword(true);
    try {
      await changeAdminPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Contraseña actualizada correctamente');
    } catch (err) {
      showToast(err.message || 'No se pudo cambiar la contraseña');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDownloadSupabaseSql = async () => {
    setExportingSql(true);
    try {
      const sqlText = await exportSupabaseSql(products, settings, categories);
      const blob = new Blob([sqlText], { type: 'application/sql;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'aldami-supabase-export.sql';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Archivo SQL para Supabase descargado');
    } catch (err) {
      showToast(err.message || 'Error al generar SQL');
    } finally {
      setExportingSql(false);
    }
  };

  // ============================================================================
  // PANTALLA DE CARGA INICIAL
  // ============================================================================
  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <AldamiLogo variant="light" idSuffix="loading" className="w-16 h-16 mx-auto animate-pulse" />
          <p className="text-xs uppercase tracking-[0.25em] text-[#C38E39]">
            Cargando Panel Aldami...
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // PANTALLA DE LOGIN PARA DUEÑOS
  // ============================================================================
  if (!adminUser) {
    return (
      <div className="aldami-root min-h-screen bg-[#FAF8F4] flex flex-col justify-center items-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#ECE6DC] shadow-[0_24px_60px_-24px_rgba(34,34,34,0.16)] p-7 sm:p-9">
          <div className="text-center mb-7">
            <AldamiLogo variant="light" idSuffix="login" className="w-16 h-16 mx-auto mb-3" />
            <span className="text-[10px] uppercase tracking-[0.3em] text-[#C38E39] font-semibold block">
              Acceso de Dueños
            </span>
            <h1 className="font-serif-display text-3xl font-medium text-[#222222] mt-1">
              Panel Aldami Detalles
            </h1>
            <p className="text-xs text-[#6B655E] mt-1.5">
              Administra tus peluches, llaveros, precios en soles y WhatsApp.
            </p>
          </div>

          {!health.ok && DATA_PROVIDER === 'local' && (
            <div className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Base de datos Docker desconectada</span>
              </div>
              <p className="leading-relaxed">
                Para iniciar sesión y guardar cambios en local, enciende Docker y ejecuta:
              </p>
              <code className="block bg-white/80 px-2.5 py-1.5 rounded-lg border border-amber-200 font-mono text-[11px]">
                docker compose up -d --build
              </code>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                Usuario o correo
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin"
                autoComplete="username"
                className="w-full px-4 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/60 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#222222] mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/60 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B655E] hover:text-[#222222]"
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-xl">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-full bg-[#222222] text-white text-sm font-medium hover:bg-[#C38E39] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              {loggingIn ? 'Ingresando...' : 'Entrar al Panel'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#ECE6DC] flex items-center justify-between text-xs text-[#6B655E]">
            <Link to="/" className="inline-flex items-center gap-1.5 hover:text-[#C38E39]">
              <ArrowLeft className="w-3.5 h-3.5" />
              Volver a la tienda
            </Link>
            <span className="text-[11px]">
              {DATA_PROVIDER === 'supabase' ? 'Modo Supabase' : 'Modo Docker Local'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // DASHBOARD PRINCIPAL DE ADMINISTRACIÓN
  // ============================================================================
  const previewWaUrl = buildWhatsAppUrl(
    settingsForm.whatsapp_number,
    buildGeneralInquiryMessage(settingsForm.whatsapp_greeting)
  );

  return (
    <div className="aldami-root min-h-screen bg-[#FAF8F4]">
      {/* Header Admin */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#ECE6DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AldamiLogo variant="light" idSuffix="adminHeader" className="w-10 h-10 shrink-0" />
            <div>
              <span className="font-serif-display text-xl font-semibold text-[#222222] block leading-none">
                Aldami Admin
              </span>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#C38E39] font-medium">
                {DATA_PROVIDER === 'supabase'
                  ? 'Supabase Cloud'
                  : health.ok
                    ? 'PostgreSQL Local (Docker)'
                    : 'Docker sin conexión'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] text-xs text-[#6B655E]">
              <Database className="w-3.5 h-3.5 text-[#C38E39]" />
              {adminUser.display_name || adminUser.username}
            </span>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#ECE6DC] bg-white text-xs font-medium text-[#222222] hover:border-[#C38E39]"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#C38E39]" />
              <span className="hidden sm:inline">Ver Tienda</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-red-600 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">
        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Detalles', value: kpis.total, accent: 'text-[#222222]' },
            { label: 'Categorías', value: kpis.categoriesCount, accent: 'text-[#C38E39]' },
            { label: 'Visibles en Tienda', value: kpis.activeProducts, accent: 'text-[#B78532]' },
            {
              label: 'Agotados (Stock 0)',
              value: kpis.outOfStock,
              accent: kpis.outOfStock > 0 ? 'text-red-600' : 'text-[#222222]',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white rounded-2xl border border-[#ECE6DC] p-5 shadow-xs"
            >
              <p className="text-xs uppercase tracking-wider text-[#6B655E]">{kpi.label}</p>
              <p className={`font-serif-display text-3xl font-semibold mt-1 ${kpi.accent}`}>
                {kpi.value}
              </p>
            </div>
          ))}
        </div>

        {/* Pestañas */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap p-1 rounded-3xl sm:rounded-full bg-white border border-[#ECE6DC] gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'products'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6B655E] hover:text-[#222222]'
              }`}
            >
              <Package className="w-4 h-4" />
              Productos
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'categories'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6B655E] hover:text-[#222222]'
              }`}
            >
              <Tags className="w-4 h-4" />
              Categorías
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'settings'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6B655E] hover:text-[#222222]'
              }`}
            >
              <Settings className="w-4 h-4" />
              WhatsApp, Legal & Supabase
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('complaints')}
              className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                activeTab === 'complaints'
                  ? 'bg-[#222222] text-white'
                  : 'text-[#6B655E] hover:text-[#222222]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Reclamaciones
              {pendingComplaintsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#C38E39] text-white">
                  {pendingComplaintsCount}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'products' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full gold-gradient-bg text-white text-xs sm:text-sm font-medium shadow-sm hover:opacity-95"
            >
              <Plus className="w-4 h-4" />
              Nuevo Producto
            </button>
          )}

          {activeTab === 'categories' && (
            <button
              type="button"
              onClick={openCreateCategoryModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full gold-gradient-bg text-white text-xs sm:text-sm font-medium shadow-sm hover:opacity-95"
            >
              <Plus className="w-4 h-4" />
              Nueva Categoría
            </button>
          )}
        </div>

        {/* ================================================================ */}
        {/* PESTAÑA 1: CRUD DE PRODUCTOS                                     */}
        {/* ================================================================ */}
        {activeTab === 'products' && (
          <section className="bg-white rounded-3xl border border-[#ECE6DC] overflow-hidden shadow-xs">
            {/* Barra de filtros */}
            <div className="p-5 border-b border-[#ECE6DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-[#C38E39] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nombre o etiqueta..."
                  className="w-full pl-10 pr-4 py-2 rounded-full border border-[#ECE6DC] bg-[#FAF8F4] text-xs sm:text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {filterCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#222222] text-white'
                        : 'bg-[#FAF8F4] text-[#6B655E] border border-[#ECE6DC] hover:border-[#C38E39]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Tabla / Lista */}
            {loadingData ? (
              <div className="p-10 text-center text-sm text-[#6B655E]">Cargando catálogo...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="p-12 text-center">
                <Package className="w-10 h-10 text-[#C38E39]/50 mx-auto mb-3" />
                <p className="font-serif-display text-2xl text-[#222222]">
                  No hay productos que coincidan
                </p>
                <p className="text-xs text-[#6B655E] mt-1">
                  Crea un nuevo peluche o llavero con el botón “Nuevo Producto”.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto aldami-scroll">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F4] border-b border-[#ECE6DC] text-[11px] uppercase tracking-wider text-[#6B655E]">
                      <th className="py-3.5 px-5">Producto</th>
                      <th className="py-3.5 px-4">Categoría</th>
                      <th className="py-3.5 px-4">Precio (S/)</th>
                      <th className="py-3.5 px-4">Stock</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DC]">
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-[#FAF8F4]/60 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3.5">
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="w-14 h-14 rounded-xl object-cover border border-[#ECE6DC] bg-[#FAF8F4] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#222222] truncate max-w-xs">
                                {product.name}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                {product.badge && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] text-[#B78532] font-medium">
                                    {product.badge}
                                  </span>
                                )}
                                {product.stock_note && (
                                  <span className="text-[11px] text-[#6B655E]">
                                    {product.stock_note}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-[#FAF8F4] border border-[#ECE6DC] text-[#222222]">
                            {product.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-sm font-semibold text-[#222222]">
                            {formatPrice(product.price)}
                          </div>
                          {product.original_price && (
                            <div className="text-xs text-[#6B655E] line-through">
                              {formatPrice(product.original_price)}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {(() => {
                            const s = Math.max(0, Math.floor(Number(product.stock ?? 0)));
                            return (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustStock(product, -1)}
                                  disabled={s <= 0}
                                  className="w-6 h-6 rounded-full border border-[#ECE6DC] bg-white flex items-center justify-center text-[#222222] hover:border-[#C38E39] disabled:opacity-35"
                                  aria-label="Restar 1 al stock"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span
                                  className={`min-w-[54px] text-center px-2 py-0.5 rounded-full text-xs font-semibold border ${
                                    s === 0
                                      ? 'bg-red-50 border-red-200 text-red-700'
                                      : s <= 3
                                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                                        : 'bg-[#FAF8F4] border-[#ECE6DC] text-[#222222]'
                                  }`}
                                >
                                  {s === 0 ? '0 · Agotado' : `${s} u.`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAdjustStock(product, 1)}
                                  className="w-6 h-6 rounded-full border border-[#ECE6DC] bg-white flex items-center justify-center text-[#222222] hover:border-[#C38E39]"
                                  aria-label="Sumar 1 al stock"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(product)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                              product.active
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-stone-100 border-stone-200 text-stone-600'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                product.active ? 'bg-emerald-500' : 'bg-stone-400'
                              }`}
                            />
                            {product.active ? 'Visible' : 'Oculto'}
                          </button>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="p-2 rounded-full border border-[#ECE6DC] text-[#222222] hover:border-[#C38E39] hover:text-[#C38E39]"
                              aria-label="Editar producto"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              className="p-2 rounded-full border border-[#ECE6DC] text-[#6B655E] hover:border-red-300 hover:text-red-600"
                              aria-label="Eliminar producto"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ================================================================ */}
        {/* PESTAÑA 1B: CRUD DE CATEGORÍAS                                   */}
        {/* ================================================================ */}
        {activeTab === 'categories' && (
          <section className="bg-white rounded-3xl border border-[#ECE6DC] overflow-hidden shadow-xs">
            <div className="p-5 border-b border-[#ECE6DC] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                  Categorías de la Boutique
                </h2>
                <p className="text-xs text-[#6B655E]">
                  Crea, edita o elimina categorías. Si renombras una categoría, sus productos se
                  actualizan automáticamente.
                </p>
              </div>
              <span className="text-xs text-[#B78532] font-medium">
                {categories.length} categoría(s)
              </span>
            </div>

            {loadingData ? (
              <div className="p-10 text-center text-sm text-[#6B655E]">Cargando categorías...</div>
            ) : categories.length === 0 ? (
              <div className="p-12 text-center">
                <Tags className="w-10 h-10 text-[#C38E39]/50 mx-auto mb-3" />
                <p className="font-serif-display text-2xl text-[#222222]">
                  Aún no hay categorías registradas
                </p>
                <p className="text-xs text-[#6B655E] mt-1">
                  Crea una nueva categoría con el botón “Nueva Categoría”.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto aldami-scroll">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF8F4] border-b border-[#ECE6DC] text-[11px] uppercase tracking-wider text-[#6B655E]">
                      <th className="py-3.5 px-5">Categoría</th>
                      <th className="py-3.5 px-4">Descripción</th>
                      <th className="py-3.5 px-4">Productos</th>
                      <th className="py-3.5 px-4">Orden</th>
                      <th className="py-3.5 px-4">Estado</th>
                      <th className="py-3.5 px-5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE6DC]">
                    {categories.map((cat) => {
                      const prodCount = productCountsByCategory[cat.name] || 0;
                      return (
                        <tr key={cat.id} className="hover:bg-[#FAF8F4]/60 transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3.5">
                              <img
                                src={cat.image_url || '/images/oso-clasico-crema.webp'}
                                alt={cat.name}
                                className="w-14 h-14 rounded-xl object-cover border border-[#ECE6DC] bg-[#FAF8F4] shrink-0"
                              />
                              <div>
                                <p className="text-sm font-semibold text-[#222222]">{cat.name}</p>
                                <span className="text-[11px] text-[#6B655E]">/{cat.slug}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="text-xs text-[#6B655E] line-clamp-2">
                              {cat.description || 'Sin descripción'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-[#FAF8F4] border border-[#ECE6DC] text-[#222222]">
                              {prodCount} producto(s)
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#6B655E]">
                            #{cat.sort_order ?? 0}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleCategoryActive(cat)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                                cat.active
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-stone-100 border-stone-200 text-stone-600'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  cat.active ? 'bg-emerald-500' : 'bg-stone-400'
                                }`}
                              />
                              {cat.active ? 'Visible' : 'Oculta'}
                            </button>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditCategoryModal(cat)}
                                className="p-2 rounded-full border border-[#ECE6DC] text-[#222222] hover:border-[#C38E39] hover:text-[#C38E39]"
                                aria-label="Editar categoría"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteCatError('');
                                  setDeleteCatTarget(cat);
                                }}
                                className="p-2 rounded-full border border-[#ECE6DC] text-[#6B655E] hover:border-red-300 hover:text-red-600"
                                aria-label="Eliminar categoría"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ================================================================ */}
        {/* PESTAÑA 2: CONFIGURACIÓN, CONTRASEÑA Y MIGRACIÓN A SUPABASE      */}
        {/* ================================================================ */}
        {activeTab === 'settings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Formulario WhatsApp y datos de tienda */}
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-7 bg-white rounded-3xl border border-[#ECE6DC] p-6 sm:p-7 space-y-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#ECE6DC] pb-4">
                <div>
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    WhatsApp y Datos de la Tienda
                  </h2>
                  <p className="text-xs text-[#6B655E]">
                    Todos los botones “Comprar” de la tienda enviarán mensajes a este número.
                  </p>
                </div>
                <MessageCircle className="w-6 h-6 text-[#C38E39] shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Número de WhatsApp (con código de país)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.whatsapp_number || ''}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, whatsapp_number: e.target.value }))
                    }
                    placeholder="51942688885"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                  <p className="text-[11px] text-[#6B655E] mt-1">
                    Perú: empieza con <code>51</code> seguido de los 9 dígitos (sin +).
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Nombre de la tienda
                  </label>
                  <input
                    type="text"
                    value={settingsForm.store_name || ''}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, store_name: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">
                  Saludo por defecto de WhatsApp (consultas generales)
                </label>
                <textarea
                  rows={2}
                  value={settingsForm.whatsapp_greeting || ''}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, whatsapp_greeting: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">
                  Barra superior de anuncio
                </label>
                <input
                  type="text"
                  value={settingsForm.announcement_text || ''}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, announcement_text: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Horario de atención
                  </label>
                  <input
                    type="text"
                    value={settingsForm.schedule_text || ''}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, schedule_text: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Ubicación / Envíos
                  </label>
                  <input
                    type="text"
                    value={settingsForm.location_text || ''}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, location_text: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
              </div>

              {/* Bloque de datos legales para Términos, Privacidad y Libro de Reclamaciones */}
              <div className="pt-4 border-t border-[#ECE6DC] space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#C38E39]" />
                  <div>
                    <h3 className="text-sm font-semibold text-[#222222]">
                      Datos Legales de la Empresa (Perú / INDECOPI)
                    </h3>
                    <p className="text-[11px] text-[#6B655E]">
                      Se muestran automáticamente en Términos, Privacidad, Envíos y Libro de
                      Reclamaciones.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Razón social o nombre del titular
                    </label>
                    <input
                      type="text"
                      value={settingsForm.legal_name || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, legal_name: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Número de RUC
                    </label>
                    <input
                      type="text"
                      value={settingsForm.ruc || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, ruc: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Domicilio fiscal / Distrito y ciudad
                    </label>
                    <input
                      type="text"
                      value={settingsForm.legal_address || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, legal_address: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Correo oficial (ARCO y reclamos)
                    </label>
                    <input
                      type="email"
                      value={settingsForm.contact_email || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, contact_email: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Zonas de cobertura de envío
                    </label>
                    <input
                      type="text"
                      value={settingsForm.coverage_area || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, coverage_area: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Hora límite para “Entrega hoy mismo”
                    </label>
                    <input
                      type="text"
                      value={settingsForm.same_day_cutoff || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, same_day_cutoff: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Plazo para cambios por falla
                    </label>
                    <input
                      type="text"
                      value={settingsForm.return_window_days || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          return_window_days: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Comprobantes emitidos
                    </label>
                    <input
                      type="text"
                      value={settingsForm.tax_receipt_info || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, tax_receipt_info: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <a
                  href={previewWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C38E39] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Probar enlace de WhatsApp
                </a>

                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-6 py-2.5 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors disabled:opacity-60"
                >
                  {savingSettings ? 'Guardando...' : 'Guardar Configuración'}
                </button>
              </div>
            </form>

            {/* Columna derecha: Imagen Hero + Exportar a Supabase + Cambiar contraseña */}
            <div className="lg:col-span-5 space-y-6">
              {/* Tarjeta Imagen Principal de Portada (Hero) */}
              <div className="bg-white rounded-3xl border border-[#ECE6DC] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] flex items-center justify-center text-[#C38E39]">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-serif-display text-2xl font-medium text-[#222222]">
                        Imagen Principal (Hero)
                      </h3>
                      <p className="text-[11px] text-[#6B655E]">
                        Portada grande de la tienda (se optimiza automáticamente a WebP)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative rounded-2xl overflow-hidden border border-[#ECE6DC] bg-[#FAF8F4]">
                  <img
                    src={settingsForm.hero_image_url || HERO_IMAGE}
                    alt="Vista previa de imagen principal Hero"
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith(HERO_IMAGE)) {
                        e.currentTarget.src = HERO_IMAGE;
                      }
                    }}
                    className="w-full h-40 object-cover aspect-[16/9]"
                  />
                  <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-[#ECE6DC] text-[10px] font-medium text-[#222222]">
                    Vista previa 16:9
                  </span>
                </div>

                <div className="inline-flex p-1 rounded-full bg-[#FAF8F4] border border-[#ECE6DC]">
                  {[
                    { id: 'upload', label: 'Subir WebP' },
                    { id: 'gallery', label: 'Galería' },
                    { id: 'url', label: 'Pegar URL' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setHeroImageMode(mode.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-medium transition-all ${
                        heroImageMode === mode.id
                          ? 'bg-[#222222] text-white'
                          : 'text-[#6B655E] hover:text-[#222222]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>

                {heroImageMode === 'upload' && (
                  <label className="flex flex-col items-center justify-center gap-1.5 border border-dashed border-[#DFD6C7] rounded-2xl p-4 bg-[#FAF8F4]/50 cursor-pointer hover:border-[#C38E39] transition-colors">
                    <Upload className="w-5 h-5 text-[#C38E39]" />
                    <span className="text-xs font-medium text-[#222222] text-center">
                      {uploadingHeroImage
                        ? 'Convirtiendo a WebP y subiendo...'
                        : 'Elige una foto (WebP, PNG o JPG)'}
                    </span>
                    <span className="text-[11px] text-[#6B655E]">
                      Recomendado: horizontal 16:9 (ej. 1600×900 px)
                    </span>
                    <input
                      type="file"
                      accept="image/webp,image/png,image/jpeg,image/*"
                      onChange={handleHeroImageUpload}
                      disabled={uploadingHeroImage}
                      className="hidden"
                    />
                  </label>
                )}

                {heroImageMode === 'gallery' && (
                  <div className="grid grid-cols-3 gap-2">
                    {GALLERY_IMAGES.map((img) => {
                      const active = (settingsForm.hero_image_url || HERO_IMAGE) === img.url;
                      return (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() =>
                            setSettingsForm((prev) => ({ ...prev, hero_image_url: img.url }))
                          }
                          className={`group rounded-xl overflow-hidden border p-1 text-left transition-all ${
                            active
                              ? 'border-[#C38E39] bg-[#FAF8F4] ring-1 ring-[#C38E39]'
                              : 'border-[#ECE6DC] hover:border-[#C38E39]/60'
                          }`}
                        >
                          <img
                            src={img.url}
                            alt={img.label}
                            className="w-full h-14 object-cover rounded-lg bg-[#FAF8F4]"
                          />
                          <p className="text-[10px] font-medium text-[#222222] truncate mt-1 px-0.5">
                            {img.label}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {heroImageMode === 'url' && (
                  <div>
                    <input
                      type="text"
                      value={settingsForm.hero_image_url || ''}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          hero_image_url: e.target.value,
                        }))
                      }
                      placeholder="https://... o /images/hero-coleccion.webp"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-xs focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    disabled={savingSettings || uploadingHeroImage}
                    onClick={() => handleSaveHeroImage(HERO_IMAGE)}
                    className="px-3.5 py-2 rounded-full border border-[#ECE6DC] text-xs font-medium text-[#6B655E] hover:text-[#222222] hover:border-[#222222]/30 transition-colors disabled:opacity-60"
                  >
                    Restaurar original
                  </button>
                  <button
                    type="button"
                    disabled={savingSettings || uploadingHeroImage}
                    onClick={() => handleSaveHeroImage()}
                    className="px-5 py-2 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors disabled:opacity-60"
                  >
                    {savingSettings ? 'Guardando...' : 'Guardar portada'}
                  </button>
                </div>
              </div>

              {/* Tarjeta Migración a Supabase */}
              <div className="bg-white rounded-3xl border border-[#ECE6DC] p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] flex items-center justify-center text-[#C38E39]">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif-display text-2xl font-medium text-[#222222]">
                      Exportar a Supabase
                    </h3>
                    <p className="text-[11px] text-[#6B655E]">
                      De Docker PostgreSQL local hacia tu cuenta de Supabase
                    </p>
                  </div>
                </div>

                <p className="text-xs text-[#6B655E] leading-relaxed">
                  Cuando tengas tu proyecto en Supabase listo, descarga el SQL con todos tus
                  productos y configuración actuales. En Supabase ejecuta primero{' '}
                  <code>supabase/schema.sql</code> y <code>supabase/supabase-rls.sql</code>, y
                  luego importa este archivo.
                </p>

                <button
                  type="button"
                  onClick={handleDownloadSupabaseSql}
                  disabled={exportingSql}
                  className="w-full py-2.5 px-4 rounded-full gold-gradient-bg text-white text-xs font-medium flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  {exportingSql ? 'Generando SQL...' : 'Descargar SQL para Supabase'}
                </button>

                <div className="p-3 rounded-xl bg-[#FAF8F4] border border-[#ECE6DC] text-[11px] text-[#6B655E] space-y-1">
                  <p className="font-semibold text-[#222222]">Luego en tu archivo .env:</p>
                  <code className="block font-mono">VITE_DATA_PROVIDER=supabase</code>
                  <code className="block font-mono">VITE_SUPABASE_URL=https://...supabase.co</code>
                  <code className="block font-mono">VITE_SUPABASE_ANON_KEY=tu_anon_key</code>
                </div>
              </div>

              {/* Tarjeta Cambiar Contraseña */}
              <form
                onSubmit={handleChangePassword}
                className="bg-white rounded-3xl border border-[#ECE6DC] p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] flex items-center justify-center text-[#C38E39]">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif-display text-2xl font-medium text-[#222222]">
                      Contraseña de Acceso
                    </h3>
                    <p className="text-[11px] text-[#6B655E]">
                      Cambia la clave de ingreso al panel admin
                    </p>
                  </div>
                </div>

                {DATA_PROVIDER === 'local' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Contraseña actual
                    </label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Nueva contraseña
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Confirmar nueva contraseña
                  </label>
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="w-full py-2.5 px-4 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors disabled:opacity-60"
                >
                  {savingPassword ? 'Actualizando...' : 'Actualizar Contraseña'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* PESTAÑA 3: LIBRO DE RECLAMACIONES                                */}
        {/* ================================================================ */}
        {activeTab === 'complaints' && (
          <section className="bg-white rounded-3xl border border-[#ECE6DC] p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECE6DC] pb-4">
              <div>
                <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                  Libro de Reclamaciones Virtual
                </h2>
                <p className="text-xs text-[#6B655E]">
                  Recuerda responder dentro del plazo legal máximo de 15 días hábiles.
                </p>
              </div>
              <Link
                to="/libro-reclamaciones"
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C38E39] hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Ver formulario público
              </Link>
            </div>

            {complaints.length === 0 ? (
              <div className="py-12 text-center">
                <BookOpen className="w-10 h-10 text-[#C38E39]/50 mx-auto mb-3" />
                <p className="font-serif-display text-2xl text-[#222222]">
                  Sin reclamos ni quejas registrados
                </p>
                <p className="text-xs text-[#6B655E] mt-1">
                  Cuando un cliente registre una hoja en el Libro de Reclamaciones aparecerá aquí.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {complaints.map((c) => {
                  const draft = complaintDrafts[c.id] || {
                    status: c.status,
                    admin_response: c.admin_response || '',
                  };
                  return (
                    <div
                      key={c.id}
                      className="p-5 rounded-2xl border border-[#ECE6DC] bg-[#FAF8F4]/50 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#222222] text-white">
                            {c.code}
                          </span>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-[#ECE6DC] text-[#C38E39]">
                            {c.type}
                          </span>
                          <span className="text-xs text-[#6B655E]">
                            {new Date(c.created_at).toLocaleDateString('es-PE')}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-[#222222]">
                          {c.consumer_name} ({c.document_type}: {c.document_number}) · {c.phone} ·{' '}
                          {c.email}
                        </span>
                      </div>

                      <div className="text-xs text-[#4A453F] space-y-1">
                        <p>
                          <strong>Bien:</strong> {c.item_type} — {c.item_description}{' '}
                          {c.amount_soles !== null && c.amount_soles !== undefined
                            ? `(${formatPrice(c.amount_soles)})`
                            : ''}
                        </p>
                        <p>
                          <strong>Detalle:</strong> {c.detail}
                        </p>
                        <p>
                          <strong>Pedido del consumidor:</strong> {c.consumer_request}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[#ECE6DC] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-[#222222] mb-1">
                            Estado
                          </label>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setComplaintDrafts((prev) => ({
                                ...prev,
                                [c.id]: { ...draft, status: e.target.value },
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#ECE6DC] bg-white text-xs"
                          >
                            <option value="Pendiente">Pendiente</option>
                            <option value="En revisión">En revisión</option>
                            <option value="Respondido">Respondido</option>
                          </select>
                        </div>

                        <div className="sm:col-span-7">
                          <label className="block text-[11px] font-semibold text-[#222222] mb-1">
                            Respuesta / Nota interna
                          </label>
                          <input
                            type="text"
                            value={draft.admin_response}
                            onChange={(e) =>
                              setComplaintDrafts((prev) => ({
                                ...prev,
                                [c.id]: { ...draft, admin_response: e.target.value },
                              }))
                            }
                            placeholder="Detalle de respuesta enviada al cliente..."
                            className="w-full px-3 py-2 rounded-xl border border-[#ECE6DC] bg-white text-xs"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <button
                            type="button"
                            onClick={() => handleSaveComplaint(c)}
                            disabled={savingComplaintId === c.id}
                            className="w-full py-2 px-3 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors disabled:opacity-60"
                          >
                            {savingComplaintId === c.id ? '...' : 'Guardar'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ==================================================================== */}
      {/* MODAL CREAR / EDITAR PRODUCTO                                        */}
      {/* ==================================================================== */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#222222]/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto aldami-scroll border border-[#ECE6DC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#ECE6DC] flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                {editingId ? 'Editar Producto' : 'Nuevo Producto'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full text-[#6B655E] hover:bg-[#FAF8F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-5">
              {/* Nombre y Categoría */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Nombre del producto *
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ej. Osito Crema con Lazo Dorado"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Categoría *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  >
                    {categoryNames.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Precios en Soles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Precio actual (S/) *
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    placeholder="69.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Precio anterior (S/, opcional)
                  </label>
                  <input
                    type="number"
                    step="0.10"
                    min="0"
                    value={form.original_price}
                    onChange={(e) => setForm((p) => ({ ...p, original_price: e.target.value }))}
                    placeholder="85.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Etiqueta / Badge
                  </label>
                  <input
                    type="text"
                    value={form.badge}
                    onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                    placeholder="Más vendido / Nuevo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
              </div>

              {/* Stock, Nota de tamaño y Entrega */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Stock (unidades) *
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                    placeholder="10"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Nota de tamaño / detalle
                  </label>
                  <input
                    type="text"
                    value={form.stock_note}
                    onChange={(e) => setForm((p) => ({ ...p, stock_note: e.target.value }))}
                    placeholder="45 cm · Felpa hipoalergénica"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Entrega
                  </label>
                  <input
                    type="text"
                    value={form.delivery}
                    onChange={(e) => setForm((p) => ({ ...p, delivery: e.target.value }))}
                    placeholder="Entrega hoy mismo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
              </div>

              {/* Imagen: Subir archivo, URL o Galería */}
              <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#ECE6DC] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#222222]">
                    Imagen del producto
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'gallery', label: 'Galería', icon: ImageIcon },
                      { id: 'upload', label: 'Subir foto', icon: Upload },
                      { id: 'url', label: 'Pegar URL', icon: ExternalLink },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setImageMode(opt.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                            imageMode === opt.id
                              ? 'bg-[#222222] text-white'
                              : 'bg-white border border-[#ECE6DC] text-[#6B655E]'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <img
                    src={form.image_url || '/images/oso-clasico-crema.webp'}
                    alt="Vista previa"
                    className="w-24 h-24 rounded-2xl object-cover border border-[#ECE6DC] bg-white shrink-0"
                  />

                  <div className="flex-1 w-full">
                    {imageMode === 'gallery' && (
                      <div className="grid grid-cols-3 gap-2">
                        {GALLERY_IMAGES.map((img) => (
                          <button
                            key={img.url}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, image_url: img.url }))}
                            className={`p-1 rounded-xl border text-left transition-all ${
                              form.image_url === img.url
                                ? 'border-[#C38E39] bg-white ring-1 ring-[#C38E39]'
                                : 'border-[#ECE6DC] bg-white/70 hover:border-[#C38E39]/50'
                            }`}
                          >
                            <img
                              src={img.url}
                              alt={img.label}
                              className="w-full h-12 object-cover rounded-lg"
                            />
                            <span className="block text-[10px] truncate mt-1 text-[#222222]">
                              {img.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {imageMode === 'upload' && (
                      <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-[#C38E39]/60 bg-white cursor-pointer hover:bg-[#FAF8F4]">
                        <Upload className="w-5 h-5 text-[#C38E39] mb-1" />
                        <span className="text-xs font-medium text-[#222222]">
                          {uploadingImage ? 'Subiendo imagen...' : 'Haz clic para elegir una foto'}
                        </span>
                        <span className="text-[11px] text-[#6B655E]">
                          WebP recomendado (JPG/PNG se convierten automáticamente a WebP)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>
                    )}

                    {imageMode === 'url' && (
                      <input
                        type="text"
                        value={form.image_url}
                        onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                        placeholder="https://... o /images/oso-clasico-crema.webp"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-white text-xs focus:outline-none focus:border-[#C38E39]"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">
                  Descripción corta
                </label>
                <textarea
                  rows={2}
                  value={form.short_desc}
                  onChange={(e) => setForm((p) => ({ ...p, short_desc: e.target.value }))}
                  placeholder="Describe los materiales, tamaño y presentación del detalle..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white resize-none"
                />
              </div>

              {/* Lista ¿Qué incluye? */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#222222]">¿Qué incluye?</label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({ ...p, includes: [...p.includes, ''] }))
                    }
                    className="text-xs font-medium text-[#C38E39] hover:underline"
                  >
                    + Agregar punto
                  </button>
                </div>
                <div className="space-y-2">
                  {form.includes.map((line, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={line}
                        onChange={(e) => {
                          const next = [...form.includes];
                          next[idx] = e.target.value;
                          setForm((p) => ({ ...p, includes: next }));
                        }}
                        placeholder="Ej. Tarjeta personalizada incluida"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-xs focus:outline-none focus:border-[#C38E39] focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            includes: p.includes.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-2 text-[#6B655E] hover:text-red-600"
                        aria-label="Quitar línea"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Opciones */}
              <div className="flex flex-wrap items-center gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#222222] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((p) => ({ ...p, active: e.target.checked }))}
                    className="accent-[#C38E39]"
                  />
                  Visible en tienda
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#222222] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                    className="accent-[#C38E39]"
                  />
                  Destacado
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#222222] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_special_price}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_special_price: e.target.checked }))
                    }
                    className="accent-[#C38E39]"
                  />
                  Resaltar como oferta especial
                </label>
              </div>

              {formError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-xl">
                  {formError}
                </p>
              )}

              <div className="pt-3 border-t border-[#ECE6DC] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-[#ECE6DC] text-xs font-medium text-[#222222]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-6 py-2.5 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {savingProduct ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Crear Producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL CREAR / EDITAR CATEGORÍA                                       */}
      {/* ==================================================================== */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#222222]/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCatModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto aldami-scroll border border-[#ECE6DC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-[#ECE6DC] flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                {editingCatId ? 'Editar Categoría' : 'Nueva Categoría'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="p-2 rounded-full text-[#6B655E] hover:bg-[#FAF8F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Nombre de la categoría *
                  </label>
                  <input
                    type="text"
                    value={catForm.name}
                    onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ej. Peluches, Llaveros, Cajas Regalo..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Orden visual
                  </label>
                  <input
                    type="number"
                    value={catForm.sort_order}
                    onChange={(e) => setCatForm((p) => ({ ...p, sort_order: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#222222] mb-1">
                  Descripción corta
                </label>
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe brevemente qué detalles incluye esta categoría..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white resize-none"
                />
              </div>

              {/* Imagen WebP de categoría */}
              <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#ECE6DC] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#222222]">
                    Imagen de portada
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'gallery', label: 'Galería', icon: ImageIcon },
                      { id: 'upload', label: 'Subir foto', icon: Upload },
                      { id: 'url', label: 'Pegar URL', icon: ExternalLink },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCatImageMode(opt.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                            catImageMode === opt.id
                              ? 'bg-[#222222] text-white'
                              : 'bg-white border border-[#ECE6DC] text-[#6B655E]'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <img
                    src={catForm.image_url || '/images/oso-clasico-crema.webp'}
                    alt="Vista previa categoría"
                    className="w-20 h-20 rounded-2xl object-cover border border-[#ECE6DC] bg-white shrink-0"
                  />
                  <div className="flex-1 w-full">
                    {catImageMode === 'gallery' && (
                      <div className="grid grid-cols-3 gap-2">
                        {GALLERY_IMAGES.map((img) => (
                          <button
                            key={img.url}
                            type="button"
                            onClick={() => setCatForm((p) => ({ ...p, image_url: img.url }))}
                            className={`p-1 rounded-xl border text-left transition-all ${
                              catForm.image_url === img.url
                                ? 'border-[#C38E39] bg-white ring-1 ring-[#C38E39]'
                                : 'border-[#ECE6DC] bg-white/70 hover:border-[#C38E39]/50'
                            }`}
                          >
                            <img
                              src={img.url}
                              alt={img.label}
                              className="w-full h-10 object-cover rounded-lg"
                            />
                            <span className="block text-[10px] truncate mt-1 text-[#222222]">
                              {img.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {catImageMode === 'upload' && (
                      <label className="flex flex-col items-center justify-center p-4 rounded-xl border border-dashed border-[#C38E39]/60 bg-white cursor-pointer hover:bg-[#FAF8F4]">
                        <Upload className="w-5 h-5 text-[#C38E39] mb-1" />
                        <span className="text-xs font-medium text-[#222222]">
                          {uploadingCatImage ? 'Subiendo imagen...' : 'Haz clic para elegir una foto'}
                        </span>
                        <span className="text-[11px] text-[#6B655E]">
                          WebP recomendado (JPG/PNG se convierten automáticamente a WebP)
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCatFileUpload}
                          disabled={uploadingCatImage}
                          className="hidden"
                        />
                      </label>
                    )}

                    {catImageMode === 'url' && (
                      <input
                        type="text"
                        value={catForm.image_url}
                        onChange={(e) => setCatForm((p) => ({ ...p, image_url: e.target.value }))}
                        placeholder="https://... o /images/oso-clasico-crema.webp"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-white text-xs focus:outline-none focus:border-[#C38E39]"
                      />
                    )}
                  </div>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#222222] cursor-pointer">
                <input
                  type="checkbox"
                  checked={catForm.active}
                  onChange={(e) => setCatForm((p) => ({ ...p, active: e.target.checked }))}
                  className="accent-[#C38E39]"
                />
                Visible en la tienda principal
              </label>

              {catFormError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-xl">
                  {catFormError}
                </p>
              )}

              <div className="pt-3 border-t border-[#ECE6DC] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-[#ECE6DC] text-xs font-medium text-[#222222]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="px-6 py-2.5 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {savingCategory
                    ? 'Guardando...'
                    : editingCatId
                      ? 'Guardar Cambios'
                      : 'Crear Categoría'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL CONFIRMAR ELIMINACIÓN                                          */}
      {/* ==================================================================== */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#222222]/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#ECE6DC] shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif-display text-2xl font-medium text-[#222222]">
              ¿Eliminar este detalle?
            </h3>
            <p className="text-xs sm:text-sm text-[#6B655E] leading-relaxed">
              Se eliminará <strong className="text-[#222222]">{deleteTarget.name}</strong> de la
              base de datos y dejará de mostrarse en la tienda.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full border border-[#ECE6DC] text-xs font-medium text-[#222222]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL CONFIRMAR ELIMINACIÓN DE CATEGORÍA                             */}
      {/* ==================================================================== */}
      {deleteCatTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#222222]/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDeleteCatTarget(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 border border-[#ECE6DC] shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif-display text-2xl font-medium text-[#222222]">
              ¿Eliminar esta categoría?
            </h3>
            <p className="text-xs sm:text-sm text-[#6B655E] leading-relaxed">
              Se eliminará la categoría <strong className="text-[#222222]">{deleteCatTarget.name}</strong>.
              {(productCountsByCategory[deleteCatTarget.name] || 0) > 0 && (
                <span className="block mt-2 text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs">
                  Actualmente tiene {productCountsByCategory[deleteCatTarget.name]} producto(s)
                  asignado(s). Cámbialos de categoría o elimínalos antes de borrarla.
                </span>
              )}
            </p>
            {deleteCatError && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-xl">
                {deleteCatError}
              </p>
            )}
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteCatTarget(null)}
                className="px-4 py-2 rounded-full border border-[#ECE6DC] text-xs font-medium text-[#222222]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCategory}
                disabled={deletingCat}
                className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-medium hover:bg-red-700 disabled:opacity-60"
              >
                {deletingCat ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium shadow-xl border border-[#C38E39]/40 flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#E5AE59] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
