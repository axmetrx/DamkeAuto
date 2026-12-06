import { useEffect, useMemo, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Loader, Photo, Segmented, StatusBadge } from '../../components/ui.jsx';
import { useApi, useSettings, useToast } from '../../hooks/index.js';
import { listCars } from '../../services/api.js';
import { carTitle, formatUSD } from '../../utils/format.js';
import { copyText } from '../../utils/links.js';
import { generatePost, PLATFORMS } from '../../utils/postGenerator.js';

const PLATFORM_OPTIONS = Object.entries(PLATFORMS).map(([value, p]) => ({ value, label: p.label }));

export default function Posts({ carId }) {
  const settings = useSettings();
  const toast = useToast();
  const { data: cars, loading } = useApi(listCars);
  const [selected, setSelected] = useState(carId || null);
  const [platform, setPlatform] = useState('instagram');
  const [text, setText] = useState('');

  const car = useMemo(() => cars?.find((c) => c.id === selected) || cars?.[0], [cars, selected]);

  useEffect(() => {
    if (car) setText(generatePost(car, platform, settings));
  }, [car, platform, settings]);

  const copy = async () => {
    const ok = await copyText(text);
    toast(ok ? `Текст для ${PLATFORMS[platform].label} скопирован` : 'Не удалось скопировать', ok ? 'default' : 'error');
  };

  const share = async () => {
    try {
      await navigator.share({ text });
    } catch {
      /* отмена */
    }
  };

  if (loading) return <Loader />;
  if (!cars?.length) {
    return <EmptyState title="Нет машин" text="Добавьте авто, и пост сгенерируется автоматически." action={<a href="#/admin/add" className="btn btn--primary">Добавить авто</a>} />;
  }

  const limit = PLATFORMS[platform].limit;

  return (
    <div className="posts">
      <section>
        <h2 className="block-title">1. Выберите машину</h2>
        <div className="car-picker">
          {cars.map((c) => (
            <button type="button" key={c.id} className={`car-picker__item ${car?.id === c.id ? 'is-active' : ''}`} onClick={() => setSelected(c.id)}>
              <Photo photo={c.photos?.[0]} alt="" />
              <span className="car-picker__name">{carTitle(c)} {c.year}</span>
              <span className="car-picker__meta">{formatUSD(c.price)} <StatusBadge status={c.status} /></span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="block-title">2. Площадка</h2>
        <Segmented options={PLATFORM_OPTIONS} value={platform} onChange={setPlatform} ariaLabel="Площадка" />
      </section>

      <section className="card post-preview">
        <div className="post-preview__head">
          <h2 className="block-title">3. Готовый текст</h2>
          <button type="button" className="link-btn" onClick={() => setText(generatePost(car, platform, settings))}>
            Сбросить правки
          </button>
        </div>
        <textarea className="input post-preview__text" value={text} onChange={(e) => setText(e.target.value)} rows={16} />
        <div className={`post-preview__count ${text.length > limit ? 'is-over' : ''}`}>
          {text.length} / {limit} символов
        </div>
        <div className="post-preview__actions">
          <button type="button" className="btn btn--primary btn--lg btn--grow" onClick={copy}>
            <Icon name="copy" size={19} /> Скопировать текст
          </button>
          {typeof navigator !== 'undefined' && navigator.share && (
            <button type="button" className="btn btn--ghost btn--lg" onClick={share} aria-label="Поделиться">
              <Icon name="share" size={19} />
            </button>
          )}
        </div>
        {platform === 'mashina' && (
          <p className="hint">Для Mashina.kg текст без эмодзи и ссылок — площадка их не любит. Фото загрузите отдельно.</p>
        )}
      </section>
    </div>
  );
}
