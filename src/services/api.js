/**
 * Сервисный слой данных Damke Auto.
 *
 * Весь UI работает ТОЛЬКО через функции этого модуля и всегда получает Promise.
 * Два режима:
 *  - Supabase (если заданы VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY) — общая облачная база,
 *    фото в Storage, вход админа по email и паролю. Схема: supabase/migrations/001_init.sql.
 *  - Демо (без ключей) — всё хранится в localStorage этого браузера, вход по PIN.
 */
import { buildSeedCars, buildSeedLeads } from './seed.js';
import { LEAD_PHOTO_BUCKET, PHOTO_BUCKET, supabase as sb } from './supabase.js';

/** 'supabase' — облачная база, 'local' — демо-режим в браузере. */
export const BACKEND = sb ? 'supabase' : 'local';

const PREFIX = 'damke.v1.';
const TABLES = { cars: 'cars', leads: 'leads' };
const SETTINGS_KEY = `${PREFIX}settings`;
const SEEDED_KEY = `${PREFIX}seeded`;
const AUTH_KEY = `${PREFIX}auth`;

export const STATUSES = {
  sale: { label: 'В продаже', tone: 'green' },
  sold: { label: 'Продано', tone: 'red' },
};
export const STATUS_ORDER = ['sale', 'sold'];

/** Статуса «Бронь» больше нет: старые записи с ним показываем как «В продаже». */
const liveStatus = (s) => (s === 'sold' ? 'sold' : 'sale');
const withLiveStatus = (car) => (car && car.status !== liveStatus(car.status) ? { ...car, status: liveStatus(car.status) } : car);

export const TARIFFS = {
  review: { label: 'Рекламный видеообзор', short: 'Видеообзор' },
  commission: { label: 'Продажа под ключ (Комиссия)', short: 'Комиссия' },
};

export const LEAD_STATUSES = {
  new: 'Новая',
  in_work: 'В работе',
  converted: 'В каталоге',
  closed: 'Закрыта',
};

export const DEFAULT_SETTINGS = {
  whatsapp: '996700123456',
  usdRate: 87.5,
  instagram: 'damke_auto',
  tiktok: 'damke_auto',
  telegram: 'damke_auto',
  address: 'Бишкек — адрес площадки отправим в WhatsApp',
  workHours: 'Ежедневно 10:00–19:00',
  reviewPrice: 'от 5 000 сом',
  commissionPrice: 'от 2% от цены продажи',
  pin: '7777',
};

export class ApiError extends Error {
  constructor(message, code = 'ERROR') {
    super(message);
    this.code = code;
  }
}

/* ---------- Адаптер хранилища (localStorage) ---------- */

const isQuotaError = (e) =>
  e instanceof DOMException && (e.code === 22 || e.code === 1014 || /quota/i.test(e.name));

const localAdapter = {
  readRaw(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },
  writeRaw(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      if (isQuotaError(e)) {
        throw new ApiError(
          'Память демо-режима заполнена. Удалите старые авто или фото, либо подключите облачную базу (Supabase).',
          'QUOTA'
        );
      }
      throw e;
    }
  },
  async list(table) {
    return this.readRaw(PREFIX + table, []);
  },
  async get(table, id) {
    return (await this.list(table)).find((r) => r.id === id) || null;
  },
  async put(table, record) {
    const rows = await this.list(table);
    const i = rows.findIndex((r) => r.id === record.id);
    if (i >= 0) rows[i] = record;
    else rows.unshift(record);
    this.writeRaw(PREFIX + table, rows);
    return record;
  },
  async remove(table, id) {
    const rows = await this.list(table);
    this.writeRaw(PREFIX + table, rows.filter((r) => r.id !== id));
  },
  async replaceAll(table, rows) {
    this.writeRaw(PREFIX + table, rows);
  },
};

const db = localAdapter;

/* ---------- Подписка на изменения (обновление экранов) ---------- */

const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const emit = () => listeners.forEach((fn) => fn());

if (typeof window !== 'undefined') {
  // изменения из другой вкладки
  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith(PREFIX)) emit();
  });
}

/* ---------- Инициализация демо-данных ---------- */

// Версия демо-фото: при замене файлов в public/cars поднимите число —
// у демо-машин заменятся только демо-картинки, фото, загруженные владельцем, не трогаются.
const ART_VERSION = '3';
const ART_KEY = `${PREFIX}art`;

