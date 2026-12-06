import { useEffect, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { Brand } from '../../components/Layout.jsx';
import { useSettings } from '../../hooks/index.js';
import { BACKEND, login } from '../../services/api.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

/** Облачный режим: вход по email и паролю (аккаунт из Supabase Auth + таблица admins). */
function PasswordLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pin-screen fade-in">
      <form className="pin-screen__card" onSubmit={submit}>
        <Brand />
        <div className="pin-screen__lock"><Icon name="lock" size={22} /></div>
        <h1>Вход для персонала</h1>
        <div className="field" style={{ width: '100%', textAlign: 'left' }}>
          <label className="label" htmlFor="login-email">Email</label>
          <input id="login-email" className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field" style={{ width: '100%', textAlign: 'left' }}>
          <label className="label" htmlFor="login-pass">Пароль</label>
          <input id="login-pass" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <p className="pin-error" role="alert">{error}</p>
        <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={busy}>
          {busy ? 'Входим…' : 'Войти'}
        </button>
        <a href="#/" className="link-btn">← На сайт</a>
      </form>
    </div>
  );
}

export default function AdminLogin() {
  return BACKEND === 'supabase' ? <PasswordLogin /> : <PinLogin />;
}

/** Демо-режим: крупная PIN-клавиатура — удобно вводить одной рукой на стоянке. */
function PinLogin() {
  const PIN_LENGTH = String(useSettings().pin || '0000').length;
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const press = (k) => {
    setError('');
    if (k === 'del') setPin((p) => p.slice(0, -1));
    else if (k) setPin((p) => (p.length < PIN_LENGTH ? p + k : p));
  };

  const submit = async (value = pin) => {
    try {
      await login(value);
    } catch (e) {
      setError(e.message);
      setShake(true);
      setTimeout(() => setShake(false), 400);
      setPin('');
    }
  };

  // Автовход, как только набрано нужное число цифр
  useEffect(() => {
    if (pin.length === PIN_LENGTH) submit(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, PIN_LENGTH]);

  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) press(e.key);
      if (e.key === 'Backspace') press('del');
      if (e.key === 'Enter') submit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="pin-screen fade-in">
      <div className="pin-screen__card">
        <Brand />
        <div className="pin-screen__lock"><Icon name="lock" size={22} /></div>
        <h1>Вход для персонала</h1>
        <p className="muted">Введите PIN-код</p>

        <div className={`pin-dots ${shake ? 'shake' : ''}`} aria-live="polite">
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <span key={i} className={i < pin.length ? 'is-filled' : ''} />
          ))}
        </div>
        <p className="pin-error" role="alert">{error}</p>

        <div className="pin-pad">
          {KEYS.map((k, i) =>
            k === '' ? (
              <span key={i} />
            ) : (
              <button type="button" key={i} className="pin-pad__key" onClick={() => press(k)} aria-label={k === 'del' ? 'Стереть' : k}>
                {k === 'del' ? <Icon name="arrowLeft" size={22} /> : k}
              </button>
            )
          )}
        </div>
        <a href="#/" className="link-btn">← На сайт</a>
      </div>
    </div>
  );
}
