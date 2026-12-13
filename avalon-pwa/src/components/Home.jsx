import { deleteUser, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { useLanguage } from '../LanguageContext';
import Login from './Login';
import { Settings } from './Controls';

export default function Home({ setView, user, setUser }) {
  const { t } = useLanguage();

  const deleteAccount = async () => {
    if (!confirm(t('deleteConfirm'))) return;
    try {
      await deleteUser(auth.currentUser);
    } catch (e) {
      console.error(e);
      // Firebase only deletes accounts that signed in recently
      if (e.code === 'auth/requires-recent-login') {
        alert(t('deleteRelogin'));
        signOut(auth);
      } else alert(t('deleteFailed'));
    }
  };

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
                {t('welcome', { name: user.name })}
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

      {user && (
        <button onClick={() => setView('PROFILE')} aria-label={t('profileButton')} className="icon-btn absolute top-3 left-3">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 3 4 6 2 11l3 1.5 1-2V21h12V10.5l1 2 3-1.5-2-5-5-3a3 3 0 0 1-6 0z" />
          </svg>
        </button>
      )}

      <div className="absolute top-3 right-3 flex">
        <button onClick={() => setView('ABOUT')} aria-label={t('aboutTitle')} className="icon-btn">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" />
          </svg>
        </button>
        <Settings>
          {user && (
            <>
              <button onClick={deleteAccount} className="btn-game btn-game-danger">{t('deleteAccount')}</button>
              <button onClick={() => signOut(auth)} className="btn-game btn-game-danger">{t('signOut')}</button>
            </>
          )}
        </Settings>
      </div>
    </div>
  );
}
