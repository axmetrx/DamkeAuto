// Обработка фото на клиенте: поворот по EXIF, сжатие через Canvas и водяной знак «DAMKE AUTO».

export const WATERMARK_TEXT = 'DAMKE AUTO';

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* старые Safari — откат на <img> ниже */
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Не удалось открыть файл «${file.name}». Поддерживаются JPG, PNG, WEBP.`));
    };
    img.src = url;
  });
}

export function drawWatermark(ctx, w, h, text = WATERMARK_TEXT) {
  const size = Math.max(14, Math.round(Math.min(w, h) * 0.045));
  const pad = Math.round(size * 0.7);
  ctx.save();
  ctx.font = `800 ${size}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${Math.round(size * 0.12)}px`;
  ctx.textBaseline = 'alphabetic';
  const textW = ctx.measureText(text).width;
  const boxW = textW + pad * 1.4;
  const boxH = size * 1.6;
  const x = w - boxW - pad;
  const y = h - boxH - pad;

  ctx.fillStyle = 'rgba(17, 24, 39, 0.32)';
  const r = boxH / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + boxW, y, x + boxW, y + boxH, r);
  ctx.arcTo(x + boxW, y + boxH, x, y + boxH, r);
  ctx.arcTo(x, y + boxH, x, y, r);
  ctx.arcTo(x, y, x + boxW, y, r);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText(text, x + pad * 0.7, y + boxH / 2 + size * 0.36);
  ctx.restore();
}

/**
 * Сжимает фото до maxSide по длинной стороне, накладывает водяной знак и возвращает dataURL JPEG.
 * ~1280px / 0.75 даёт 120–250 КБ — хорошо для мобильного интернета и демо-хранилища.
 */
export async function processPhoto(file, { maxSide = 1280, quality = 0.75, watermark = true } = {}) {
  if (!file.type.startsWith('image/')) throw new Error(`«${file.name}» — не изображение`);
  const bmp = await loadBitmap(file);
  const srcW = bmp.width;
  const srcH = bmp.height;
  const scale = Math.min(1, maxSide / Math.max(srcW, srcH));
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  if (bmp.close) bmp.close();
  if (watermark) drawWatermark(ctx, w, h);

  return canvas.toDataURL('image/jpeg', quality);
}

export const dataUrlSizeKb = (dataUrl) => Math.round((dataUrl.length * 3) / 4 / 1024);
