import { useEffect, useRef } from 'react';
import { BottomNav, InstallBanner, SiteFooter, SiteHeader } from './components/Layout.jsx';
import { Loader, Toasts } from './components/ui.jsx';
import {
  SettingsContext,
  ToastContext,
  useApi,
  useAuth,
  useHashRoute,
  useToastState,
} from './hooks/index.js';
import { DEFAULT_SETTINGS, getSettings } from './services/api.js';
import CarDetail from './pages/CarDetail.jsx';
import Catalog from './pages/Catalog.jsx';
import Contacts from './pages/Contacts.jsx';
import SellPage from './pages/SellPage.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import CarForm from './pages/admin/CarForm.jsx';
import Leads from './pages/admin/Leads.jsx';
import Posts from './pages/admin/Posts.jsx';
import Settings from './pages/admin/Settings.jsx';
import Stock from './pages/admin/Stock.jsx';

function resolveAdmin(path, query) {
  if (path === '/admin') return { title: 'Мои машины', node: <Stock /> };
  if (path === '/admin/add') {
    return { title: query.lead ? 'Из заявки в каталог' : 'Добавить авто', node: <CarForm key={query.lead || 'new'} leadId={query.lead} /> };
  }
  const edit = path.match(/^\/admin\/edit\/([\w-]+)$/);
  if (edit) return { title: 'Редактирование', node: <CarForm key={edit[1]} id={edit[1]} />, tab: '/admin' };
  if (path === '/admin/posts') return { title: 'Генератор поста', node: <Posts key={query.car} carId={query.car} /> };
  if (path === '/admin/leads') return { title: 'Заявки на продажу', node: <Leads /> };
  if (path === '/admin/settings') return { title: 'Настройки', node: <Settings /> };
  return { title: 'Мои машины', node: <Stock />, tab: '/admin' };
}

export default function App() {
  const { path, query } = useHashRoute();
  const { authed, ready: authReady } = useAuth();
  const { data: settings } = useApi(getSettings);
  const [toasts, showToast] = useToastState();
  const prevPath = useRef(path);

  // Прокрутка наверх при смене экрана (каталог восстанавливает позицию сам)
  useEffect(() => {
    if (prevPath.current !== path && path !== '/') window.scrollTo(0, 0);
    prevPath.current = path;
  }, [path]);

  // Якорные ссылки (#catalog) не должны ломать hash-маршруты
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (href.startsWith('#/') || href === '#') return;
      const target = document.getElementById(href.slice(1));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const isAdmin = path.startsWith('/admin');
  const carMatch = path.match(/^\/car\/([\w-]+)$/);

  let content;
  if (isAdmin) {
    if (!authed) {
      content = authReady ? <AdminLogin /> : <Loader />;
    } else {
      const { title, node, tab } = resolveAdmin(path, query);
      content = (
        <AdminLayout path={tab || path} title={title}>
          <div key={path + JSON.stringify(query)} className="fade-up">{node}</div>
        </AdminLayout>
      );
    }
  } else {
    let page;
    if (carMatch) page = <CarDetail id={carMatch[1]} />;
    else if (path === '/sell') page = <SellPage />;
    else if (path === '/contacts') page = <Contacts />;
    else page = <Catalog />;
    content = (
      <div className={`site ${carMatch ? 'site--detail' : ''}`}>
        <SiteHeader path={path} />
        <main key={path} className="fade-up">{page}</main>
        <SiteFooter />
        {!carMatch && <InstallBanner />}
        {!carMatch && <BottomNav path={path} />}
      </div>
    );
  }

  return (
    <SettingsContext.Provider value={settings || DEFAULT_SETTINGS}>
      <ToastContext.Provider value={showToast}>
        {content}
        <Toasts items={toasts} />
      </ToastContext.Provider>
    </SettingsContext.Provider>
  );
}
