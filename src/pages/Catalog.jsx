import { useEffect, useMemo } from 'react';
import CarCard from '../components/CarCard.jsx';
import Icon from '../components/Icon.jsx';
import { InstallBanner } from '../components/Layout.jsx';
import { EmptyState, Loader } from '../components/ui.jsx';
import { useApi, useSessionState, useSettings } from '../hooks/index.js';
import { GREETING, waLink } from '../utils/links.js';
import { listPublicCars } from '../services/api.js';
import { carTitle, plural } from '../utils/format.js';
import { matchesQuery, searchIndex } from '../utils/search.js';
import { OTHER_BRANDS, POPULAR_BRANDS, baseModel, cyrillicOf, modelsOf, normalizeCar } from '../utils/carModels.js';

const brandOf = (c) => normalizeCar(c.brand, c.model).brand;
const modelOf = (c) => {
  const n = normalizeCar(c.brand, c.model);
  return baseModel(n.brand, n.model);
};

const STATUS_FILTERS = [
  { value: 'all', label: 'Все' },
  { value: 'sale', label: 'В продаже' },
  { value: 'sold', label: 'Продано' },
];

const BUDGET_PRESETS = [10000, 15000, 20000, 30000, 50000];

const DEAL_FILTERS = [
  { value: 'cash', label: 'Наличные' },
  { value: 'exchange', label: 'Обмен' },
];

const SORTS = [
  { value: 'new', label: 'Сначала новые' },
  { value: 'cheap', label: 'Сначала дешевле' },
  { value: 'expensive', label: 'Сначала дороже' },
];

const INITIAL = { q: '', brand: '', model: '', yearFrom: '', yearTo: '', status: 'all', budget: '', deals: [], sort: 'new' };
const SCROLL_KEY = 'damke.catalog.scroll';

