import { createPortal } from 'react-dom';
import { useState } from 'react';
import { installPlatform, useInstallPrompt, useSettings } from '../hooks/index.js';
import { formatPhone } from '../utils/format.js';
import { GREETING, instagramUrl, telLink, telegramUrl, tiktokUrl, waLink } from '../utils/links.js';
import Icon from './Icon.jsx';

const generalText = `${GREETING} Пишу с сайта Damke Auto.`;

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
    <a href="#/" className={`brand ${small ? 'brand--small' : ''}`} aria-label="Damke Auto — на главную">
      <span className="brand__mark" aria-hidden="true">
        <BrandLogo />
      </span>
      <span className="brand__text">
        <span className="brand__name">DAMKE <b>AUTO</b></span>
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
        <Icon name="tag" size={20} /> <span>Сдать авто</span>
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
    if (r === 'help') setIosHint(true);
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
              <Icon name="tiktok" size={16} /> TikTok · @{s.tiktok}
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
          © {new Date().getFullYear()} Damke Auto · Бишкек ·{' '}
          <a href="cars/credits.html" target="_blank" rel="noopener noreferrer">Авторы демо-фото</a>
        </span>
        <a href="#/admin" className="staff-link">
          <Icon name="lock" size={12} /> Вход для админа
        </a>
      </div>
      {iosHint && <InstallHelpSheet onClose={() => setIosHint(false)} />}
    </footer>
  );
}

const INSTALL_STEPS = {
  inapp: {
    title: 'Откройте сайт в браузере',
    steps: [
      <>Вы открыли сайт внутри Instagram, WhatsApp или Telegram — оттуда приложение не устанавливается.</>,
      <>Нажмите <b>«⋯»</b> или <b>«⋮»</b> в углу экрана и выберите <b>«Открыть в браузере»</b> (Chrome или Safari).</>,
      <>В браузере снова нажмите <b>«Установить приложение»</b> внизу сайта.</>,
    ],
  },
  ios: {
    title: 'Установить на iPhone',
    steps: [
      <>Откройте сайт в <b>Safari</b>.</>,
      <>Нажмите кнопку <b>«Поделиться»</b> <Icon name="share" size={16} /> внизу экрана.</>,
      <>Выберите <b>«На экран Домой»</b> и нажмите <b>«Добавить»</b>.</>,
    ],
  },
  android: {
    title: 'Установить на Android',
    steps: [
      <>Откройте сайт в <b>Chrome</b>.</>,
      <>Нажмите <b>«⋮»</b> в правом верхнем углу.</>,
      <>Выберите <b>«Установить приложение»</b> или <b>«Добавить на главный экран»</b>.</>,
    ],
  },
  desktop: {
    title: 'Установить на компьютер',
    steps: [
      <>Откройте сайт в <b>Chrome</b> или <b>Edge</b>.</>,
      <>Нажмите значок установки <Icon name="download" size={16} /> справа в адресной строке — или меню <b>«⋮»</b> / <b>«⋯»</b>.</>,
      <>Выберите <b>«Установить Damke Auto»</b> (в Edge: «Приложения → Установить этот сайт как приложение»).</>,
    ],
  },
};

/** Пошаговая инструкция, если браузер не дал установить в один тап. */
export function InstallHelpSheet({ onClose }) {
  const [copied, setCopied] = useState(false);
  const platform = installPlatform();
  const { title, steps } = INSTALL_STEPS[platform];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('#')[0]);
      setCopied(true);
    } catch {
      /* буфер недоступен */
    }
  };
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet__handle" />
        <h3>{title}</h3>
        <ol className="ios-steps">
          {steps.map((step, i) => (
            <li key={i}>
              <span className="ios-steps__num">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        {platform === 'inapp' && (
          <button type="button" className="btn btn--ghost btn--block" onClick={copy}>
            <Icon name="copy" size={18} /> {copied ? 'Ссылка скопирована' : 'Скопировать ссылку на сайт'}
          </button>
        )}
        <button type="button" className="btn btn--primary btn--block" onClick={onClose}>Понятно</button>
      </div>
    </div>,
    document.body
  );
}

export function InstallBanner() {
  const { canInstall, install, dismiss, dismissed } = useInstallPrompt();
  const [iosHint, setIosHint] = useState(false);
  if (!canInstall || dismissed) return null;

  const onInstall = async () => {
    const r = await install();
    if (r === 'help') setIosHint(true);
  };

  return (
    <>
      <div className="install-banner fade-in">
        <img src="./icons/icon-192.png" alt="" width="42" height="42" />
        <div className="install-banner__text">
          <b>Приложение Damke Auto</b>
          <span>Новые авто — в один тап с экрана телефона</span>
        </div>
        <button type="button" className="btn btn--primary btn--sm" onClick={onInstall}>
          Установить
        </button>
        <button type="button" className="icon-btn" onClick={dismiss} aria-label="Скрыть">
          <Icon name="x" size={18} />
        </button>
      </div>
      {iosHint && <InstallHelpSheet onClose={() => setIosHint(false)} />}
    </>
  );
}
