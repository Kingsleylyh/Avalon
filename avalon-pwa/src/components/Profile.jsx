import { useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { toPlayer, validName } from '../auth';
import { useLanguage } from '../LanguageContext';

const AVATARS = ['/avatars/Avatar.png', ...Array.from({ length: 14 }, (_, i) => `/avatars/${i + 1}.png`)];

export default function Profile({ setView, user, setUser }) {
  const { t } = useLanguage();
  const [name, setName] = useState(user.name);
  const [avatar, setAvatar] = useState(user.avatar);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    const newName = name.trim();
    if (!validName(newName)) return setError('nameInvalid');
    setSaving(true);
    try {
      await updateProfile(auth.currentUser, { displayName: newName, photoURL: new URL(avatar, location.origin).href });
      setUser(toPlayer(auth.currentUser));
      setView('HOME');
    } catch (e) {
      console.error(e);
      setError('saveFailed');
      setSaving(false);
    }
  };

  return (
    <div className="screen-game px-6 pt-6 pb-8">
      <h2 className="title-game text-center">{t('yourCrest')}</h2>

      <div className="flex items-center gap-4 mt-6">
        <img src={avatar} alt="" className="w-24 h-24 flex-shrink-0 rounded-full border-2 border-[#e9c062] object-cover shadow-[0_0_16px_rgba(233,192,98,0.45)]" />
        <div className="min-w-0 flex-1">
          <p className="label-game mb-1">{t('name')}</p>
          {editing ? (
            <input
              autoFocus
              aria-label={t('name')}
              maxLength={12}
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => e.key === 'Enter' && setEditing(false)}
              className="input-game !text-left !text-xl w-full"
            />
          ) : (
            <button onClick={() => setEditing(true)} aria-label={t('nameEditHint', { name })} className="font-engraved font-bold text-2xl text-[#f0dca8] truncate max-w-full border-b border-dashed border-[#8a6a35] hover:text-[#fff0b8] cursor-pointer">
              {name} <span aria-hidden="true" className="text-base text-[#a8997a]">✎</span>
            </button>
          )}
          <p className="text-xs text-[#a8997a] mt-1">{t('signInNote')}</p>
        </div>
      </div>

      <div role="radiogroup" aria-label={t('avatar')} className="grid grid-cols-5 gap-2 mt-8">
        {AVATARS.map((src, i) => (
          <button
            key={src}
            role="radio"
            aria-checked={avatar === src}
            aria-label={t('avatarN', { n: i + 1 })}
            onClick={() => setAvatar(src)}
            className={`aspect-square rounded-full cursor-pointer transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e9c062] ${avatar === src ? 'ring-2 ring-[#e9c062] shadow-[0_0_14px_4px_rgba(233,192,98,0.75)]' : ''}`}
          >
            <img src={src} alt="" className="w-full h-full rounded-full object-cover" />
          </button>
        ))}
      </div>

      <p role="alert" className="min-h-6 mt-4 text-center text-sm text-red-400">{error && t(error)}</p>

      <div className="mt-auto space-y-3">
        <button onClick={save} disabled={saving} className="btn-game">{saving ? t('saving') : t('save')}</button>
        <button onClick={() => setView('HOME')} className="btn-game btn-game-secondary">{t('cancel')}</button>
      </div>
    </div>
  );
}
