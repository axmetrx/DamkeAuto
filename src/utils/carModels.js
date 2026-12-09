// Справочник всех марок и моделей мира (429 марок, ~5000 моделей) — src/data/cars.json.
// Источник: открытая база cars-base.ru (каталог auto.ru). Обновить: node scripts/update-cars.mjs
// Клиенты выбирают марку и модель из списка, а написание в объявлениях приводится к справочнику:
// «тойота камри 50» → «Toyota Camry 50».

import DATA from '../data/cars.json';
import { ALIASES } from './search.js';

/** Самые частые марки на рынке КР — показываем первыми. */
export const POPULAR_BRANDS = [
  'Toyota', 'Lexus', 'Honda', 'Hyundai', 'Kia', 'Mercedes-Benz', 'BMW', 'Audi', 'Volkswagen', 'Nissan',
  'Mitsubishi', 'Subaru', 'Mazda', 'Chevrolet', 'Daewoo', 'LiXiang', 'BYD', 'Zeekr', 'Geely', 'Chery',
  'Haval', 'Changan', 'Tesla', 'Lada', 'Land Rover', 'Porsche',
];

const lc = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();
const squash = (s) => lc(s).replace(/[\s\-_.]+/g, '');

const BRAND_INFO = new Map(); // марка → { aliases, models: [{ name, ru }] }
const BRAND_KEYS = new Map(); // любое написание марки (сжатое) → марка
for (const [name, aliases, models] of DATA) {
  BRAND_INFO.set(name, { ru: aliases.split('|').find((a) => /[а-яё]/i.test(a)) || '', models: models.map(([n, ru]) => ({ name: n, ru: ru || '' })) });
  for (const a of [name, ...aliases.split('|')]) if (a && !BRAND_KEYS.has(squash(a))) BRAND_KEYS.set(squash(a), name);
}

/** Все марки по алфавиту. */
export const BRANDS = DATA.map((b) => b[0]);
/**
 * Другие известные марки — вторая группа в списке выбора. Только настоящие автопроизводители
 * (в полной базе много тюнинг-ателье и мелких брендов, клиентам они не нужны).
 */
export const OTHER_BRANDS = [
  'Acura', 'Aito', 'Alfa Romeo', 'Aston Martin', 'Avatr', 'Bentley', 'Bestune', 'Buick', 'Cadillac', 'Chrysler',
  'Citroen', 'Daihatsu', 'Datsun', 'Deepal', 'Denza', 'Dodge', 'Dongfeng', 'Exeed', 'FAW', 'Ferrari', 'Fiat',
  'Ford', 'Foton', 'GAC', 'Genesis', 'GMC', 'Great Wall', 'Hongqi', 'Hummer', 'Infiniti', 'Isuzu', 'JAC',
  'Jaecoo', 'Jaguar', 'Jeep', 'JETOUR', 'Jetta', 'Kaiyi', 'KGM', 'Lamborghini', 'Leapmotor', 'Lifan', 'Lincoln',
  'Livan', 'Lynk & Co', 'Maserati', 'Maybach', 'McLaren', 'MG', 'Mini', 'Nio', 'Omoda', 'Opel', 'Peugeot',
  'Polestar', 'Ravon', 'Renault', 'Rolls-Royce', 'SEAT', 'Skoda', 'Smart', 'SsangYong', 'Suzuki', 'Tank',
  'Volvo', 'Voyah', 'Xiaomi', 'Xpeng',
].filter((b) => BRAND_INFO.has(b) && !POPULAR_BRANDS.includes(b));

/** Модели марки по алфавиту (пустой массив, если марки нет в справочнике). */
export const modelsOf = (brand) => BRAND_INFO.get(brand)?.models.map((m) => m.name) || [];

/** Русское название модели («Camry» → «Камри») — для поиска. */
export function cyrillicOf(brand, model) {
  const b = BRAND_INFO.get(brand);
  if (!b) return '';
  const m = b.models.find((x) => lc(x.name) === lc(model));
  return [b.ru, m?.ru].filter(Boolean).join(' ');
}

