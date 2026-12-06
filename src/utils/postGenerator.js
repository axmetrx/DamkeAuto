// Генератор продающих постов для Instagram, TikTok, Telegram и Mashina.kg.
import { carTitle, formatEngine, formatKGS, formatKm, formatPhone, formatUSD } from './format.js';
import { carUrl } from './links.js';

export const PLATFORMS = {
  instagram: { label: 'Instagram', limit: 2200 },
  tiktok: { label: 'TikTok', limit: 2200 },
  telegram: { label: 'Telegram', limit: 4096 },
  mashina: { label: 'Mashina.kg', limit: 3000 },
};

const slug = (s) => String(s || '').toLowerCase().replace(/[^a-zа-яё0-9]/gi, '');

function hashtags(car, extra = []) {
  const tags = [
    'damkeauto', 'авторынокбишкек', 'продажаавто', 'бишкек', 'кыргызстан', 'автокг', 'машинакг',
    slug(car.brand), slug(`${car.brand}${car.model}`), ...extra,
  ].filter(Boolean);
  return [...new Set(tags)].map((t) => `#${t}`).join(' ');
}

function dealLines(car, emoji = true) {
  const lines = [];
  if (car.deal?.exchange) lines.push(`${emoji ? '🔄 ' : ''}Рассмотрим обмен`);
  if (car.deal?.credit) lines.push(`${emoji ? '🏦 ' : ''}Возможна рассрочка / банк`);
  if (car.deal?.cash) lines.push(`${emoji ? '💵 ' : ''}Наличный расчёт`);
  if (car.urgent) lines.push(`${emoji ? '⚡ ' : ''}Срочная продажа`);
  return lines;
}

const specRows = (car) => [
  ['Год', car.year],
  ['Двигатель', [formatEngine(car.engine), car.fuel?.toLowerCase()].filter(Boolean).join(', ')],
  ['КПП', [car.transmission, car.drive && `привод ${car.drive.toLowerCase()}`].filter(Boolean).join(' · ')],
  ['Пробег', car.mileage ? formatKm(car.mileage) : ''],
  ['Кузов', car.body],
  ['Цвет', car.color],
  ['Руль', car.steering],
].filter(([, v]) => v);

const statusLine = (car) =>
  car.status === 'sold' ? '❌ ПРОДАНО' : car.status === 'reserved' ? '⏳ Бронь' : '✅ В продаже';

export function generatePost(car, platform, settings) {
  const title = `${carTitle(car)} ${car.year}`;
  const price = formatUSD(car.price);
  const kgs = formatKGS(car.price, settings.usdRate);
  const phone = formatPhone(settings.whatsapp);
  const link = carUrl(car.id);
  const c = car.comment || {};

  switch (platform) {
    case 'tiktok':
      return [
        `🚘 ${title} — ${price}`,
        `${formatEngine(car.engine)} ${car.fuel?.toLowerCase() || ''} · ${formatKm(car.mileage)} · ${car.transmission || ''}`.trim(),
        c.general ? `💬 ${c.general}` : '',
        dealLines(car).join(' · '),
        `📲 WhatsApp ${phone} · ссылка в профиле`,
        '',
        hashtags(car, ['обзоравто', 'автообзор', 'fyp']),
      ].filter((l) => l !== null && l !== undefined).join('\n').replace(/\n{3,}/g, '\n\n');

    case 'telegram':
      return [
        `🚘 **${title}**`,
        `💵 **${price}** (≈ ${kgs})`,
        statusLine(car),
        '',
        ...specRows(car).map(([k, v]) => `▫️ ${k}: ${v}`),
        '',
        c.general && `💬 **Комментарий Дамке:** ${c.general}`,
        c.body && `🔧 Кузов: ${c.body}`,
        c.engine && `⚙️ Техника: ${c.engine}`,
        c.legal && `📄 Документы: ${c.legal}`,
        '',
        ...dealLines(car),
        '',
        `📲 WhatsApp: ${phone}`,
        `👉 Фото и видеообзор: ${link}`,
      ].filter((l) => l !== false && l !== undefined && l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();

    case 'mashina':
      return [
        `${title}. Цена ${price}.`,
        '',
        ...specRows(car).map(([k, v]) => `${k}: ${v}.`),
        '',
        c.body && `Кузов: ${c.body}`,
        c.engine && `Двигатель и КПП: ${c.engine}`,
        c.legal && `Документы: ${c.legal}`,
        c.general,
        '',
        ...dealLines(car, false).map((l) => `${l}.`),
        '',
        'Автомобиль на реализации в автосалоне Damke Auto, Бишкек. Показ в удобное время, проверка на СТО по желанию покупателя.',
        `Звоните или пишите в WhatsApp: ${phone}.`,
      ].filter((l) => l !== false && l !== undefined && l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();

    case 'instagram':
    default:
      return [
        `🚘 ${title}`,
        `💵 ${price} (≈ ${kgs})`,
        statusLine(car),
        '',
        ...specRows(car).map(([k, v]) => `▫️ ${k}: ${v}`),
        '',
        c.general && `💬 Честно от Дамке: ${c.general}`,
        c.body && `🔧 ${c.body}`,
        c.legal && `📄 ${c.legal}`,
        '',
        ...dealLines(car),
        '',
        `📍 Бишкек · Damke Auto`,
        `📲 WhatsApp: ${phone}`,
        `👉 Все фото и детали — по ссылке в шапке профиля`,
        '',
        hashtags(car),
      ].filter((l) => l !== false && l !== undefined && l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
}
