import { useMemo, useState } from 'react';
import { useSettings } from '../hooks/index.js';
import { carTitle, formatKGS, formatNumber, formatUSD } from '../utils/format.js';
import { GREETING, waLink } from '../utils/links.js';
import Icon from './Icon.jsx';

const TERMS = [12, 24, 36, 48, 60];

/** Аннуитетный платёж. rate — годовая ставка в %. */
export function annuity(principal, rateYear, months) {
  if (principal <= 0 || months <= 0) return 0;
  const r = rateYear / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - (1 + r) ** -months);
}

export default function LoanCalculator({ car }) {
  const settings = useSettings();
  const [downPct, setDownPct] = useState(30);
  const [term, setTerm] = useState(36);
  const [rate, setRate] = useState(24);

  const calc = useMemo(() => {
    const down = Math.round((car.price * downPct) / 100);
    const loan = car.price - down;
    const monthly = annuity(loan, Number(rate) || 0, term);
    const total = monthly * term;
    const overpay = Math.max(0, total - loan);
    const principalShare = total > 0 ? Math.round((loan / total) * 100) : 100;
    return { down, loan, monthly, overpay, principalShare };
  }, [car.price, downPct, term, rate]);

  const text =
    `${GREETING} Пишу с сайта Damke Auto. Интересует ${carTitle(car)} ${car.year} за ${formatUSD(car.price)} ` +
    `в рассрочку/кредит: взнос ${formatUSD(calc.down)} (${downPct}%), срок ${term} мес. Какие условия возможны?`;

  return (
    <section className="calc card">
      <div className="section-title">
        <Icon name="calc" size={20} />
        <h2>Калькулятор автокредита</h2>
      </div>

      <div className="calc__row">
        <label htmlFor="down">
          Первоначальный взнос <b>{downPct}%</b>
        </label>
        <input
          id="down"
          type="range"
          min="10"
          max="90"
          step="5"
          value={downPct}
          onChange={(e) => setDownPct(Number(e.target.value))}
          style={{ '--fill': `${((downPct - 10) / 80) * 100}%` }}
        />
        <div className="calc__hint">
          {formatUSD(calc.down)} · ≈ {formatKGS(calc.down, settings.usdRate)}
        </div>
      </div>

      <div className="calc__row">
        <span className="label">Срок, месяцев</span>
        <div className="chips">
          {TERMS.map((t) => (
            <button type="button" key={t} className={`chip ${term === t ? 'is-active' : ''}`} onClick={() => setTerm(t)}>
              {t} мес.
            </button>
          ))}
        </div>
      </div>

      <div className="calc__row calc__row--inline">
        <label htmlFor="rate">Ставка банка, % годовых</label>
        <input
          id="rate"
          className="input input--sm"
          type="number"
          inputMode="decimal"
          min="0"
          max="60"
          step="0.5"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
      </div>

      <div className="calc__result">
        <div>
          <span>Ежемесячный платёж</span>
          <strong>{formatUSD(calc.monthly)}</strong>
          <small>≈ {formatKGS(calc.monthly, settings.usdRate)}</small>
        </div>
        <div>
          <span>Сумма кредита</span>
          <b>{formatUSD(calc.loan)}</b>
          <small>Переплата ≈ ${formatNumber(calc.overpay)}</small>
        </div>
      </div>

      <div className="calc__bar" aria-hidden="true" title="Соотношение тела кредита и переплаты">
        <span className="calc__bar-principal" style={{ width: `${calc.principalShare}%` }} />
        <span className="calc__bar-interest" style={{ width: `${100 - calc.principalShare}%` }} />
      </div>

      <p className="calc__note">
        Расчёт ориентировочный. Точные условия зависят от банка и вашего дохода — подскажем, где одобрят.
      </p>

      <a className="btn btn--soft btn--block" href={waLink(settings.whatsapp, text)} target="_blank" rel="noopener noreferrer">
        <Icon name="whatsapp" size={18} /> Обсудить рассрочку в WhatsApp
      </a>
    </section>
  );
}
