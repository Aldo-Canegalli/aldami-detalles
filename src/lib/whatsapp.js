import { formatPrice, sanitizePhone } from './format';

export function buildWhatsAppUrl(phone, message) {
  const cleanPhone = sanitizePhone(phone) || '51942688885';
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildBuyProductMessage(product, { quantity = 1, ribbon = '', card = null } = {}) {
  const qty = Math.max(1, Number(quantity) || 1);
  const unitPrice = formatPrice(product.price);
  const totalPrice = formatPrice((Number(product.price) || 0) * qty);

  const lines = [
    '¡Hola *Aldami Detalles*! ✨',
    'Deseo comprar este detalle:',
    '',
    `• *Producto:* ${product.name}`,
    `• *Categoría:* ${product.category}`,
    `• *Cantidad:* ${qty}`,
    qty > 1
      ? `• *Precio unitario:* ${unitPrice}\n• *Total estimado:* ${totalPrice}`
      : `• *Precio:* ${unitPrice}`,
  ];

  if (ribbon) {
    lines.push(`• *Lazo de presentación:* ${ribbon}`);
  }

  if (card) {
    const finish = card.theme === 'dark' ? 'Cartulina Negro Mate' : 'Papel Blanco Algodón';
    lines.push(
      '',
      '*Tarjeta de dedicatoria personalizada:*',
      `• *Acabado:* ${finish}`,
      `• *Para:* ${(card.to || '').trim() || 'Alguien especial'}`,
      `• *Mensaje:* "${(card.message || '').trim()}"`,
      `• *De parte de:* ${(card.from || '').trim() || 'Con cariño'}`
    );
    if (card.imageUrl) {
      lines.push(`• *Imagen de la tarjeta:* ${card.imageUrl}`);
    }
  }

  lines.push('', '¿Me confirman disponibilidad y opciones de entrega, por favor?');
  return lines.join('\n');
}

export function buildInfoProductMessage(product) {
  return [
    '¡Hola *Aldami Detalles*! ✨',
    `Deseo más información sobre *${product.name}* (${product.category} - ${formatPrice(product.price)}).`,
    '¿Podrían indicarme disponibilidad, medidas exactas y opciones de envío o recojo?',
  ].join('\n');
}

export function buildRestockInquiryMessage(product) {
  return [
    '¡Hola *Aldami Detalles*! ✨',
    `Vi que *${product.name}* (${product.category}) figura temporalmente agotado en la tienda.`,
    '¿Podrían avisarme cuándo volverá a estar disponible o qué modelos similares tienen?',
  ].join('\n');
}

export function buildFavoritesMessage(products) {
  const lines = [
    '¡Hola *Aldami Detalles*! ✨',
    'Me encantaron estos detalles de su catálogo y quisiera más información / disponibilidad:',
    '',
    ...products.map(
      (p, idx) => `${idx + 1}. *${p.name}* (${p.category}) — ${formatPrice(p.price)}`
    ),
    '',
    '¿Me comentan cuáles tienen disponibles para entrega?',
  ];
  return lines.join('\n');
}

export function buildGeneralInquiryMessage(greeting) {
  return (
    greeting ||
    '¡Hola Aldami Detalles! Quisiera más información sobre sus peluches y llaveros para regalo.'
  );
}
