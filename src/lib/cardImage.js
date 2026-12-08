import { getAldamiLogoSvgString } from '../components/AldamiLogo';

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTrackedText(ctx, text, centerX, y, spacing) {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + spacing * Math.max(0, chars.length - 1);

  let cursorX = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + spacing;
  }
}

function wrapText(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let currentLine = '';
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) lines.push(currentLine);
        if (ctx.measureText(word).width <= maxWidth) {
          currentLine = word;
        } else {
          // Dividir palabra extralarga sin espacios
          let chunk = '';
          for (const ch of Array.from(word)) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          currentLine = chunk;
        }
      }
    }
    if (currentLine) lines.push(currentLine);
  }

  return lines;
}

function loadSvgImage(svgString) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Renderiza la tarjeta de dedicatoria personalizada de Aldami Detalles en un Canvas 2D
 * y devuelve blobs WebP (principal) y PNG (para portapapeles), además de previewUrl y fileName.
 */
export async function renderCustomCardImage({
  theme = 'light',
  to = '',
  from = '',
  message = '',
} = {}) {
  const isDark = theme === 'dark';

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      Promise.all([
        document.fonts.load('italic 500 54px "Cormorant Garamond"').catch(() => {}),
        document.fonts.load('600 22px "Inter"').catch(() => {}),
        document.fonts.ready,
      ]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }

  const width = 1080;
  const height = 1260;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Fondo exterior marfil suave
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, width, height);

  // Tarjeta principal con sombra elegante
  const cardX = 64;
  const cardY = 64;
  const cardW = width - 128;
  const cardH = height - 128;

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(34, 34, 34, 0.14)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 44);
  ctx.fillStyle = isDark ? '#222222' : '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Borde exterior dorado sutil
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 44);
  ctx.strokeStyle = isDark ? 'rgba(195, 142, 57, 0.55)' : 'rgba(195, 142, 57, 0.42)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Marco interior dorado
  drawRoundedRect(ctx, cardX + 44, cardY + 44, cardW - 88, cardH - 88, 30);
  ctx.strokeStyle = 'rgba(195, 142, 57, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Emblema circular SVG de Aldami Detalles
  try {
    const logoImg = await loadSvgImage(getAldamiLogoSvgString(isDark ? 'dark' : 'light'));
    const logoSize = 216;
    ctx.drawImage(logoImg, width / 2 - logoSize / 2, 152, logoSize, logoSize);
  } catch {
    // Continuar aunque falle el decode SVG
  }

  // Etiqueta destinatario
  const recipient = (to || '').trim() || 'alguien especial';
  const toLabel = `PARA ${recipient.toUpperCase()}`;
  ctx.fillStyle = '#C38E39';
  ctx.font = '600 22px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.textBaseline = 'middle';
  drawTrackedText(ctx, toLabel, width / 2, 434, toLabel.length > 26 ? 3.5 : 5);

  // Mensaje principal con ajuste automático de tamaño
  const rawMessage =
    (message || '').trim() ||
    'Gracias por iluminar cada momento. Que este detalle te recuerde lo especial que eres.';
  const quotedMessage = `“${rawMessage}”`;
  const maxTextWidth = cardW - 220;

  let fontSize = 56;
  let lineHeight = 76;
  let lines = [];

  for (const candidateSize of [56, 48, 42]) {
    fontSize = candidateSize;
    lineHeight = Math.round(candidateSize * 1.38);
    ctx.font = `italic 500 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    lines = wrapText(ctx, quotedMessage, maxTextWidth);
    if (lines.length * lineHeight <= 390) break;
  }

  const blockHeight = lines.length * lineHeight;
  const messageZoneCenter = 685;
  let textY = messageZoneCenter - blockHeight / 2 + lineHeight / 2;

  ctx.textAlign = 'center';
  ctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.96)' : '#222222';
  for (const line of lines) {
    ctx.fillText(line, width / 2, textY);
    textY += lineHeight;
  }

  // Línea divisoria dorada
  const dividerY = Math.max(textY + 26, 920);
  ctx.fillStyle = 'rgba(195, 142, 57, 0.65)';
  ctx.fillRect(width / 2 - 56, dividerY, 112, 2.5);

  // Firma del remitente
  const sender = ((from || '').trim() || 'Con cariño').toUpperCase();
  ctx.fillStyle = isDark ? '#E5AE59' : '#6B655E';
  ctx.font = '500 23px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  drawTrackedText(ctx, sender, width / 2, dividerY + 56, 4);

  // Pie de marca sutil
  ctx.fillStyle = 'rgba(195, 142, 57, 0.78)';
  ctx.font = '500 15px "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  drawTrackedText(ctx, 'ALDAMI DETALLES · TARJETA DEDICATORIA', width / 2, 1110, 3.2);

  const pngBlob = await canvasToBlob(canvas, 'image/png');
  const rawWebp = await canvasToBlob(canvas, 'image/webp', 0.92);
  const hasWebpSupport = rawWebp && rawWebp.type === 'image/webp';
  const webpBlob = hasWebpSupport ? rawWebp : pngBlob;
  const ext = hasWebpSupport ? 'webp' : 'png';
  const fileName = `tarjeta-aldami-${Date.now()}.${ext}`;
  const previewUrl = URL.createObjectURL(webpBlob);

  return {
    webpBlob,
    pngBlob,
    previewUrl,
    fileName,
  };
}

export async function copyCardImageToClipboard(pngBlob) {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof window === 'undefined' ||
    typeof window.ClipboardItem === 'undefined' ||
    !pngBlob
  ) {
    return false;
  }

  try {
    await navigator.clipboard.write([
      new window.ClipboardItem({ 'image/png': pngBlob }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export function canNativeShareCardFile(file) {
  if (
    typeof navigator === 'undefined' ||
    !navigator.share ||
    !navigator.canShare ||
    !file
  ) {
    return false;
  }

  try {
    return Boolean(navigator.canShare({ files: [file] }));
  } catch {
    return false;
  }
}
