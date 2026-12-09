// Справочник марок и моделей — чтобы клиенты выбирали из списка, а не писали «камри 50» как получится.
import { ALIASES } from './search.js';

// Порядок марок: сначала самые частые на рынке КР, дальше по алфавиту.

export const CAR_MODELS = {
  Toyota: [
    'Camry', 'Corolla', 'Prius', 'RAV4', 'Land Cruiser', 'Land Cruiser Prado', 'Highlander', 'Alphard',
    'Estima', 'Avalon', 'Venza', 'Harrier', 'Ipsum', 'Noah', 'Voxy', 'Sienna', 'Mark II', 'Mark X', 'Crown',
    'Auris', 'Vitz', 'Yaris', 'Wish', 'Allion', 'Premio', 'Aqua', 'C-HR', 'Fortuner', 'Hilux', 'Tundra',
    'Tacoma', '4Runner', 'Sequoia', 'FJ Cruiser', 'bZ4X', 'Sai',
  ],
  Lexus: ['RX', 'ES', 'GX', 'LX', 'NX', 'IS', 'GS', 'LS', 'UX', 'CT', 'RC', 'LM'],
  Honda: [
    'Fit', 'Jazz', 'Civic', 'Accord', 'CR-V', 'HR-V', 'Odyssey', 'Stepwgn', 'Stream', 'Elysion', 'Insight',
    'Freed', 'Vezel', 'Pilot', 'Inspire', 'Shuttle', 'e:NS1', 'e:NP1', 'M-NV',
  ],
  Hyundai: [
    'Sonata', 'Elantra', 'Avante', 'Accent', 'Solaris', 'Tucson', 'Santa Fe', 'Palisade', 'Grandeur', 'Creta',
    'Starex', 'Staria', 'Porter', 'i30', 'i40', 'Ioniq', 'Ioniq 5', 'Ioniq 6', 'Kona', 'Venue', 'Genesis',
  ],
  Kia: [
    'K5', 'K7', 'K8', 'K3', 'Optima', 'Rio', 'Cerato', 'Sportage', 'Sorento', 'Carnival', 'Seltos', 'Soul',
    'Mohave', 'Stinger', 'Morning', 'Ray', 'Niro', 'EV6', 'EV9', 'Bongo',
  ],
  'Mercedes-Benz': [
    'A-Class', 'C-Class', 'E-Class', 'S-Class', 'CLA', 'CLS', 'GLA', 'GLC', 'GLE', 'GLS', 'G-Class', 'ML',
    'GL', 'V-Class', 'Vito', 'Sprinter', 'EQE', 'EQS',
  ],
  BMW: ['1 Series', '3 Series', '5 Series', '7 Series', 'X1', 'X3', 'X4', 'X5', 'X6', 'X7', 'i3', 'iX', 'i4', 'M5'],
  Audi: ['A3', 'A4', 'A6', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'e-tron', 'Q4 e-tron'],
  Volkswagen: ['Passat', 'Passat CC', 'Jetta', 'Golf', 'Polo', 'Tiguan', 'Touareg', 'Touran', 'Sharan', 'Multivan', 'Transporter', 'ID.4', 'ID.6'],
  Nissan: [
    'Teana', 'Altima', 'X-Trail', 'Qashqai', 'Murano', 'Pathfinder', 'Patrol', 'Juke', 'Note', 'Tiida',
    'Almera', 'Sunny', 'Serena', 'Elgrand', 'Leaf', 'Cube', 'March', 'Primera', 'Navara',
  ],
  Mitsubishi: ['Outlander', 'Pajero', 'Pajero Sport', 'Lancer', 'ASX', 'Delica', 'Galant', 'L200', 'Eclipse Cross', 'Colt'],
  Subaru: ['Forester', 'Outback', 'Legacy', 'Impreza', 'XV', 'Tribeca', 'Levorg'],
  Mazda: ['Mazda3', 'Mazda6', 'CX-5', 'CX-7', 'CX-9', 'CX-30', 'Demio', 'MPV', 'Premacy', 'Tribute'],
  Chevrolet: ['Malibu', 'Cruze', 'Cobalt', 'Lacetti', 'Spark', 'Captiva', 'Tracker', 'Equinox', 'Tahoe', 'Nexia', 'Gentra', 'Damas', 'Onix', 'Monza', 'Bolt'],
  Daewoo: ['Matiz', 'Nexia', 'Gentra', 'Lacetti', 'Damas', 'Labo', 'Lanos'],
  LiXiang: ['L6', 'L7', 'L8', 'L9', 'One', 'Mega'],
  BYD: ['Song Plus', 'Song L', 'Han', 'Tang', 'Qin Plus', 'Seal', 'Atto 3', 'Yuan Plus', 'Dolphin', 'Destroyer 05', 'Seagull'],
  Zeekr: ['001', '007', '009', 'X', '7X'],
  Geely: ['Monjaro', 'Coolray', 'Atlas', 'Tugella', 'Emgrand', 'Okavango', 'Galaxy L7', 'Preface'],
  Chery: ['Tiggo 4', 'Tiggo 7', 'Tiggo 8', 'Arrizo 8', 'Omoda C5'],
  Haval: ['Jolion', 'H6', 'F7', 'Dargo', 'H9', 'M6'],
  Changan: ['CS35 Plus', 'CS55 Plus', 'CS75 Plus', 'UNI-K', 'UNI-V', 'Eado'],
  Tesla: ['Model 3', 'Model Y', 'Model S', 'Model X'],
  Lada: ['Granta', 'Vesta', 'Priora', 'Kalina', 'Niva', 'Niva Travel', 'Largus', 'XRAY', '2107', '2114'],
  Genesis: ['G70', 'G80', 'G90', 'GV70', 'GV80'],
  Infiniti: ['QX50', 'QX56', 'QX60', 'QX70', 'QX80', 'FX35', 'G25', 'Q50'],
  Acura: ['MDX', 'RDX', 'TLX', 'TSX'],
  Suzuki: ['Swift', 'Vitara', 'Grand Vitara', 'SX4', 'Jimny'],
  Ford: ['Focus', 'Fusion', 'Mondeo', 'Escape', 'Explorer', 'Edge', 'Transit', 'Ranger', 'Mustang'],
  Opel: ['Astra', 'Vectra', 'Zafira', 'Omega', 'Corsa', 'Insignia'],
  Skoda: ['Octavia', 'Superb', 'Rapid', 'Kodiaq', 'Karoq'],
  Volvo: ['XC60', 'XC90', 'XC40', 'S60', 'S80', 'S90'],
  'Land Rover': ['Range Rover', 'Range Rover Sport', 'Range Rover Evoque', 'Range Rover Velar', 'Discovery', 'Discovery Sport', 'Defender'],
  Porsche: ['Cayenne', 'Macan', 'Panamera', 'Taycan', '911'],
  Jeep: ['Grand Cherokee', 'Cherokee', 'Compass', 'Wrangler'],
  SsangYong: ['Rexton', 'Kyron', 'Actyon', 'Tivoli', 'Korando'],
  Renault: ['Logan', 'Duster', 'Sandero', 'Megane', 'Kaptur', 'Arkana'],
  Peugeot: ['301', '308', '408', '3008', '5008'],
  Daihatsu: ['Terios', 'Move', 'Tanto', 'Mira'],
};