function refreshSeedArt() {
  if (localStorage.getItem(ART_KEY) === ART_VERSION) return;
  const cars = db.readRaw(PREFIX + TABLES.cars, null);
  if (Array.isArray(cars)) {
    const fresh = new Map(buildSeedCars().map((c) => [c.id, c.photos]));
    const isDemo = (src) => String(src).startsWith('data:image/svg+xml') || String(src).startsWith('cars/');
    const isGenerated = (c) => c.photos?.length && c.photos.every((p) => isDemo(p.src));
    let changed = false;
    const next = cars.map((c) => {
      if (!fresh.has(c.id) || !isGenerated(c)) return c;
      changed = true;
      return { ...c, photos: fresh.get(c.id) };
    });
    if (changed) db.writeRaw(PREFIX + TABLES.cars, next);
  }
  localStorage.setItem(ART_KEY, ART_VERSION);
}

function ensureSeed() {
  if (!localStorage.getItem(SEEDED_KEY)) {
    db.writeRaw(PREFIX + TABLES.cars, buildSeedCars());
    db.writeRaw(PREFIX + TABLES.leads, buildSeedLeads());
    localStorage.setItem(SEEDED_KEY, new Date().toISOString());
  }
  try {
    refreshSeedArt();
  } catch {
    /* нехватка места — оставим старые картинки */
  }
}

export async function resetDemoData() {
  if (sb) throw new ApiError('В облачном режиме сброс отключён — удаляйте авто вручную');
  localStorage.removeItem(SEEDED_KEY);
  ensureSeed();
  emit();
}

const uid = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`)
    .replace(/-/g, '')
    .slice(0, 12);

/* ---------- Supabase: преобразование строк и ошибки ---------- */

function sbError(error) {
  if (/JWT|not authorized|permission denied|row-level security/i.test(error.message || '')) {
    return new ApiError('Нет доступа — войдите в админку заново', 'AUTH');
  }
  if (/Failed to fetch|NetworkError/i.test(error.message || '')) {
    return new ApiError('Нет связи с сервером. Проверьте интернет и повторите.', 'NETWORK');
  }
  return new ApiError(error.message || 'Ошибка сервера');
}

async function sbq(promise) {
  let res;
  try {
    res = await promise;
  } catch (e) {
    throw sbError(e);
  }
  if (res.error) throw sbError(res.error);
  return res.data;
}

const CAR_COLUMNS = ['id', 'status', 'price', 'createdAt', 'updatedAt', 'soldAt'];

function rowToCar(row) {
  const priv = Array.isArray(row.cars_private) ? row.cars_private[0] : row.cars_private;
  const car = {
    ...row.data,
    id: row.id,
    status: liveStatus(row.status),
    price: row.price,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    soldAt: row.sold_at,
  };
  if (priv) Object.assign(car, { ownerPrice: priv.owner_price, owner: priv.owner, leadId: priv.lead_id });
  return car;
}

const rowToLead = (r) => ({
  id: r.id,
  carName: r.car_name,
  year: r.year,
  price: r.price,
  mileage: r.mileage,
  tariff: r.tariff,
  name: r.name,
  phone: r.phone,
  comment: r.comment,
  status: r.status,
  carId: r.car_id,
  photos: (r.photos || []).map((path) => ({ path, src: null, watermarked: true })),
  createdAt: r.created_at,
});

/** Фото из формы приходят как data:URL (уже сжаты и с водяным знаком) — заливаем в Storage. */
async function uploadPhotos(carId, photos = []) {
  return Promise.all(
    photos.map(async (p) => {
      if (!String(p.src).startsWith('data:')) return p;
      const blob = await (await fetch(p.src)).blob();
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${carId}/${uid()}.${ext}`;
      await sbq(sb.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type, upsert: false }));
      const { data } = sb.storage.from(PHOTO_BUCKET).getPublicUrl(path);
      return { ...p, src: data.publicUrl, path };
    })
  );
}

async function removePhotoFiles(paths) {
  if (!paths.length) return;
  try {
    await sb.storage.from(PHOTO_BUCKET).remove(paths);
  } catch {
    /* файл уже удалён — не страшно */
  }
}

const photoPaths = (car) => (car?.photos || []).map((p) => p.path).filter(Boolean);

/* ---------- Автомобили ---------- */

const PRIVATE_FIELDS = ['ownerPrice', 'owner', 'leadId'];

const toPublic = (car) => {
  const copy = { ...car };
  PRIVATE_FIELDS.forEach((f) => delete copy[f]);
  return copy;
};

export const commissionOf = (car) => Math.max(0, (Number(car.price) || 0) - (Number(car.ownerPrice) || 0));

