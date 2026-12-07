import { useEffect, useMemo } from 'react';
import CarCard from '../components/CarCard.jsx';
import Icon from '../components/Icon.jsx';
import { EmptyState, Loader } from '../components/ui.jsx';
import { useApi, useSessionState, useSettings } from '../hooks/index.js';
import { listPublicCars } from '../services/api.js';
import { carTitle, formatEngine, formatKGS, formatKm, formatUSD, plural } from '../utils/format.js';

const STATUS_FILTERS = [
  { value: 'all', label: 'Все' },
  { value: 'sale', label: 'В продаже' },
  { value: 'reserved', label: 'Бронь' },
  { value: 'sold', label: 'Продано' },
];

const BUDGET_PRESETS = [10000, 15000, 20000, 30000, 50000];

const DEAL_FILTERS = [
  { value: 'cash', label: 'Наличные', icon: 'cash' },
  { value: 'exchange', label: 'Возможен обмен', icon: 'swap' },
];

const SORTS = [
  { value: 'new', label: 'Сначала новые' },
  { value: 'cheap', label: 'Сначала дешевле' },
  { value: 'expensive', label: 'Сначала дороже' },
];

const INITIAL = { q: '', status: 'all', budget: '', deals: [], sort: 'new' };
const SCROLL_KEY = 'damke.catalog.scroll';

