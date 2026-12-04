export function formatPrice(value) {
  const num = Number(value) || 0;
  return `S/ ${num.toFixed(2)}`;
}

export function sanitizePhone(raw) {
  return String(raw || '').replace(/\D/g, '');
}

export function slugify(text) {
  return (
    String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'detalle'
  );
}
