import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon.jsx';
import { Photo } from './ui.jsx';

/** Галерея со свайпом, миниатюрами и полноэкранным просмотром. */
export default function Gallery({ photos = [], alt, sold }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [full]);

  const goTo = (i) => {
    const el = trackRef.current;
    if (!el) return;
    const next = (i + photos.length) % photos.length;
    setIndex(next);
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!full) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setFull(false);
      if (e.key === 'ArrowRight') goTo(index + 1);
      if (e.key === 'ArrowLeft') goTo(index - 1);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    requestAnimationFrame(() => {
      const el = trackRef.current;
      if (el) el.scrollLeft = index * el.clientWidth;
    });
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  if (!photos.length) {
    return <div className="gallery"><Photo photo={null} alt={alt} /></div>;
  }

  const body = (
    <div className="gallery-wrap">
      <div className={`gallery ${full ? 'gallery--full' : ''}`}>
        <div className="gallery__track" ref={trackRef}>
          {photos.map((p, i) => (
            <div className="gallery__slide" key={i} onClick={() => !full && setFull(true)}>
              <Photo photo={p} alt={`${alt} — фото ${i + 1}`} sold={sold && !full} eager={i === 0} />
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button type="button" className="gallery__nav gallery__nav--prev" onClick={() => goTo(index - 1)} aria-label="Предыдущее фото">
              <Icon name="back" size={22} />
            </button>
            <button type="button" className="gallery__nav gallery__nav--next" onClick={() => goTo(index + 1)} aria-label="Следующее фото">
              <Icon name="chevron" size={22} />
            </button>
            <div className="gallery__dots">
              {photos.map((_, i) => (
                <button type="button" key={i} className={i === index ? 'is-active' : ''} onClick={() => goTo(i)} aria-label={`Фото ${i + 1}`} />
              ))}
            </div>
            <span className="gallery__counter">{index + 1} / {photos.length}</span>
          </>
        )}
        {!full && (
          <button type="button" className="gallery__zoom" onClick={() => setFull(true)} aria-label="Открыть на весь экран">
            <Icon name="expand" size={14} /> Увеличить
          </button>
        )}
        {full && (
          <button type="button" className="gallery__close" onClick={() => setFull(false)} aria-label="Закрыть">
            <Icon name="x" size={24} />
          </button>
        )}
      </div>

      {!full && photos.length > 1 && (
        <div className="gallery__thumbs" role="tablist" aria-label="Миниатюры фото">
          {photos.map((p, i) => (
            <button
              type="button"
              key={i}
              role="tab"
              aria-selected={i === index}
              className={`gallery__thumb ${i === index ? 'is-active' : ''}`}
              onClick={() => goTo(i)}
              aria-label={`Показать фото ${i + 1}`}
            >
              <img src={p.src} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // Полноэкранный просмотр выводим прямо в <body>: внутри анимированной страницы
  // position: fixed считается от контейнера, а не от экрана, и фото «уезжает» вниз.
  return full ? createPortal(<div className="lightbox fade-in">{body}</div>, document.body) : body;
}