/** «Land Rover Range Rover 2» → { brand: 'Land Rover', model: 'Range Rover 2' } — учитывает марки из нескольких слов. */
export function splitCarName(name) {
  const s = String(name || '').trim();
  const words = s.split(/\s+/);
  for (let n = Math.min(4, words.length); n >= 1; n--) {
    const brand = BRAND_KEYS.get(squash(words.slice(0, n).join(' ')));
    if (brand) return { brand, model: words.slice(n).join(' ') };
  }
  return { brand: words[0] || '', model: words.slice(1).join(' ') };
}

/* ── Приведение написания к справочнику ── */

/** Короткие народные названия → полное название модели. */
const MODEL_SHORT = { prado: 'land cruiser prado' };

/** Русское начало строки → латиница по словарю синонимов («камри 50» → «camry 50»). */
function delocalize(s) {
  const t = lc(s);
  let hit = [...ALIASES]
    .sort((a, b) => b[0].length - a[0].length)
    .find(([ru]) => t === ru || t.startsWith(`${ru} `) || (t.startsWith(ru) && /^[а-я]+$/.test(t.split(' ')[0])));
  if (!hit) return t;
  if (MODEL_SHORT[hit[1]]) hit = [hit[0], MODEL_SHORT[hit[1]]];
  const restStart = hit[0].includes(' ') ? hit[0].length : t.split(' ')[0].length;
  return `${hit[1]}${t.slice(restStart)}`;
}

/** Каноническая марка: «тойота», «TOYOTA», «мерс», «Лада» → Toyota / Mercedes-Benz / Lada. Неизвестная — как есть. */
export function canonBrand(brand) {
  const raw = String(brand || '').trim();
  if (!raw) return '';
  const variants = [raw, delocalize(raw)];
  for (const v of variants) {
    const exact = BRAND_KEYS.get(squash(v));
    if (exact) return exact;
  }
  // сокращения («мерс», «фольц») — только среди популярных, чтобы не промахнуться
  for (const v of variants) {
    const k = squash(v);
    if (k.length < 3) continue;
    const found = POPULAR_BRANDS.find((b) => squash(b).startsWith(k));
    if (found) return found;
  }
  return raw;
}

/** Каноническая модель: «камри 50» → «Camry 50», «rav4» → «RAV4». Неизвестная — как есть. */
export function canonModel(brand, model) {
  const raw = String(model || '').trim();
  const list = BRAND_INFO.get(brand)?.models;
  if (!raw || !list) return raw;
  for (const [i, variant] of [lc(raw), delocalize(raw)].entries()) {
    let best = null;
    let bestLen = 0;
    for (const m of list) {
      for (const key of [m.name, m.ru]) {
        const k = lc(key);
        if (k && k.length > bestLen && (variant === k || variant.startsWith(`${k} `))) {
          best = m.name;
          bestLen = k.length;
        }
      }
    }
    if (best) return `${best}${(i === 0 ? raw : variant).slice(bestLen)}`;
  }
  return raw;
}

const cache = new Map();
/** { brand, model } в каноническом написании. */
export function normalizeCar(brand, model) {
  const key = `${brand}\u0000${model}`;
  if (!cache.has(key)) {
    const b = canonBrand(brand);
    cache.set(key, { brand: b, model: canonModel(b, model) });
  }
  return cache.get(key);
}

/**
 * Базовая модель для фильтра каталога: «Camry 70» → «Camry», «Land Cruiser Prado 150» → «Land Cruiser Prado».
 * Если модели нет в справочнике — возвращается как есть.
 */
export function baseModel(brand, model) {
  const m = String(model || '').trim();
  const known = modelsOf(brand)
    .filter((k) => lc(m) === lc(k) || lc(m).startsWith(`${lc(k)} `))
    .sort((a, b) => b.length - a.length)[0];
  if (known) return known;
  // Mercedes: «E 200», «S500 4MATIC», «E-Class» → E-Класс / S-Класс
  const mb = brand === 'Mercedes-Benz' && m.match(/^([ABCEGSV])(?:[\s-]?\d|[\s-]?(?:class|класс)\b)/i);
  if (mb) {
    const cls = `${mb[1].toUpperCase()}-Класс`;
    if (modelsOf(brand).includes(cls)) return cls;
  }
  return m;
}
