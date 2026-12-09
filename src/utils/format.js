// Форматирование чисел, денег и дат под русскоязычный интерфейс (Кыргызстан).

import { normalizeCar } from './carModels.js';

const nf = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

export const formatNumber = (n) => nf.format(Math.round(Number(n) || 0));

export const formatUSD = (n) => `$${formatNumber(n)}`;

/** Эквивалент в сомах, округлённый до тысячи — так привычнее на рынке. */
export const formatKGS = (usd, rate) => {
  const kgs = Math.round(((Number(usd) || 0) * (Number(rate) || 0)) / 1000) * 1000;
  return `${formatNumber(kgs)} сом`;
};

export const formatKm = (km) => `${formatNumber(km)} км`;

export const formatEngine = (v) => {
  const n = Number(v);
  return n ? `${n.toFixed(1)} л` : '';
};

export function plural(n, [one, few, many]) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export const DAY = 86_400_000;

export const daysBetween = (from, to = Date.now()) =>
  Math.max(0, Math.floor((new Date(to).getTime() - new Date(from).getTime()) / DAY));

export const formatDate = (d) =>
  new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

export const formatDateTime = (d) =>
  new Date(d).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** «Тойота камри 50» → «Toyota Camry 50»: написание приводится к справочнику марок и моделей. */
export const carTitle = (car) => {
  const { brand, model } = normalizeCar(car.brand, car.model);
  return [brand, model].filter(Boolean).join(' ');
};

/** Оставляет только цифры номера; локальный 0XXX XXX XXX → 996XXXXXXXXX. */
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('0') && d.length === 10) d = `996${d.slice(1)}`;
  if (d.length === 9) d = `996${d}`;
  return d;
}

export function formatPhone(raw) {
  const d = normalizePhone(raw);
  if (d.length === 12 && d.startsWith('996')) {
    return `+996 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
  }
  return d ? `+${d}` : '';
}

export const isValidKgPhone = (raw) => /^996\d{9}$/.test(normalizePhone(raw));
