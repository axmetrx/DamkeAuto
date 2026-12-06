// Генерирует supabase/seed.sql из демо-данных src/services/seed.js.
// Запуск: node scripts/gen-seed-sql.mjs
import fs from 'node:fs';
import { buildSeedCars, buildSeedLeads } from '../src/services/seed.js';

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const PRIVATE = ['ownerPrice', 'owner', 'leadId'];
const COLUMNS = ['id', 'status', 'price', 'createdAt', 'updatedAt', 'soldAt'];

const lines = ['-- Демо-данные Damke Avto (сгенерировано scripts/gen-seed-sql.mjs)', ''];
for (const car of buildSeedCars()) {
  const data = Object.fromEntries(Object.entries(car).filter(([k]) => !PRIVATE.includes(k) && !COLUMNS.includes(k)));
  lines.push(
    `insert into public.cars (id, status, price, data, created_at, updated_at, sold_at) values (${q(car.id)}, ${q(car.status)}, ${car.price}, ${q(JSON.stringify(data))}::jsonb, ${q(car.createdAt)}, ${q(car.updatedAt)}, ${q(car.soldAt)});`,
    `insert into public.cars_private (car_id, owner_price, owner, lead_id) values (${q(car.id)}, ${car.ownerPrice}, ${q(JSON.stringify(car.owner || {}))}::jsonb, ${q(car.leadId)});`
  );
}
for (const l of buildSeedLeads()) {
  lines.push(
    `insert into public.leads (id, car_name, year, price, mileage, tariff, name, phone, comment, status, created_at) values (${[l.id, l.carName].map(q).join(', ')}, ${l.year ?? 'null'}, ${l.price ?? 'null'}, ${l.mileage ?? 'null'}, ${[l.tariff, l.name, l.phone, l.comment, l.status, l.createdAt].map(q).join(', ')});`
  );
}
fs.writeFileSync(new URL('../supabase/seed.sql', import.meta.url), lines.join('\n') + '\n');
console.log('supabase/seed.sql:', lines.length - 2, 'statements');