export default function Catalog() {
  const { data: cars, loading } = useApi(listPublicCars);
  const settings = useSettings();
  const [f, setF] = useSessionState('damke.catalog.filters.v2', INITIAL);
  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));

  // Возврат из карточки — на ту же позицию прокрутки
  useEffect(() => {
    if (loading) return undefined;
    const y = Number(sessionStorage.getItem(SCROLL_KEY));
    if (y) requestAnimationFrame(() => window.scrollTo(0, y));
    const save = () => sessionStorage.setItem(SCROLL_KEY, String(window.scrollY));
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [loading]);

  const filtered = useMemo(() => {
    if (!cars) return [];
    const q = f.q.trim().toLowerCase();
    const budget = Number(f.budget) || 0;
    const list = cars.filter((c) => {
      if (f.status !== 'all' && c.status !== f.status) return false;
      if (budget && c.price > budget) return false;
      if (f.deals.some((d) => !c.deal?.[d])) return false;
      if (q) {
        const hay = `${carTitle(c)} ${c.year} ${c.body} ${c.fuel} ${c.color}`.toLowerCase();
        if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
      }
      return true;
    });
    const statusRank = { sale: 0, reserved: 1, sold: 2 };
    return list.sort((a, b) => {
      if (f.status === 'all' && statusRank[a.status] !== statusRank[b.status]) {
        return statusRank[a.status] - statusRank[b.status];
      }
      if (f.sort === 'cheap') return a.price - b.price;
      if (f.sort === 'expensive') return b.price - a.price;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [cars, f]);

  const stats = useMemo(() => {
    if (!cars) return null;
    return {
      all: cars.length,
      sale: cars.filter((c) => c.status === 'sale').length,
      reserved: cars.filter((c) => c.status === 'reserved').length,
      sold: cars.filter((c) => c.status === 'sold').length,
      video: cars.filter((c) => c.reelUrl || c.demoVideo).length,
    };
  }, [cars]);

  const featured = useMemo(() => {
    const onSale = (cars || []).filter((c) => c.status === 'sale');
    const pick = (list) => list.slice().sort((a, b) => b.price - a.price)[0];
    return pick(onSale.filter((c) => c.reelUrl || c.demoVideo)) || pick(onSale) || null;
  }, [cars]);

  const toggleDeal = (d) =>
    set({ deals: f.deals.includes(d) ? f.deals.filter((x) => x !== d) : [...f.deals, d] });

  const isFiltered = JSON.stringify({ ...f, sort: 'new' }) !== JSON.stringify({ ...INITIAL });

  return (
    <div className="page">
      <section className="hero-v2">
        <div className="container hero-v2__grid">
          <div className="hero-v2__copy">
            <span className="hero-v2__badge"><i aria-hidden="true" />Бишкек • Комиссионная продажа и видеообзоры</span>
            <h1 className="hero-v2__title">Проверенные авто Бишкека с честным видеообзором</h1>
            <p className="hero-v2__lead">
              Продаём машины местных владельцев. Каждую снимаем на видео, показываем реальное состояние и
              сопровождаем сделку до конца.
            </p>
            <div className="hero-v2__actions">
              <a href="#catalog" className="btn btn--primary btn--lg">
                Смотреть каталог <Icon name="arrowDown" size={18} />
              </a>
              <a href="#/sell" className="btn btn--outline btn--lg">Сдать авто</a>
            </div>
            {stats && (
              <dl className="hero-v2__stats">
                <div><dt>{stats.sale}</dt><dd>В продаже</dd></div>
                <div><dt>{stats.sold}</dt><dd>Продано</dd></div>
                <div><dt>{stats.video}</dt><dd>С видеообзором</dd></div>
              </dl>
            )}
          </div>

          {featured?.photos?.[0] && (
            <a href={`#/car/${featured.id}`} className="car-of-day" aria-label={`Авто дня: ${carTitle(featured)} ${featured.year}`}>
              <div className="car-of-day__media">
                <span className="car-of-day__label"><i aria-hidden="true" />Авто дня</span>
                {(featured.reelUrl || featured.demoVideo) && (
                  <span className="car-of-day__video"><Icon name="play" size={10} /> Видеообзор</span>
                )}
                <img src={featured.photos[0].src} alt={`${carTitle(featured)} ${featured.year}`} fetchPriority="high" />
              </div>
              <div className="car-of-day__body">
                <div>
                  <h3>{carTitle(featured)}, {featured.year}</h3>
                  <p>{[formatEngine(featured.engine), formatKm(featured.mileage), featured.transmission].filter(Boolean).join(' • ')}</p>
                </div>
                <div className="car-of-day__price">
                  <b>{formatUSD(featured.price)}</b>
                  <span>≈ {formatKGS(featured.price, settings.usdRate)}</span>
                </div>
              </div>
            </a>
          )}
        </div>
      </section>

      <div className="container">
        <div className="section-head" id="catalog">
          <div>
            <p className="section-head__kicker">Витрина площадки</p>
            <h2>Авто в наличии</h2>
          </div>
          {cars && (
            <span className="section-head__meta">
              {cars.length} {plural(cars.length, ['автомобиль', 'автомобиля', 'автомобилей'])}
            </span>
          )}
        </div>

        <section className="filters" aria-label="Поиск и фильтры">
          <div className="filter-panel">
            <div className="filter-panel__top">
              <div className="search">
                <Icon name="search" size={19} />
                <input
                  type="search"
                  placeholder="Марка, модель или год — например, Camry 2019"
                  value={f.q}
                  onChange={(e) => set({ q: e.target.value })}
                  enterKeyHint="search"
                  aria-label="Поиск авто"
                />
                {f.q && (
                  <button type="button" className="icon-btn" onClick={() => set({ q: '' })} aria-label="Очистить">
                    <Icon name="x" size={18} />
                  </button>
                )}
              </div>

              <div className="budget__field">
                <label htmlFor="budget-input">Бюджет до, $</label>
                <input
                  id="budget-input"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="500"
                  placeholder="любой"
                  value={f.budget}
                  onChange={(e) => set({ budget: e.target.value })}
                />
                {f.budget && (
                  <button type="button" className="icon-btn" onClick={() => set({ budget: '' })} aria-label="Сбросить бюджет">
                    <Icon name="x" size={16} />
                  </button>
                )}
              </div>
            </div>

            <div className="filter-panel__groups">
              <div className="chips chips--tabs" role="group" aria-label="Статус">
                {STATUS_FILTERS.map((s) => (
                  <button
                    type="button"
                    key={s.value}
                    className={`chip ${f.status === s.value ? 'is-active' : ''}`}
                    onClick={() => set({ status: s.value })}
                  >
                    {s.label}
                    {stats && <span className="chip__count">{stats[s.value]}</span>}
                  </button>
                ))}
              </div>

              <div className="chips chips--soft" role="group" aria-label="Быстрый выбор бюджета">
                {BUDGET_PRESETS.map((v) => {
                  const active = Number(f.budget) === v;
                  return (
                    <button
                      type="button"
                      key={v}
                      className={`chip ${active ? 'is-active' : ''}`}
                      onClick={() => set({ budget: active ? '' : String(v) })}
                    >
                      до ${v / 1000} тыс.
                    </button>
                  );
                })}
              </div>

              <div className="chips chips--soft" role="group" aria-label="Тип сделки">
                {DEAL_FILTERS.map((d) => (
                  <button
                    type="button"
                    key={d.value}
                    className={`chip ${f.deals.includes(d.value) ? 'is-active' : ''}`}
                    onClick={() => toggleDeal(d.value)}
                    aria-pressed={f.deals.includes(d.value)}
                  >
                    <Icon name={d.icon} size={14} /> {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="filters__bar">
            <span className="muted">
              Найдено: <b>{filtered.length}</b>
              {isFiltered && (
                <button type="button" className="link-btn" onClick={() => setF(INITIAL)}>Сбросить</button>
              )}
            </span>
            <label className="select">
              <span className="sr-only">Сортировка</span>
              <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <Icon name="down" size={16} />
            </label>
          </div>
        </section>

        {loading ? (
          <Loader />
        ) : filtered.length ? (
          <div className="car-grid">
            {filtered.map((car, i) => <CarCard key={car.id} car={car} index={i} />)}
          </div>
        ) : (
          <EmptyState
            title="Ничего не нашли"
            text="Попробуйте изменить фильтры — или напишите нам, подберём машину под ваш бюджет."
            action={<button type="button" className="btn btn--primary" onClick={() => setF(INITIAL)}>Сбросить фильтры</button>}
          />
        )}

        <section className="sell-teaser card">
          <div>
            <h2>Хотите продать свою машину?</h2>
            <p className="muted">Снимем видеообзор, найдём покупателя и оформим сделку. Вы получаете деньги на руки.</p>
            <div className="sell-teaser__perks">
              <span><Icon name="check" size={13} /> 0 сом предоплаты</span>
              <span><Icon name="video" size={13} /> Reels и TikTok обзор</span>
              <span><Icon name="shield" size={13} /> Сопровождение сделки</span>
            </div>
          </div>
          <a href="#/sell" className="btn btn--light btn--lg">
            Условия и заявка <Icon name="arrowRight" size={18} />
          </a>
        </section>
      </div>
    </div>
  );
}