export const BRANDS = Object.keys(CAR_MODELS);

/** Модели марки (пустой массив, если марки нет в справочнике). */
export const modelsOf = (brand) => CAR_MODELS[brand] || [];

/** «Land Rover Range Rover 2» → { brand: 'Land Rover', model: 'Range Rover 2' } — учитывает марки из двух слов. */
export function splitCarName(name) {
  const s = String(name || '').trim();
  const brand = [...BRANDS]
    .sort((a, b) => b.length - a.length)
    .find((b) => s.toLowerCase() === b.toLowerCase() || s.toLowerCase().startsWith(`${b.toLowerCase()} `));
  if (brand) return { brand, model: s.slice(brand.length).trim() };
  const [first = '', ...rest] = s.split(/\s+/);
  return { brand: first, model: rest.join(' ') };
}

/**
 * Базовая модель для фильтра каталога: «Camry 70» → «Camry», «Land Cruiser Prado 150» → «Land Cruiser Prado».
 * Если модели нет в справочнике — возвращается как есть.
 */
export function baseModel(brand, model) {
  const m = String(model || '').trim();
  const known = modelsOf(brand)
    .filter((k) => m.toLowerCase() === k.toLowerCase() || m.toLowerCase().startsWith(`${k.toLowerCase()} `))
    .sort((a, b) => b.length - a.length)[0];
  if (known) return known;
  // Mercedes: «E 200», «S500 4MATIC» → E-Class / S-Class
  const mb = brand === 'Mercedes-Benz' && m.match(/^([ACESGV])[\s-]?\d/i);
  if (mb) return `${mb[1].toUpperCase()}-Class`;
  return m;
}

/* ── Приведение написания к справочнику: «тойота» → Toyota, «камри 50» → Camry 50 ── */

const lc = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').trim();

/** Короткие народные названия → полное название модели. */
const MODEL_SHORT = { prado: 'land cruiser prado', 'g-class': 'g-class' };

/** Переводит русское начало строки в латиницу по словарю синонимов («камри 50» → «camry 50»). */
function delocalize(s) {
  const t = lc(s);
  let hit = [...ALIASES]
    .sort((a, b) => b[0].length - a[0].length)
    .find(([ru]) => t === ru || t.startsWith(`${ru} `) || (t.startsWith(ru) && /^[а-я]+$/.test(t.split(' ')[0])));
  if (!hit) return t;
  if (MODEL_SHORT[hit[1]]) hit = [hit[0], MODEL_SHORT[hit[1]]];
  const first = t.split(' ')[0];
  const restStart = hit[0].includes(' ') ? hit[0].length : first.length;
  return `${hit[1]}${t.slice(restStart)}`;
}

/** Каноническая марка: «тойота», «TOYOTA», «мерс» → Toyota / Mercedes-Benz. Неизвестная — как есть. */
export function canonBrand(brand) {
  const raw = String(brand || '').trim();
  if (!raw) return '';
  for (const variant of [lc(raw), delocalize(raw)]) {
    const v = variant.replace(/[\s-]+/g, '');
    const found = BRANDS.find((b) => {
      const k = b.toLowerCase().replace(/[\s-]+/g, '');
      return k === v || (v.length >= 3 && k.startsWith(v));
    });
    if (found) return found;
  }
  return raw;
}

/** Каноническая модель: «камри 50» → «Camry 50», «rav4» → «RAV4». Неизвестная — как есть. */
export function canonModel(brand, model) {
  const raw = String(model || '').trim();
  const list = modelsOf(brand);
  for (const [i, variant] of [lc(raw), delocalize(raw)].entries()) {
    const known = list
      .filter((k) => variant === k.toLowerCase() || variant.startsWith(`${k.toLowerCase()} `))
      .sort((a, b) => b.length - a.length)[0];
    if (known) return `${known}${(i === 0 ? raw : variant).slice(known.length)}`;
  }
  return raw;
}

/** { brand, model } в каноническом написании. */
export function normalizeCar(brand, model) {
  const b = canonBrand(brand);
  return { brand: b, model: canonModel(b, model) };
}
