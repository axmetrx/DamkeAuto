// Ссылки: WhatsApp с готовым текстом, ссылки на авто, разбор ссылок на видеообзоры.
import { carTitle, formatUSD, normalizePhone } from './format.js';

export const GREETING = 'Ассаламу алейкум! Здравствуйте!';

export const waLink = (phone, text = '') =>
  `https://wa.me/${normalizePhone(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const telLink = (phone) => `tel:+${normalizePhone(phone)}`;

/** Абсолютная ссылка на карточку авто (работает при любом хостинге благодаря hash-маршрутам). */
export const carUrl = (id) => `${window.location.origin}${window.location.pathname}#/car/${id}`;

export const carInquiryText = (car) =>
  `${GREETING} Пишу с сайта Damke Avto. Интересует ${carTitle(car)} ${car.year} за ${formatUSD(car.price)}. ` +
  `Машина еще в продаже?\n${carUrl(car.id)}`;

export const similarCarText = (car) =>
  `${GREETING} Пишу с сайта Damke Avto. Увидел(а), что ${carTitle(car)} ${car.year} уже продана. ` +
  `Подберите, пожалуйста, похожий вариант в бюджете около ${formatUSD(car.price)}.`;

export const reservedCarText = (car) =>
  `${GREETING} Пишу с сайта Damke Avto. ${carTitle(car)} ${car.year} сейчас в брони — ` +
  `сообщите, пожалуйста, если бронь снимут. ${carUrl(car.id)}`;

export const instagramUrl = (handle) => (handle ? `https://www.instagram.com/${handle.replace(/^@/, '')}/` : '');
export const tiktokUrl = (handle) => (handle ? `https://www.tiktok.com/@${handle.replace(/^@/, '')}` : '');
export const telegramUrl = (handle) => (handle ? `https://t.me/${handle.replace(/^@/, '')}` : '');

/** Распознаёт ссылку на Reels / TikTok / YouTube Shorts. */
export function parseVideoUrl(url) {
  if (!url) return null;
  let u;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, '');

  if (host === 'instagram.com') {
    const m = u.pathname.match(/\/(reel|reels|p|tv)\/([\w-]+)/);
    return {
      platform: 'instagram',
      label: 'Instagram Reels',
      url: u.href,
      embed: m ? `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed` : null,
      vertical: true,
    };
  }
  if (host.endsWith('tiktok.com')) {
    const m = u.pathname.match(/\/video\/(\d+)/);
    return {
      platform: 'tiktok',
      label: 'TikTok',
      url: u.href,
      embed: m ? `https://www.tiktok.com/embed/v2/${m[1]}` : null,
      vertical: true,
    };
  }
  if (host === 'youtube.com' || host === 'youtu.be') {
    let id = null;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (u.pathname.startsWith('/shorts/')) id = u.pathname.split('/')[2];
    else id = u.searchParams.get('v');
    return {
      platform: 'youtube',
      label: u.pathname.startsWith('/shorts/') ? 'YouTube Shorts' : 'YouTube',
      url: u.href,
      embed: id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1` : null,
      vertical: u.pathname.startsWith('/shorts/'),
    };
  }
  return { platform: 'other', label: 'Видео', url: u.href, embed: null, vertical: false };
}

/** Копирование в буфер с запасным вариантом для старых WebView (Instagram/TikTok in-app browser). */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* падаем в запасной вариант */
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
