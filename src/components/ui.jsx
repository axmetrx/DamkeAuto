// Небольшие переиспользуемые элементы интерфейса.
import { STATUSES } from '../services/api.js';
import Icon from './Icon.jsx';

export function StatusBadge({ status, className = '' }) {
  const s = STATUSES[status] || STATUSES.sale;
  return <span className={`badge badge--${s.tone} ${className}`}>{s.label}</span>;
}

/** Фото с водяным знаком: если знак не «вшит» в файл (демо-фото), рисуем его поверх. */
export function Photo({ photo, alt, sold = false, className = '', eager = false }) {
  if (!photo) {
    return (
      <div className={`photo photo--empty ${className}`}>
        <Icon name="image" size={32} />
      </div>
    );
  }
  return (
    <div className={`photo ${sold ? 'photo--sold' : ''} ${className}`}>
      <img src={photo.src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" />
      {!photo.watermarked && <span className="watermark">DAMKE AUTO</span>}
    </div>
  );
}

export function CarTags({ car, compact = false }) {
  const tags = [];
  if (car.reelUrl || car.demoVideo) tags.push({ key: 'video', icon: 'video', label: 'Видеообзор', tone: 'blue' });
  if (car.deal?.exchange) tags.push({ key: 'ex', icon: 'swap', label: 'Обмен' });
  if (car.deal?.credit) tags.push({ key: 'cr', icon: 'bank', label: 'Рассрочка' });
  if (car.urgent) tags.push({ key: 'urg', icon: 'bolt', label: 'Срочно', tone: 'amber' });
  if (!tags.length) return null;
  return (
    <div className={`tags ${compact ? 'tags--compact' : ''}`}>
      {tags.map((t) => (
        <span key={t.key} className={`tag ${t.tone ? `tag--${t.tone}` : ''}`}>
          <Icon name={t.icon} size={13} />
          {t.label}
        </span>
      ))}
    </div>
  );
}

export function EmptyState({ icon = 'car', title, text, action }) {
  return (
    <div className="empty fade-in">
      <div className="empty__icon"><Icon name={icon} size={28} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Toasts({ items }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast toast--${t.tone}`}>
          {t.tone === 'error' ? <Icon name="x" size={16} /> : <Icon name="check" size={16} />}
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Segmented({ options, value, onChange, size = 'md', ariaLabel }) {
  return (
    <div className={`segmented segmented--${size}`} role="radiogroup" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className={`segmented__item ${value === o.value ? 'is-active' : ''} ${o.tone ? `tone-${o.tone}` : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Loader() {
  return (
    <div className="loader" aria-label="Загрузка">
      <span /><span /><span />
    </div>
  );
}
