import { useLanguage } from '../LanguageContext';
import { BackButton } from './Controls';

// Each logo sits on a plate that suits its colours: the dark one on cream, the white one on navy
const LOGOS = [
  { src: '/Debate_Logo.png', plate: 'bg-[#f0e4cd]' },
  { src: '/CLCS_Logo.png', plate: 'bg-[#14284a]' },
];

export default function About({ setView }) {
  const { t } = useLanguage();
  return (
    <div className="screen-game px-6 pt-3 pb-8">
      <div className="flex items-center -mx-3">
        <BackButton onClick={() => setView('HOME')} />
        <h2 className="title-game flex-1 text-center pr-11">{t('aboutTitle')}</h2>
      </div>

      <div className="flex justify-center gap-6 mt-8">
        {LOGOS.map(({ src, plate }) => (
          <img key={src} src={src} alt="" className={`w-20 h-20 p-1.5 rounded-xl object-contain border-2 border-[#a8741f] shadow-[0_0_12px_rgba(233,192,98,0.3)] ${plate}`} />
        ))}
      </div>

      <div className="panel-game mt-8 space-y-4 text-sm leading-relaxed">
        <p>{t('aboutP1')}</p>
        <p>{t('aboutP2')}</p>
      </div>
    </div>
  );
}
