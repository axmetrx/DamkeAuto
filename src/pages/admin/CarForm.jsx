import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Loader } from '../../components/ui.jsx';
import { navigate, useToast } from '../../hooks/index.js';
import { getCar, getLead, saveCar, updateLead } from '../../services/api.js';
import { formatPhone, formatUSD, normalizePhone } from '../../utils/format.js';
import { dataUrlSizeKb, processPhoto } from '../../utils/image.js';
import { parseVideoUrl } from '../../utils/links.js';

const BRANDS = [
  'Toyota', 'Lexus', 'Honda', 'Hyundai', 'Kia', 'Mercedes-Benz', 'BMW', 'Audi', 'Volkswagen', 'Nissan',
  'Mitsubishi', 'Subaru', 'Mazda', 'Chevrolet', 'Daewoo', 'LiXiang', 'BYD', 'Zeekr', 'Geely', 'Chery',
  'Haval', 'Tesla', 'Lada', 'Land Rover', 'Porsche',
];
const FUELS = ['Бензин', 'Газ / бензин', 'Дизель', 'Гибрид', 'Гибрид (EREV)', 'Электро'];
const TRANSMISSIONS = ['Автомат', 'Механика', 'Вариатор', 'Робот'];
const DRIVES = ['Передний', 'Задний', 'Полный'];
const BODIES = ['Седан', 'Кроссовер', 'Внедорожник', 'Хэтчбек', 'Универсал', 'Минивэн', 'Купе', 'Пикап'];

const EMPTY = {
  brand: '', model: '', year: '', mileage: '', engine: '', fuel: 'Бензин', transmission: 'Автомат',
  drive: 'Передний', body: 'Седан', color: '', steering: 'Левый',
  ownerPrice: '', price: '', reelUrl: '', urgent: false,
  deal: { cash: true, exchange: false, credit: false },
  comment: { general: '', body: '', engine: '', legal: '' },
  owner: { name: '', phone: '+996 ' },
  photos: [],
};

const MAX_PHOTOS = 12;

