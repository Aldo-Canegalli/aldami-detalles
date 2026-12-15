import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  Search,
  X,
  Sparkles,
  Gift,
  Truck,
  ArrowRight,
  Menu,
  SlidersHorizontal,
  ShieldCheck,
  PenTool,
  ChevronRight,
  ChevronDown,
  Check,
  MapPin,
  Clock,
  Award,
  MessageCircle,
  Lock,
  Eye,
  BookOpen,
} from 'lucide-react';
import AldamiLogo from '../components/AldamiLogo';
import ProductModal from '../components/ProductModal';
import WhatsAppFloat from '../components/WhatsAppFloat';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PRODUCTS,
  DEFAULT_SETTINGS,
  HERO_IMAGE,
} from '../data/defaultData';
import { formatPrice } from '../lib/format';
import {
  buildFavoritesMessage,
  buildGeneralInquiryMessage,
  buildWhatsAppUrl,
} from '../lib/whatsapp';
import { getStoreData } from '../services/dataService';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Destacados' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
];

export default function StorefrontPage() {
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('aldami_wishlist_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignorar en modo restringido
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('aldami_wishlist_v3', JSON.stringify(wishlist));
    } catch {
      // ignorar
    }
  }, [wishlist]);

  useEffect(() => {
    let active = true;
    async function load() {
      const result = await getStoreData({ includeInactive: false });
      if (!active) return;
      if (Array.isArray(result.products) && result.products.length > 0) {
        setProducts(result.products);
      } else if (result.source !== 'fallback') {
        setProducts([]);
      }
      if (Array.isArray(result.categories)) {
        setCategories(result.categories);
      }
      if (result.settings) {
        setSettings(result.settings);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  // ---- Estado de navegación y filtros ----
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortBy, setSortBy] = useState('featured');
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);

  // ---- Navbar inteligente (se oculta al bajar, reaparece al subir o acercar cursor) ----
  const [navVisible, setNavVisible] = useState(true);
  const [headerHeight, setHeaderHeight] = useState(104);
  const headerWrapRef = useRef(null);
  const lastScrollYRef = useRef(0);

  // ---- Ocultar botón flotante de WhatsApp cuando el footer es visible ----
  const footerRef = useRef(null);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  const [toast, setToast] = useState(null);
  const showToast = (msg) => setToast(msg);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Cerrar el desplegable de ordenar al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!sortOpen) return undefined;
    const handlePointerDown = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setSortOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortOpen]);

  // Medir altura real del header fijo para evitar saltos en móvil y escritorio
  useEffect(() => {
    const el = headerWrapRef.current;
    if (!el) return undefined;

    const updateHeight = () => setHeaderHeight(el.offsetHeight || 104);
    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [settings.announcement_text, searchOpen, mobileMenuOpen]);

  // Animación hide/show en scroll y hover superior
  useEffect(() => {
    if (mobileMenuOpen || searchOpen) {
      setNavVisible(true);
      return undefined;
    }

    const handleScroll = () => {
      const currentY = window.scrollY || 0;
      const lastY = lastScrollYRef.current;

      if (currentY < 96) {
        setNavVisible(true);
      } else if (currentY < lastY - 6) {
        setNavVisible(true);
      } else if (currentY > lastY + 10 && currentY > 110) {
        setNavVisible(false);
      }

      lastScrollYRef.current = currentY;
    };

    const handleMouseMove = (e) => {
      if (e.clientY <= 72) {
        setNavVisible(true);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [mobileMenuOpen, searchOpen]);

  // Observar footer para ocultar botón flotante de WhatsApp y no tapar Panel Admin
  useEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.02, rootMargin: '0px 0px 24px 0px' }
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  // Bloquear scroll de fondo y cerrar con Escape cuando el menú lateral móvil está abierto
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  const scrollToSection = (sectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // ---- Conteo por categoría dinámico ----
  const filterCategories = useMemo(
    () => ['Todos', ...categories.map((c) => c.name)],
    [categories]
  );

  const categoryCounts = useMemo(() => {
    const counts = { Todos: products.length };
    for (const c of categories) {
      counts[c.name] = products.filter((p) => p.category === c.name).length;
    }
    return counts;
  }, [products, categories]);

  // ---- Productos filtrados y ordenados ----
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchCat = selectedCategory === 'Todos' || p.category === selectedCategory;
      const matchFav = !onlyFavorites || wishlist.includes(p.id);
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.short_desc || '').toLowerCase().includes(q);
      return matchCat && matchFav && matchSearch;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else {
      list = [...list].sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) || (a.sort_order || 0) - (b.sort_order || 0)
      );
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy, onlyFavorites, wishlist]);

  const favoriteProducts = useMemo(
    () => products.filter((p) => wishlist.includes(p.id)),
    [products, wishlist]
  );

  const toggleWishlist = (productId, e) => {
    if (e) e.stopPropagation();
    const exists = wishlist.includes(productId);
    setWishlist((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    showToast(exists ? 'Eliminado de tus favoritos' : 'Guardado en tus favoritos');
  };

  const handleCategoryShortcut = (category) => {
    setSelectedCategory(category);
    setOnlyFavorites(false);
    scrollToSection('coleccion');
  };

  const whatsappNumber = settings.whatsapp_number || '51942688885';
  const generalWhatsAppUrl = buildWhatsAppUrl(
    whatsappNumber,
    buildGeneralInquiryMessage(settings.whatsapp_greeting)
  );
  const favoritesWhatsAppUrl = buildWhatsAppUrl(
    whatsappNumber,
    buildFavoritesMessage(favoriteProducts)
  );

  const minPriceByCategory = useMemo(() => {
    const map = {};
    for (const c of categories) {
      const list = products.filter((p) => p.category === c.name);
      map[c.name] =
        list.length > 0 ? Math.min(...list.map((p) => Number(p.price) || 0)) : null;
    }
    return map;
  }, [products, categories]);

  return (
    <div className="aldami-root min-h-screen bg-white text-[#222222] selection:bg-[#C38E39]/20 selection:text-[#222222]">
      {/* ==================================================================== */}
      {/* BARRA SUPERIOR + NAVBAR FIJO ANIMADO (HIDE ON DOWN / SHOW ON UP)     */}
      {/* ==================================================================== */}
      <div
        ref={headerWrapRef}
        className={`fixed top-0 inset-x-0 z-40 transition-transform duration-300 ease-out will-change-transform ${
          navVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="bg-[#222222] text-white text-[11px] sm:text-xs tracking-wide py-1.5 sm:py-2 px-3 sm:px-4 text-center leading-snug">
          <span className="text-[#E5AE59] font-medium">Aldami Detalles</span>
          <span className="mx-1.5 sm:mx-2 text-white/30">•</span>
          <span>{settings.announcement_text}</span>
        </div>

        <header className="bg-white/95 backdrop-blur-md border-b border-[#ECE6DC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-3">
              {/* Botón menú móvil */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="md:hidden p-2 -ml-1 rounded-full text-[#222222] hover:bg-[#FAF8F4] transition-colors"
                aria-label="Abrir menú"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Logo SVG + Marca */}
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todos');
                  setOnlyFavorites(false);
                  setSearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-2.5 sm:gap-3 text-left group focus:outline-none"
              >
                <AldamiLogo
                  variant="light"
                  idSuffix="header"
                  className="w-10 h-10 sm:w-14 sm:h-14 shrink-0 transition-transform duration-300 group-hover:scale-105"
                />
                <div className="leading-none">
                  <span className="font-serif-display text-xl sm:text-[26px] font-semibold tracking-wide text-[#222222] block">
                    Aldami
                  </span>
                  <span className="text-[9px] sm:text-[10px] tracking-[0.32em] uppercase text-[#C38E39] font-medium block mt-0.5">
                    DETALLES
                  </span>
                </div>
              </button>

              {/* Navegación Desktop */}
              <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#222222]/80">
                <button
                  type="button"
                  onClick={() => scrollToSection('coleccion')}
                  className="hover:text-[#C38E39] transition-colors"
                >
                  Colección
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('categorias')}
                  className="hover:text-[#C38E39] transition-colors"
                >
                  Categorías
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('como-comprar')}
                  className="hover:text-[#C38E39] transition-colors"
                >
                  Cómo Comprar
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('nosotros')}
                  className="hover:text-[#C38E39] transition-colors"
                >
                  Boutique
                </button>
              </nav>

              {/* Acciones derechas: Buscador, Favoritos, WhatsApp directo */}
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen((v) => !v);
                    if (!searchOpen) scrollToSection('coleccion');
                  }}
                  className={`p-2 sm:p-2.5 rounded-full transition-colors ${
                    searchOpen
                      ? 'bg-[#FAF8F4] text-[#C38E39]'
                      : 'text-[#222222] hover:bg-[#FAF8F4] hover:text-[#C38E39]'
                  }`}
                  aria-label="Buscar regalos"
                >
                  <Search className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyFavorites((v) => !v);
                    scrollToSection('coleccion');
                  }}
                  className={`relative p-2 sm:p-2.5 rounded-full transition-colors ${
                    onlyFavorites
                      ? 'bg-[#C38E39]/10 text-[#C38E39]'
                      : 'text-[#222222] hover:bg-[#FAF8F4] hover:text-[#C38E39]'
                  }`}
                  aria-label="Ver favoritos"
                >
                  <Heart className={`w-5 h-5 ${onlyFavorites ? 'fill-[#C38E39]' : ''}`} />
                  {wishlist.length > 0 && (
                    <span className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-[#222222] text-white text-[10px] font-semibold flex items-center justify-center">
                      {wishlist.length}
                    </span>
                  )}
                </button>

                <a
                  href={generalWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-full bg-[#222222] text-white hover:bg-[#C38E39] transition-all shadow-sm text-xs font-medium"
                  aria-label="Contactar por WhatsApp"
                >
                  <MessageCircle className="w-4 h-4 text-[#E5AE59]" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Barra de búsqueda desplegable */}
            {searchOpen && (
              <div className="pb-3.5 pt-1 border-t border-[#ECE6DC]/70">
                <div className="relative max-w-xl mx-auto">
                  <Search className="w-4 h-4 text-[#C38E39] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Busca peluches, ositos, capibaras, llaveros..."
                    className="w-full pl-11 pr-10 py-2.5 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] text-sm text-[#222222] placeholder:text-[#6B655E] focus:outline-none focus:border-[#C38E39] focus:bg-white transition-all"
                    autoFocus
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B655E] hover:text-[#222222]"
                      aria-label="Limpiar búsqueda"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>
      </div>

      {/* ==================================================================== */}
      {/* NAVBAR LATERAL MÓVIL SUPERPUESTO (ANIMACIÓN APARECER / DESAPARECER)  */}
      {/* ==================================================================== */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${
          mobileMenuOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        aria-hidden={!mobileMenuOpen}
      >
        {/* Fondo semitransparente: clic en el espacio vacío cierra el menú */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className={`absolute inset-0 bg-[#222222]/45 backdrop-blur-[2px] transition-opacity duration-300 ease-out ${
            mobileMenuOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Panel lateral izquierdo con animación de surgimiento */}
        <aside
          className={`relative h-full w-[78%] max-w-[300px] bg-white border-r border-[#ECE6DC] shadow-2xl flex flex-col justify-between transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileMenuOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0'
          }`}
        >
          <div>
            <div className="px-5 py-4 border-b border-[#ECE6DC] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AldamiLogo variant="light" idSuffix="drawer" className="w-10 h-10 shrink-0" />
                <div className="leading-none">
                  <span className="font-serif-display text-xl font-semibold tracking-wide text-[#222222] block">
                    Aldami
                  </span>
                  <span className="text-[9px] tracking-[0.3em] uppercase text-[#C38E39] font-medium block mt-0.5">
                    DETALLES
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-full text-[#6B655E] hover:bg-[#FAF8F4] hover:text-[#222222] transition-colors"
                aria-label="Cerrar menú"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="p-4 space-y-2" aria-label="Navegación móvil">
              {[
                { id: 'coleccion', label: 'Colección' },
                { id: 'categorias', label: 'Categorías' },
                { id: 'como-comprar', label: 'Cómo Comprar' },
                { id: 'nosotros', label: 'Boutique' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#FAF8F4]/70 border border-transparent hover:border-[#ECE6DC] hover:bg-[#FAF8F4] text-left text-sm font-medium text-[#222222] hover:text-[#C38E39] transition-all"
                >
                  <span>{item.label}</span>
                  <ChevronRight className="w-4 h-4 text-[#C38E39]" />
                </button>
              ))}
            </nav>
          </div>

          <div className="p-5 border-t border-[#ECE6DC] bg-[#FAF8F4]/60">
            <p className="text-[11px] text-[#6B655E] leading-relaxed">
              Peluches y llaveros exclusivos con lazo dorado y tarjeta incluida.
            </p>
          </div>
        </aside>
      </div>

      {/* Espaciador exacto para el header fijo */}
      <div style={{ height: `${headerHeight}px` }} aria-hidden="true" />

      {/* ==================================================================== */}
      {/* HERO EDITORIAL BLANCO Y DORADO (ARMÓNICO EN CELULARES Y DESKTOP)     */}
      {/* ==================================================================== */}
      <section className="relative bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pt-10 sm:pb-14 lg:pt-14 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Texto editorial */}
            <div className="lg:col-span-5 space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FAF8F4] border border-[#ECE6DC]">
                <Sparkles className="w-3.5 h-3.5 text-[#C38E39] shrink-0" />
                <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.2em] font-medium text-[#B78532]">
                  Detalles que enamoran • Peluches & Llaveros
                </span>
              </div>

              <h1 className="font-serif-display text-[36px] sm:text-5xl lg:text-[54px] font-medium leading-[1.08] text-[#222222]">
                Detalles suaves para regalar con{' '}
                <span className="italic gold-gradient-text font-normal">estilo</span>.
              </h1>

              {/* Imagen Hero visible solo en celulares/tablets justo debajo del título */}
              <div className="lg:hidden relative rounded-3xl overflow-hidden border border-[#ECE6DC] shadow-[0_18px_45px_-20px_rgba(34,34,34,0.16)] bg-[#FAF8F4]">
                <img
                  src={settings.hero_image_url || HERO_IMAGE}
                  alt="Peluches suaves, conejito marfil y llaveros mini osito de Aldami Detalles"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith(HERO_IMAGE)) {
                      e.currentTarget.src = HERO_IMAGE;
                    }
                  }}
                  className="w-full h-auto object-cover aspect-[16/10] sm:aspect-[16/9]"
                />
              </div>

              <p className="text-[#6B655E] text-sm sm:text-base leading-relaxed max-w-lg">
                En <strong>Aldami Detalles</strong> elegimos peluches ultrasuaves y llaveros mini
                peluche listos para sorprender: con lazo satinado, tarjeta dedicatoria a tu gusto y
                atención directa por WhatsApp.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('coleccion')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#222222] text-white text-sm font-medium hover:bg-[#C38E39] transition-colors shadow-sm"
                >
                  Explorar Colección
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={generalWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-[#C38E39]/50 text-[#222222] text-sm font-medium hover:bg-[#FAF8F4] hover:border-[#C38E39] transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#C38E39]" />
                  Consultar por WhatsApp
                </a>
              </div>

              {/* Puntos clave de boutique */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-5 border-t border-[#ECE6DC] max-w-md">
                <div>
                  <p className="font-serif-display text-xl sm:text-2xl font-semibold text-[#222222]">
                    S/
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#6B655E]">Precios en soles</p>
                </div>
                <div>
                  <p className="font-serif-display text-xl sm:text-2xl font-semibold text-[#222222]">
                    Directo
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#6B655E]">Compra por WhatsApp</p>
                </div>
                <div>
                  <p className="font-serif-display text-xl sm:text-2xl font-semibold text-[#222222]">
                    100%
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#6B655E]">Empaque de regalo</p>
                </div>
              </div>
            </div>

            {/* Imagen Hero WebP + Sello circular con logo SVG (solo escritorio lg+) */}
            <div className="hidden lg:block lg:col-span-7 relative">
              <div className="relative rounded-3xl overflow-hidden border border-[#ECE6DC] shadow-[0_24px_60px_-24px_rgba(34,34,34,0.16)] bg-[#FAF8F4]">
                <img
                  src={settings.hero_image_url || HERO_IMAGE}
                  alt="Peluches suaves, conejito marfil y llaveros mini osito de Aldami Detalles"
                  onError={(e) => {
                    if (!e.currentTarget.src.endsWith(HERO_IMAGE)) {
                      e.currentTarget.src = HERO_IMAGE;
                    }
                  }}
                  className="w-full h-auto object-cover aspect-[16/10] sm:aspect-[16/9]"
                />
              </div>

              {/* Sello flotante con el logo original oscuro */}
              <div className="hidden sm:flex items-center gap-3 bg-white/95 backdrop-blur-md border border-[#ECE6DC] rounded-2xl p-3 pr-5 shadow-lg absolute -bottom-5 left-4 lg:-left-5">
                <div className="w-14 h-14 rounded-full bg-[#222222] p-0.5 flex items-center justify-center shrink-0">
                  <AldamiLogo variant="dark" idSuffix="heroSeal" className="w-full h-full" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-[#C38E39] font-semibold">
                    Sello Aldami
                  </p>
                  <p className="text-xs text-[#6B655E] mt-0.5">
                    Listo para entregar con lazo y tarjeta
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* BANDA DE BENEFICIOS                                                  */}
      {/* ==================================================================== */}
      <section className="border-y border-[#ECE6DC] bg-[#FAF8F4]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {[
              {
                icon: Gift,
                title: 'Presentación de Boutique',
                desc: 'Bolsita protectora, papel seda y lazo satinado incluido.',
              },
              {
                icon: PenTool,
                title: 'Tarjeta Personalizable',
                desc: 'Diseña tu dedicatoria antes de confirmar tu compra.',
              },
              {
                icon: Truck,
                title: 'Entrega Coordinada',
                desc: 'Envíos rápidos en el horario que mejor se adapte a tu sorpresa.',
              },
              {
                icon: ShieldCheck,
                title: 'Atención Personalizada',
                desc: 'Coordina directo por WhatsApp y paga con Yape, Plin o transferencia.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-white border border-[#ECE6DC] flex items-center justify-center shrink-0 text-[#C38E39]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#222222]">{item.title}</h3>
                    <p className="text-xs text-[#6B655E] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* CATÁLOGO DE PRODUCTOS (#coleccion)                                   */}
      {/* ==================================================================== */}
      <section id="coleccion" className="py-12 sm:py-16 lg:py-20 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Encabezado de sección */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 sm:gap-6 mb-7 sm:mb-10">
            <div>
              <span className="text-xs uppercase tracking-[0.26em] text-[#C38E39] font-semibold">
                Nuestra Selección
              </span>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222] mt-1.5">
                Colección de peluches y llaveros
              </h2>
            </div>

            {/* Selector de orden personalizado y redondeado */}
            <div ref={sortRef} className="relative self-start md:self-auto">
              <button
                type="button"
                onClick={() => setSortOpen((v) => !v)}
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full border text-xs transition-all shadow-sm ${
                  sortOpen
                    ? 'border-[#C38E39] bg-white ring-2 ring-[#C38E39]/15'
                    : 'border-[#ECE6DC] bg-[#FAF8F4]/80 hover:border-[#C38E39]/70 hover:bg-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#C38E39] shrink-0" />
                <span className="text-[#6B655E]">Ordenar:</span>
                <span className="font-semibold text-[#222222]">
                  {SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || 'Destacados'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#C38E39] transition-transform duration-200 ${
                    sortOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {sortOpen && (
                <div
                  role="listbox"
                  aria-label="Ordenar productos"
                  className="absolute left-0 md:left-auto md:right-0 mt-2 w-60 rounded-2xl bg-white border border-[#ECE6DC] shadow-[0_18px_40px_-15px_rgba(34,34,34,0.2)] p-1.5 z-30"
                >
                  {SORT_OPTIONS.map((opt) => {
                    const selected = sortBy === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setSortBy(opt.value);
                          setSortOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs transition-colors text-left ${
                          selected
                            ? 'bg-[#FAF8F4] text-[#222222] font-semibold'
                            : 'text-[#6B655E] hover:bg-[#FAF8F4]/70 hover:text-[#222222]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#C38E39] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Pastillas de categorías dinámicas + Favoritos */}
          <div className="flex flex-wrap items-center gap-2 mb-7">
            {filterCategories.map((cat) => {
              const active = selectedCategory === cat && !onlyFavorites;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat);
                    setOnlyFavorites(false);
                  }}
                  className={`px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all inline-flex items-center gap-1.5 sm:gap-2 ${
                    active
                      ? 'bg-[#222222] text-white shadow-sm'
                      : 'bg-white text-[#6B655E] border border-[#ECE6DC] hover:border-[#C38E39] hover:text-[#222222]'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white/15 text-white' : 'bg-[#FAF8F4] text-[#6B655E]'
                    }`}
                  >
                    {categoryCounts[cat] ?? 0}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`sm:ml-auto inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                onlyFavorites
                  ? 'bg-[#C38E39] text-white'
                  : 'bg-[#FAF8F4] text-[#222222] border border-[#ECE6DC] hover:border-[#C38E39]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-white' : 'text-[#C38E39]'}`} />
              Favoritos ({wishlist.length})
            </button>
          </div>

          {/* Banner contextual cuando está filtrando favoritos */}
          {onlyFavorites && favoriteProducts.length > 0 && (
            <div className="mb-8 p-4 sm:p-5 rounded-2xl bg-[#FAF8F4] border border-[#ECE6DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Tienes {favoriteProducts.length} detalle(s) guardado(s) en tus favoritos
                </p>
                <p className="text-xs text-[#6B655E] mt-0.5">
                  Envía tu lista por WhatsApp para consultar disponibilidad y combos especiales.
                </p>
              </div>
              <a
                href={favoritesWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-[#E5AE59]" />
                Consultar mis favoritos por WhatsApp
              </a>
            </div>
          )}

          {/* Grilla de productos */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="rounded-3xl border border-[#ECE6DC] bg-[#FAF8F4]/50 h-[420px] animate-pulse"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16 px-6 rounded-3xl border border-dashed border-[#ECE6DC] bg-[#FAF8F4]/50">
              <Gift className="w-10 h-10 text-[#C38E39] mx-auto mb-3 opacity-80" />
              <h3 className="font-serif-display text-2xl text-[#222222]">
                No encontramos detalles con ese filtro
              </h3>
              <p className="text-sm text-[#6B655E] mt-1">
                Prueba con otra categoría o limpia tu búsqueda para ver toda la colección.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todos');
                  setOnlyFavorites(false);
                  setSearchQuery('');
                }}
                className="mt-5 px-6 py-2.5 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors"
              >
                Ver toda la colección
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
              {filteredProducts.map((product) => {
                const isFav = wishlist.includes(product.id);
                const stockCount = Math.max(0, Math.floor(Number(product.stock ?? 0)));
                const isOutOfStock = stockCount <= 0;

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col bg-white rounded-3xl border border-[#ECE6DC] overflow-hidden hover:border-[#C38E39]/60 hover:shadow-[0_18px_40px_-20px_rgba(195,142,57,0.28)] transition-all duration-300"
                  >
                    {/* Imagen WebP */}
                    <div
                      onClick={() => setActiveProduct(product)}
                      className="relative aspect-square bg-[#FAF8F4] overflow-hidden cursor-pointer"
                    >
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className={`product-card-img w-full h-full object-cover ${
                          isOutOfStock ? 'opacity-75 grayscale-[15%]' : ''
                        }`}
                      />

                      {(isOutOfStock || product.badge) && (
                        <span
                          className={`absolute top-3.5 left-3.5 px-3 py-1 rounded-full backdrop-blur-sm text-[11px] font-semibold tracking-wide ${
                            isOutOfStock
                              ? 'bg-[#222222]/90 text-white'
                              : product.is_special_price
                                ? 'gold-gradient-bg text-white shadow-sm'
                                : 'bg-white/95 border border-[#ECE6DC] text-[#222222]'
                          }`}
                        >
                          {isOutOfStock ? 'Agotado' : product.badge}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => toggleWishlist(product.id, e)}
                        className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 backdrop-blur-sm border border-[#ECE6DC] flex items-center justify-center text-[#222222] hover:border-[#C38E39] transition-colors"
                        aria-label={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                      >
                        <Heart
                          className={`w-4 h-4 transition-colors ${
                            isFav ? 'fill-[#C38E39] text-[#C38E39]' : 'text-[#222222]'
                          }`}
                        />
                      </button>

                      {/* Botón Ver Detalle al hover en desktop / sutil en móvil */}
                      <div className="hidden sm:block absolute inset-x-4 bottom-3.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                        <span className="flex items-center justify-center gap-1.5 w-full py-2 rounded-full bg-white/95 backdrop-blur-md text-center text-xs font-medium text-[#222222] border border-[#ECE6DC] shadow-sm">
                          <Eye className="w-3.5 h-3.5 text-[#C38E39]" />
                          {isOutOfStock ? 'Ver ficha & consultar' : 'Ver detalle & tarjeta'}
                        </span>
                      </div>
                    </div>

                    {/* Información del producto */}
                    <div className="p-4 sm:p-5 flex flex-col flex-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="uppercase tracking-[0.18em] text-[#C38E39] font-semibold">
                          {product.category}
                        </span>
                        <span className="text-[11px] text-[#6B655E]">
                          {isOutOfStock
                            ? 'Sin stock'
                            : stockCount <= 5
                              ? `Quedan ${stockCount}`
                              : product.delivery || 'Entrega hoy mismo'}
                        </span>
                      </div>

                      <h3
                        onClick={() => setActiveProduct(product)}
                        className="font-serif-display text-2xl font-medium text-[#222222] mt-1.5 cursor-pointer hover:text-[#C38E39] transition-colors leading-snug"
                      >
                        {product.name}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#6B655E] mt-2 leading-relaxed line-clamp-2 flex-1">
                        {product.short_desc}
                      </p>

                      {/* Precio en Soles y botón Comprar (abre Detalles -> Tarjeta -> WhatsApp) */}
                      <div className="mt-4 sm:mt-5 pt-4 border-t border-[#ECE6DC] flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-semibold text-[#222222]">
                              {formatPrice(product.price)}
                            </span>
                            {product.original_price && (
                              <span className="text-xs text-[#6B655E] line-through">
                                {formatPrice(product.original_price)}
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[11px] flex items-center gap-1 mt-0.5 ${
                              isOutOfStock ? 'text-red-700 font-medium' : 'text-[#B78532]'
                            }`}
                          >
                            <Clock className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[165px] sm:max-w-none">
                              {isOutOfStock
                                ? 'Agotado temporalmente'
                                : stockCount <= 3
                                  ? stockCount === 1
                                    ? '¡Última unidad disponible!'
                                    : `Últimas ${stockCount} unidades`
                                  : product.stock_note || `${stockCount} disponibles`}
                            </span>
                          </span>
                        </div>

                        {isOutOfStock ? (
                          <button
                            type="button"
                            onClick={() => setActiveProduct(product)}
                            className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-stone-200 text-stone-700 text-xs font-medium hover:bg-stone-300 transition-colors shrink-0"
                          >
                            Agotado
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveProduct(product)}
                            className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors shrink-0 shadow-sm"
                          >
                            <Gift className="w-3.5 h-3.5 text-[#E5AE59]" />
                            Comprar
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ==================================================================== */}
      {/* CATEGORÍAS PRINCIPALES DINÁMICAS (#categorias)                       */}
      {/* ==================================================================== */}
      {categories.length > 0 && (
        <section
          id="categorias"
          className="py-12 sm:py-16 bg-[#FAF8F4] border-y border-[#ECE6DC] scroll-mt-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
              <span className="text-xs uppercase tracking-[0.26em] text-[#C38E39] font-semibold">
                Nuestras Líneas
              </span>
              <h2 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222] mt-1.5">
                {categories.length === 2
                  ? 'Dos categorías pensadas para regalar'
                  : 'Categorías pensadas para regalar'}
              </h2>
            </div>

            <div
              className={`grid gap-5 sm:gap-6 ${
                categories.length === 1
                  ? 'max-w-2xl mx-auto grid-cols-1'
                  : categories.length === 3 || categories.length >= 5
                    ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {categories.map((cat) => {
                const count = categoryCounts[cat.name] ?? 0;
                const minPrice = minPriceByCategory[cat.name];
                return (
                  <button
                    key={cat.id || cat.name}
                    type="button"
                    onClick={() => handleCategoryShortcut(cat.name)}
                    className="group text-left bg-white rounded-3xl border border-[#ECE6DC] overflow-hidden hover:border-[#C38E39] hover:shadow-lg transition-all grid grid-cols-1 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5 bg-[#FAF8F4] overflow-hidden">
                      <img
                        src={cat.image_url || '/images/oso-clasico-crema.webp'}
                        alt={`Colección de ${cat.name} Aldami`}
                        className="w-full h-52 sm:h-full object-cover product-card-img"
                      />
                    </div>
                    <div className="sm:col-span-7 p-5 sm:p-7 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-block px-2.5 py-1 rounded-full bg-[#FAF8F4] text-[10px] uppercase tracking-widest font-semibold text-[#C38E39]">
                            {count} {count === 1 ? 'modelo' : 'modelos'}
                          </span>
                          {minPrice !== null && minPrice !== undefined && (
                            <span className="text-xs font-medium text-[#6B655E]">
                              Desde {formatPrice(minPrice)}
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif-display text-3xl font-medium text-[#222222] mt-3 group-hover:text-[#C38E39] transition-colors">
                          {cat.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#6B655E] mt-2 leading-relaxed">
                          {cat.description || `Descubre nuestra selección de ${cat.name.toLowerCase()}.`}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#222222] mt-5 group-hover:text-[#C38E39]">
                        Explorar {cat.name.toLowerCase()}
                        <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* CÓMO COMPRAR — FLUJO DETALLES -> TARJETA -> WHATSAPP (#como-comprar) */}
      {/* ==================================================================== */}
      <section
        id="como-comprar"
        className="py-12 sm:py-16 bg-white border-b border-[#ECE6DC] scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
            <span className="text-xs uppercase tracking-[0.26em] text-[#C38E39] font-semibold">
              Compra Directa y Personalizada
            </span>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222] mt-1.5">
              Pedir tu detalle toma menos de un minuto
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            {[
              {
                step: '01',
                title: 'Elige y revisa sus detalles',
                desc: 'Presiona “Comprar” en el peluche o llavero que te guste para ver qué incluye, elegir el tono de lazo y la cantidad.',
              },
              {
                step: '02',
                title: 'Personaliza tu tarjeta u omítela',
                desc: 'Diseña tu tarjeta de dedicatoria en vivo con nuestro sello dorado o presiona “Omitir y comprar” si prefieres ir directo.',
              },
              {
                step: '03',
                title: 'Confirma por WhatsApp',
                desc: 'Se abrirá WhatsApp con tu pedido completo en soles para coordinar entrega y pago por Yape, Plin o transferencia.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-6 rounded-2xl bg-[#FAF8F4]/70 border border-[#ECE6DC] flex flex-col justify-between"
              >
                <div>
                  <span className="font-serif-display text-3xl font-semibold text-[#C38E39]">
                    {item.step}
                  </span>
                  <h3 className="font-serif-display text-2xl font-medium text-[#222222] mt-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6B655E] mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* FOOTER ELEGANTE EN CHARCOAL (#222222) CON LOGO SVG ORIGINAL          */}
      {/* ==================================================================== */}
      <footer
        id="nosotros"
        ref={footerRef}
        className="bg-[#222222] text-white pt-14 sm:pt-16 pb-10 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-white/10">
            {/* Marca y logo original */}
            <div className="md:col-span-4 space-y-4">
              <div className="flex items-center gap-3.5">
                <AldamiLogo variant="dark" idSuffix="footer" className="w-16 h-16 shrink-0" />
                <div>
                  <span className="font-serif-display text-2xl font-medium tracking-wide text-white block">
                    Aldami
                  </span>
                  <span className="text-[10px] tracking-[0.34em] uppercase text-[#E5AE59] block">
                    DETALLES
                  </span>
                </div>
              </div>
              <p className="text-sm text-white/65 leading-relaxed max-w-xs">
                Empresa especializada en detalles con peluches ultrasuaves y llaveros mini peluche,
                empaque de boutique y atención cercana por WhatsApp.
              </p>
            </div>

            {/* Enlaces rápidos */}
            <div className="md:col-span-2 space-y-3">
              <h4 className="text-xs uppercase tracking-[0.22em] text-[#E5AE59] font-semibold">
                Catálogo
              </h4>
              <ul className="space-y-2 text-sm text-white/70">
                {filterCategories.map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => handleCategoryShortcut(cat)}
                      className="hover:text-[#E5AE59] transition-colors"
                    >
                      {cat === 'Todos' ? 'Toda la colección' : cat}
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection('como-comprar')}
                    className="hover:text-[#E5AE59] transition-colors"
                  >
                    Cómo comprar
                  </button>
                </li>
              </ul>
            </div>

            {/* Contacto */}
            <div className="md:col-span-3 space-y-3">
              <h4 className="text-xs uppercase tracking-[0.22em] text-[#E5AE59] font-semibold">
                Atención
              </h4>
              <ul className="space-y-2.5 text-sm text-white/70">
                <li className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C38E39] shrink-0" />
                  <span>{settings.location_text}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#C38E39] shrink-0" />
                  <span>{settings.schedule_text}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#C38E39] shrink-0" />
                  <span>Pedidos personales y corporativos</span>
                </li>
              </ul>
            </div>

            {/* Asesoría WhatsApp */}
            <div className="md:col-span-3 space-y-3">
              <h4 className="text-xs uppercase tracking-[0.22em] text-[#E5AE59] font-semibold">
                Pedidos por WhatsApp
              </h4>
              <p className="text-xs text-white/65 leading-relaxed">
                ¿Buscas armar un detalle personalizado o consultar stock? Escríbenos directo y te
                asesoramos al instante.
              </p>
              <a
                href={generalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full gold-gradient-bg text-white text-xs font-medium hover:opacity-95 transition-opacity"
              >
                <MessageCircle className="w-4 h-4" />
                Chatear por WhatsApp
              </a>
            </div>
          </div>

          <div className="py-5 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/70">
              <Link to="/terminos" className="hover:text-[#E5AE59] transition-colors">
                Términos y Condiciones
              </Link>
              <Link to="/privacidad" className="hover:text-[#E5AE59] transition-colors">
                Política de Privacidad
              </Link>
              <Link to="/envios-devoluciones" className="hover:text-[#E5AE59] transition-colors">
                Envíos y Devoluciones
              </Link>
            </div>

            <Link
              to="/libro-reclamaciones"
              className="inline-flex items-center gap-2.5 self-start md:self-auto px-4 py-2 rounded-xl border border-[#C38E39]/50 bg-white/5 hover:bg-white/10 transition-colors text-xs text-white"
            >
              <BookOpen className="w-4 h-4 text-[#E5AE59] shrink-0" />
              <span>
                <strong className="block leading-tight text-[#E5AE59]">Libro de Reclamaciones</strong>
                <span className="text-[10px] text-white/65">Conforme a INDECOPI</span>
              </span>
            </Link>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/45">
            <div className="text-center sm:text-left">
              <p>© {new Date().getFullYear()} Aldami Detalles. Todos los derechos reservados.</p>
              {settings.ruc && !String(settings.ruc).includes('POR COMPLETAR') && (
                <p className="text-[11px] text-white/40 mt-0.5">
                  {settings.legal_name} · RUC {settings.ruc}
                </p>
              )}
            </div>
            <div className="flex items-center gap-4">
              <span>Precios expresados en Soles (S/)</span>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-white/65 hover:text-[#E5AE59] transition-colors py-1"
              >
                <Lock className="w-3 h-3" />
                Panel Admin
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        whatsappNumber={whatsappNumber}
        onClose={() => setActiveProduct(null)}
      />

      <WhatsAppFloat
        whatsappNumber={whatsappNumber}
        greeting={settings.whatsapp_greeting}
        hidden={isFooterVisible}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium shadow-xl border border-[#C38E39]/40 flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#E5AE59] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
