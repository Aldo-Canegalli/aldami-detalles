import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Printer,
  Send,
  ShieldCheck,
} from 'lucide-react';
import AldamiLogo from '../components/AldamiLogo';
import { DEFAULT_SETTINGS } from '../data/defaultData';
import { formatPrice } from '../lib/format';
import { getStoreData, submitComplaint } from '../services/dataService';

const INITIAL_FORM = {
  type: 'Reclamo',
  consumer_name: '',
  document_type: 'DNI',
  document_number: '',
  email: '',
  phone: '',
  address: '',
  is_minor: false,
  guardian_name: '',
  item_type: 'Producto',
  amount_soles: '',
  item_description: '',
  detail: '',
  consumer_request: '',
};

export default function ComplaintsBookPage() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    let active = true;
    getStoreData({ includeInactive: false }).then((res) => {
      if (active && res?.settings) {
        setSettings((prev) => ({ ...prev, ...res.settings }));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (
      !form.consumer_name.trim() ||
      !form.document_number.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.item_description.trim() ||
      !form.detail.trim() ||
      !form.consumer_request.trim()
    ) {
      setError('Por favor completa todos los campos obligatorios marcados con *.');
      return;
    }

    if (form.is_minor && !form.guardian_name.trim()) {
      setError('Al ser menor de edad, indica el nombre del padre, madre o apoderado.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitComplaint({
        ...form,
        amount_soles: form.amount_soles !== '' ? Number(form.amount_soles) : null,
      });
      setSubmitted(created);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err.message ||
          'No se pudo registrar la hoja de reclamación. Verifica que el servidor esté activo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="aldami-root min-h-screen bg-[#FAF8F4] text-[#222222]">
      <header className="bg-white border-b border-[#ECE6DC] sticky top-0 z-30 print:hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <AldamiLogo variant="light" idSuffix="lrHeader" className="w-10 h-10 shrink-0" />
            <div className="leading-none">
              <span className="font-serif-display text-xl font-semibold text-[#222222] block">
                Aldami
              </span>
              <span className="text-[9px] tracking-[0.3em] uppercase text-[#C38E39] font-medium block mt-0.5">
                DETALLES
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#ECE6DC] bg-white text-xs font-medium text-[#222222] hover:border-[#C38E39]"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C38E39]" />
            Volver a la tienda
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {submitted ? (
          <div className="bg-white rounded-3xl border border-[#ECE6DC] p-6 sm:p-10 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ECE6DC] pb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#FAF8F4] border border-[#C38E39]/40 flex items-center justify-center text-[#C38E39] shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-xs uppercase tracking-[0.22em] text-[#C38E39] font-semibold">
                    Constancia de Registro
                  </span>
                  <h1 className="font-serif-display text-3xl font-medium text-[#222222]">
                    Hoja de Reclamación N.° {submitted.code}
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="print:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#ECE6DC] bg-[#FAF8F4] text-xs font-medium text-[#222222] hover:border-[#C38E39]"
              >
                <Printer className="w-4 h-4 text-[#C38E39]" />
                Imprimir constancia
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm bg-[#FAF8F4] p-5 rounded-2xl border border-[#ECE6DC]">
              <div>
                <p className="text-[#6B655E]">Proveedor</p>
                <p className="font-semibold text-[#222222]">
                  {settings.legal_name} ({settings.store_name})
                </p>
                <p className="text-xs text-[#6B655E]">RUC: {settings.ruc}</p>
              </div>
              <div>
                <p className="text-[#6B655E]">Consumidor</p>
                <p className="font-semibold text-[#222222]">{submitted.consumer_name}</p>
                <p className="text-xs text-[#6B655E]">
                  {submitted.document_type}: {submitted.document_number} · {submitted.email}
                </p>
              </div>
              <div>
                <p className="text-[#6B655E]">Tipo y Bien</p>
                <p className="font-semibold text-[#222222]">
                  {submitted.type} — {submitted.item_type}
                  {submitted.amount_soles !== null && submitted.amount_soles !== undefined
                    ? ` (${formatPrice(submitted.amount_soles)})`
                    : ''}
                </p>
              </div>
              <div>
                <p className="text-[#6B655E]">Estado</p>
                <p className="font-semibold text-[#B78532]">{submitted.status}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-[#4A453F]">
              <div>
                <p className="font-semibold text-[#222222]">Descripción:</p>
                <p>{submitted.item_description}</p>
              </div>
              <div>
                <p className="font-semibold text-[#222222]">Detalle:</p>
                <p>{submitted.detail}</p>
              </div>
              <div>
                <p className="font-semibold text-[#222222]">Pedido del consumidor:</p>
                <p>{submitted.consumer_request}</p>
              </div>
            </div>

            <p className="text-xs text-[#6B655E] leading-relaxed border-t border-[#ECE6DC] pt-4">
              Conforme a la Ley N.° 29571 y su Reglamento, el proveedor dará respuesta a tu{' '}
              {submitted.type.toLowerCase()} en un plazo máximo de <strong>15 días hábiles</strong>{' '}
              al correo o teléfono indicado.
            </p>

            <div className="print:hidden flex flex-wrap gap-3">
              <Link
                to="/"
                className="px-6 py-2.5 rounded-full bg-[#222222] text-white text-xs font-medium hover:bg-[#C38E39] transition-colors"
              >
                Volver a la tienda
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(null);
                  setForm(INITIAL_FORM);
                }}
                className="px-5 py-2.5 rounded-full border border-[#ECE6DC] text-xs font-medium text-[#222222]"
              >
                Registrar otra hoja
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#ECE6DC] p-6 sm:p-10 shadow-xs space-y-7">
            {/* Cabecera oficial */}
            <div className="border-b border-[#ECE6DC] pb-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#FAF8F4] border border-[#ECE6DC] flex items-center justify-center text-[#C38E39]">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.24em] text-[#C38E39] font-semibold">
                      Conforme a INDECOPI — Ley N.° 29571
                    </span>
                    <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222]">
                      Libro de Reclamaciones Virtual
                    </h1>
                  </div>
                </div>
                <span className="text-xs text-[#6B655E] bg-[#FAF8F4] px-3 py-1.5 rounded-full border border-[#ECE6DC]">
                  Fecha: {todayFormatted}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF8F4] border border-[#ECE6DC] text-xs text-[#4A453F] grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <span className="text-[#6B655E] block">Proveedor:</span>
                  <strong className="text-[#222222]">
                    {settings.legal_name} ({settings.store_name})
                  </strong>
                </div>
                <div>
                  <span className="text-[#6B655E] block">RUC:</span>
                  <strong className="text-[#222222]">{settings.ruc}</strong>
                </div>
                <div>
                  <span className="text-[#6B655E] block">Domicilio:</span>
                  <strong className="text-[#222222]">{settings.legal_address}</strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#6B655E]">
                <div className="p-3 rounded-xl border border-[#ECE6DC]">
                  <strong className="text-[#222222]">Reclamo:</strong> Disconformidad relacionada a
                  los productos (peluches o llaveros) o servicios ofrecidos.
                </div>
                <div className="p-3 rounded-xl border border-[#ECE6DC]">
                  <strong className="text-[#222222]">Queja:</strong> Malestar o descontento respecto
                  a la atención al público (no relacionada directamente al producto).
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 1. Identificación del consumidor */}
              <div className="space-y-4">
                <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                  1. Identificación del Consumidor Reclamante
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      value={form.consumer_name}
                      onChange={(e) => setForm((p) => ({ ...p, consumer_name: e.target.value }))}
                      placeholder="Nombres y apellidos"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#222222] mb-1">
                        Doc. *
                      </label>
                      <select
                        value={form.document_type}
                        onChange={(e) => setForm((p) => ({ ...p, document_type: e.target.value }))}
                        className="w-full px-2.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                      >
                        <option value="DNI">DNI</option>
                        <option value="CE">CE</option>
                        <option value="Pasaporte">Pasaporte</option>
                        <option value="RUC">RUC</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-[#222222] mb-1">
                        Número de documento *
                      </label>
                      <input
                        type="text"
                        value={form.document_number}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, document_number: e.target.value }))
                        }
                        placeholder="Ej. 71234567"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Correo electrónico *
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="tu@correo.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="999 999 999"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Domicilio *
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                      placeholder="Dirección / Distrito"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#222222] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_minor}
                    onChange={(e) => setForm((p) => ({ ...p, is_minor: e.target.checked }))}
                    className="accent-[#C38E39]"
                  />
                  El reclamante es menor de edad
                </label>

                {form.is_minor && (
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Nombre del padre, madre o apoderado *
                    </label>
                    <input
                      type="text"
                      value={form.guardian_name}
                      onChange={(e) => setForm((p) => ({ ...p, guardian_name: e.target.value }))}
                      placeholder="Nombre completo del representante"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                )}
              </div>

              {/* 2. Identificación del bien contratado */}
              <div className="space-y-4 pt-2 border-t border-[#ECE6DC]">
                <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                  2. Identificación del Bien Contratado
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Tipo de bien *
                    </label>
                    <select
                      value={form.item_type}
                      onChange={(e) => setForm((p) => ({ ...p, item_type: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    >
                      <option value="Producto">Producto</option>
                      <option value="Servicio">Servicio</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Monto reclamado (S/)
                    </label>
                    <input
                      type="number"
                      step="0.10"
                      min="0"
                      value={form.amount_soles}
                      onChange={(e) => setForm((p) => ({ ...p, amount_soles: e.target.value }))}
                      placeholder="Ej. 50.00"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#222222] mb-1">
                      Descripción del producto/servicio *
                    </label>
                    <input
                      type="text"
                      value={form.item_description}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, item_description: e.target.value }))
                      }
                      placeholder="Ej. Oso Clásico Crema"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Detalle de la reclamación y pedido */}
              <div className="space-y-4 pt-2 border-t border-[#ECE6DC]">
                <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                  3. Detalle de la Reclamación y Pedido del Consumidor
                </h2>

                <div className="flex items-center gap-3">
                  {['Reclamo', 'Queja'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, type: t }))}
                      className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all ${
                        form.type === t
                          ? 'bg-[#222222] text-white border-[#222222]'
                          : 'bg-[#FAF8F4] text-[#6B655E] border-[#ECE6DC] hover:border-[#C38E39]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Detalle del {form.type.toLowerCase()} *
                  </label>
                  <textarea
                    rows={3}
                    value={form.detail}
                    onChange={(e) => setForm((p) => ({ ...p, detail: e.target.value }))}
                    placeholder="Describe lo sucedido con fechas o detalles del pedido..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#222222] mb-1">
                    Pedido del consumidor (solución solicitada) *
                  </label>
                  <textarea
                    rows={2}
                    value={form.consumer_request}
                    onChange={(e) => setForm((p) => ({ ...p, consumer_request: e.target.value }))}
                    placeholder="Ej. Cambio del producto, reembolso o aclaración..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#ECE6DC] bg-[#FAF8F4]/50 text-sm focus:outline-none focus:border-[#C38E39] focus:bg-white resize-none"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-100 px-3.5 py-2.5 rounded-xl">
                  {error}
                </p>
              )}

              <div className="pt-3 border-t border-[#ECE6DC] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-[11px] text-[#6B655E] flex items-start gap-1.5 max-w-md">
                  <ShieldCheck className="w-4 h-4 text-[#C38E39] shrink-0 mt-0.5" />
                  <span>
                    La formulación del reclamo no impide acudir a otras vías de solución ni es
                    requisito previo para interponer una denuncia ante INDECOPI.
                  </span>
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 rounded-full bg-[#222222] text-white text-xs sm:text-sm font-medium hover:bg-[#C38E39] transition-colors inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-60"
                >
                  <Send className="w-4 h-4 text-[#E5AE59]" />
                  {submitting ? 'Registrando...' : 'Enviar Hoja de Reclamación'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
