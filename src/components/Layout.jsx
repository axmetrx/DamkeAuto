import { useState } from 'react';
import { useInstallPrompt, useSettings } from '../hooks/index.js';
import { formatPhone } from '../utils/format.js';
import { GREETING, instagramUrl, telLink, telegramUrl, tiktokUrl, waLink } from '../utils/links.js';
import Icon from './Icon.jsx';

const generalText = `${GREETING} Пишу с сайта Damke Avto.`;

function BrandLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 4.5h6.8c4.9 0 8.2 3.1 8.2 7.5s-3.3 7.5-8.2 7.5H5V4.5z" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M5 21.5h13" stroke="#C83223" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ small = false }) {
  return (
    <a href="#/" className={`brand ${small ? 'brand--small' : ''}`} aria-label="Damke Avto — на главную">
      <span className="brand__mark" aria-hidden="true">
        <BrandLogo />
      </span>
      <span className="brand__text">
        <span className="brand__name">DAMKE <b>AVTO</b></span>
        {!small && <span className="brand__sub">Бишкек</span>}
      </span>
    </a>
  );
}

export function SiteHeader({ path }) {
  const settings = useSettings();
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Brand />
        <nav className="site-header__nav" aria-label="Основное меню">
          <a href="#/" className={path === '/' ? 'is-active' : ''}>Каталог</a>
          <a href="#/sell" className={path === '/sell' ? 'is-active' : ''}>Сдать авто</a>
          <a href="#/contacts" className={path === '/contacts' ? 'is-active' : ''}>Контакты</a>
        </nav>
        <div className="site-header__actions">
          <a className="site-header__phone" href={telLink(settings.whatsapp)}>
            <Icon name="phone" size={16} />
            <span>{formatPhone(settings.whatsapp)}</span>
          </a>
          <a
            className="btn btn--wa btn--sm site-header__wa"
            href={waLink(settings.whatsapp, generalText)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="whatsapp" size={17} />
            <span className="hide-xs">WhatsApp</span>
          </a>
        </div>
      </div>
    </header>
  );
}

export function BottomNav({ path }) {
  const settings = useSettings();
  return (
    <nav className="tabbar" aria-label="Навигация">
      <a href="#/" className={`tabbar__item ${path === '/' ? 'is-active' : ''}`}>
        <Icon name="grid" size={20} /> <span>Каталог</span>
      </a>
      <a href="#/sell" className={`tabbar__item ${path === '/sell' ? 'is-active' : ''}`}>
        <Icon name="key" size={20} /> <span>Сдать авто</span>
      </a>
      <a
        href={waLink(settings.whatsapp, generalText)}
        target="_blank"
        rel="noopener noreferrer"
        className="tabbar__item tabbar__item--wa"
      >
        <Icon name="whatsapp" size={20} /> <span>WhatsApp</span>
      </a>
      <a href="#/contacts" className={`tabbar__item ${path === '/contacts' ? 'is-active' : ''}`}>
        <Icon name="pin" size={20} /> <span>Контакты</span>
      </a>
    </nav>
  );
}

export function SiteFooter() {
  const s = useSettings();
  const { canInstall, install } = useInstallPrompt();
  const [iosHint, setIosHint] = useState(false);

  const onInstall = async () => {
    const r = await install();
    if (r === 'ios') setIosHint(true);
  };

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div>
          <Brand small />
          <p className="muted">
            Комиссионная продажа автомобилей в Бишкеке и честные видеообзоры. Мы не возим авто из-за рубежа —
            продаём проверенные машины местных владельцев.
          </p>
        </div>
        <div className="site-footer__contacts">
          <h4>Контакты</h4>
          <a href={waLink(s.whatsapp, generalText)} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={16} /> {formatPhone(s.whatsapp)}
          </a>
          <span><Icon name="pin" size={16} /> {s.address}</span>
          <span><Icon name="clock" size={16} /> {s.workHours}</span>
        </div>
        <div className="site-footer__contacts">
          <h4>Видеообзоры</h4>
          {s.instagram && (
            <a href={instagramUrl(s.instagram)} target="_blank" rel="noopener noreferrer">
              <Icon name="instagram" size={16} /> Instagram · @{s.instagram}
            </a>
          )}
          {s.tiktok && (
            <a href={tiktokUrl(s.tiktok)} target="_blank" rel="noopener noreferrer">
              <Icon name="music" size={16} /> TikTok · @{s.tiktok}
            </a>
          )}
          {s.telegram && (
            <a href={telegramUrl(s.telegram)} target="_blank" rel="noopener noreferrer">
              <Icon name="send" size={16} /> Telegram · @{s.telegram}
            </a>
          )}
          {canInstall && (
            <button type="button" className="link-btn" onClick={onInstall}>
              <Icon name="download" size={16} /> Установить приложение
            </button>
          )}
        </div>
      </div>
      <div className="container site-footer__bottom">
        <span>
          © {new Date().getFullYear()} Damke Avto · Бишкек ·{' '}
          <a href="cars/credits.html" target="_blank" rel="noopener noreferrer">Авторы демо-фото</a>
        </span>
        <a href="#/admin" className="staff-link">
          <Icon name="lock" size={12} /> Вход для админа
        </a>
      </div>
      {iosHint && <IosInstallSheet onClose={() => setIosHint(false)} />}
    </footer>
  );
}

export function IosInstallSheet({ onClose }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Установка на iPhone" onClick={(e) => e.stopPropagation()}>
        <div className="sheet__handle" />
        <h3>Установить Damke Avto на iPhone</h3>
        <ol className="ios-steps">
          <li>
            <span className="ios-steps__num">1</span>
            Откройте сайт в <b>Safari</b> (если вы в Instagram/TikTok — нажмите «⋯» → «Открыть в браузере»).
          </li>
          <li>
            <span className="ios-steps__num">2</span>
            Нажмите кнопку <b>«Поделиться»</b> <Icon name="share" size={16} /> внизу экрана.
          </li>
          <li>
            <span className="ios-steps__num">3</span>
            Выберите <b>«На экран Домой»</b> и нажмите «Добавить».
          </li>
        </ol>
        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>Понятно</button>
      </div>
    </div>
  );
}

export function InstallBanner() {
  const { canInstall, ios, install, dismiss, dismissed } = useInstallPrompt();
  const [iosHint, setIosHint] = useState(false);
  if (!canInstall || dismissed) return null;

  const onInstall = async () => {
    const r = await install();
    if (r === 'ios') setIosHint(true);
  };

  return (
    <>
      <div className="install-banner fade-in">
        <img src="./icons/icon-192.png" alt="" width="42" height="42" />
        <div className="install-banner__text">
          <b>Приложение Damke Avto</b>
          <span>Новые авто — в один тап с экрана телефона</span>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={onInstall}>
          {ios ? 'Как?' : 'Установить'}
        </button>
        <button type="button" className="icon-btn" onClick={dismiss} aria-label="Скрыть">
          <Icon name="x" size={18} />
        </button>
      </div>
      {iosHint && <IosInstallSheet onClose={() => setIosHint(false)} />}
    </>
  );
}
