import { useState } from 'react';
import { join } from '../game';
import { updateRoom } from '../room';
import { useLanguage } from '../LanguageContext';
import { BackButton } from './Controls';

export default function JoinRoom({ setView, user, setCode }) {
  const { t } = useLanguage();
  const [inputCode, setInputCode] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const code = inputCode.trim().toUpperCase();

  const handleJoin = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    if (await updateRoom(code, d => join(d, user.name, user.uid, user.avatar))) return setCode(code);
    setIsProcessing(false);
  };

  return (
    <div className="screen-game px-6 pt-3 pb-8">
      <div className="flex items-center -mx-3">
        <BackButton onClick={() => setView('HOME')} />
        <h2 className="title-game flex-1 text-center pr-11">{t('joinRealm')}</h2>
      </div>

      <form onSubmit={handleJoin} className="flex flex-col flex-1">
        <label htmlFor="room-code" className="label-game block text-center mt-[20vh] mb-2">Room code</label>
        <input
          id="room-code"
          type="text"
          placeholder="XYZ1"
          maxLength={4}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck="false"
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
          className="input-game font-engraved !text-3xl !min-h-16 tracking-[0.3em] uppercase"
        />
        <p className="text-center text-sm text-[#a8997a] mt-2">Ask the host for the 4-character code.</p>

        <div className="flex-1 min-h-8" />
        <button type="submit" disabled={isProcessing || !code} className="btn-game btn-game-secondary">
          {isProcessing ? 'Joining…' : t('joinRealm')}
        </button>
      </form>
    </div>
  );
}
