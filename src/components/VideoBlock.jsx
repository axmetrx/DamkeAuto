import { useState } from 'react';
import { useSettings } from '../hooks/index.js';
import { instagramUrl, parseVideoUrl } from '../utils/links.js';
import Icon from './Icon.jsx';

/**
 * Видеообзор: превью с кнопкой Play → встроенный плеер (YouTube / Instagram / TikTok).
 * Плеер грузится только по тапу — страница остаётся лёгкой на мобильном интернете.
 */
export default function VideoBlock({ car }) {
  const settings = useSettings();
  const [playing, setPlaying] = useState(false);
  const video = parseVideoUrl(car.reelUrl);
  const poster = car.photos?.[0]?.src;

  if (!video) {
    const profile = instagramUrl(settings.instagram);
    return (
      <section className="video-block">
        <div className="section-title">
          <Icon name="video" size={20} />
          <h2>Видеообзор от Damke Avto</h2>
        </div>
        <div className="video-block__placeholder">
          {poster && <img src={poster} alt="" aria-hidden="true" />}
          <div className="video-block__overlay">
            <span className="video-block__play is-muted"><Icon name="play" size={26} /></span>
            <p>
              {car.demoVideo
                ? 'Обзор этой машины — в нашем Instagram. Смотрите все честные видеообзоры в профиле.'
                : 'Видеообзор готовится. Напишите нам — пришлём дополнительное видео в WhatsApp.'}
            </p>
            {profile && (
              <a className="btn btn--light btn--sm" href={profile} target="_blank" rel="noopener noreferrer">
                Смотреть обзоры в Instagram <Icon name="external" size={15} />
              </a>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="video-block">
      <div className="section-title">
        <Icon name="video" size={20} />
        <h2>Видеообзор от Damke Avto</h2>
        <span className="chip chip--static">{video.label}</span>
      </div>

      {playing && video.embed ? (
        <div className={`video-block__frame ${video.vertical ? 'is-vertical' : ''}`}>
          <iframe
            src={video.embed}
            title={`Видеообзор ${car.brand} ${car.model}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            loading="lazy"
          />
        </div>
      ) : (
        <button
          type="button"
          className="video-block__placeholder video-block__placeholder--btn"
          onClick={() => (video.embed ? setPlaying(true) : window.open(video.url, '_blank', 'noopener'))}
        >
          {poster && <img src={poster} alt="" aria-hidden="true" />}
          <span className="video-block__overlay">
            <span className="video-block__play"><Icon name="play" size={28} /></span>
            <span className="video-block__label">Смотреть обзор · {video.label}</span>
          </span>
        </button>
      )}

      <a className="video-block__open" href={video.url} target="_blank" rel="noopener noreferrer">
        Открыть в приложении {video.label} <Icon name="external" size={14} />
      </a>
    </section>
  );
}
