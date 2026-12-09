// Обновляет справочник марок и моделей (src/data/cars.json) из открытой базы cars-base.ru
// (github.com/blanzh/carsBase — данные каталога auto.ru, бесплатная база).
// Запуск: node scripts/update-cars.mjs [путь к уже скачанному cars.json]
import { readFile, writeFile } from 'node:fs/promises';

const SRC = 'https://raw.githubusercontent.com/blanzh/carsBase/master/cars.json';

// Названия марок, как их привыкли писать у нас
const RENAME = { 'Lada (ВАЗ)': 'Lada', 'Li Auto (Lixiang)': 'LiXiang' };

const raw = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], 'utf8'))
  : await (await fetch(SRC)).json();

const cmp = (a, b) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });

// Формат: [[марка, марка_кириллицей, [[модель, модель_кириллицей?], …]], …]
// Кириллицу модели не храним, если она ничего не добавляет (цифры, латиница).
const out = raw
  .filter((b) => b.models?.length)
  .map((b) => {
    const name = RENAME[b.name] || b.name;
    const aliases = [b.cyrillic_name, ...(/\(([^)]+)\)/.exec(b.name)?.slice(1) || []), name !== b.name ? b.name : null]
      .filter((x) => x && x !== name);
    const models = b.models
      .map((m) => (m.cyrillic_name && /[а-яё]/i.test(m.cyrillic_name) && m.cyrillic_name !== m.name ? [m.name, m.cyrillic_name] : [m.name]))
      .sort((x, y) => cmp(x[0], y[0]));
    return [name, [...new Set(aliases)].join('|'), models];
  })
  .sort((a, b) => cmp(a[0], b[0]));

await writeFile(new URL('../src/data/cars.json', import.meta.url), JSON.stringify(out));
console.log(`Марок: ${out.length}, моделей: ${out.reduce((s, b) => s + b[2].length, 0)}`);
