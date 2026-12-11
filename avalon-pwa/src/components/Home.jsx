import { useRef } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { useLanguage } from '../LanguageContext';
import Login from './Login';

const ICON_BUTTON = 'w-11 h-11 flex items-center justify-center text-[#e9c062] hover:text-[#fff0b8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#e9c062]';

export default function Home({ setView, user, setUser }) {
  const { language, setLanguage, t } = useLanguage();
  const settingsRef = useRef(null);

  return (
    <div className="relative h-full bg-[#0b0806]">
      {/* Round-table hall, fading into the dark floor the controls sit on */}
      <div className="absolute inset-x-0 top-0 h-[78%] bg-[url('/homepage-bg.jpg')] bg-cover bg-top" />
      <div className="absolute inset-x-0 top-0 h-[78%] bg-[linear-gradient(rgba(11,8,6,0.75),rgba(11,8,6,0.1)_35%,rgba(11,8,6,0)_60%,#0b0806)]" />

      <div className="relative h-full overflow-y-auto flex flex-col px-6 pt-16 pb-4">
        <header className="text-center">
          <h1 className="font-engraved font-bold leading-tight text-[min(4rem,16vw)] text-transparent bg-clip-text bg-gradient-to-b from-[#fff0b8] via-[#e2b455] to-[#9c6718] drop-shadow-[0_3px_3px_rgba(0,0,0,0.9)]">
            {t('appTitle')}
          </h1>
          <p className="font-engraved font-semibold text-base tracking-wider text-[#f0dca8] drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
            {t('appSubtitle')}
          </p>
        </header>

        <div className="flex-1 min-h-24" />

        <div className="space-y-3">
          {user ? (
            <>
              <p className="text-center font-engraved font-semibold text-lg text-[#f0dca8] drop-shadow-[0_1px_3px_rgba(0,0,0,1)]">
                {t('welcome').replace('{name}', () => user.name)}
              </p>
              <button onClick={() => setView('CREATE')} className="btn-game">{t('createRealm')}</button>
              <button onClick={() => setView('JOIN')} className="btn-game btn-game-secondary">{t('joinRealm')}</button>
            </>
          ) : (
            <Login setUser={setUser} />
          )}

          <a
            href="/rules.pdf"
            target="_blank"
            rel="noreferrer"
            className="min-h-11 flex items-center justify-center text-base text-[#d8c69a] underline underline-offset-4 decoration-[#8a6a35] hover:text-[#fff0b8] transition-colors focus-visible:outline-2 focus-visible:outline-[#e9c062]"
          >
            {t('readRules')}
          </a>
        </div>
      </div>

      <button onClick={() => settingsRef.current.showModal()} aria-label={t('settingsTitle')} className={`absolute top-3 right-3 ${ICON_BUTTON}`}>
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
          <circle cx="16" cy="7" r="3" />
          <circle cx="8" cy="17" r="3" />
        </svg>
      </button>

      <dialog ref={settingsRef} aria-labelledby="settings-title" className="panel-game m-auto w-[calc(100%-3rem)] max-w-80 backdrop:bg-black/75">
        <div className="flex items-center justify-between mb-4">
          <h2 id="settings-title" className="font-engraved font-bold text-xl text-[#e9c062]">{t('settingsTitle')}</h2>
          <button onClick={() => settingsRef.current.close()} aria-label={t('close')} className={ICON_BUTTON}>
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <p className="mb-2 text-base">{t('language')}</p>
        <div className="space-y-3">
          {[['en', 'english'], ['zh', 'chinese']].map(([code, label]) => (
            <button
              key={code}
              onClick={() => setLanguage(code)}
              aria-pressed={language === code}
              className={`btn-game ${language === code ? '' : 'btn-game-secondary'}`}
            >
              {t(label)}
            </button>
          ))}
          {user && (
            <button onClick={() => { settingsRef.current.close(); signOut(auth); }} className="btn-game btn-game-danger !mt-8">{t('signOut')}</button>
          )}
        </div>
      </dialog>
    </div>
  );
}
