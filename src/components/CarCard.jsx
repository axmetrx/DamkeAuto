import { useSettings, navigate } from '../hooks/index.js';
import { carTitle, formatEngine, formatKGS, formatKm, formatUSD } from '../utils/format.js';
import { carInquiryText, reservedCarText, similarCarText, waLink } from '../utils/links.js';
import Icon from './Icon.jsx';
import { CarTags, Photo, StatusBadge } from './ui.jsx';

export default function CarCard({ car, index = 0 }) {
  const settings = useSettings();
  const sold = car.status === 'sold';
  const reserved = car.status === 'reserved';
  const open = () => navigate(`/car/${car.id}`);

  const specs = [formatEngine(car.engine), formatKm(car.mileage), car.fuel, car.transmission].filter(Boolean);
  const hasVideo = Boolean(car.reelUrl || car.demoVideo);
  const ctaText = sold ? similarCarText(car) : reserved ? reservedCarText(car) : carInquiryText(car);

  return (
    <article
      className={`car-card ${sold ? 'is-sold' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      onClick={open}
    >
      <div className="car-card__media">
        <Photo photo={car.photos?.[0]} alt={`${carTitle(car)} ${car.year}`} sold={sold} eager={index < 2} />
        <StatusBadge status={car.status} className="car-card__status" />
        {car.photos?.length > 1 && (
          <span className="car-card__count">
            <Icon name="image" size={12} /> {String(car.photos.length).padStart(2, '0')}
          </span>
        )}
        {hasVideo && (
          <span className="car-card__video-pill">
            <Icon name="play" size={9} /> Видео
          </span>
        )}
      </div>

      <div className="car-card__body">
        <div className="car-card__head">
          <h3 className="car-card__title">
            <a href={`#/car/${car.id}`} onClick={(e) => e.stopPropagation()}>
              {carTitle(car)}
            </a>
          </h3>
          <span className="car-card__year">{car.year}</span>
        </div>

        <p className="car-card__specs">{specs.join(' · ')}</p>

        <div className="car-card__price">
          <strong>{formatUSD(car.price)}</strong>
          <span>≈ {formatKGS(car.price, settings.usdRate)}</span>
        </div>

        <CarTags car={car} compact />

        <div className="car-card__actions" onClick={(e) => e.stopPropagation()}>
          {sold ? (
            <a className="btn btn--soft btn--block" href={waLink(settings.whatsapp, ctaText)} target="_blank" rel="noopener noreferrer">
              <Icon name="whatsapp" size={18} /> <span className="car-card__cta-full">Продано — подобрать похожую</span><span className="car-card__cta-short">Похожие</span>
            </a>
          ) : (
            <>
              <a className="btn btn--wa btn--grow" href={waLink(settings.whatsapp, ctaText)} target="_blank" rel="noopener noreferrer">
                <Icon name="whatsapp" size={18} /> {reserved ? <><span className="car-card__cta-full">Бронь — уточнить</span><span className="car-card__cta-short">Уточнить</span></> : 'Написать'}
              </a>
              <button type="button" className="car-card__more" onClick={open} aria-label={`${carTitle(car)} — подробнее`}>
                <Icon name="arrowRight" size={18} />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
