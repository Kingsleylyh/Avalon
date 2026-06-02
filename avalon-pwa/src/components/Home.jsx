import { useState } from 'react';
import { useLanguage } from '../LanguageContext';

export default function Home({ setView, name, setName }) {
  const { language, setLanguage, t } = useLanguage();
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="flex flex-col items-center justify-center h-full px-6 bg-[url('/homepage-bg.jpg')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-black/40"></div>

      <div className="absolute top-6 right-6 z-20">
        <button 
          onClick={() => setShowSettings(true)} 
          className="text-stone-400 hover:text-amber-500 text-3xl transition-colors drop-shadow-md"
        >
          ⚙
        </button>
      </div>

      {showSettings && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1a1c1a] border-2 border-stone-600 rounded-xl p-6 w-full max-w-[300px] shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-amber-500 font-bold tracking-widest uppercase">{t('settingsTitle')}</h3>
              <button onClick={() => setShowSettings(false)} className="text-stone-400 hover:text-white font-bold text-xl">✕</button>
            </div>
            
            <div className="mb-4">
              <label className="text-stone-300 text-sm font-bold mb-3 block uppercase tracking-widest">{t('language')}</label>
              <div className="flex flex-col space-y-2">
                <button 
                  onClick={() => setLanguage('en')}
                  className={`py-3 rounded border-2 font-bold tracking-widest uppercase transition-all ${language === 'en' ? 'bg-amber-600 border-amber-400 text-white' : 'bg-stone-800 border-stone-600 text-stone-400 hover:bg-stone-700'}`}
                >
                  {t('english')}
                </button>
                <button 
                  onClick={() => setLanguage('zh')}
                  className={`py-3 rounded border-2 font-bold tracking-widest uppercase transition-all ${language === 'zh' ? 'bg-amber-600 border-amber-400 text-white' : 'bg-stone-800 border-stone-600 text-stone-400 hover:bg-stone-700'}`}
                >
                  {t('chinese')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative z-10 w-full max-w-sm bg-[#1a1c1a]/95 border-[6px] border-stone-500 rounded-sm shadow-2xl p-8 flex flex-col items-center border-t-stone-400 border-l-stone-400 border-b-stone-700 border-r-stone-700">
        
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-4 h-4 bg-stone-400 rotate-45 border border-stone-600"></div>
        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-4 h-4 bg-stone-600 rotate-45 border border-stone-800"></div>

        <div className="text-center mb-10">
          <h1 className="text-5xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700 drop-shadow-[0_2px_2px_rgba(0,0,0,1)] font-serif">
            {t('appTitle')}
          </h1>
          <p className="text-amber-600 font-bold tracking-[0.3em] uppercase mt-2 text-[10px]">
            {t('appSubtitle')}
          </p>
        </div>

        <div className="w-full space-y-4 mb-8">
          <input 
            type="text" 
            placeholder={t('enterName')} 
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-3 bg-black/50 border border-stone-600 text-center text-stone-200 placeholder-stone-500 focus:outline-none focus:border-amber-500 font-bold tracking-widest uppercase mb-4" 
          />

          <button 
            onClick={() => {
              if(!name.trim()) return alert("Enter thy name first!");
              setView('CREATE');
            }} 
            className="w-full py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] hover:shadow-[0_0_25px_rgba(245,158,11,0.8)] hover:brightness-110 transition-all active:scale-95"
          >
            {t('createRealm')}
          </button>

          <button 
            onClick={() => {
               if(!name.trim()) return alert("Enter thy name first!");
               setView('JOIN');
            }} 
            className="w-full py-4 bg-gradient-to-b from-slate-500 to-slate-800 text-stone-200 font-black uppercase tracking-widest border-2 border-slate-400 rounded shadow-[0_0_15px_rgba(100,116,139,0.3)] hover:shadow-[0_0_25px_rgba(100,116,139,0.6)] hover:brightness-110 transition-all active:scale-95"
          >
            {t('joinRealm')}
          </button>
        </div>

        <button onClick={() => window.open('/rules.pdf', '_blank')} className="text-stone-400 hover:text-amber-400 text-xs font-bold tracking-widest uppercase border-b border-transparent hover:border-amber-400 transition-colors pb-1">
          {t('readRules')}
        </button>
      </div>
    </div>
  );
}