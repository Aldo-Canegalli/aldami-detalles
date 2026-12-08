import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  X,
  Check,
  Minus,
  Plus,
  MessageCircle,
  Info,
  PenTool,
  ArrowLeft,
  Sparkles,
  PackageCheck,
  AlertCircle,
  Download,
  Copy,
  Share2,
  Loader2,
} from 'lucide-react';
import AldamiLogo from './AldamiLogo';
import { RIBBON_OPTIONS } from '../data/defaultData';
import { formatPrice } from '../lib/format';
import {
  canNativeShareCardFile,
  copyCardImageToClipboard,
  renderCustomCardImage,
} from '../lib/cardImage';
import {
  buildBuyProductMessage,
  buildInfoProductMessage,
  buildRestockInquiryMessage,
  buildWhatsAppUrl,
} from '../lib/whatsapp';
import { uploadCustomCardImage } from '../services/dataService';

export default function ProductModal({ product, whatsappNumber, onClose }) {
  const [step, setStep] = useState('details'); // 'details' | 'card' | 'ready'
  const [ribbon, setRibbon] = useState(RIBBON_OPTIONS[0].name);
  const [qty, setQty] = useState(1);

  // Estado del diseñador de tarjeta personalizada (Paso 2)
  const [cardTheme, setCardTheme] = useState('light'); // 'light' | 'dark'
  const [cardTo, setCardTo] = useState('');
  const [cardFrom, setCardFrom] = useState('');
  const [cardMessage, setCardMessage] = useState(
    'Gracias por iluminar cada momento. Que este detalle te recuerde lo especial que eres.'
  );
  const [exportingCard, setExportingCard] = useState(false);
  const [exportedCard, setExportedCard] = useState(null);
  const [clipboardSuccess, setClipboardSuccess] = useState(false);

  // Estado para gestos táctiles en celulares (deslizar hacia abajo o derecha)
  const [dragY, setDragY] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const sessionTokenRef = useRef(null);
  const detailsScrollRef = useRef(null);
  const cardScrollRef = useRef(null);
  const readyScrollRef = useRef(null);
  const touchStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    startedAtTop: false,
    axisLock: null, // 'x' | 'y' | 'scroll' | null
  });

  const maxStock = product ? Math.max(0, Math.floor(Number(product.stock ?? 0))) : 0;
  const isOutOfStock = maxStock <= 0;

  // Reiniciar estado cuando cambia el producto abierto
  useEffect(() => {
    if (product) {
      setStep('details');
      setRibbon(RIBBON_OPTIONS[0].name);
      setQty(1);
      setCardTheme('light');
      setCardTo('');
      setCardFrom('');
      setCardMessage(
        'Gracias por iluminar cada momento. Que este detalle te recuerde lo especial que eres.'
      );
      setExportingCard(false);
      setExportedCard(null);
      setClipboardSuccess(false);
      setDragX(0);
      setDragY(0);
      setIsDragging(false);
    }
  }, [product]);

  // Liberar objectURL generado al reemplazar o cerrar la tarjeta
  useEffect(() => {
    const url = exportedCard?.previewUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [exportedCard?.previewUrl]);

  // Asegurar que la cantidad nunca exceda el stock actual
  useEffect(() => {
    if (maxStock > 0 && qty > maxStock) {
      setQty(maxStock);
    }
  }, [maxStock, qty]);

  const handleClose = useCallback(() => {
    setDragX(0);
    setDragY(0);
    setIsDragging(false);
    setExportingCard(false);
    setExportedCard(null);
    setClipboardSuccess(false);

    const token = sessionTokenRef.current;
    if (token && window.history.state?.aldamiToken === token) {
      const modalState = window.history.state.aldamiModal;
      const steps = modalState === 'ready' ? -3 : modalState === 'card' ? -2 : -1;
      sessionTokenRef.current = null;
      window.history.go(steps);
    } else {
      sessionTokenRef.current = null;
    }

    onClose();
  }, [onClose]);

  const goToCardStep = useCallback(() => {
    if (isOutOfStock) return;
    if (sessionTokenRef.current) {
      window.history.pushState(
        { aldamiModal: 'card', aldamiToken: sessionTokenRef.current },
        ''
      );
    }
    setStep('card');
  }, [isOutOfStock]);

  const goBackToDetails = useCallback(() => {
    if (
      sessionTokenRef.current &&
      window.history.state?.aldamiToken === sessionTokenRef.current &&
      window.history.state?.aldamiModal === 'card'
    ) {
      window.history.back();
    } else {
      setStep('details');
    }
  }, []);

  const goBackToCard = useCallback(() => {
    if (
      sessionTokenRef.current &&
      window.history.state?.aldamiToken === sessionTokenRef.current &&
      window.history.state?.aldamiModal === 'ready'
    ) {
      window.history.back();
    } else {
      setStep('card');
    }
  }, []);

  // Integración con gesto Atrás del sistema en Android / iOS (History API)
  useEffect(() => {
    if (!product) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const token = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    sessionTokenRef.current = token;

    if (window.history.state?.aldamiToken !== token) {
      window.history.pushState({ aldamiModal: 'details', aldamiToken: token }, '');
    }

    const handlePopState = () => {
      if (!sessionTokenRef.current) return;
      const st = window.history.state;
      if (st?.aldamiToken === sessionTokenRef.current && st?.aldamiModal === 'ready') {
        setStep('ready');
        setDragX(0);
        setDragY(0);
      } else if (st?.aldamiToken === sessionTokenRef.current && st?.aldamiModal === 'card') {
        setStep('card');
        setDragX(0);
        setDragY(0);
      } else if (st?.aldamiToken === sessionTokenRef.current && st?.aldamiModal === 'details') {
        setStep('details');
        setDragX(0);
        setDragY(0);
      } else if (st?.aldamiToken !== sessionTokenRef.current) {
        sessionTokenRef.current = null;
        setExportedCard(null);
        setClipboardSuccess(false);
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose, handleClose]);

  // Gestos táctiles dentro del modal (deslizar hacia abajo para cerrar, o derecha para volver/cerrar)
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    const tag = e.target?.tagName;
    if (tag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;

    const activeScrollEl =
      step === 'details'
        ? detailsScrollRef.current
        : step === 'card'
          ? cardScrollRef.current
          : readyScrollRef.current;
    const scrollTop = activeScrollEl ? activeScrollEl.scrollTop : 0;

    touchStateRef.current = {
      active: true,
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startTime: Date.now(),
      startedAtTop: scrollTop <= 2,
      axisLock: null,
    };
  };

  const handleTouchMove = (e) => {
    const t = touchStateRef.current;
    if (!t.active || e.touches.length !== 1) return;

    const dx = e.touches[0].clientX - t.startX;
    const dy = e.touches[0].clientY - t.startY;

    if (!t.axisLock) {
      if (Math.hypot(dx, dy) < 10) return;

      if (Math.abs(dx) > Math.abs(dy) * 1.25 && dx > 0) {
        t.axisLock = 'x';
        setIsDragging(true);
      } else if (dy > 0 && t.startedAtTop && Math.abs(dy) >= Math.abs(dx)) {
        t.axisLock = 'y';
        setIsDragging(true);
      } else {
        t.axisLock = 'scroll';
        return;
      }
    }

    if (t.axisLock === 'y') {
      if (dy > 0) {
        setDragY(dy * 0.9);
      }
    } else if (t.axisLock === 'x') {
      if (dx > 0) {
        setDragX(dx * 0.65);
      }
    }
  };

  const handleTouchEnd = () => {
    const t = touchStateRef.current;
    if (!t.active) return;

    const elapsed = Date.now() - t.startTime;
    const lock = t.axisLock;
    t.active = false;
    t.axisLock = null;
    setIsDragging(false);

    if (lock === 'y') {
      if (dragY > 85 || (dragY > 40 && elapsed < 250)) {
        handleClose();
        return;
      }
      setDragY(0);
      return;
    }

    if (lock === 'x') {
      if (dragX > 75 || (dragX > 36 && elapsed < 240)) {
        setDragX(0);
        if (step === 'ready') {
          goBackToCard();
        } else if (step === 'card') {
          goBackToDetails();
        } else {
          handleClose();
        }
        return;
      }
      setDragX(0);
    }
  };

  const shareableCardFile = useMemo(() => {
    if (!exportedCard?.webpBlob) return null;
    try {
      return new File([exportedCard.webpBlob], exportedCard.fileName, {
        type: exportedCard.webpBlob.type || 'image/webp',
      });
    } catch {
      return null;
    }
  }, [exportedCard]);

  if (!product) return null;

  const safeQty = isOutOfStock ? 1 : Math.min(Math.max(1, qty), maxStock);
  const totalFormatted = formatPrice((Number(product.price) || 0) * safeQty);
  const infoUrl = buildWhatsAppUrl(
    whatsappNumber,
    isOutOfStock ? buildRestockInquiryMessage(product) : buildInfoProductMessage(product)
  );

  const readyWhatsAppMessage = buildBuyProductMessage(product, {
    quantity: safeQty,
    ribbon,
    card: {
      theme: cardTheme,
      to: cardTo,
      from: cardFrom,
      message: cardMessage,
      imageUrl: exportedCard?.publicUrl || '',
    },
  });
  const readyWhatsAppUrl = buildWhatsAppUrl(whatsappNumber, readyWhatsAppMessage);

  const buyWithoutCardUrl = buildWhatsAppUrl(
    whatsappNumber,
    buildBuyProductMessage(product, {
      quantity: safeQty,
      ribbon,
      card: null,
    })
  );

  const supportsNativeShare = canNativeShareCardFile(shareableCardFile);
  const supportsClipboardCopy =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard?.write) &&
    typeof window !== 'undefined' &&
    typeof window.ClipboardItem !== 'undefined';

  const handleConfirmCard = async () => {
    if (exportingCard || isOutOfStock) return;
    setExportingCard(true);
    try {
      const rendered = await renderCustomCardImage({
        theme: cardTheme,
        to: cardTo,
        from: cardFrom,
        message: cardMessage,
      });

      let publicUrl = '';
      try {
        const uploaded = await uploadCustomCardImage(rendered.webpBlob, rendered.fileName);
        publicUrl = uploaded?.url || '';
      } catch {
        // No bloquear el pedido si falla la subida al storage
      }

      const copied = await copyCardImageToClipboard(rendered.pngBlob);
      setClipboardSuccess(copied);
      setExportedCard({
        previewUrl: rendered.previewUrl,
        webpBlob: rendered.webpBlob,
        pngBlob: rendered.pngBlob,
        fileName: rendered.fileName,
        publicUrl,
        copiedToClipboard: copied,
      });

      if (sessionTokenRef.current) {
        window.history.pushState(
          { aldamiModal: 'ready', aldamiToken: sessionTokenRef.current },
          ''
        );
      }
      setStep('ready');
    } finally {
      setExportingCard(false);
    }
  };

  const handleNativeShareCard = async () => {
    if (!shareableCardFile) return;
    try {
      await navigator.share({
        files: [shareableCardFile],
        title: 'Tarjeta Aldami Detalles',
        text: readyWhatsAppMessage,
      });
    } catch {
      // Cancelado por el usuario o no compatible
    }
  };

  const handleCopyCardClick = async () => {
    if (!exportedCard?.pngBlob) return;
    const ok = await copyCardImageToClipboard(exportedCard.pngBlob);
    setClipboardSuccess(ok);
  };

  const dragProgress = Math.min(1, Math.max(dragY, dragX) / 220);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#222222]/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 transition-opacity"
      style={{ opacity: 1 - dragProgress * 0.45 }}
      onClick={handleClose}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: `translate3d(${dragX}px, ${dragY}px, 0)`,
          transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`bg-white w-full rounded-t-3xl sm:rounded-3xl max-h-[92dvh] flex flex-col border border-[#ECE6DC] shadow-2xl overflow-hidden ${
          step === 'card' || step === 'ready' ? 'max-w-4xl' : 'max-w-3xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador táctil superior para celulares */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1.5 bg-white shrink-0">
          <span className="w-10 h-1 rounded-full bg-[#D8CFC2]" />
        </div>

        {/* ================================================================ */}
        {/* PASO 1: DETALLES LIMPIOS DEL PRODUCTO                            */}
        {/* ================================================================ */}
        {step === 'details' && (
          <div className="flex flex-col md:grid md:grid-cols-2 max-h-[90dvh] sm:max-h-[92dvh] overflow-hidden">
            {/* Foto WebP del producto */}
            <div className="bg-[#FAF8F4] relative shrink-0 h-56 sm:h-72 md:h-auto">
              <img
                src={product.image_url}
                alt={product.name}
                className={`w-full h-full object-cover md:aspect-square ${
                  isOutOfStock ? 'opacity-75 grayscale-[15%]' : ''
                }`}
              />
              {(isOutOfStock || product.badge) && (
                <span
                  className={`absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wide ${
                    isOutOfStock
                      ? 'bg-[#222222] text-white'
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
                onClick={handleClose}
                className="md:hidden absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/95 flex items-center justify-center text-[#222222] shadow-sm border border-[#ECE6DC]"
                aria-label="Cerrar detalle"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Columna derecha con scroll interno + barra inferior fija */}
            <div className="flex flex-col min-h-0 flex-1">
              <div
                ref={detailsScrollRef}
                className="p-5 sm:p-6 overflow-y-auto aldami-scroll flex-1 overscroll-contain"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-[0.22em] text-[#C38E39] font-semibold">
                    {product.category}
                  </span>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="hidden md:flex p-1.5 rounded-full text-[#6B655E] hover:bg-[#FAF8F4] hover:text-[#222222]"
                    aria-label="Cerrar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-serif-display text-2xl sm:text-3xl font-medium text-[#222222] mt-1 leading-tight">
                  {product.name}
                </h3>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-2xl font-semibold text-[#222222]">
                      {formatPrice(product.price)}
                    </span>
                    {product.original_price && (
                      <span className="text-sm text-[#6B655E] line-through">
                        {formatPrice(product.original_price)}
                      </span>
                    )}
                  </div>

                  {isOutOfStock ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-[11px] font-semibold">
                      <AlertCircle className="w-3 h-3" />
                      Agotado temporalmente
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium ${
                        maxStock <= 3
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-[#FAF8F4] border-[#ECE6DC] text-[#222222]'
                      }`}
                    >
                      <PackageCheck className="w-3 h-3 text-[#C38E39]" />
                      {maxStock === 1 ? '¡Última unidad!' : `${maxStock} disponibles`}
                    </span>
                  )}
                </div>

                {product.short_desc && (
                  <p className="text-xs sm:text-sm text-[#6B655E] mt-3 leading-relaxed">
                    {product.short_desc}
                  </p>
                )}

                {Array.isArray(product.includes) && product.includes.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-[#ECE6DC]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#222222] mb-2">
                      ¿Qué incluye?
                    </p>
                    <ul className="space-y-1.5">
                      {product.includes.map((line, i) => (
                        <li key={i} className="text-xs text-[#6B655E] flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#C38E39] shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Selector de lazo */}
                {!isOutOfStock && (
                  <div className="mt-4 pt-4 border-t border-[#ECE6DC]">
                    <p className="text-xs font-semibold text-[#222222] mb-2">
                      Lazo de presentación: <span className="text-[#C38E39]">{ribbon}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {RIBBON_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRibbon(opt.name)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-all ${
                            ribbon === opt.name
                              ? 'border-[#C38E39] bg-[#FAF8F4] font-medium text-[#222222]'
                              : 'border-[#ECE6DC] text-[#6B655E] hover:border-[#C38E39]/50'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-black/15"
                            style={{ backgroundColor: opt.hex }}
                          />
                          {opt.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <p className="sm:hidden text-[11px] text-[#6B655E]/80 mt-4 text-center">
                  Desliza hacia abajo o usa el gesto atrás para seguir explorando
                </p>
              </div>

              {/* Pie de acciones Paso 1 */}
              <div className="px-5 py-4 sm:px-6 border-t border-[#ECE6DC] bg-white space-y-2.5 shrink-0">
                {isOutOfStock ? (
                  <a
                    href={infoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-5 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4 text-[#E5AE59]" />
                    Consultar reposición por WhatsApp
                  </a>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-[11px] text-[#6B655E] px-1">
                      <span>
                        Stock disponible: <strong className="text-[#222222]">{maxStock}</strong>{' '}
                        {maxStock === 1 ? 'unidad' : 'unidades'}
                      </span>
                      {safeQty >= maxStock && (
                        <span className="text-[#B78532] font-medium">
                          Máximo disponible alcanzado
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <div className="flex items-center border border-[#ECE6DC] rounded-full bg-[#FAF8F4]">
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.max(1, q - 1))}
                          disabled={safeQty <= 1}
                          className="p-2.5 text-[#222222] hover:text-[#C38E39] disabled:opacity-35 disabled:cursor-not-allowed"
                          aria-label="Disminuir cantidad"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 sm:px-3 text-sm font-medium">{safeQty}</span>
                        <button
                          type="button"
                          onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                          disabled={safeQty >= maxStock}
                          className="p-2.5 text-[#222222] hover:text-[#C38E39] disabled:opacity-35 disabled:cursor-not-allowed"
                          aria-label="Aumentar cantidad"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={goToCardStep}
                        className="flex-1 py-3 px-4 sm:px-5 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors flex items-center justify-center gap-2 shadow-sm"
                      >
                        <PenTool className="w-4 h-4 text-[#E5AE59] shrink-0" />
                        <span>Personalizar tarjeta · {totalFormatted}</span>
                      </button>
                    </div>

                    <a
                      href={infoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2.5 px-4 rounded-full border border-[#ECE6DC] bg-[#FAF8F4] text-[#222222] text-xs font-medium hover:border-[#C38E39] transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Info className="w-3.5 h-3.5 text-[#C38E39]" />
                      Pedir más información por WhatsApp
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* PASO 2: EXPERIENCIA ALDAMI — DISEÑA TU TARJETA DE DEDICATORIA    */}
        {/* ================================================================ */}
        {step === 'card' && (
          <>
            {/* Cabecera del Paso 2 */}
            <div className="px-5 py-4 sm:px-6 border-b border-[#ECE6DC] flex items-center justify-between gap-3 bg-white shrink-0">
              <button
                type="button"
                onClick={goBackToDetails}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#222222] hover:text-[#C38E39] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a detalles
              </button>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF8F4] border border-[#ECE6DC] text-[10px] uppercase tracking-[0.2em] font-semibold text-[#C38E39]">
                <Sparkles className="w-3 h-3" />
                Paso 2 de 2
              </span>

              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-full text-[#6B655E] hover:bg-[#FAF8F4] hover:text-[#222222]"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido con scroll */}
            <div
              ref={cardScrollRef}
              className="overflow-y-auto aldami-scroll flex-1 p-5 sm:p-6 space-y-5 overscroll-contain"
            >
              {/* Resumen compacto del producto elegido */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF8F4] border border-[#ECE6DC]">
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-12 h-12 rounded-xl object-cover border border-[#ECE6DC] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-[#222222] truncate">
                    {product.name}
                  </p>
                  <p className="text-[11px] text-[#6B655E]">
                    Cant: {safeQty} • Lazo: {ribbon}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#222222] shrink-0">
                  {totalFormatted}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Controles de personalización */}
                <div className="lg:col-span-6 space-y-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.24em] text-[#C38E39] font-semibold">
                      Experiencia Aldami
                    </span>
                    <h3 className="font-serif-display text-2xl sm:text-3xl font-medium text-[#222222] mt-0.5">
                      Diseña tu tarjeta de dedicatoria
                    </h3>
                    <p className="text-xs text-[#6B655E] mt-1 leading-relaxed">
                      Cada detalle incluye nuestra tarjeta exclusiva sellada con el emblema de
                      Aldami. Personalízala o elige omitir para ir directo a WhatsApp.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCardTheme('light')}
                      className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-medium transition-all ${
                        cardTheme === 'light'
                          ? 'border-[#C38E39] bg-[#FAF8F4] text-[#222222] shadow-sm'
                          : 'border-[#ECE6DC] bg-white text-[#6B655E] hover:border-[#C38E39]/50'
                      }`}
                    >
                      Papel Blanco Algodón
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardTheme('dark')}
                      className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-medium transition-all ${
                        cardTheme === 'dark'
                          ? 'border-[#C38E39] bg-[#222222] text-[#E5AE59] shadow-sm'
                          : 'border-[#ECE6DC] bg-white text-[#6B655E] hover:border-[#C38E39]/50'
                      }`}
                    >
                      Cartulina Negro Mate
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#222222] mb-1">
                        Para
                      </label>
                      <input
                        type="text"
                        value={cardTo}
                        onChange={(e) => setCardTo(e.target.value)}
                        maxLength={40}
                        placeholder="Nombre del destinatario"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#222222] mb-1">
                        De parte de
                      </label>
                      <input
                        type="text"
                        value={cardFrom}
                        onChange={(e) => setCardFrom(e.target.value)}
                        maxLength={40}
                        placeholder="Tu firma"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#222222] mb-1">
                      Tu mensaje ({cardMessage.length}/160)
                    </label>
                    <textarea
                      rows={3}
                      value={cardMessage}
                      onChange={(e) => setCardMessage(e.target.value)}
                      maxLength={160}
                      placeholder="Escribe unas palabras especiales..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white resize-none"
                    />
                  </div>
                </div>

                {/* Vista previa en vivo de la tarjeta */}
                <div className="lg:col-span-6">
                  <div className="p-4 sm:p-6 rounded-3xl bg-[#FAF8F4] border border-[#ECE6DC] flex items-center justify-center">
                    <div
                      className={`w-full max-w-sm rounded-2xl p-6 sm:p-7 border transition-all duration-300 shadow-[0_18px_40px_-20px_rgba(34,34,34,0.22)] text-center ${
                        cardTheme === 'dark'
                          ? 'bg-[#222222] border-[#C38E39]/50 text-white'
                          : 'bg-white border-[#C38E39]/40 text-[#222222]'
                      }`}
                    >
                      <div className="border border-[#C38E39]/35 rounded-xl p-5 flex flex-col items-center">
                        <AldamiLogo
                          variant={cardTheme === 'dark' ? 'dark' : 'light'}
                          idSuffix="modalCardPreview"
                          className="w-12 h-12 sm:w-14 sm:h-14 mb-3"
                        />
                        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C38E39] font-medium">
                          Para {cardTo || 'alguien especial'}
                        </p>
                        <p
                          className={`font-serif-display italic text-lg sm:text-xl leading-relaxed mt-3 ${
                            cardTheme === 'dark' ? 'text-white/95' : 'text-[#222222]'
                          }`}
                        >
                          “{cardMessage || 'Tu mensaje aparecerá aquí...'}”
                        </p>
                        <div className="w-8 h-px bg-[#C38E39]/60 my-4" />
                        <p
                          className={`text-[11px] tracking-wider uppercase ${
                            cardTheme === 'dark' ? 'text-[#E5AE59]' : 'text-[#6B655E]'
                          }`}
                        >
                          {cardFrom || 'Con cariño'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pie fijo con las 2 opciones finales hacia WhatsApp */}
            <div className="px-5 py-4 sm:px-6 border-t border-[#ECE6DC] bg-white flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <a
                href={buyWithoutCardUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleClose}
                className="sm:flex-1 py-3 px-5 rounded-full border border-[#ECE6DC] bg-[#FAF8F4] text-[#222222] text-xs sm:text-sm font-medium hover:border-[#C38E39] transition-colors flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4 text-[#C38E39]" />
                Omitir y comprar
              </a>

              <button
                type="button"
                onClick={handleConfirmCard}
                disabled={exportingCard}
                className="sm:flex-[1.35] py-3 px-6 rounded-full gold-gradient-bg text-white text-xs sm:text-sm font-medium shadow-sm hover:opacity-95 transition-opacity disabled:opacity-70 flex items-center justify-center gap-2"
              >
                {exportingCard ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Exportando tarjeta...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Confirmar y comprar · {totalFormatted}
                  </>
                )}
              </button>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* PASO 3: TARJETA EXPORTADA COMO IMAGEN LISTA PARA WHATSAPP        */}
        {/* ================================================================ */}
        {step === 'ready' && exportedCard && (
          <>
            <div className="px-5 py-4 sm:px-6 border-b border-[#ECE6DC] flex items-center justify-between gap-3 bg-white shrink-0">
              <button
                type="button"
                onClick={goBackToCard}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#222222] hover:text-[#C38E39] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Editar tarjeta
              </button>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] uppercase tracking-[0.18em] font-semibold text-emerald-700">
                <Check className="w-3 h-3" />
                Imagen lista
              </span>

              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-full text-[#6B655E] hover:bg-[#FAF8F4] hover:text-[#222222]"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={readyScrollRef}
              className="overflow-y-auto aldami-scroll flex-1 p-5 sm:p-6 overscroll-contain"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Vista previa real de la imagen exportada */}
                <div className="lg:col-span-6">
                  <div className="p-3 sm:p-4 rounded-3xl bg-[#FAF8F4] border border-[#ECE6DC] flex items-center justify-center">
                    <img
                      src={exportedCard.previewUrl}
                      alt="Tarjeta personalizada de Aldami Detalles lista para enviar"
                      className="w-full max-w-[300px] sm:max-w-[320px] rounded-2xl shadow-[0_18px_40px_-20px_rgba(34,34,34,0.22)] border border-[#ECE6DC]"
                    />
                  </div>
                </div>

                {/* Acciones para enviar por WhatsApp y adjuntar la imagen */}
                <div className="lg:col-span-6 space-y-4">
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.24em] text-[#C38E39] font-semibold">
                      Tarjeta exportada
                    </span>
                    <h3 className="font-serif-display text-2xl sm:text-3xl font-medium text-[#222222] mt-0.5">
                      Tu tarjeta ya está lista para enviar
                    </h3>
                    <p className="text-xs text-[#6B655E] mt-1.5 leading-relaxed">
                      {exportedCard.publicUrl
                        ? 'Tu mensaje de WhatsApp ya incluye el detalle del pedido, la dedicatoria y el enlace directo a esta imagen.'
                        : 'Tu tarjeta ya se exportó en imagen. Descárgala o cópiala para adjuntarla junto a tu mensaje de WhatsApp.'}
                    </p>
                  </div>

                  {clipboardSuccess && (
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>¡Imagen copiada al portapapeles!</strong> Al abrir WhatsApp, solo
                        presiona <strong>Ctrl+V</strong> (o <strong>Pegar</strong>) para adjuntar
                        la foto directamente en el chat.
                      </span>
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    <a
                      href={readyWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3.5 px-5 rounded-full gold-gradient-bg text-white text-xs sm:text-sm font-medium shadow-sm hover:opacity-95 transition-opacity flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Abrir WhatsApp con mi pedido y tarjeta
                    </a>

                    {supportsNativeShare && (
                      <button
                        type="button"
                        onClick={handleNativeShareCard}
                        className="w-full py-3 px-5 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors flex items-center justify-center gap-2 shadow-sm"
                      >
                        <Share2 className="w-4 h-4 text-[#E5AE59]" />
                        Adjuntar imagen directo en WhatsApp
                      </button>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <a
                        href={exportedCard.previewUrl}
                        download={exportedCard.fileName}
                        className="py-2.5 px-4 rounded-full border border-[#ECE6DC] bg-[#FAF8F4] text-[#222222] text-xs font-medium hover:border-[#C38E39] transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-[#C38E39]" />
                        Descargar imagen
                      </a>

                      {supportsClipboardCopy && (
                        <button
                          type="button"
                          onClick={handleCopyCardClick}
                          className="py-2.5 px-4 rounded-full border border-[#ECE6DC] bg-[#FAF8F4] text-[#222222] text-xs font-medium hover:border-[#C38E39] transition-colors flex items-center justify-center gap-1.5"
                        >
                          {clipboardSuccess ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Imagen copiada
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-[#C38E39]" />
                              Copiar imagen (Ctrl+V)
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-[#6B655E] leading-relaxed bg-[#FAF8F4] border border-[#ECE6DC] rounded-2xl p-3">
                    Por seguridad del navegador, WhatsApp no permite adjuntar archivos automáticamente
                    desde enlaces web; por eso incluimos el enlace directo a tu tarjeta en el mensaje
                    y estas opciones de 1 toque para adjuntarla o pegarla.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
