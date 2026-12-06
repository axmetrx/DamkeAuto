import Icon from '../components/Icon.jsx';
import { useSettings, useToast } from '../hooks/index.js';
import { formatPhone } from '../utils/format.js';
import { copyText, GREETING, instagramUrl, telLink, telegramUrl, tiktokUrl, waLink } from '../utils/links.js';

const generalText = `${GREETING} Пишу с сайта Damke Auto.`;

export default function Contacts() {
  const s = useSettings();
  const toast = useToast();

  const copyPhone = async () => {
    const ok = await copyText(formatPhone(s.whatsapp));
    toast(ok ? 'Номер скопирован' : 'Не удалось скопировать', ok ? 'default' : 'error');
  };

  const socials = [
    s.instagram && { cls: 'social-link--ig', icon: 'instagram', label: 'Instagram', handle: `@${s.instagram}`, href: instagramUrl(s.instagram), note: 'Reels с видеообзорами' },
    s.tiktok && { cls: 'social-link--tt', icon: 'tiktok', label: 'TikTok', handle: `@${s.tiktok}`, href: tiktokUrl(s.tiktok), note: 'Короткие обзоры авто' },
    s.telegram && { cls: 'social-link--tg', icon: 'send', label: 'Telegram', handle: `@${s.telegram}`, href: telegramUrl(s.telegram), note: 'Новые машины первыми' },
  ].filter(Boolean);

  return (
    <div className="page">
      <section className="hero hero--compact">
        <div className="container">
          <p className="hero__eyebrow">Damke Auto · Бишкек</p>
          <h1 className="hero__title">
            Контакты
            <span> — быстрее всего отвечаем в WhatsApp</span>
          </h1>
          <p className="hero__lead">
            Приезжайте на осмотр машин, пишите по вопросам подбора или договаривайтесь о съёмке обзора.
          </p>
        </div>
      </section>

      <div className="container contacts">
        <article className="card contacts__main">
          <span className="contacts__status">Прямая связь с площадкой</span>
          <a className="btn btn--wa btn--lg btn--block" href={waLink(s.whatsapp, generalText)} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={20} /> Написать в WhatsApp
          </a>
          <div className="contacts__actions">
            <a className="btn btn--ghost btn--block" href={telLink(s.whatsapp)}>
              <Icon name="phone" size={18} /> Позвонить
            </a>
            <button type="button" className="btn btn--ghost btn--block" onClick={copyPhone}>
              <Icon name="copy" size={18} /> {formatPhone(s.whatsapp)}
            </button>
          </div>
          <ul className="contacts__info">
            <li><Icon name="pin" size={18} /> <span><b>Где мы</b>{s.address}</span></li>
            <li><Icon name="clock" size={18} /> <span><b>График работы</b>{s.workHours}</span></li>
          </ul>
        </article>

        {socials.length > 0 && (
          <section aria-label="Соцсети">
            <h2 className="contacts__title">Видеообзоры и соцсети</h2>
            <div className="contacts__socials">
              {socials.map((x) => (
                <a key={x.label} className={`card social-link ${x.cls}`} href={x.href} target="_blank" rel="noopener noreferrer">
                  <span className="social-link__icon"><Icon name={x.icon} size={22} /></span>
                  <span className="social-link__text">
                    <b>{x.label}</b>
                    <span>{x.handle} · {x.note}</span>
                  </span>
                  <Icon name="external" size={16} />
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="sell-teaser card">
          <div>
            <h2>Хотите продать свою машину?</h2>
            <p className="muted">Условия, тарифы и заявка за 30 секунд — без лишней переписки в директе.</p>
          </div>
          <a href="#/sell" className="btn btn--light btn--lg">
            Сдать авто <Icon name="arrowRight" size={18} />
          </a>
        </section>
      </div>
    </div>
  );
}