export default function CarForm({ id, leadId }) {
  const toast = useToast();
  const fileRef = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(Boolean(id || leadId));
  const [processing, setProcessing] = useState(null); // { done, total }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [more, setMore] = useState(Boolean(id));

  // Редактирование или перенос из заявки
  useEffect(() => {
    let alive = true;
    (async () => {
      if (id) {
        const car = await getCar(id);
        if (alive && car) {
          setForm({
            ...EMPTY,
            ...car,
            deal: { ...EMPTY.deal, ...car.deal },
            comment: { ...EMPTY.comment, ...car.comment },
            owner: { name: car.owner?.name || '', phone: formatPhone(car.owner?.phone) || '+996 ' },
          });
        }
      } else if (leadId) {
        const lead = await getLead(leadId);
        if (alive && lead) {
          const [brand, ...rest] = lead.carName.split(' ');
          setForm({
            ...EMPTY,
            brand,
            model: rest.join(' '),
            year: lead.year || '',
            mileage: lead.mileage || '',
            ownerPrice: lead.price || '',
            price: lead.price ? Math.round(lead.price * 1.05 / 100) * 100 : '',
            owner: { name: lead.name, phone: formatPhone(lead.phone) },
            comment: { ...EMPTY.comment, general: lead.comment || '' },
          });
          setLoading(false);
          // Фото владельца из заявки сразу переносим в объявление (сжатие + водяной знак)
          const leadPhotos = (lead.photos || []).filter((p) => p.src).slice(0, MAX_PHOTOS);
          if (leadPhotos.length) {
            setProcessing({ done: 0, total: leadPhotos.length });
            const added = [];
            for (const p of leadPhotos) {
              try {
                const blob = await (await fetch(p.src)).blob();
                const file = new File([blob], 'lead-photo.jpg', { type: blob.type || 'image/jpeg' });
                added.push({ src: await processPhoto(file), watermarked: true });
              } catch {
                /* фото не загрузилось — пропускаем, админ добавит вручную */
              }
              if (!alive) return;
              setProcessing((s) => (s ? { ...s, done: s.done + 1 } : s));
            }
            if (!alive) return;
            setForm((f) => ({ ...f, photos: [...added, ...f.photos].slice(0, MAX_PHOTOS) }));
            setProcessing(null);
            if (added.length) toast(`Фото из заявки перенесены: ${added.length} шт. (со знаком DAMKE AVTO)`);
            if (added.length < leadPhotos.length) toast(`Не удалось перенести ${leadPhotos.length - added.length} фото`, 'error');
          }
        }
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [id, leadId]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setIn = (group, key, value) => setForm((f) => ({ ...f, [group]: { ...f[group], [key]: value } }));
  const bind = (key) => ({ value: form[key] ?? '', onChange: (e) => set(key, e.target.value) });

  const commission = (Number(form.price) || 0) - (Number(form.ownerPrice) || 0);
  const video = parseVideoUrl(form.reelUrl);

  /* ---------- Фото: сжатие + водяной знак ---------- */
  const onFiles = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - form.photos.length);
    e.target.value = '';
    if (!files.length) {
      if (form.photos.length >= MAX_PHOTOS) toast(`Максимум ${MAX_PHOTOS} фото`, 'error');
      return;
    }
    setProcessing({ done: 0, total: files.length });
    const added = [];
    for (const file of files) {
      try {
        const src = await processPhoto(file);
        added.push({ src, watermarked: true });
      } catch (err) {
        toast(err.message, 'error');
      }
      setProcessing((p) => ({ ...p, done: p.done + 1 }));
    }
    setForm((f) => ({ ...f, photos: [...f.photos, ...added] }));
    setProcessing(null);
    if (added.length) {
      const kb = added.reduce((s, p) => s + dataUrlSizeKb(p.src), 0);
      toast(`Добавлено фото: ${added.length} (≈ ${kb} КБ, со знаком DAMKE AVTO)`);
    }
  };

  const removePhoto = (i) => set('photos', form.photos.filter((_, idx) => idx !== i));
  const makeCover = (i) => {
    const p = [...form.photos];
    const [item] = p.splice(i, 1);
    set('photos', [item, ...p]);
  };

  /* ---------- Сохранение ---------- */
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.owner.phone.replace(/\D/g, '').length > 3 && normalizePhone(form.owner.phone).length !== 12) {
      setError('Проверьте телефон хозяина: +996 XXX XXX XXX');
      return;
    }
    setSaving(true);
    try {
      const phone = normalizePhone(form.owner.phone);
      const saved = await saveCar({
        ...form,
        id: id || undefined,
        owner: { name: form.owner.name.trim(), phone: phone.length === 12 ? phone : '' },
        reelUrl: form.reelUrl.trim(),
        demoVideo: form.reelUrl.trim() ? false : form.demoVideo,
        leadId: form.leadId || leadId || undefined,
      });
      if (leadId) await updateLead(leadId, { status: 'converted', carId: saved.id });
      toast(id ? 'Изменения сохранены' : 'Авто добавлено в каталог');
      navigate('/admin');
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <form className="car-form" onSubmit={submit} noValidate>
      {leadId && (
        <div className="notice">
          <Icon name="inbox" size={18} /> Данные и фото перенесены из заявки. Проверьте цену и описание.
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}

      {/* Фото */}
      <section className="card form-section">
        <div className="form-section__head">
          <h2>Фото</h2>
          <span className="muted">{form.photos.length} / {MAX_PHOTOS}</span>
        </div>
        <div className="photo-grid">
          {form.photos.map((p, i) => (
            <div key={i} className={`photo-grid__item ${i === 0 ? 'is-cover' : ''}`}>
              <img src={p.src} alt={`Фото ${i + 1}`} />
              {i === 0 && <span className="photo-grid__cover">Обложка</span>}
              <div className="photo-grid__actions">
                {i !== 0 && (
                  <button type="button" onClick={() => makeCover(i)} aria-label="Сделать обложкой"><Icon name="star" size={15} /></button>
                )}
                <button type="button" onClick={() => removePhoto(i)} aria-label="Удалить фото"><Icon name="trash" size={15} /></button>
              </div>
            </div>
          ))}
          {form.photos.length < MAX_PHOTOS && (
            <button type="button" className="photo-grid__add" onClick={() => fileRef.current?.click()} disabled={Boolean(processing)}>
              {processing ? (
                <>
                  <span className="spinner" />
                  <span>Обработка {processing.done}/{processing.total}</span>
                </>
              ) : (
                <>
                  <Icon name="plus" size={26} />
                  <span>Добавить фото</span>
                </>
              )}
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
        <p className="hint">Фото автоматически сжимаются и получают водяной знак «DAMKE AVTO». Первое фото — обложка в каталоге.</p>
      </section>

      {/* Основное */}
      <section className="card form-section">
        <h2>Автомобиль</h2>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="brand">Марка *</label>
            <input id="brand" className="input" list="brands" placeholder="Toyota" {...bind('brand')} required />
            <datalist id="brands">{BRANDS.map((b) => <option key={b} value={b} />)}</datalist>
          </div>
          <div className="field">
            <label className="label" htmlFor="model">Модель *</label>
            <input id="model" className="input" placeholder="Camry 70" {...bind('model')} required />
          </div>
        </div>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="year">Год *</label>
            <input id="year" className="input" type="number" inputMode="numeric" placeholder="2019" {...bind('year')} />
          </div>
          <div className="field">
            <label className="label" htmlFor="mileage">Пробег, км</label>
            <input id="mileage" className="input" type="number" inputMode="numeric" placeholder="98000" {...bind('mileage')} />
          </div>
        </div>
      </section>

      {/* Деньги */}
      <section className="card form-section">
        <h2>Цена и комиссия</h2>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="ownerPrice">Цена хозяина на руки, $ *</label>
            <input id="ownerPrice" className="input" type="number" inputMode="numeric" placeholder="20500" {...bind('ownerPrice')} />
          </div>
          <div className="field">
            <label className="label" htmlFor="price">Цена на сайте, $ *</label>
            <input id="price" className="input" type="number" inputMode="numeric" placeholder="21500" {...bind('price')} />
          </div>
        </div>
        <div className={`commission ${commission < 0 ? 'is-negative' : ''}`}>
          <span>Чистая комиссия Damke Avto</span>
          <strong>{commission < 0 ? '−' : ''}{formatUSD(Math.abs(commission))}</strong>
          {commission < 0 && <small>Цена на сайте ниже цены хозяина</small>}
        </div>
      </section>

      {/* Видео и теги */}
      <section className="card form-section">
        <h2>Видеообзор и условия</h2>
        <div className="field">
          <label className="label" htmlFor="reel">Ссылка на Reels / TikTok / Shorts</label>
          <input id="reel" className="input" type="url" inputMode="url" placeholder="https://www.instagram.com/reel/…" {...bind('reelUrl')} />
          {form.reelUrl && (
            <span className={`hint ${video ? 'hint--ok' : 'hint--error'}`}>
              {video ? `Распознано: ${video.label}${video.embed ? ' — будет встроенный плеер' : ' — откроется по ссылке'}` : 'Ссылка не распознана'}
            </span>
          )}
        </div>
        <div className="toggles">
          {[
            ['cash', 'Наличные', 'cash'],
            ['exchange', 'Обмен', 'swap'],
            ['credit', 'Рассрочка / Кредит', 'bank'],
          ].map(([key, label, icon]) => (
            <label key={key} className={`toggle ${form.deal[key] ? 'is-on' : ''}`}>
              <input type="checkbox" checked={form.deal[key]} onChange={(e) => setIn('deal', key, e.target.checked)} />
              <Icon name={icon} size={17} /> {label}
            </label>
          ))}
          <label className={`toggle toggle--amber ${form.urgent ? 'is-on' : ''}`}>
            <input type="checkbox" checked={form.urgent} onChange={(e) => set('urgent', e.target.checked)} />
            <Icon name="bolt" size={17} /> Срочно
          </label>
        </div>
      </section>

      {/* Хозяин */}
      <section className="card form-section">
        <h2>Хозяин <span className="private-tag"><Icon name="lock" size={12} /> не видно на сайте</span></h2>
        <div className="field-row">
          <div className="field">
            <label className="label" htmlFor="ownerName">Имя</label>
            <input id="ownerName" className="input" placeholder="Нурлан" value={form.owner.name} onChange={(e) => setIn('owner', 'name', e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="ownerPhone">Телефон / WhatsApp</label>
            <input id="ownerPhone" className="input" type="tel" inputMode="tel" placeholder="+996 555 123 456" value={form.owner.phone} onChange={(e) => setIn('owner', 'phone', e.target.value)} />
          </div>
        </div>
      </section>

      {/* Дополнительно */}
      <section className="card form-section">
        <button type="button" className="form-section__toggle" onClick={() => setMore((m) => !m)} aria-expanded={more}>
          <h2>Характеристики и комментарий Дамке</h2>
          <Icon name="down" size={20} className={more ? 'rotate' : ''} />
        </button>
        {more && (
          <div className="fade-in">
            <div className="field-row field-row--3">
              <div className="field">
                <label className="label" htmlFor="engine">Объём, л</label>
                <input id="engine" className="input" type="number" inputMode="decimal" step="0.1" placeholder="2.5" {...bind('engine')} />
              </div>
              <Select id="fuel" label="Топливо" options={FUELS} {...bind('fuel')} />
              <Select id="transmission" label="КПП" options={TRANSMISSIONS} {...bind('transmission')} />
            </div>
            <div className="field-row field-row--3">
              <Select id="drive" label="Привод" options={DRIVES} {...bind('drive')} />
              <Select id="body" label="Кузов" options={BODIES} {...bind('body')} />
              <Select id="steering" label="Руль" options={['Левый', 'Правый']} {...bind('steering')} />
            </div>
            <div className="field">
              <label className="label" htmlFor="color">Цвет</label>
              <input id="color" className="input" placeholder="Белый перламутр" {...bind('color')} />
            </div>
            {[
              ['general', 'Общее впечатление', 'Ухоженная машина для семьи, без вложений'],
              ['body', 'Кузов', 'Родной окрас, кроме…'],
              ['engine', 'Двигатель и КПП', 'Масло не берёт, ТО вовремя…'],
              ['legal', 'Юридическая чистота', 'Учёт КР, без залогов и ограничений'],
            ].map(([key, label, ph]) => (
              <div className="field" key={key}>
                <label className="label" htmlFor={`c-${key}`}>{label}</label>
                <textarea id={`c-${key}`} className="input" rows="2" placeholder={ph} value={form.comment[key]} onChange={(e) => setIn('comment', key, e.target.value)} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="form-submit">
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={saving || Boolean(processing)}>
          {saving ? 'Сохраняем…' : id ? 'Сохранить изменения' : 'Опубликовать в каталоге'}
        </button>
      </div>
    </form>
  );
}

function Select({ id, label, options, value, onChange }) {
  return (
    <div className="field">
      <label className="label" htmlFor={id}>{label}</label>
      <div className="select select--full">
        <select id={id} value={value} onChange={onChange}>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <Icon name="down" size={16} />
      </div>
    </div>
  );
}