const sortByDate = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

/** Каталог для посетителей: без цены хозяина, контактов и комиссии. */
export async function listPublicCars() {
  if (sb) {
    const rows = await sbq(sb.from('cars').select('*').order('created_at', { ascending: false }));
    return rows.map(rowToCar);
  }
  ensureSeed();
  return (await db.list(TABLES.cars)).sort(sortByDate).map(withLiveStatus).map(toPublic);
}

export async function getPublicCar(id) {
  if (sb) {
    const row = await sbq(sb.from('cars').select('*').eq('id', id).maybeSingle());
    return row ? rowToCar(row) : null;
  }
  ensureSeed();
  const car = await db.get(TABLES.cars, id);
  return car ? toPublic(withLiveStatus(car)) : null;
}

/** Полные данные — только для админки. */
export async function listCars() {
  requireAuth();
  if (sb) {
    const rows = await sbq(sb.from('cars').select('*, cars_private(*)').order('created_at', { ascending: false }));
    return rows.map(rowToCar);
  }
  ensureSeed();
  return (await db.list(TABLES.cars)).sort(sortByDate).map(withLiveStatus);
}

export async function getCar(id) {
  requireAuth();
  if (sb) {
    const row = await sbq(sb.from('cars').select('*, cars_private(*)').eq('id', id).maybeSingle());
    return row ? rowToCar(row) : null;
  }
  ensureSeed();
  return withLiveStatus(await db.get(TABLES.cars, id));
}

function validateCar(car) {
  if (!car.brand?.trim() || !car.model?.trim()) throw new ApiError('Укажите марку и модель');
  const year = Number(car.year);
  if (!year || year < 1970 || year > new Date().getFullYear() + 1) throw new ApiError('Проверьте год выпуска');
  if (!(Number(car.price) > 0)) throw new ApiError('Укажите цену продажи');
  if (!(Number(car.ownerPrice) > 0)) throw new ApiError('Укажите цену хозяина на руки');
}

export async function saveCar(input) {
  requireAuth();
  validateCar(input);
  const now = new Date().toISOString();
  const existing = input.id ? await (sb ? getCar(input.id) : db.get(TABLES.cars, input.id)) : null;
  const car = {
    ...existing,
    ...input,
    id: input.id || uid(),
    year: Number(input.year),
    mileage: Number(input.mileage) || 0,
    engine: Number(input.engine) || 0,
    price: Number(input.price),
    ownerPrice: Number(input.ownerPrice),
    status: input.status || existing?.status || 'sale',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    soldAt: existing?.soldAt || null,
  };
  if (sb) {
    car.photos = await uploadPhotos(car.id, car.photos);
    const keep = new Set(photoPaths(car));
    const data = Object.fromEntries(
      Object.entries(car).filter(([k]) => !CAR_COLUMNS.includes(k) && !PRIVATE_FIELDS.includes(k))
    );
    await sbq(
      sb.from('cars').upsert({
        id: car.id,
        status: car.status,
        price: car.price,
        data,
        created_at: car.createdAt,
        updated_at: car.updatedAt,
        sold_at: car.soldAt,
      })
    );
    await sbq(
      sb.from('cars_private').upsert({
        car_id: car.id,
        owner_price: car.ownerPrice,
        owner: car.owner || {},
        lead_id: car.leadId || null,
      })
    );
    await removePhotoFiles(photoPaths(existing).filter((p) => !keep.has(p)));
  } else {
    await db.put(TABLES.cars, car);
  }
  emit();
  return car;
}

export async function setCarStatus(id, status) {
  requireAuth();
  if (!STATUSES[status]) throw new ApiError('Неизвестный статус');
  const car = sb ? await getCar(id) : await db.get(TABLES.cars, id);
  if (!car) throw new ApiError('Авто не найдено', 'NOT_FOUND');
  const now = new Date().toISOString();
  const next = {
    ...car,
    status,
    updatedAt: now,
    soldAt: status === 'sold' ? car.soldAt || now : null,
  };
  if (sb) {
    await sbq(sb.from('cars').update({ status, updated_at: now, sold_at: next.soldAt }).eq('id', id));
  } else {
    await db.put(TABLES.cars, next);
  }
  emit();
  return next;
}

export async function deleteCar(id) {
  requireAuth();
  if (sb) {
    const car = await getCar(id);
    await sbq(sb.from('cars').delete().eq('id', id));
    await removePhotoFiles(photoPaths(car));
  } else {
    await db.remove(TABLES.cars, id);
  }
  emit();
}

