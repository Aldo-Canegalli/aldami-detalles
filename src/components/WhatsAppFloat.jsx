import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildGeneralInquiryMessage, buildWhatsAppUrl } from '../lib/whatsapp';

export default function WhatsAppFloat({ whatsappNumber, greeting, hidden = false }) {
  const href = buildWhatsAppUrl(whatsappNumber, buildGeneralInquiryMessage(greeting));

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir a Aldami Detalles por WhatsApp"
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : 0}
      className={`fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-[#222222] text-white border border-[#C38E39]/50 shadow-xl hover:bg-[#C38E39] transition-all duration-300 ease-out group ${
        hidden
          ? 'opacity-0 translate-y-4 scale-95 pointer-events-none'
          : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      <span className="w-7 h-7 rounded-full gold-gradient-bg flex items-center justify-center shrink-0">
        <MessageCircle className="w-4 h-4 text-white" />
      </span>
      <span className="text-xs font-medium pr-1 hidden sm:inline">
        Asesoría por WhatsApp
      </span>
    </a>
  );
}
