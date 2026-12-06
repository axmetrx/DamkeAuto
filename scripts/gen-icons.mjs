// Генерация PNG-иконок PWA без сторонних зависимостей (zlib + ручной PNG-энкодер).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

const BLUE = [29, 78, 216], WHITE = [255, 255, 255], LIGHT = [147, 197, 253];

// Возвращает цвет точки в нормализованных координатах (0..1) или null (фон).
function shape(x, y, pad) {
  const s = (v) => (v - pad) / (1 - 2 * pad); // масштаб внутрь безопасной зоны
  const u = s(x), v = s(y);
  // Буква «D»
  const T = 0.16, B = 0.74, L = 0.22, R = 0.80, stem = 0.13;
  const midY = (T + B) / 2, ry = (B - T) / 2, cx = 0.46, rx = R - cx;
  const outer = (u >= L && u <= cx && v >= T && v <= B) ||
    (u > cx && ((u - cx) / rx) ** 2 + ((v - midY) / ry) ** 2 <= 1);
  const iT = T + stem, iB = B - stem, iL = L + stem, irx = rx - stem, iry = ry - stem;
  const inner = (u >= iL && u <= cx && v >= iT && v <= iB) ||
    (u > cx && ((u - cx) / irx) ** 2 + ((v - midY) / iry) ** 2 <= 1);
  if (outer && !inner) return WHITE;
  // Полоса-«дорога» под буквой
  if (u >= L && u <= R && v >= 0.81 && v <= 0.86) return LIGHT;
  return null;
}

function render(size, { pad = 0, radius = 0.22 } = {}) {
  const SS = 4; // суперсэмплинг для сглаживания
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const x = (px + (sx + 0.5) / SS) / size, y = (py + (sy + 0.5) / SS) / size;
        // скруглённый квадрат фона
        const dx = Math.max(radius - x, 0, x - (1 - radius));
        const dy = Math.max(radius - y, 0, y - (1 - radius));
        if (radius && dx * dx + dy * dy > radius * radius) continue;
        const c = shape(x, y, pad) || BLUE;
        r += c[0]; g += c[1]; b += c[2]; a += 255;
      }
      const n = SS * SS, o = py * (size * 4 + 1) + 1 + px * 4;
      const cov = a / 255 || 1;
      raw[o] = r / cov; raw[o + 1] = g / cov; raw[o + 2] = b / cov; raw[o + 3] = a / n;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

const out = new URL('../public/icons/', import.meta.url);
writeFileSync(new URL('icon-192.png', out), render(192));
writeFileSync(new URL('icon-512.png', out), render(512));
writeFileSync(new URL('icon-maskable-512.png', out), render(512, { pad: 0.12, radius: 0 }));
writeFileSync(new URL('apple-touch-icon.png', out), render(180, { radius: 0 }));
console.log('Иконки созданы в public/icons');
