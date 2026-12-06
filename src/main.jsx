import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';

// Событие установки может прийти раньше, чем смонтируется React — сохраняем его.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__damkeInstallEvent = e;
});

// Service Worker только в production-сборке, чтобы не мешать разработке кэшем.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW не зарегистрирован:', err));
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
