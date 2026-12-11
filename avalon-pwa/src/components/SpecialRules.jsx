import { useEffect, useRef } from 'react';
import { useLanguage } from '../LanguageContext';

// How-to-play popup for the optional modes the host switched on
export default function SpecialRules({ settings, onClose }) {
  const { t } = useLanguage();
  const ref = useRef(null);

  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    ref.current.scrollTop = 0; // opening focuses the button at the bottom, which scrolls past the title
  }, []);

  const modes = [
    settings.ladyOfTheLake && ['ladyTitle', ['ladyRule1', 'ladyRule2', 'ladyRule3', 'ladyRule4']],
    settings.targeting && ['targetingTitle', ['targetingRule1', 'targetingRule2', 'targetingRule3']],
  ].filter(Boolean);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="special-title" className="panel-game m-auto w-[calc(100%-2rem)] max-w-96 max-h-[85dvh] overflow-y-auto backdrop:bg-black/75">
      <h2 id="special-title" className="font-engraved font-bold text-xl text-[#e9c062]">{t('specialTitle')}</h2>
      <p className="mt-1 mb-4 text-sm">{t('specialIntro')}</p>
      {modes.map(([title, rules]) => (
        <section key={title} className="mb-5">
          <h3 className="font-engraved font-bold text-lg text-[#f0dca8] mb-2">{t(title)}</h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed">
            {rules.map(rule => <li key={rule}>{t(rule)}</li>)}
          </ul>
        </section>
      ))}
      <button onClick={() => ref.current.close()} className="btn-game">{t('understood')}</button>
    </dialog>
  );
}
