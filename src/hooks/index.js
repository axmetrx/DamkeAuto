import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as api from '../services/api.js';

/* ---------- Hash-маршрутизация (работает на любом статическом хостинге) ---------- */

function parseHash() {
  const h = window.location.hash.replace(/^#/, '') || '/';
  const [p, q = ''] = h.split('?');
  return { path: p || '/', query: Object.fromEntries(new URLSearchParams(q)) };
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const navigate = (to) => {
  window.location.hash = to;
};

// Считаем переходы внутри приложения: если человек открыл карточку по прямой ссылке
// из директа, «Назад» ведёт в каталог, а не обратно в Instagram.
let inAppSteps = 0;
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    inAppSteps += 1;
  });
}

export const goBack = (fallback = '/') => {
  if (inAppSteps > 0) {
    inAppSteps -= 2; // back() тоже вызовет hashchange
    window.history.back();
  } else {
    navigate(fallback);
  }
};

/* ---------- Загрузка данных из api с автообновлением ---------- */

export function useApi(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    let alive = true;
    const run = () =>
      Promise.resolve()
        .then(() => loaderRef.current())
        .then((data) => alive && setState({ data, loading: false, error: null }))
        .catch((error) => alive && setState({ data: null, loading: false, error }));
    run();
    const unsub = api.subscribe(run);
    return () => {
      alive = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}

/* ---------- Настройки салона (номер WhatsApp, курс и т.д.) ---------- */

export const SettingsContext = createContext(api.DEFAULT_SETTINGS);
export const useSettings = () => useContext(SettingsContext);

/* ---------- Тосты ---------- */

export const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function useToastState() {
  const [toasts, setToasts] = useState([]);
  const show = useCallback((text, tone = 'default') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);
  return [toasts, show];
}

/* ---------- Состояние, сохраняемое в sessionStorage (фильтры каталога) ---------- */

export function useSessionState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? { ...initial, ...JSON.parse(raw) } : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    sessionStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}

/* ---------- PWA: установка на экран ---------- */

const DISMISS_KEY = 'damke.install.dismissed';

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Где открыт сайт — от этого зависит инструкция по установке.
 * inapp — встроенный браузер Instagram/WhatsApp/Telegram/TikTok/Facebook: оттуда установить нельзя.
 */
export function installPlatform() {
  const ua = navigator.userAgent;
  if (/Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Telegram|TikTok|musical_ly|Bytedance|Line\/|; wv\)/i.test(ua)) return 'inapp';
  if (isIOS()) return 'ios';
  if (/android/i.test(ua)) return 'android';
  return 'desktop';
}

export function useInstallPrompt() {
  const [deferred, setDeferred] = useState(() => window.__damkeInstallEvent || null);
  const [installed, setInstalled] = useState(isStandalone);
  const [dismissed, setDismissed] = useState(() => {
    const t = Number(localStorage.getItem(DISMISS_KEY));
    return t && Date.now() - t < 7 * 86_400_000;
  });

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      window.__damkeInstallEvent = e;
      setDeferred(e);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const ios = isIOS();
  // Кнопку показываем всегда, пока приложение не установлено:
  // если браузер не дал «установку в один тап» — откроем пошаговую инструкцию.
  const canInstall = !installed;

  const install = useCallback(async () => {
    // во встроенных браузерах соцсетей установка невозможна — сразу показываем инструкцию
    if (!deferred || installPlatform() === 'inapp') return 'help';
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    window.__damkeInstallEvent = null;
    setDeferred(null);
    if (outcome === 'accepted') setInstalled(true);
    return outcome;
  }, [deferred]);

  const dismiss = useCallback(() => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDismissed(true);
  }, []);

  return { canInstall, ios: ios && !deferred, install, dismiss, dismissed, installed };
}

/* ---------- Подписка на авторизацию ---------- */

/** { authed, ready }: ready = false, пока облачная сессия ещё проверяется. */
export function useAuth() {
  const read = () => ({ authed: api.isAuthed(), ready: api.isAuthReady() });
  const [state, setState] = useState(read);
  useEffect(
    () =>
      api.subscribe(() =>
        setState((prev) => {
          const next = read();
          return prev.authed === next.authed && prev.ready === next.ready ? prev : next;
        })
      ),
    []
  );
  return state;
}
