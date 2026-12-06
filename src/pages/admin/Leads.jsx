import { useMemo, useState } from 'react';
import Gallery from '../../components/Gallery.jsx';
import Icon from '../../components/Icon.jsx';
import { EmptyState, Loader } from '../../components/ui.jsx';
import { navigate, useApi, useToast } from '../../hooks/index.js';
import { LEAD_STATUSES, TARIFFS, deleteLead, listLeads, updateLead } from '../../services/api.js';
import { formatDateTime, formatKm, formatPhone, formatUSD } from '../../utils/format.js';
import { telLink, waLink } from '../../utils/links.js';

const FILTERS = [
  { value: 'open', label: 'Активные' },
  { value: 'new', label: 'Новые' },
  { value: 'in_work', label: 'В работе' },
  { value: 'done', label: 'Архив' },
];

export default function Leads() {
  const toast = useToast();
  const { data: leads, loading } = useApi(listLeads);
  const [filter, setFilter] = useState('open');

  const list = useMemo(() => {
    if (!leads) return [];
    return leads.filter((l) => {
      if (filter === 'open') return l.status === 'new' || l.status === 'in_work';
      if (filter === 'done') return l.status === 'converted' || l.status === 'closed';
      return l.status === filter;
    });
  }, [leads, filter]);

  const setStatus = async (lead, status) => {
    await updateLead(lead.id, { status });
    toast(`Заявка: ${LEAD_STATUSES[status]}`);
  };

  const remove = async (lead) => {
    if (!window.confirm(`Удалить заявку от ${lead.name}?`)) return;
    await deleteLead(lead.id);
    toast('Заявка удалена');
  };

  const contact = (lead) => {
    if (lead.status === 'new') updateLead(lead.id, { status: 'in_work' });
  };

  if (loading) return <Loader />;

  return (
    <>
      <div className="chips chips--scroll">
        {FILTERS.map((f) => (
          <button type="button" key={f.value} className={`chip ${filter === f.value ? 'is-active' : ''}`} onClick={() => setFilter(f.value)}>
            {f.label}
            {f.value === 'new' && leads?.some((l) => l.status === 'new') && (
              <span className="count">{leads.filter((l) => l.status === 'new').length}</span>
            )}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState icon="inbox" title="Заявок нет" text="Заявки с формы «Сдать авто» появятся здесь." />
      ) : (
        <div className="lead-list">
          {list.map((lead, i) => {
            const text =
              `Здравствуйте, ${lead.name}! Это Damke Avto. Получили вашу заявку на ${TARIFFS[lead.tariff]?.short.toLowerCase()}: ` +
              `${lead.carName}${lead.year ? `, ${lead.year} г.` : ''}. Удобно обсудить детали?${lead.photos?.length ? '' : ' Пришлите, пожалуйста, 3–5 фото машины.'}`;
            return (
              <article key={lead.id} className={`lead card lead--${lead.status}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <div className="lead__head">
                  <span className={`tag ${lead.tariff === 'commission' ? 'tag--blue' : ''}`}>
                    <Icon name={lead.tariff === 'commission' ? 'key' : 'video'} size={13} />
                    {TARIFFS[lead.tariff]?.short}
                  </span>
                  <span className={`lead__status lead__status--${lead.status}`}>{LEAD_STATUSES[lead.status]}</span>
                  <time className="muted">{formatDateTime(lead.createdAt)}</time>
                </div>

                <h3>{lead.carName}{lead.year ? <span> · {lead.year}</span> : null}</h3>
                <p className="lead__meta">
                  {lead.price ? <>Хочет на руки <b>{formatUSD(lead.price)}</b></> : 'Цена не указана'}
                  {lead.mileage ? ` · ${formatKm(lead.mileage)}` : ''}
                </p>
                {lead.comment && <p className="lead__comment">«{lead.comment}»</p>}

                {lead.photos?.length > 0 && (
                  <div className="lead__photos">
                    <Gallery photos={lead.photos} alt={lead.carName} />
                    <span className="lead__photos-count"><Icon name="image" size={13} /> {lead.photos.length} фото от владельца</span>
                  </div>
                )}

                <div className="owner">
                  <div className="owner__who">
                    <b>{lead.name}</b>
                    <span className="muted">{formatPhone(lead.phone)}</span>
                  </div>
                  <div className="owner__actions">
                    <a href={telLink(lead.phone)} className="icon-btn icon-btn--filled" aria-label="Позвонить" onClick={() => contact(lead)}>
                      <Icon name="phone" size={18} />
                    </a>
                  </div>
                </div>

                <div className="lead__actions">
                  <a className="btn btn--wa btn--grow" href={waLink(lead.phone, text)} target="_blank" rel="noopener noreferrer" onClick={() => contact(lead)}>
                    <Icon name="whatsapp" size={18} /> Связаться в WhatsApp
                  </a>
                  {lead.status === 'converted' && lead.carId ? (
                    <a className="btn btn--ghost btn--grow" href={`#/admin/edit/${lead.carId}`}>
                      <Icon name="car" size={18} /> Открыть авто
                    </a>
                  ) : (
                    <button type="button" className="btn btn--primary btn--grow" onClick={() => navigate(`/admin/add?lead=${lead.id}`)}>
                      <Icon name="arrowUp" size={18} /> Перенести в каталог
                    </button>
                  )}
                </div>

                <div className="lead__minor">
                  {lead.status !== 'in_work' && lead.status !== 'converted' && (
                    <button type="button" className="link-btn" onClick={() => setStatus(lead, 'in_work')}>В работу</button>
                  )}
                  {lead.status !== 'closed' && lead.status !== 'converted' && (
                    <button type="button" className="link-btn" onClick={() => setStatus(lead, 'closed')}>Закрыть</button>
                  )}
                  {(lead.status === 'closed') && (
                    <button type="button" className="link-btn" onClick={() => setStatus(lead, 'new')}>Вернуть</button>
                  )}
                  <button type="button" className="link-btn link-btn--danger" onClick={() => remove(lead)}>Удалить</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