/** Сводка для склада. */
export function stockSummary(cars) {
  const now = new Date();
  const active = cars.filter((c) => c.status !== 'sold');
  const soldThisMonth = cars.filter((c) => {
    if (c.status !== 'sold' || !c.soldAt) return false;
    const d = new Date(c.soldAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });
  return {
    onSale: cars.filter((c) => c.status === 'sale').length,
    commissionInWork: active.reduce((s, c) => s + commissionOf(c), 0),
    earnedThisMonth: soldThisMonth.reduce((s, c) => s + commissionOf(c), 0),
    soldThisMonth: soldThisMonth.length,
  };
}

/* ---------- Заявки от владельцев ---------- */

export const MAX_LEAD_PHOTOS = 10;

/** Фото заявок лежат в закрытом бакете — админу выдаём временные ссылки (1 час). */
async function signLeadPhotos(leads) {
  const paths = leads.flatMap((l) => l.photos.map((p) => p.path));
  if (!paths.length) return leads;
  const signed = await sbq(sb.storage.from(LEAD_PHOTO_BUCKET).createSignedUrls(paths, 3600));
  const urls = new Map(signed.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
  return leads.map((l) => ({
    ...l,
    photos: l.photos.map((p) => ({ ...p, src: urls.get(p.path) || null })).filter((p) => p.src),
  }));
}

/**
 * input.photos — массив сжатых фото (dataURL), не больше MAX_LEAD_PHOTOS.
 * onProgress(done, total) — для индикатора загрузки фото.
 */
export async function createLead(input, { onProgress } = {}) {
  if (!sb) ensureSeed();
  if (!input.carName?.trim()) throw new ApiError('Укажите марку и модель');
  if (!input.name?.trim()) throw new ApiError('Укажите имя');
  if (!/^996\d{9}$/.test(input.phone || '')) throw new ApiError('Проверьте номер WhatsApp');
  if (!TARIFFS[input.tariff]) throw new ApiError('Выберите тариф');
  const photoData = (input.photos || []).slice(0, MAX_LEAD_PHOTOS);
  const lead = {
    id: uid(),
    carName: input.carName.trim(),
    year: Number(input.year) || null,
    price: Number(input.price) || null,
    mileage: Number(input.mileage) || null,
    tariff: input.tariff,
    name: input.name.trim(),
    phone: input.phone,
    comment: input.comment?.trim() || '',
    status: 'new',
    createdAt: new Date().toISOString(),
    carId: null,
    photos: photoData.map((src) => ({ src, watermarked: true })),
  };
  if (sb) {
    const paths = [];
    for (const [i, src] of photoData.entries()) {
      const blob = await (await fetch(src)).blob();
      const path = `${lead.id}/${i + 1}.jpg`;
      await sbq(sb.storage.from(LEAD_PHOTO_BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: false }));
      paths.push(path);
      onProgress?.(i + 1, photoData.length);
    }
    // без .select(): посетитель может только отправить заявку, читать заявки ему нельзя
    await sbq(
      sb.from('leads').insert({
        id: lead.id,
        car_name: lead.carName,
        year: lead.year,
        price: lead.price,
        mileage: lead.mileage,
        tariff: lead.tariff,
        name: lead.name,
        phone: lead.phone,
        comment: lead.comment,
        photos: paths,
      })
    );
  } else {
    await db.put(TABLES.leads, lead);
  }
  emit();
  return lead;
}

export async function listLeads() {
  requireAuth();
  if (sb) {
    const rows = await sbq(sb.from('leads').select('*').order('created_at', { ascending: false }));
    return signLeadPhotos(rows.map(rowToLead));
  }
  ensureSeed();
  return (await db.list(TABLES.leads)).sort(sortByDate);
}

export async function getLead(id) {
  requireAuth();
  if (sb) {
    const row = await sbq(sb.from('leads').select('*').eq('id', id).maybeSingle());
    return row ? (await signLeadPhotos([rowToLead(row)]))[0] : null;
  }
  return db.get(TABLES.leads, id);
}

export async function updateLead(id, patch) {
  requireAuth();
  if (sb) {
    const row = {};
    if (patch.status) row.status = patch.status;
    if ('carId' in patch) row.car_id = patch.carId;
    const updated = await sbq(sb.from('leads').update(row).eq('id', id).select().maybeSingle());
    if (!updated) throw new ApiError('Заявка не найдена', 'NOT_FOUND');
    emit();
    return rowToLead(updated);
  }
  const lead = await db.get(TABLES.leads, id);
  if (!lead) throw new ApiError('Заявка не найдена', 'NOT_FOUND');
  const next = { ...lead, ...patch };
  await db.put(TABLES.leads, next);
  emit();
  return next;
}

export async function deleteLead(id) {
  requireAuth();
  if (sb) {
    const row = await sbq(sb.from('leads').select('photos').eq('id', id).maybeSingle());
    await sbq(sb.from('leads').delete().eq('id', id));
    if (row?.photos?.length) {
      try {
        await sb.storage.from(LEAD_PHOTO_BUCKET).remove(row.photos);
      } catch {
        /* файлы уже удалены */
      }
    }
  } else {
    await db.remove(TABLES.leads, id);
  }
  emit();
}

/* ---------- Настройки ---------- */

export async function getSettings() {
  if (sb) {
    const row = await sbq(sb.from('settings').select('data').eq('id', 1).maybeSingle());
    const { pin, ...defaults } = DEFAULT_SETTINGS; // PIN в облачном режиме не нужен — вход по паролю
    return { ...defaults, ...(row?.data || {}) };
  }
  return { ...DEFAULT_SETTINGS, ...db.readRaw(SETTINGS_KEY, {}) };
}

export async function saveSettings(patch) {
  requireAuth();
  const next = { ...(await getSettings()), ...patch };
  if (!(Number(next.usdRate) > 0)) throw new ApiError('Укажите курс доллара');
  next.usdRate = Number(next.usdRate);
  if (sb) {
    delete next.pin;
    await sbq(sb.from('settings').update({ data: next, updated_at: new Date().toISOString() }).eq('id', 1));
  } else {
    if (!/^\d{4,8}$/.test(String(next.pin))) throw new ApiError('PIN — от 4 до 8 цифр');
    db.writeRaw(SETTINGS_KEY, next);
  }
  emit();
  return next;
}

/** Размер данных демо-режима в localStorage (примерно, КБ). */
export function storageUsageKb() {
  let total = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(PREFIX)) total += (localStorage.getItem(k) || '').length * 2;
  }
  return Math.round(total / 1024);
}

