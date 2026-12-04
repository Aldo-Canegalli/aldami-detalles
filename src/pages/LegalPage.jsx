import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, FileText, Lock, ShieldCheck, Truck } from 'lucide-react';
import AldamiLogo from '../components/AldamiLogo';
import { DEFAULT_SETTINGS } from '../data/defaultData';
import { getStoreData } from '../services/dataService';

const SECTIONS = [
  { id: 'terminos', path: '/terminos', label: 'Términos y Condiciones', icon: FileText },
  { id: 'privacidad', path: '/privacidad', label: 'Política de Privacidad', icon: Lock },
  { id: 'envios', path: '/envios-devoluciones', label: 'Envíos y Devoluciones', icon: Truck },
];

export default function LegalPage({ section = 'terminos' }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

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
  }, [section]);

  const phoneDisplay = settings.whatsapp_number
    ? `+${String(settings.whatsapp_number).replace(/^\+/, '')}`
    : '+51 942688885';

  const hasPendingFields = [
    settings.legal_name,
    settings.ruc,
    settings.legal_address,
    settings.coverage_area,
    settings.same_day_cutoff,
  ].some((v) => String(v || '').includes('POR COMPLETAR'));

  return (
    <div className="aldami-root min-h-screen bg-[#FAF8F4] text-[#222222]">
      {/* Header simple */}
      <header className="bg-white border-b border-[#ECE6DC] sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <AldamiLogo variant="light" idSuffix="legalHeader" className="w-10 h-10 shrink-0" />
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#ECE6DC] bg-white text-xs font-medium text-[#222222] hover:border-[#C38E39] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#C38E39]" />
            Volver a la tienda
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Navegación entre documentos legales */}
        <div className="flex flex-wrap items-center gap-2">
          {SECTIONS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <Link
                key={item.id}
                to={item.path}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#222222] text-white shadow-sm'
                    : 'bg-white border border-[#ECE6DC] text-[#6B655E] hover:border-[#C38E39] hover:text-[#222222]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#E5AE59]' : 'text-[#C38E39]'}`} />
                {item.label}
              </Link>
            );
          })}

          <Link
            to="/libro-reclamaciones"
            className="sm:ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#C38E39]/50 bg-white text-xs sm:text-sm font-medium text-[#222222] hover:bg-[#222222] hover:text-white transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#C38E39]" />
            Libro de Reclamaciones
          </Link>
        </div>

        {/* Documento */}
        <article className="bg-white rounded-3xl border border-[#ECE6DC] p-6 sm:p-10 shadow-xs space-y-6">
          {/* ============================================================== */}
          {/* 1. TÉRMINOS Y CONDICIONES                                      */}
          {/* ============================================================== */}
          {section === 'terminos' && (
            <>
              <div className="border-b border-[#ECE6DC] pb-5">
                <span className="text-xs uppercase tracking-[0.25em] text-[#C38E39] font-semibold">
                  Información Legal — Perú
                </span>
                <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222] mt-1">
                  Términos y Condiciones de Uso y Compra
                </h1>
                <p className="text-xs text-[#6B655E] mt-2">
                  Aplicable a todas las consultas y solicitudes realizadas en {settings.store_name}.
                </p>
              </div>

              <div className="space-y-5 text-sm text-[#4A453F] leading-relaxed">
                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    1. Identificación del Proveedor
                  </h2>
                  <p>
                    El presente sitio web es operado por <strong>{settings.store_name}</strong>,
                    bajo la titularidad de <strong>{settings.legal_name}</strong>, con RUC{' '}
                    <strong>{settings.ruc}</strong> y domicilio fiscal en{' '}
                    <strong>{settings.legal_address}</strong>. Para consultas, soporte o ejercicio de
                    derechos puedes comunicarte al correo{' '}
                    <strong>{settings.contact_email}</strong> o vía WhatsApp al{' '}
                    <strong>{phoneDisplay}</strong> en nuestro horario: {settings.schedule_text}.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    2. Naturaleza del Catálogo y Proceso de Compra por WhatsApp
                  </h2>
                  <p>
                    Nuestro sitio web funciona como catálogo digital de peluches y llaveros sin
                    pasarela de pago automática. Al seleccionar un producto, personalizar su lazo o
                    tarjeta de dedicatoria y presionar <strong>“Confirmar y comprar”</strong> o{' '}
                    <strong>“Omitir y comprar”</strong>, el usuario envía una solicitud de pedido a
                    nuestro canal oficial de WhatsApp. La compra se considera confirmada únicamente
                    cuando nuestro equipo valida la disponibilidad de stock, el costo de envío y
                    verifica el pago correspondiente.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    3. Precios, Moneda, Promociones y Comprobantes
                  </h2>
                  <p>
                    Todos los precios mostrados están expresados en <strong>Soles peruanos (S/)</strong>.
                    Las etiquetas de descuento, precios tachados y promociones por últimas unidades
                    tienen vigencia mientras exista stock disponible. {settings.store_name} se
                    reserva el derecho de corregir errores tipográficos evidentes de precio antes de
                    confirmar cualquier abono por WhatsApp. Se emite{' '}
                    <strong>{settings.tax_receipt_info}</strong> previa entrega de los datos del
                    cliente (DNI o RUC) por WhatsApp.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    4. Stock y Características de los Productos
                  </h2>
                  <p>
                    Todos los peluches y llaveros están sujetos a stock real al momento de la
                    atención por WhatsApp. Las medidas indicadas en centímetros son referenciales con
                    una tolerancia manual habitual de ±1 a 2 cm. Asimismo, los tonos de felpa o
                    cinta satinada pueden presentar ligeras variaciones visuales según la iluminación
                    de estudio y la calibración de pantalla del dispositivo.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    5. Personalización de Lazo y Tarjeta de Dedicatoria
                  </h2>
                  <p>
                    La elección del color de lazo (Dorado Champán, Marfil Seda o Negro Mate) está
                    sujeta a disponibilidad. En el diseñador de tarjeta (máximo 160 caracteres), el
                    cliente es responsable de revisar la ortografía y nombres consignados.{' '}
                    {settings.store_name} se reserva el derecho de rechazar dedicatorias con contenido
                    ofensivo, discriminatorio, difamatorio o contrario a la ley.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    6. Medios de Pago
                  </h2>
                  <p>
                    Los pagos se coordinan exclusivamente a través de nuestro WhatsApp oficial ({phoneDisplay}) mediante{' '}
                    <strong>Yape, Plin o transferencia bancaria</strong> a las cuentas indicadas por
                    nuestro equipo. Ningún detalle se separa ni se despacha sin validación previa del
                    comprobante de abono.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    7. Propiedad Intelectual y Enlaces Externos
                  </h2>
                  <p>
                    El nombre comercial <strong>Aldami Detalles</strong>, su emblema oficial, el
                    diseño de la tienda, los textos descriptivos y las fotografías del catálogo son
                    de uso exclusivo de la marca y no pueden ser reproducidos con fines comerciales
                    sin autorización. Los botones de contacto redirigen a la plataforma WhatsApp
                    (Meta Platforms), sujeta a sus propios términos de servicio.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    8. Legislación Aplicable y Libro de Reclamaciones
                  </h2>
                  <p>
                    Estos términos se rigen por las leyes de la <strong>República del Perú</strong>,
                    en especial el Código de Protección y Defensa del Consumidor (Ley N.° 29571).
                    Ante cualquier disconformidad, el cliente tiene a su disposición nuestro{' '}
                    <Link to="/libro-reclamaciones" className="text-[#C38E39] underline font-medium">
                      Libro de Reclamaciones Virtual
                    </Link>
                    .
                  </p>
                </section>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 2. POLÍTICA DE PRIVACIDAD Y COOKIES / LOCALSTORAGE             */}
          {/* ============================================================== */}
          {section === 'privacidad' && (
            <>
              <div className="border-b border-[#ECE6DC] pb-5">
                <span className="text-xs uppercase tracking-[0.25em] text-[#C38E39] font-semibold">
                  Ley N.° 29733 — Protección de Datos Personales
                </span>
                <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222] mt-1">
                  Política de Privacidad y Almacenamiento Local
                </h1>
                <p className="text-xs text-[#6B655E] mt-2">
                  Cómo tratamos tu información en {settings.store_name}.
                </p>
              </div>

              <div className="space-y-5 text-sm text-[#4A453F] leading-relaxed">
                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    1. Responsable del Tratamiento
                  </h2>
                  <p>
                    <strong>{settings.legal_name}</strong> (RUC <strong>{settings.ruc}</strong>),
                    titular de <strong>{settings.store_name}</strong>, con domicilio en{' '}
                    <strong>{settings.legal_address}</strong>, es responsable del tratamiento de los
                    datos personales proporcionados a través de este sitio web y de nuestro canal de
                    atención por WhatsApp, en cumplimiento de la Ley N.° 29733 y su Reglamento.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    2. Datos que Recopilamos
                  </h2>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      <strong>En la web (Tarjeta de dedicatoria):</strong> nombres (“Para” y “De
                      parte de”) y el mensaje dedicatoria que decidas escribir para enviar a
                      WhatsApp.
                    </li>
                    <li>
                      <strong>Por WhatsApp:</strong> nombre completo, teléfono, dirección de
                      entrega, referencias, nombre del destinatario, comprobantes de Yape/Plin o
                      transferencia y datos para boleta/factura (DNI o RUC).
                    </li>
                    <li>
                      <strong>En el Libro de Reclamaciones Virtual:</strong> nombre, tipo y número de
                      documento, correo, teléfono, domicilio y detalle del reclamo o queja (y
                      apoderado en caso de menores de edad).
                    </li>
                  </ul>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    3. Finalidad del Uso de Datos
                  </h2>
                  <p>
                    Utilizamos tus datos exclusivamente para preparar tu regalo y tarjeta de
                    dedicatoria, verificar pagos, coordinar envíos a domicilio, emitir comprobantes
                    de pago y atender consultas, cambios o hojas del Libro de Reclamaciones. No
                    vendemos ni cedemos tus datos personales a terceros con fines publicitarios.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    4. Transferencia y Servicios Tecnológicos
                  </h2>
                  <p>
                    Al iniciar un pedido desde los botones de WhatsApp, los datos del mensaje se
                    transfieren directamente a la aplicación <strong>WhatsApp (Meta Platforms)</strong>.
                    Los registros del catálogo y del Libro de Reclamaciones se almacenan en nuestra
                    base de datos de gestión con acceso restringido a los administradores del negocio.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    5. Almacenamiento Local del Navegador (localStorage) y Cookies
                  </h2>
                  <p>
                    Actualmente nuestra tienda pública <strong>no utiliza cookies publicitarias ni
                    rastreadores de terceros</strong>. Únicamente empleamos el almacenamiento local
                    del navegador (<code>localStorage</code>) bajo la clave{' '}
                    <code>aldami_wishlist_v3</code> para conservar tus productos marcados como{' '}
                    <strong>Favoritos</strong> en tu dispositivo. Puedes borrar esta información en
                    cualquier momento limpiando los datos de navegación de tu navegador.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    6. Derechos ARCO
                  </h2>
                  <p>
                    Como titular de tus datos personales, puedes ejercer tus derechos de{' '}
                    <strong>Acceso, Rectificación, Cancelación y Oposición (ARCO)</strong>{' '}
                    escribiendo a <strong>{settings.contact_email}</strong> o mediante nuestro
                    WhatsApp oficial <strong>{phoneDisplay}</strong>, adjuntando copia o referencia
                    de tu documento de identidad.
                  </p>
                </section>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* 3. POLÍTICA DE ENVÍOS, CAMBIOS Y DEVOLUCIONES                  */}
          {/* ============================================================== */}
          {section === 'envios' && (
            <>
              <div className="border-b border-[#ECE6DC] pb-5">
                <span className="text-xs uppercase tracking-[0.25em] text-[#C38E39] font-semibold">
                  Logística y Garantía
                </span>
                <h1 className="font-serif-display text-3xl sm:text-4xl font-medium text-[#222222] mt-1">
                  Política de Envíos, Cambios y Devoluciones
                </h1>
                <p className="text-xs text-[#6B655E] mt-2">
                  Condiciones de entrega y postventa de {settings.store_name}.
                </p>
              </div>

              <div className="space-y-5 text-sm text-[#4A453F] leading-relaxed">
                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    1. Cobertura y Horarios de Entrega
                  </h2>
                  <p>
                    Realizamos entregas en: <strong>{settings.coverage_area}</strong>. Nuestro
                    horario de atención es <strong>{settings.schedule_text}</strong> (
                    {settings.location_text}).
                  </p>
                  <p>
                    Para aplicar a la modalidad <strong>“Entrega hoy mismo”</strong> indicada en el
                    catálogo, el pedido debe confirmarse y pagarse por WhatsApp antes de las{' '}
                    <strong>{settings.same_day_cutoff}</strong> (de lunes a sábado, sujeto a
                    disponibilidad de ruta). Los pedidos confirmados fuera de esa hora límite se
                    programan para el siguiente día hábil o según franja acordada.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    2. Costo de Envío y Reprogramaciones
                  </h2>
                  <p>
                    El costo del delivery es adicional al precio del peluche o llavero y se cotiza
                    previamente por WhatsApp según el distrito o agencia de destino. Si al momento de
                    la entrega en la franja acordada no hay quien reciba el pedido ni respuesta
                    telefónica tras un tiempo prudencial de espera, el detalle retornará a taller y
                    la reprogramación implicará un nuevo cargo de envío.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    3. Cambios y Devoluciones por Falla o Error
                  </h2>
                  <p>
                    Si un peluche o llavero presentara una falla de fábrica, costura defectuosa o no
                    coincidiera con el modelo confirmado por WhatsApp, puedes solicitar cambio o
                    devolución dentro de las <strong>{settings.return_window_days}</strong>{' '}
                    posteriores a la entrega comunicándote al WhatsApp{' '}
                    <strong>{phoneDisplay}</strong> o a <strong>{settings.contact_email}</strong>.
                    Para validar el cambio, el producto debe estar sin uso, con sus accesorios,
                    lazo y empaque original, acompañado de fotos o video del inconveniente.
                  </p>
                </section>

                <section className="space-y-2">
                  <h2 className="font-serif-display text-2xl font-medium text-[#222222]">
                    4. Productos Personalizados y Cancelaciones
                  </h2>
                  <p>
                    Las tarjetas de dedicatoria ya impresas o escritas con mensajes personalizados y
                    los detalles armados a solicitud especial no admiten devolución por cambio de
                    opinión, salvo defecto del producto. Las cancelaciones con reembolso completo
                    proceden siempre que se soliciten por WhatsApp antes de que el pedido haya sido
                    personalizado o despachado a ruta.
                  </p>
                </section>
              </div>
            </>
          )}

          {hasPendingFields && (
            <div className="pt-4 border-t border-[#ECE6DC] flex items-start gap-2.5 text-xs text-[#6B655E]">
              <ShieldCheck className="w-4 h-4 text-[#C38E39] shrink-0 mt-0.5" />
              <span>
                Algunos datos legales de identificación/cobertura marcados como{' '}
                <em>POR COMPLETAR</em> pueden actualizarse directamente desde el{' '}
                <Link to="/admin" className="text-[#C38E39] underline">
                  Panel Admin
                </Link>
                .
              </span>
            </div>
          )}
        </article>
      </main>
    </div>
  );
}