export default function Catalog() {
  const { data: cars, loading } = useApi(listPublicCars);
  const settings = useSettings();
  const [f, setF] = useSessionState('damke.catalog.filters.v3', INITIAL);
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
    const budget = Number(f.budget) || 0;
    const list = cars.filter((c) => {
      if (f.brand && brandOf(c) !== f.brand) return false;
      if (f.model && modelOf(c) !== f.model) return false;
      if (f.yearFrom && Number(c.year) < Number(f.yearFrom)) return false;
      if (f.yearTo && Number(c.year) > Number(f.yearTo)) return false;
      if (f.status !== 'all' && c.status !== f.status) return false;
      if (budget && c.price > budget) return false;
      if (f.deals.some((d) => !c.deal?.[d])) return false;
      if (f.q.trim()) {
        const n = normalizeCar(c.brand, c.model);
        const index = searchIndex(`${carTitle(c)} ${cyrillicOf(n.brand, baseModel(n.brand, n.model))} ${c.year} ${c.body} ${c.fuel} ${c.color} ${c.transmission}`);
        if (!matchesQuery(index, f.q)) return false;
      }
      return true;
    });
    const statusRank = { sale: 0, sold: 1 };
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
      sold: cars.filter((c) => c.status === 'sold').length,
      video: cars.filter((c) => c.reelUrl || c.demoVideo).length,
    };
  }, [cars]);

  // Марки и модели: сначала те, что есть в наличии (с количеством), ниже — все остальные
  const brandOptions = useMemo(() => countBy(cars || [], brandOf), [cars]);
  const restBrands = useMemo(() => {
    const have = new Set(brandOptions.map(([b]) => b));
    return [...POPULAR_BRANDS, ...OTHER_BRANDS].filter((b) => !have.has(b));
  }, [brandOptions]);
  const modelOptions = useMemo(
    () => (f.brand ? countBy((cars || []).filter((c) => brandOf(c) === f.brand), modelOf) : []),
    [cars, f.brand]
  );
  const restModels = useMemo(() => {
    const have = new Set(modelOptions.map(([m]) => m));
    return modelsOf(f.brand).filter((m) => !have.has(m));
  }, [modelOptions, f.brand]);
  const wanted = [f.brand, f.model].filter(Boolean).join(' ');
  const years = useMemo(() => {
    const ys = (cars || []).map((c) => Number(c.year)).filter(Boolean);
    if (!ys.length) return [];
    const max = Math.max(...ys);
    return Array.from({ length: max - Math.min(...ys) + 1 }, (_, i) => max - i);
  }, [cars]);

  const toggleDeal = (d) =>
    set({ deals: f.deals.includes(d) ? f.deals.filter((x) => x !== d) : [...f.deals, d] });

  const isFiltered = JSON.stringify({ ...f, sort: 'new' }) !== JSON.stringify({ ...INITIAL });

  return (
    <div className="page catalog">
      <div className="container">
        <div className="cat-search">
          <div className="search search--big">
            <Icon name="search" size={20} />
            <input
              type="search"
              placeholder="Поиск: марка, модель или год"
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
        </div>

        <div className="cat-pick">
          <label className="select select--full">
            <span className="sr-only">Марка</span>
            <select value={f.brand} onChange={(e) => set({ brand: e.target.value, model: '' })}>
              <option value="">Все марки</option>
              {brandOptions.length > 0 && (
                <optgroup label="В наличии">
                  {brandOptions.map(([b, n]) => <option key={b} value={b}>{b} ({n})</option>)}
                </optgroup>
              )}
              <optgroup label="Другие марки">
                {restBrands.map((b) => <option key={b} value={b}>{b}</option>)}
              </optgroup>
            </select>
            <Icon name="down" size={16} />
          </label>
          <label className="select select--full">
            <span className="sr-only">Модель</span>
            <select value={f.model} onChange={(e) => set({ model: e.target.value })} disabled={!f.brand}>
              <option value="">{f.brand ? 'Все модели' : 'Модель'}</option>
              {modelOptions.length > 0 && (
                <optgroup label="В наличии">
                  {modelOptions.map(([m, n]) => <option key={m} value={m}>{m} ({n})</option>)}
                </optgroup>
              )}
              {restModels.length > 0 && (
                <optgroup label="Все модели">
                  {restModels.map((m) => <option key={m} value={m}>{m}</option>)}
                </optgroup>
              )}
            </select>
            <Icon name="down" size={16} />
          </label>
          <label className="select select--full">
            <span className="sr-only">Год от</span>
            <select value={f.yearFrom} onChange={(e) => set({ yearFrom: e.target.value })}>
              <option value="">Год от</option>
              {years.filter((y) => !f.yearTo || y <= Number(f.yearTo)).map((y) => <option key={y} value={y}>от {y}</option>)}
            </select>
            <Icon name="down" size={16} />
          </label>
          <label className="select select--full">
            <span className="sr-only">Год до</span>
            <select value={f.yearTo} onChange={(e) => set({ yearTo: e.target.value })}>
              <option value="">Год до</option>
              {years.filter((y) => !f.yearFrom || y >= Number(f.yearFrom)).map((y) => <option key={y} value={y}>до {y}</option>)}
            </select>
            <Icon name="down" size={16} />
          </label>
        </div>

        <div className="cat-filters chips chips--scroll" role="group" aria-label="Фильтры">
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
          <span className="cat-filters__sep" aria-hidden="true" />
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
          <span className="cat-filters__sep" aria-hidden="true" />
          {DEAL_FILTERS.map((d) => (
            <button
              type="button"
              key={d.value}
              className={`chip ${f.deals.includes(d.value) ? 'is-active' : ''}`}
              onClick={() => toggleDeal(d.value)}
              aria-pressed={f.deals.includes(d.value)}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div className="cat-bar" id="catalog">
          <h1 className="cat-bar__title">
            {filtered.length} {plural(filtered.length, ['объявление', 'объявления', 'объявлений'])}
          </h1>
          <div className="cat-bar__right">
            {isFiltered && (
              <button type="button" className="link-btn" onClick={() => setF(INITIAL)}>Сбросить</button>
            )}
            <label className="select select--plain">
              <span className="sr-only">Сортировка</span>
              <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <Icon name="down" size={16} />
            </label>
          </div>
        </div>

        {loading ? (
          <Loader />
        ) : filtered.length ? (
          <div className="car-grid">
            {filtered.map((car, i) => <CarCard key={car.id} car={car} index={i} />)}
          </div>
        ) : (
          <EmptyState
            title={wanted ? `${wanted} сейчас нет в продаже` : 'Ничего не нашли'}
            text={wanted
              ? 'Напишите нам в WhatsApp — подберём такую машину под ваш бюджет и сообщим, как появится.'
              : 'Попробуйте изменить фильтры — или напишите нам, подберём машину под ваш бюджет.'}
            action={
              <div className="empty__actions">
                {wanted && (
                  <a
                    className="btn btn--wa"
                    href={waLink(settings.whatsapp, `${GREETING} Ищу ${wanted}${f.budget ? ` до $${f.budget}` : ''}. Подберёте?`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="whatsapp" size={18} /> Подобрать {wanted}
                  </a>
                )}
                <button type="button" className={`btn ${wanted ? 'btn--ghost' : 'btn--primary'}`} onClick={() => setF(INITIAL)}>Сбросить фильтры</button>
              </div>
            }
          />
        )}

        <InstallBanner />

        <a href="#/sell" className="cat-sell">
          <span className="cat-sell__icon"><Icon name="tag" size={22} /></span>
          <span className="cat-sell__text">
            <b>Продаёте машину?</b>
            <span>Снимем обзор и найдём покупателя — без предоплаты</span>
          </span>
          <Icon name="chevron" size={20} />
        </a>
      </div>
    </div>
  );

}

/** [[значение, количество], …] по алфавиту, без пустых. */
function countBy(list, key) {
  const map = new Map();
  for (const item of list) {
    const k = key(item);
    if (k) map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map].sort((a, b) => a[0].localeCompare(b[0], 'ru'));
}
