import { useState } from 'react';
import { enterWithPassword } from '../auth';
import { useLanguage } from '../LanguageContext';

const LABEL = 'block mb-1 text-center font-engraved font-semibold text-base text-[#f0dca8] drop-shadow-[0_1px_3px_rgba(0,0,0,1)]';

export default function Login({ setUser }) {
  const { t } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const enter = async (isNew) => {
    setBusy(true);
    setError(null);
    const result = await enterWithPassword(username.trim(), password, isNew);
    if (result.user) return setUser(result.user);
    setError(result.error);
    setBusy(false);
  };

  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); enter(false); }}>
      <div>
        <label htmlFor="username" className={LABEL}>{t('username')}</label>
        <input
          id="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          placeholder={t('usernameExample')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          aria-describedby="login-error"
          className="input-game"
        />
      </div>
      <div>
        <label htmlFor="password" className={LABEL}>{t('password')}</label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby="login-error"
            className="input-game !px-16"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0 inset-y-0 w-16 text-sm text-[#d8c69a] hover:text-[#fff0b8] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#e9c062]"
          >
            {showPassword ? t('hide') : t('show')}
          </button>
        </div>
        <p id="login-error" role="alert" className="text-center text-sm text-[#ffab9e]">{error && t(error)}</p>
      </div>
      <button type="submit" disabled={busy} className="btn-game">{t('signIn')}</button>
      <button type="button" disabled={busy} onClick={() => enter(true)} className="btn-game btn-game-secondary">{t('signUp')}</button>
    </form>
  );
}
