import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { navigate, useSettings, useToast } from '../../hooks/index.js';
import { BACKEND, authEmail, resetDemoData, saveSettings, storageUsageKb } from '../../services/api.js';
import { formatPhone, normalizePhone } from '../../utils/format.js';

const FIELDS = [
  { key: 'whatsapp', label: 'WhatsApp салона', type: 'tel', hint: 'На этот номер приходят все сообщения с сайта' },
  { key: 'usdRate', label: 'Курс доллара, сом', type: 'number', hint: 'Для пересчёта цен в сомы' },
  { key: 'instagram', label: 'Instagram (без @)' },
  { key: 'tiktok', label: 'TikTok (без @)' },
  { key: 'telegram', label: 'Telegram (без @, необязательно)' },
  { key: 'address', label: 'Адрес площадки' },
  { key: 'workHours', label: 'Часы работы' },
  { key: 'reviewPrice', label: 'Цена тарифа «Видеообзор»' },
  { key: 'commissionPrice', label: 'Цена тарифа «Комиссия»' },
  { key: 'pin', label: 'PIN-код для входа', type: 'password', hint: '4–8 цифр', localOnly: true },
].filter((f) => !(f.localOnly && BACKEND === 'supabase'));

export default function Settings() {
  const settings = useSettings();
  const toast = useToast();
  const [form, setForm] = useState(settings);
  const [error, setError] = useState('');

  useEffect(() => setForm({ ...settings, whatsapp: formatPhone(settings.whatsapp) }), [settings]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await saveSettings({ ...form, whatsapp: normalizePhone(form.whatsapp) });
      toast('Настройки сохранены');
    } catch (err) {
      setError(err.message);
    }
  };

  const reset = async () => {
    if (!window.confirm('Сбросить все авто и заявки к демо-данным? Ваши добавленные машины будут удалены.')) return;
    await resetDemoData();
    toast('Демо-данные восстановлены');
    navigate('/admin');
  };

  return (
    <form className="settings" onSubmit={submit}>
      {error && <p className="form-error">{error}</p>}
      <section className="card form-section">
        <h2>Салон</h2>
        {FIELDS.map((f) => (
          <div className="field" key={f.key}>
            <label className="label" htmlFor={`s-${f.key}`}>{f.label}</label>
            <input
              id={`s-${f.key}`}
              className="input"
              type={f.type || 'text'}
              inputMode={f.type === 'number' ? 'decimal' : f.key === 'pin' ? 'numeric' : undefined}
              value={form[f.key] ?? ''}
              onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
            />
            {f.hint && <span className="hint">{f.hint}</span>}
          </div>
        ))}
        <button type="submit" className="btn btn--primary btn--lg btn--block">Сохранить</button>
      </section>

      {BACKEND === 'supabase' ? (
        <section className="card form-section">
          <h2>База данных</h2>
          <p className="muted">
            Данные хранятся в облаке Supabase и видны со всех устройств. Вы вошли как <b>{authEmail()}</b>.
            Пароль меняется в панели Supabase → Authentication → Users.
          </p>
        </section>
      ) : (
      <section className="card form-section">
        <h2>Данные демо-режима</h2>
        <p className="muted">
          Сейчас данные хранятся в памяти этого браузера (≈ {storageUsageKb()} КБ из ~5 000 КБ). Для работы с нескольких
          телефонов подключите облачную базу — сервисный слой <code>src/services/api.js</code> к этому готов.
        </p>
        <button type="button" className="btn btn--ghost btn--block btn--danger-text" onClick={reset}>
          <Icon name="trash" size={18} /> Сбросить к демо-данным
        </button>
      </section>
      )}
    </form>
  );
}
