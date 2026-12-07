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
      style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
      onClick={open}
    >
      <div className="car-card__media">
        <Photo photo={car.photos?.[0]} alt={`${carTitle(car)} ${car.year}`} sold={sold} eager={index < 4} />
        {car.status !== 'sale' && <StatusBadge status={car.status} className="car-card__status" />}
        {hasVideo && (
          <span className="car-card__video" title="Есть видеообзор" aria-label="Есть видеообзор">
            <Icon name="play" size={10} />
          </span>
        )}
        {car.photos?.length > 1 && <span className="car-card__count">{car.photos.length} фото</span>}
      </div>

      <div className="car-card__body">
        <p className="car-card__price">
          <strong>{formatUSD(car.price)}</strong>
          <span>≈ {formatKGS(car.price, settings.usdRate)}</span>
        </p>
        <h3 className="car-card__title">
          <a href={`#/car/${car.id}`} onClick={(e) => e.stopPropagation()}>
            {carTitle(car)}, {car.year}
          </a>
        </h3>
        <p className="car-card__specs">{specs.join(' · ')}</p>
        {car.urgent && !sold && <span className="car-card__urgent">Срочно</span>}
      </div>
    </article>
  );

}
