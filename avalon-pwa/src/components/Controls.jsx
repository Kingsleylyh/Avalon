import { useRef, useState } from 'react';
import { useLanguage } from '../LanguageContext';
import { bgm, setVolume } from '../music';

const icon = (d) => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

export const SettingsIcon = () => icon(<><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="3" /><circle cx="8" cy="17" r="3" /></>);
export const CloseIcon = () => icon(<path d="M6 6l12 12M18 6L6 18" />);

export function BackButton({ onClick }) {
  const { t } = useLanguage();
  return (
    <button onClick={onClick} aria-label={t('back')} className="icon-btn !text-3xl font-black rotate-180">
      <span aria-hidden="true">⮑</span>
    </button>
  );
}

export function MusicVolume() {
  const { t } = useLanguage();
  const [volume, setShown] = useState(bgm.volume);
  return (
    <label className="block mb-5">
      <span className="flex justify-between mb-2">
        <span>{t('music')}</span>
        <span>{Math.round(volume * 100)}%</span>
      </span>
      <input
        type="range" min="0" max="1" step="0.05" value={volume}
        onChange={(e) => { setVolume(Number(e.target.value)); setShown(Number(e.target.value)); }}
        className="w-full h-11 accent-[#e9c062] cursor-pointer"
      />
    </label>
  );
}

// Gear button and settings dialog. Buttons in `children` sit in a form that closes the dialog.
export function Settings({ children }) {
  const { language, setLanguage, t } = useLanguage();
  const ref = useRef(null);
  return (
    <>
      <button onClick={() => ref.current.showModal()} aria-label={t('settingsTitle')} className="icon-btn"><SettingsIcon /></button>
      <dialog ref={ref} aria-labelledby="settings-title" className="panel-game m-auto w-[calc(100%-3rem)] max-w-80 backdrop:bg-black/75">
        <div className="flex items-center justify-between mb-4">
          <h2 id="settings-title" className="title-game">{t('settingsTitle')}</h2>
          <button onClick={() => ref.current.close()} aria-label={t('close')} className="icon-btn"><CloseIcon /></button>
        </div>
        <MusicVolume />
        <p className="mb-2">{t('language')}</p>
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
        </div>
        {children && <form method="dialog" className="mt-8 space-y-3">{children}</form>}
      </dialog>
    </>
  );
}