/* ---------- Авторизация ---------- */
// Демо: PIN из настроек, флаг в sessionStorage.
// Supabase: email + пароль, доступ только у пользователей из таблицы public.admins.

const auth = { admin: false, email: '', ready: !sb };

async function refreshAdmin(session) {
  if (!session) {
    Object.assign(auth, { admin: false, email: '', ready: true });
    return emit();
  }
  const { data } = await sb.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle();
  Object.assign(auth, { admin: Boolean(data), email: session.user.email || '', ready: true });
  emit();
}

if (sb) {
  // при старте — проверяем сохранённую сессию
  sb.auth
    .getSession()
    .then(({ data }) => refreshAdmin(data.session))
    .catch(() => refreshAdmin(null));
  // вход/выход/обновление токена; вызов Supabase внутри колбэка откладываем — иначе возможна взаимоблокировка клиента
  sb.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION') return;
    setTimeout(() => refreshAdmin(session), 0);
  });
}

export function isAuthed() {
  return sb ? auth.admin : sessionStorage.getItem(AUTH_KEY) === '1';
}

/** false, пока Supabase не проверил сохранённую сессию (чтобы не мигал экран входа). */
export const isAuthReady = () => auth.ready;
export const authEmail = () => auth.email;

function requireAuth() {
  if (!isAuthed()) throw new ApiError('Требуется вход', 'AUTH');
}

/** Демо: login(pin). Supabase: login(email, password). */
export async function login(pinOrEmail, password) {
  if (sb) {
    const { data, error } = await sb.auth.signInWithPassword({ email: String(pinOrEmail).trim(), password });
    if (error) throw new ApiError(/invalid/i.test(error.message) ? 'Неверный email или пароль' : error.message, 'AUTH');
    await refreshAdmin(data.session);
    if (!auth.admin) {
      await sb.auth.signOut();
      throw new ApiError('У этого аккаунта нет доступа к админке', 'AUTH');
    }
    return true;
  }
  const { pin: valid } = await getSettings();
  if (String(pinOrEmail) !== String(valid)) throw new ApiError('Неверный PIN', 'AUTH');
  sessionStorage.setItem(AUTH_KEY, '1');
  emit();
  return true;
}

export async function logout() {
  if (sb) await sb.auth.signOut();
  else sessionStorage.removeItem(AUTH_KEY);
  emit();
}
