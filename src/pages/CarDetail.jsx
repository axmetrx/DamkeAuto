import { useEffect, useMemo } from 'react';
import CarCard from '../components/CarCard.jsx';
import Gallery from '../components/Gallery.jsx';
import Icon from '../components/Icon.jsx';
import LoanCalculator from '../components/LoanCalculator.jsx';
import VideoBlock from '../components/VideoBlock.jsx';
import { CarTags, EmptyState, Loader, StatusBadge } from '../components/ui.jsx';
import { goBack, useApi, useSettings, useToast } from '../hooks/index.js';
import { getPublicCar, listPublicCars } from '../services/api.js';
import { carTitle, formatEngine, formatKGS, formatKm, formatUSD } from '../utils/format.js';
import { carInquiryText, carUrl, copyText, reservedCarText, similarCarText, telLink, waLink } from '../utils/links.js';

export default function CarDetail({ id }) {
  const settings = useSettings();
  const toast = useToast();
  const { data: car, loading } = useApi(() => getPublicCar(id), [id]);
  const { data: all } = useApi(listPublicCars);

  useEffect(() => {
    if (car) document.title = `${carTitle(car)} ${car.year} — ${formatUSD(car.price)} | Damke Avto`;
    return () => {
      document.title = 'Damke Avto — комиссионные авто в Бишкеке';
    };
  }, [car]);

  const similar = useMemo(() => {
    if (!car || !all) return [];
    return all
      .filter((c) => c.id !== car.id && c.status !== 'sold')
      .map((c) => ({ c, d: Math.abs(c.price - car.price) / car.price }))
      .filter((x) => x.d < 0.45)
      .sort((a, b) => a.d - b.d)
      .slice(0, 3)
      .map((x) => x.c);
  }, [car, all]);

  if (loading) return <div className="page container"><Loader /></div>;
  if (!car) {
    return (
      <div className="page container">
        <EmptyState
          title="Авто не найдено"
          text="Возможно, объявление снято с продажи. Посмотрите другие машины в каталоге."
          action={<a href="#/" className="btn btn--primary">В каталог</a>}
        />
      </div>
    );
  }

  const title = `${carTitle(car)} ${car.year}`;
  const sold = car.status === 'sold';
  const reserved = car.status === 'reserved';
  const waText = sold ? similarCarText(car) : reserved ? reservedCarText(car) : carInquiryText(car);
  const waLabel = sold ? 'Продано — подобрать похожую' : reserved ? 'Бронь — узнать о снятии' : 'Написать в WhatsApp';

  const copyLink = async () => {
    const ok = await copyText(carUrl(car.id));
    toast(ok ? 'Ссылка скопирована' : 'Не удалось скопировать', ok ? 'default' : 'error');
  };

  const share = async () => {
    const data = { title, text: `${title} — ${formatUSD(car.price)} · Damke Avto`, url: carUrl(car.id) };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* пользователь закрыл окно — ничего не делаем */
      }
    } else {
      copyLink();
    }
  };

  const specs = [
    ['Год выпуска', car.year],
    ['Пробег', formatKm(car.mileage)],
    ['Двигатель', [formatEngine(car.engine), car.fuel].filter(Boolean).join(', ')],
    ['Коробка', car.transmission],
    ['Привод', car.drive],
    ['Кузов', car.body],
    ['Цвет', car.color],
    ['Руль', car.steering],
  ].filter(([, v]) => v);

  const c = car.comment || {};
  const comments = [
    ['shield', 'Кузов', c.body],
    ['wrench', 'Двигатель и КПП', c.engine],
    ['doc', 'Юридическая чистота', c.legal],
  ].filter(([, , v]) => v);

  const deals = [
    car.deal?.cash && ['cash', 'Наличные'],
    car.deal?.exchange && ['swap', 'Возможен обмен'],
    car.deal?.credit && ['bank', 'Рассрочка / Кредит'],
  ].filter(Boolean);

  return (
    <div className="page page--detail">
      <div className="container detail">
        <div className="detail__top">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => goBack('/')}>
            <Icon name="back" size={18} /> Каталог
          </button>
          <div className="detail__top-actions">
            <button type="button" className="icon-btn icon-btn--bordered" onClick={copyLink} aria-label="Скопировать ссылку">
              <Icon name="copy" size={18} />
            </button>
            <button type="button" className="icon-btn icon-btn--bordered" onClick={share} aria-label="Поделиться">
              <Icon name="share" size={18} />
            </button>
          </div>
        </div>

        <div className="detail__layout">
          <div className="detail__main">
            <Gallery photos={car.photos} alt={title} sold={sold} />

            <div className="detail__head card">
              <div className="detail__head-row">
                <StatusBadge status={car.status} />
                {car.urgent && !sold && <span className="tag tag--amber"><Icon name="bolt" size={13} />Срочно</span>}
              </div>
              <h1>{title}</h1>
              <p className="detail__sub">
                {[formatEngine(car.engine), car.fuel, car.transmission, formatKm(car.mileage)].filter(Boolean).join(' · ')}
              </p>
              <div className="detail__price">
                <strong>{formatUSD(car.price)}</strong>
                <span>≈ {formatKGS(car.price, settings.usdRate)}</span>
              </div>
              <CarTags car={car} />
              {sold && (
                <p className="detail__sold-note">
                  Эта машина уже нашла нового владельца. Напишите — подберём похожую в вашем бюджете.
                </p>
              )}
            </div>

            <VideoBlock car={car} />

            {(c.general || comments.length > 0) && (
              <section className="card damke-comment">
                <div className="section-title">
                  <span className="avatar" aria-hidden="true">D</span>
                  <div>
                    <h2>Честно от Дамке</h2>
                    <small className="muted">Личный осмотр перед публикацией</small>
                  </div>
                </div>
                {c.general && <blockquote>«{c.general}»</blockquote>}
                <ul className="damke-comment__list">
                  {comments.map(([icon, label, text]) => (
                    <li key={label}>
                      <span className="damke-comment__icon"><Icon name={icon} size={17} /></span>
                      <div><b>{label}</b><p>{text}</p></div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="card">
              <div className="section-title"><Icon name="list" size={20} /><h2>Характеристики</h2></div>
              <dl className="specs">
                {specs.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              {deals.length > 0 && (
                <div className="deal-list">
                  {deals.map(([icon, label]) => (
                    <span key={label} className="deal-list__item"><Icon name={icon} size={16} /> {label}</span>
                  ))}
                </div>
              )}
            </section>

            {!sold && <LoanCalculator car={car} />}
          </div>

          <aside className="detail__aside">
            <div className="card detail__cta">
              {!sold && !reserved && (
                <span className="detail__cta-status">Готова к осмотру в Бишкеке</span>
              )}
              <div className="detail__price">
                <strong>{formatUSD(car.price)}</strong>
                <span>≈ {formatKGS(car.price, settings.usdRate)}</span>
              </div>
              <a className={`btn btn--block btn--lg ${sold ? 'btn--soft' : 'btn--wa'}`} href={waLink(settings.whatsapp, waText)} target="_blank" rel="noopener noreferrer">
                <Icon name="whatsapp" size={20} /> {waLabel}
              </a>
              <div className="detail__cta-actions">
                <a className="btn btn--ghost btn--sm" href={telLink(settings.whatsapp)}>
                  <Icon name="phone" size={16} /> Позвонить
                </a>
                <button type="button" className="btn btn--ghost btn--sm" onClick={copyLink}>
                  <Icon name="copy" size={16} /> Ссылка
                </button>
              </div>
              <ul className="trust-list">
                <li><Icon name="check" size={16} /> Осмотр и тест-драйв в Бишкеке</li>
                <li><Icon name="check" size={16} /> Проверка на СТО по вашему выбору</li>
                <li><Icon name="check" size={16} /> Оформление сделки в день покупки</li>
              </ul>
            </div>
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="similar">
            <h2>Похожие по цене</h2>
            <div className="car-grid">
              {similar.map((s, i) => <CarCard key={s.id} car={s} index={i} />)}
            </div>
          </section>
        )}
      </div>

      {/* Липкая панель действий на телефоне */}
      <div className="sticky-cta">
        <a className="icon-btn icon-btn--bordered" href={telLink(settings.whatsapp)} aria-label="Позвонить">
          <Icon name="phone" size={20} />
        </a>
        <button type="button" className="icon-btn icon-btn--bordered" onClick={copyLink} aria-label="Скопировать ссылку на авто">
          <Icon name="copy" size={20} />
        </button>
        <a className={`btn btn--lg btn--grow ${sold ? 'btn--soft' : 'btn--wa'}`} href={waLink(settings.whatsapp, waText)} target="_blank" rel="noopener noreferrer">
          <Icon name="whatsapp" size={20} /> {sold ? 'Подобрать похожую' : reserved ? 'Уточнить бронь' : 'Написать в WhatsApp'}
        </a>
      </div>
    </div>
  );
}
