import Icon from '../../components/Icon.jsx';
import { useApi } from '../../hooks/index.js';
import { listLeads, logout } from '../../services/api.js';

const TABS = [
  { path: '/admin', icon: 'car', label: 'Склад' },
  { path: '/admin/add', icon: 'plus', label: 'Добавить' },
  { path: '/admin/posts', icon: 'sparkle', label: 'Посты' },
  { path: '/admin/leads', icon: 'inbox', label: 'Заявки' },
];

export default function AdminLayout({ path, title, actions, children }) {
  const { data: leads } = useApi(listLeads);
  const newLeads = leads?.filter((l) => l.status === 'new').length || 0;

  return (
    <div className="admin">
      <header className="admin-header">
        <div className="container admin-header__inner">
          <div>
            <span className="admin-header__eyebrow">Damke Avto · CRM</span>
            <h1>{title}</h1>
          </div>
          <div className="admin-header__actions">
            {actions}
            <a href="#/" className="btn btn--ghost btn--sm hide-xs" aria-label="На сайт">
              <Icon name="external" size={16} /> На сайт
            </a>
            <a href="#/admin/settings" className={`icon-btn icon-btn--bordered ${path === '/admin/settings' ? 'is-active' : ''}`} aria-label="Настройки">
              <Icon name="settings" size={19} />
            </a>
            <button type="button" className="icon-btn icon-btn--bordered" onClick={logout} aria-label="Выйти">
              <Icon name="logout" size={19} />
            </button>
          </div>
        </div>
        <nav className="admin-tabs container" aria-label="Разделы админки">
          {TABS.map((t) => (
            <a key={t.path} href={`#${t.path}`} className={path === t.path ? 'is-active' : ''}>
              <Icon name={t.icon} size={17} /> {t.label}
              {t.path === '/admin/leads' && newLeads > 0 && <span className="count">{newLeads}</span>}
            </a>
          ))}
        </nav>
      </header>

      <main className="container admin__main page">{children}</main>

      <nav className="tabbar tabbar--admin" aria-label="Разделы админки">
        {TABS.map((t) => (
          <a key={t.path} href={`#${t.path}`} className={`tabbar__item ${path === t.path ? 'is-active' : ''}`}>
            <span className="tabbar__icon">
              <Icon name={t.icon} />
              {t.path === '/admin/leads' && newLeads > 0 && <span className="count">{newLeads}</span>}
            </span>
            <span>{t.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
