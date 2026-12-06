import { useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import { useSettings } from '../hooks/index.js';
import { createLead, MAX_LEAD_PHOTOS, TARIFFS } from '../services/api.js';
import { processPhoto } from '../utils/image.js';
import { formatPhone, formatUSD, isValidKgPhone, normalizePhone } from '../utils/format.js';
import { GREETING, instagramUrl, waLink } from '../utils/links.js';

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: CURRENT_YEAR - 1989 }, (_, i) => CURRENT_YEAR + 1 - i - 1);

const STEPS = [
  ['Заявка', 'Оставляете заявку на сайте — 30 секунд, без звонков.'],
  ['Осмотр и цена', 'Смотрим машину, честно оцениваем рынок и согласуем цену на руки.'],
  ['Видео и реклама', 'Снимаем обзор для Instagram и TikTok, ставим на сайт и площадки.'],
  ['Сделка', 'Показываем покупателям, помогаем с оформлением. Вы получаете деньги.'],
];

const FAQ = [
  ['Вы покупаете машины сами?', 'Нет. Мы продаём ваш автомобиль за вас: вы называете сумму на руки, мы находим покупателя. Наша комиссия — сверху этой суммы или по договорённости.'],
  ['Нужно ли оставлять машину у вас?', 'Для тарифа «Комиссия» — желательно, на площадке её быстрее продать. Для видеообзора — нет, машина остаётся у вас.'],
  ['Сколько времени занимает продажа?', 'Ликвидные авто по рыночной цене обычно уходят за 1–3 недели после выхода обзора.'],
  ['Берёте машины в залоге или с проблемными документами?', 'Нет. Мы работаем только с юридически чистыми авто на учёте в КР — это наша репутация.'],
  ['Привозите машины из-за рубежа?', 'Нет, импортом не занимаемся. Только местные машины от владельцев в Кыргызстане.'],
];

const EMPTY = { carName: '', year: '', price: '', tariff: 'commission', name: '', phone: '+996 ', comment: '', photos: [] };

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

  const chooseTariff = (t) => {
    setForm((f) => ({ ...f, tariff: t }));
    document.getElementById('sell-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const validate = () => {
    const e = {};
    if (form.carName.trim().length < 2) e.carName = 'Например: Toyota Camry 50';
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
        { ...form, phone: normalizePhone(form.phone) },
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
      `${GREETING} Оставил(а) заявку на сайте Damke Avto.\n` +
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
    <div className="page">
      <section className="hero hero--compact">
        <div className="container">
          <p className="hero__eyebrow"><Icon name="verified" size={15} /> Для владельцев авто</p>
          <h1 className="hero__title">
            Продадим вашу машину
            <span> — вы получите деньги на руки</span>
          </h1>
          <p className="hero__lead">
            Все условия — на этой странице. Выберите формат, оставьте заявку за 30 секунд, и мы свяжемся с вами в WhatsApp.
          </p>
          <dl className="hero__stats">
            <div><dt>0 сом</dt><dd>предоплаты</dd></div>
            <div><dt>1–3 нед.</dt><dd>средний срок</dd></div>
            <div><dt>Reels</dt><dd>видеообзор авто</dd></div>
          </dl>
        </div>
      </section>

      <div className="container">
        <div className="tariffs">
          <article className={`tariff card ${form.tariff === 'review' ? 'is-selected' : ''}`}>
            <div className="tariff__icon"><Icon name="video" size={24} /></div>
            <h2>Рекламный видеообзор</h2>
            <p className="tariff__price">{settings.reviewPrice}</p>
            <ul>
              <li><Icon name="check" size={16} /> Съёмка Reels / TikTok с вашей машиной</li>
              <li><Icon name="check" size={16} /> Публикация в аккаунте Damke Avto и на сайте</li>
              <li><Icon name="check" size={16} /> Звонки идут вам напрямую</li>
              <li><Icon name="check" size={16} /> Машина остаётся у вас</li>
            </ul>
            <button type="button" className="btn btn--ghost btn--block" onClick={() => chooseTariff('review')}>
              {form.tariff === 'review' ? <><Icon name="check" size={18} /> Выбрано</> : 'Выбрать обзор'}
            </button>
          </article>

          <article className={`tariff card tariff--featured ${form.tariff === 'commission' ? 'is-selected' : ''}`}>
            <span className="tariff__ribbon">Популярно</span>
            <div className="tariff__icon"><Icon name="key" size={24} /></div>
            <h2>Продажа под ключ (Комиссия)</h2>
            <p className="tariff__price">{settings.commissionPrice}</p>
            <ul>
              <li><Icon name="check" size={16} /> Постановка на площадку Damke Avto</li>
              <li><Icon name="check" size={16} /> Видеообзор и полная предпродажная презентация</li>
              <li><Icon name="check" size={16} /> Принимаем звонки и показываем клиентам</li>
              <li><Icon name="check" size={16} /> Помогаем с оформлением сделки</li>
            </ul>
            <button type="button" className="btn btn--primary btn--block" onClick={() => chooseTariff('commission')}>
              {form.tariff === 'commission' ? <><Icon name="check" size={18} /> Выбрано</> : 'Выбрать комиссию'}
            </button>
          </article>
        </div>

        <section className="steps">
          <h2>Как это работает</h2>
          <ol>
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span className="steps__num">{i + 1}</span>
                <div><b>{t}</b><p>{d}</p></div>
              </li>
            ))}
          </ol>
        </section>

        <form className="card sell-form" id="sell-form" onSubmit={submit} noValidate>
          <h2>Заявка за 30 секунд</h2>
          <p className="muted">Без звонков — ответим в WhatsApp.</p>

          <div className="field">
            <span className="label">Тариф</span>
            <div className="radio-cards">
              {Object.entries(TARIFFS).map(([key, t]) => (
                <label key={key} className={`radio-card ${form.tariff === key ? 'is-active' : ''}`}>
                  <input type="radio" name="tariff" value={key} checked={form.tariff === key} onChange={set('tariff')} />
                  <Icon name={key === 'review' ? 'video' : 'key'} size={18} />
                  {t.short}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor="carName" className="label">Марка и модель</label>
            <input id="carName" className={`input ${errors.carName ? 'is-invalid' : ''}`} placeholder="Toyota Camry 50" value={form.carName} onChange={set('carName')} autoComplete="off" />
            {errors.carName && <span className="field__error">{errors.carName}</span>}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="year" className="label">Год</label>
              <div className="select select--full">
                <select id="year" className={errors.year ? 'is-invalid' : ''} value={form.year} onChange={set('year')}>
                  <option value="">—</option>
                  {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
                <Icon name="down" size={16} />
              </div>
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

        <section className="faq">
          <h2>Частые вопросы</h2>
          {FAQ.map(([q, a]) => (
            <details key={q} className="faq__item">
              <summary>{q}<Icon name="down" size={18} /></summary>
              <p>{a}</p>
            </details>
          ))}
          {settings.instagram && (
            <p className="muted faq__more">
              Примеры наших обзоров — в{' '}
              <a href={instagramUrl(settings.instagram)} target="_blank" rel="noopener noreferrer">Instagram @{settings.instagram}</a>.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
