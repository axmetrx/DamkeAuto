import { useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Loader, Photo, Segmented } from '../../components/ui.jsx';
import { useApi, useToast } from '../../hooks/index.js';
import {
  STATUSES,
  STATUS_ORDER,
  commissionOf,
  deleteCar,
  listCars,
  setCarStatus,
  stockSummary,
} from '../../services/api.js';
import { carTitle, daysBetween, formatKm, formatPhone, formatUSD, plural } from '../../utils/format.js';
import { matchesQuery, searchIndex } from '../../utils/search.js';
import { telLink, waLink } from '../../utils/links.js';

const FILTERS = [
  { value: 'active', label: 'В работе' },
  { value: 'sale', label: 'В продаже' },
  { value: 'reserved', label: 'Бронь' },
  { value: 'sold', label: 'Продано' },
  { value: 'all', label: 'Все' },
];

const STATUS_OPTIONS = STATUS_ORDER.map((s) => ({ value: s, label: STATUSES[s].label, tone: STATUSES[s].tone }));

export default function Stock() {
  const toast = useToast();
  const { data: cars, loading, error } = useApi(listCars);
  const [filter, setFilter] = useState('active');
  const [q, setQ] = useState('');

  const summary = useMemo(() => (cars ? stockSummary(cars) : null), [cars]);

  const list = useMemo(() => {
    if (!cars) return [];
    const query = q.trim().toLowerCase();
    return cars.filter((c) => {
      if (filter === 'active' && c.status === 'sold') return false;
      if (!['active', 'all'].includes(filter) && c.status !== filter) return false;
      if (query && !matchesQuery(searchIndex(`${carTitle(c)} ${c.year} ${c.owner?.name || ''}`), query)) return false;
      return true;
    });
  }, [cars, filter, q]);

  const changeStatus = async (car, status) => {
    if (status === car.status) return;
    try {
      await setCarStatus(car.id, status);
      toast(`${carTitle(car)}: ${STATUSES[status].label}`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const remove = async (car) => {
    if (!window.confirm(`Удалить ${carTitle(car)} ${car.year} из базы? Это действие нельзя отменить.`)) return;
    await deleteCar(car.id);
    toast('Авто удалено');
  };

  if (loading) return <Loader />;
  if (error) return <p className="form-error">{error.message}</p>;

  return (
    <>
      <section className="summary">
        <div className="summary__item">
          <span>В продаже</span>
          <strong>{summary.onSale}</strong>
          <small>{summary.reserved ? `+ ${summary.reserved} в брони` : 'авто на площадке'}</small>
        </div>
        <div className="summary__item">
          <span>Комиссия в работе</span>
          <strong>{formatUSD(summary.commissionInWork)}</strong>
          <small>по активным авто</small>
        </div>
        <div className="summary__item summary__item--accent">
          <span>Заработано за месяц</span>
          <strong>{formatUSD(summary.earnedThisMonth)}</strong>
          <small>{summary.soldThisMonth} {plural(summary.soldThisMonth, ['продажа', 'продажи', 'продаж'])}</small>
        </div>
      </section>

      <div className="stock-toolbar">
        <div className="search search--sm">
          <Icon name="search" size={18} />
          <input type="search" placeholder="Поиск по авто или хозяину" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="chips chips--scroll">
          {FILTERS.map((f) => (
            <button type="button" key={f.value} className={`chip ${filter === f.value ? 'is-active' : ''}`} onClick={() => setFilter(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="Здесь пока пусто"
          text="Добавьте первую машину — это займёт минуту."
          action={<a href="#/admin/add" className="btn btn--primary"><Icon name="plus" size={18} /> Добавить авто</a>}
        />
      ) : (
        <div className="stock-list">
          {list.map((car, i) => {
            const days = daysBetween(car.createdAt, car.soldAt || Date.now());
            const commission = commissionOf(car);
            return (
              <article key={car.id} className={`stock-item card status-${car.status}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <div className="stock-item__head">
                  <a href={`#/car/${car.id}`} className="stock-item__thumb" aria-label="Открыть на сайте">
                    <Photo photo={car.photos?.[0]} alt={carTitle(car)} />
                  </a>
                  <div className="stock-item__info">
                    <h3>{carTitle(car)} <span>{car.year}</span></h3>
                    <p className="muted">{formatKm(car.mileage)} · {car.fuel || '—'}</p>
                    <span className={`days ${days > 30 && car.status !== 'sold' ? 'days--warn' : ''}`}>
                      <Icon name="clock" size={13} />
                      {car.status === 'sold' ? 'Продана за' : 'В продаже'} {days} {plural(days, ['день', 'дня', 'дней'])}
                    </span>
                  </div>
                </div>

                <Segmented
                  options={STATUS_OPTIONS}
                  value={car.status}
                  onChange={(s) => changeStatus(car, s)}
                  ariaLabel="Статус авто"
                />

                <dl className="finance">
                  <div><dt>Хозяину на руки</dt><dd>{formatUSD(car.ownerPrice)}</dd></div>
                  <div><dt>Цена на сайте</dt><dd>{formatUSD(car.price)}</dd></div>
                  <div className="finance__profit"><dt>Комиссия Damke</dt><dd>{formatUSD(commission)}</dd></div>
                </dl>

                <div className="owner">
                  <div className="owner__who">
                    <span className="owner__label">Хозяин</span>
                    <b>{car.owner?.name || '—'}</b>
                    {car.owner?.phone && <span className="muted">{formatPhone(car.owner.phone)}</span>}
                  </div>
                  {car.owner?.phone && (
                    <div className="owner__actions">
                      <a href={telLink(car.owner.phone)} className="icon-btn icon-btn--filled" aria-label="Позвонить хозяину">
                        <Icon name="phone" size={18} />
                      </a>
                      <a
                        href={waLink(car.owner.phone, `Здравствуйте, ${car.owner.name || ''}! Это Damke Auto по вашему ${carTitle(car)}.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="icon-btn icon-btn--wa"
                        aria-label="WhatsApp хозяину"
                      >
                        <Icon name="whatsapp" size={18} />
                      </a>
                    </div>
                  )}
                </div>

                <div className="stock-item__actions">
                  <a href={`#/admin/edit/${car.id}`} className="btn btn--ghost btn--sm"><Icon name="edit" size={16} /> Изменить</a>
                  <a href={`#/admin/posts?car=${car.id}`} className="btn btn--ghost btn--sm"><Icon name="edit" size={16} /> Пост</a>
                  <button type="button" className="btn btn--ghost btn--sm btn--danger-text" onClick={() => remove(car)} aria-label="Удалить">
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
