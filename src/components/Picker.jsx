import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';
import { matchesQuery, searchIndex } from '../utils/search.js';

/**
 * Красивый выпадающий список вместо серого системного <select>.
 * На компьютере — выпадающая панель, на телефоне — шторка снизу.
 *
 * groups: [{ label?, items: [{ value, label, count? }] }]
 * allLabel — пункт «сбросить» вверху списка («Все марки»).
 */
export default function Picker({ invalid, value, onChange, placeholder, allLabel, groups, disabled, searchable, searchPlaceholder = 'Поиск', title }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const rootRef = useRef(null);
  const searchRef = useRef(null);
  const panelRef = useRef(null);
  // На телефоне список — шторка поверх всего сайта (через portal, чтобы её не обрезали анимации страницы)
  const [sheet, setSheet] = useState(false);

  const selected = useMemo(() => {
    for (const g of groups) {
      const hit = g.items.find((i) => i.value === value);
      if (hit) return hit;
    }
    return value ? { value, label: value } : null;
  }, [groups, value]);

  const shown = useMemo(() => {
    if (!q.trim()) return groups;
    return groups
      .map((g) => ({ ...g, items: g.items.filter((i) => matchesQuery(searchIndex(i.label), q)) }))
      .filter((g) => g.items.length);
  }, [groups, q]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target) && !panelRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown, { passive: true });
    document.addEventListener('keydown', onKey);
    // Клавиатуру на телефоне сами не открываем — только на компьютере ставим курсор в поиск
    if (searchable && window.matchMedia('(pointer: fine)').matches) searchRef.current?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, searchable]);

  useEffect(() => { if (!open) setQ(''); }, [open]);

  const pick = (v) => {
    onChange(v);
    setOpen(false);
  };

  const wrap = (node) => (sheet ? createPortal(<div className="picker-sheet">{node}</div>, document.body) : node);

  const total = shown.reduce((s, g) => s + g.items.length, 0);

  return (
    <div className={`picker ${open ? 'is-open' : ''}`} ref={rootRef}>
      <button
        type="button"
        className={`picker__btn ${value ? 'has-value' : ''} ${invalid ? 'is-invalid' : ''}`}
        onClick={() => { setSheet(window.matchMedia('(max-width: 639px)').matches); setOpen((o) => !o); }}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={title || placeholder}
      >
        <span className="picker__value">{selected ? selected.label : placeholder}</span>
        {value ? (
          <span
            className="picker__clear"
            role="button"
            tabIndex={0}
            aria-label="Сбросить"
            onClick={(e) => { e.stopPropagation(); pick(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); pick(''); } }}
          >
            <Icon name="x" size={15} />
          </span>
        ) : (
          <Icon name="down" size={16} className="picker__chevron" />
        )}
      </button>

      {open && wrap(
        <>
          <div className="picker__backdrop" onClick={() => setOpen(false)} />
          <div className="picker__panel" role="listbox" ref={panelRef}>
            <div className="picker__head">
              <b>{title || placeholder}</b>
              <button type="button" className="icon-btn picker__close" onClick={() => setOpen(false)} aria-label="Закрыть">
                <Icon name="x" size={18} />
              </button>
            </div>
            {searchable && (
              <div className="picker__search">
                <Icon name="search" size={17} />
                <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchPlaceholder} enterKeyHint="search" />
              </div>
            )}
            <div className="picker__list">
              {allLabel && !q && (
                <button type="button" className={`picker__item picker__item--all ${!value ? 'is-active' : ''}`} onClick={() => pick('')}>
                  <span>{allLabel}</span>
                  {!value && <Icon name="check" size={16} />}
                </button>
              )}
              {shown.map((g, gi) => (
                <div key={g.label || gi} className="picker__group">
                  {g.label && <div className="picker__group-label">{g.label}</div>}
                  {g.items.map((i) => (
                    <button
                      type="button"
                      key={i.value}
                      role="option"
                      aria-selected={i.value === value}
                      className={`picker__item ${i.value === value ? 'is-active' : ''}`}
                      onClick={() => pick(i.value)}
                    >
                      <span>{i.label}</span>
                      {i.count != null && <span className="picker__count">{i.count}</span>}
                      {i.value === value && <Icon name="check" size={16} />}
                    </button>
                  ))}
                </div>
              ))}
              {!total && <div className="picker__empty">Ничего не найдено</div>}
            </div>
          </div>
        </>,
      )}
    </div>
  );
}
