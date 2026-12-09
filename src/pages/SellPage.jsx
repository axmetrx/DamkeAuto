import { useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Picker from '../components/Picker.jsx';
import { useSettings } from '../hooks/index.js';
import { createLead, MAX_LEAD_PHOTOS, TARIFFS } from '../services/api.js';
import { processPhoto } from '../utils/image.js';
import { OTHER_BRANDS, POPULAR_BRANDS, modelsOf } from '../utils/carModels.js';
import { formatPhone, formatUSD, isValidKgPhone, normalizePhone } from '../utils/format.js';
import { GREETING, waLink } from '../utils/links.js';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => CURRENT_YEAR + 1 - i - 1);

const OTHER = '__other';

const EMPTY = { brand: '', brandOther: '', model: '', modelOther: '', gen: '', year: '', price: '', tariff: 'commission', name: '', phone: '+996 ', comment: '', photos: [] };

export default function SellPage() {
  const settings = useSettings();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(null);
  const [processing, setProcessing] = useState(null); // { done, total } — сжатие выбранных фото
  const [uploading, setUploading] = useState(null); // { done, total } — отправка фото
  const fileRef = useRef(null);

  // Фото сжимаем прямо в телефоне (до 1600px) — отправка 10 фото занимает секунды, а не минуты
  const onFiles = async (e) => {
    const room = MAX_LEAD_PHOTOS - form.photos.length;
    const files = Array.from(e.target.files || []).slice(0, room);
    e.target.value = '';
    if (!files.length) return;
    setErrors((er) => ({ ...er, photos: undefined }));
    setProcessing({ done: 0, total: files.length });
    const added = [];
    for (const file of files) {
      try {
        added.push(await processPhoto(file, { maxSide: 1600, quality: 0.78, watermark: false }));
      } catch (err) {
        setErrors((er) => ({ ...er, photos: err.message }));
      }
      setProcessing((p) => ({ ...p, done: p.done + 1 }));
    }
    setForm((f) => ({ ...f, photos: [...f.photos, ...added].slice(0, MAX_LEAD_PHOTOS) }));
    setProcessing(null);
  };

  const removePhoto = (i) => setForm((f) => ({ ...f, photos: f.photos.filter((_, idx) => idx !== i) }));

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const onBrand = (e) => {
    const brand = e.target.value;
    setForm((f) => ({ ...f, brand, model: '', modelOther: '' }));
    setErrors((er) => ({ ...er, brand: undefined, model: undefined }));
  };

  const brandName = form.brand === OTHER ? form.brandOther.trim() : form.brand;
  const modelName = form.brand === OTHER || form.model === OTHER ? form.modelOther.trim() : form.model;
  const carName = [brandName, modelName, form.gen.trim()].filter(Boolean).join(' ');
  const models = form.brand && form.brand !== OTHER ? modelsOf(form.brand) : [];

  const validate = () => {
    const e = {};
    if (!form.brand) e.brand = 'Выберите марку';
    else if (form.brand === OTHER && brandName.length < 2) e.brand = 'Напишите марку';
    if (form.brand && form.brand !== OTHER && !form.model) e.model = 'Выберите модель';
    else if ((form.brand === OTHER || form.model === OTHER) && !modelName) e.model = 'Напишите модель';
    if (!form.year) e.year = 'Выберите год';
    if (!(Number(form.price) > 0)) e.price = 'Сумма, которую хотите получить';
    if (form.name.trim().length < 2) e.name = 'Как к вам обращаться?';
    if (!isValidKgPhone(form.phone)) e.phone = 'Номер в формате +996 XXX XXX XXX';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSending(true);
    try {
      const lead = await createLead(
        { ...form, carName, phone: normalizePhone(form.phone) },
        { onProgress: (n, total) => setUploading({ done: n, total }) }
      );
      setDone(lead);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSending(false);
      setUploading(null);
    }
  };

  if (done) {
    const text =
      `${GREETING} Оставил(а) заявку на сайте Damke Auto.\n` +
      `Тариф: ${TARIFFS[done.tariff].label}\n` +
      `Авто: ${done.carName}, ${done.year} г.\n` +
      `Хочу на руки: ${formatUSD(done.price)}\n` +
      `Имя: ${done.name}, WhatsApp: ${formatPhone(done.phone)}` +
      (done.comment ? `\nКомментарий: ${done.comment}` : '');
    return (
      <div className="page container">
        <div className="success card fade-up">
          <div className="success__icon"><Icon name="check" size={36} /></div>
          <h1>Заявка принята!</h1>
          <p>
            {done.name}, спасибо. Мы свяжемся с вами в WhatsApp по номеру <b>{formatPhone(done.phone)}</b> в течение рабочего дня.
          </p>
          <p className="muted">
            {done.photos?.length
              ? `Фото получили: ${done.photos.length} шт. Если хотите ускорить — напишите нам в WhatsApp.`
              : 'Чтобы ускорить — продублируйте заявку в WhatsApp и сразу приложите 3–5 фото машины.'}
          </p>
          <a className="btn btn--wa btn--lg btn--block" href={waLink(settings.whatsapp, text)} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={20} /> Продублировать в WhatsApp
          </a>
          <a href="#/" className="btn btn--ghost btn--block">Вернуться в каталог</a>
          <button type="button" className="link-btn" onClick={() => { setDone(null); setForm(EMPTY); }}>
            Отправить ещё одну заявку
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page sell-page">
      <div className="container">
        <form className="card sell-form" id="sell-form" onSubmit={submit} noValidate>
          <h1>Подать заявку</h1>
          <p className="muted">Расскажите о машине — ответим в WhatsApp.</p>

          <div className="field">
            <span className="label">Тариф</span>
            <div className="radio-cards">
              {Object.entries(TARIFFS).map(([key, t]) => (
                <label key={key} className={`radio-card ${form.tariff === key ? 'is-active' : ''}`}>
                  <input type="radio" name="tariff" value={key} checked={form.tariff === key} onChange={set('tariff')} />
                  <Icon name={key === 'review' ? 'video' : 'tag'} size={18} />
                  {t.short}
                </label>
              ))}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="brand" className="label">Марка</label>
              <Picker
                title="Марка"
                placeholder="Выберите марку"
                value={form.brand}
                onChange={(v) => onBrand({ target: { value: v } })}
                invalid={Boolean(errors.brand)}
                searchable
                searchPlaceholder="Найти марку"
                groups={[
                  { label: 'Популярные', items: POPULAR_BRANDS.map((b) => ({ value: b, label: b })) },
                  { label: 'Другие марки', items: OTHER_BRANDS.map((b) => ({ value: b, label: b })) },
                  { items: [{ value: OTHER, label: 'Нет в списке — напишу сам' }] },
                ]}
              />
              {form.brand === OTHER && (
                <input className={`input ${errors.brand ? 'is-invalid' : ''}`} placeholder="Напишите марку" value={form.brandOther} onChange={set('brandOther')} autoComplete="off" />
              )}
              {errors.brand && <span className="field__error">{errors.brand}</span>}
            </div>
            <div className="field">
              <label htmlFor="model" className="label">Модель</label>
              {form.brand === OTHER ? (
                <input id="model" className={`input ${errors.model ? 'is-invalid' : ''}`} placeholder="Напишите модель" value={form.modelOther} onChange={set('modelOther')} autoComplete="off" />
              ) : (
                <>
                  <Picker
                    title="Модель"
                    placeholder={form.brand ? 'Выберите модель' : 'Сначала марку'}
                    value={form.model}
                    onChange={(v) => set('model')({ target: { value: v } })}
                    invalid={Boolean(errors.model)}
                    disabled={!form.brand}
                    searchable
                    searchPlaceholder="Найти модель"
                    groups={[
                      { items: models.map((m) => ({ value: m, label: m })) },
                      { items: [{ value: OTHER, label: 'Нет в списке — напишу сам' }] },
                    ]}
                  />
                  {form.model === OTHER && (
                    <input className={`input ${errors.model ? 'is-invalid' : ''}`} placeholder="Напишите модель" value={form.modelOther} onChange={set('modelOther')} autoComplete="off" />
                  )}
                </>
              )}
              {errors.model && <span className="field__error">{errors.model}</span>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="gen" className="label">Кузов / поколение <span className="muted">(необязательно)</span></label>
            <input id="gen" className="input" placeholder="Например: 50, 70, XV40, рестайлинг" value={form.gen} onChange={set('gen')} autoComplete="off" />
          </div>


          <div className="field-row">
            <div className="field">
              <label htmlFor="year" className="label">Год</label>
              <Picker
                title="Год выпуска"
                placeholder="Выберите"
                value={String(form.year || '')}
                onChange={(v) => set('year')({ target: { value: v } })}
                invalid={Boolean(errors.year)}
                groups={[{ items: YEARS.map((y) => ({ value: String(y), label: String(y) })) }]}
              />
              {errors.year && <span className="field__error">{errors.year}</span>}
            </div>
            <div className="field">
              <label htmlFor="price" className="label">Цена на руки, $</label>
              <input id="price" className={`input ${errors.price ? 'is-invalid' : ''}`} type="number" inputMode="numeric" min="0" placeholder="15000" value={form.price} onChange={set('price')} />
              {errors.price && <span className="field__error">{errors.price}</span>}
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="name" className="label">Ваше имя</label>
              <input id="name" className={`input ${errors.name ? 'is-invalid' : ''}`} placeholder="Айбек" value={form.name} onChange={set('name')} autoComplete="given-name" />
              {errors.name && <span className="field__error">{errors.name}</span>}
            </div>
            <div className="field">
              <label htmlFor="phone" className="label">Номер WhatsApp</label>
              <input id="phone" className={`input ${errors.phone ? 'is-invalid' : ''}`} type="tel" inputMode="tel" placeholder="+996 700 123 456" value={form.phone} onChange={set('phone')} autoComplete="tel" />
              {errors.phone && <span className="field__error">{errors.phone}</span>}
            </div>
          </div>

          <div className="field">
            <label htmlFor="comment" className="label">Комментарий <span className="muted">(необязательно)</span></label>
            <textarea id="comment" className="input" rows="2" placeholder="Пробег, состояние, где находится машина" value={form.comment} onChange={set('comment')} />
          </div>

          <div className="field">
            <div className="form-section__head">
              <span className="label">Фото машины <span className="muted">(до {MAX_LEAD_PHOTOS}, по желанию)</span></span>
              <span className="muted">{form.photos.length} / {MAX_LEAD_PHOTOS}</span>
            </div>
            <div className="photo-grid">
              {form.photos.map((src, i) => (
                <div key={i} className="photo-grid__item">
                  <img src={src} alt={`Фото ${i + 1}`} />
                  <div className="photo-grid__actions">
                    <button type="button" onClick={() => removePhoto(i)} aria-label="Удалить фото"><Icon name="trash" size={15} /></button>
                  </div>
                </div>
              ))}
              {form.photos.length < MAX_LEAD_PHOTOS && (
                <button type="button" className="photo-grid__add" onClick={() => fileRef.current?.click()} disabled={Boolean(processing) || sending}>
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
            {errors.photos && <span className="field__error">{errors.photos}</span>}
            <span className="hint">Снимите машину со всех сторон, салон, приборную панель с пробегом и подкапотное пространство — так мы быстрее оценим состояние.</span>
          </div>

          {errors.form && <p className="form-error">{errors.form}</p>}

          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={sending || Boolean(processing)}>
            {uploading ? `Отправляем фото ${uploading.done}/${uploading.total}…` : sending ? 'Отправляем…' : 'Отправить заявку'}
          </button>
          <p className="fine-print">Нажимая кнопку, вы соглашаетесь, что мы свяжемся с вами по указанному номеру.</p>
        </form>

      </div>
    </div>
  );
}
