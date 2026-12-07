import { useSettings, navigate } from '../hooks/index.js';
import { carTitle, formatEngine, formatKGS, formatKm, formatUSD } from '../utils/format.js';
import Icon from './Icon.jsx';
import { Photo, StatusBadge } from './ui.jsx';

export default function CarCard({ car, index = 0 }) {
  const settings = useSettings();
  const sold = car.status === 'sold';
  const open = () => navigate(`/car/${car.id}`);

  const specs = [formatEngine(car.engine), formatKm(car.mileage), car.transmission].filter(Boolean);
  const hasVideo = Boolean(car.reelUrl || car.demoVideo);

  return (
    <article
      className={`car-card ${sold ? 'is-sold' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
      onClick={open}
    >
      <div className="car-card__media">
        <Photo photo={car.photos?.[0]} alt={`${carTitle(car)} ${car.year}`} sold={sold} eager={index < 2} />
        <StatusBadge status={car.status} className="car-card__status" />
        {hasVideo && (
          <span className="car-card__video" title="Есть видеообзор">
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

        <p className="car-card__specs">{specs.join(' • ')}</p>

        <div className="car-card__foot">
          <div className="car-card__price">
            <strong>{formatUSD(car.price)}</strong>
            <span>≈ {formatKGS(car.price, settings.usdRate)}</span>
          </div>
          <a href={`#/car/${car.id}`} className="car-card__more" onClick={(e) => e.stopPropagation()}>
            Подробнее <Icon name="arrowRight" size={15} />
          </a>
        </div>
      </div>
    </article>
  );
}
