import { useState } from 'react';
import { canStart, leave, start, toggleReady } from '../game';
import { updateRoom } from '../room';
import { useLanguage } from '../LanguageContext';
import { BackButton, Settings } from './Controls';
import SpecialRules from './SpecialRules';
import Chat from './Chat';

export default function Lobby({ roomCode, roomData, playerName, onLeave }) {
  const { t } = useLanguage();
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const hasSpecialRules = !!(roomData.settings.ladyOfTheLake || roomData.settings.targeting);
  const [showRules, setShowRules] = useState(hasSpecialRules);

  const me = roomData.players.find(p => p.name === playerName);
  const maxPlayers = roomData.settings.playerCount;
  const currentPlayers = roomData.players.length;

  // Leave the screen first, so closing the realm doesn't also alert the person who closed it
  const handleLeaveRealm = () => {
    onLeave();
    updateRoom(roomCode, d => leave(d, playerName));
  };

  const copyCode = () => navigator.clipboard.writeText(roomCode).then(() => setCopied(true), () => {});

  return (
    <div className="screen-game">
      {showRules && <SpecialRules settings={roomData.settings} onClose={() => setShowRules(false)} />}
      {showLeaveConfirm && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6">
          <div role="dialog" aria-modal="true" aria-labelledby="leave-title" className="panel-game w-full max-w-80 text-center">
            <h3 id="leave-title" className="title-game mb-3">Leave Realm?</h3>
            <p className="text-sm mb-6">This frees your seat. You can come back with the room code while there is still space.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowLeaveConfirm(false)} className="btn-game btn-game-secondary">Stay</button>
              <button onClick={handleLeaveRealm} className="btn-game btn-game-danger">Leave</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between px-3 pt-3">
        <BackButton onClick={() => setShowLeaveConfirm(true)} />
        <h2 className="title-game">Waiting Room</h2>
        <Settings />
      </div>

      <div className="text-center mt-4 px-6">
        <p className="label-game">Room code</p>
        <button onClick={copyCode} className="min-h-11 px-4 font-engraved font-bold text-4xl tracking-[0.3em] text-[#e9c062] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#e9c062]">
          {roomCode}
        </button>
        <p className="text-sm text-[#a8997a]" aria-live="polite">{copied ? 'Copied!' : 'Tap the code to copy it, then share it with your friends.'}</p>
      </div>

      <p className="label-game text-center mt-6 mb-2">Knights {currentPlayers}/{maxPlayers}</p>
      <div className="grid grid-cols-3 gap-3 px-6">
        {roomData.players.map(p => (
          <div key={p.name} className={`card-game aspect-square flex flex-col items-center justify-center p-2 relative ${p.isReady ? '!border-[#e9c062]' : ''}`}>
            {p.isHost && <span className="absolute top-1 left-1.5 text-[11px] font-bold text-[#e9c062]">Host</span>}
            {p.isReady && <span className="absolute top-1 right-1.5 text-[11px] font-bold text-emerald-400">Ready</span>}
            <img src={p.avatar || '/avatars/Avatar.png'} alt="" className="w-12 h-12 rounded-full border-2 border-[#a8741f] mb-2 object-cover" />
            <span className="text-sm font-semibold truncate w-full text-center text-[#f0dca8]">{p.name}</span>
          </div>
        ))}
        {[...Array(maxPlayers - currentPlayers)].map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square border border-dashed border-[#5a3b12] flex flex-col items-center justify-center text-[#8a7a5a]">
            <span className="w-12 h-12 rounded-full border-2 border-dashed border-[#5a3b12] mb-2 flex items-center justify-center text-xl">+</span>
            <span className="text-xs font-semibold">Open seat</span>
          </div>
        ))}
      </div>

      {hasSpecialRules && (
        <button onClick={() => setShowRules(true)} className="self-center mt-4 min-h-11 px-3 text-sm font-semibold text-[#e9c062] underline underline-offset-4 hover:text-[#fff0b8]">
          {t('specialTitle')}
        </button>
      )}

      <div className="flex-1 min-h-6" />

      <div className="relative px-6 pb-8">
        <Chat roomCode={roomCode} roomData={roomData} playerName={playerName} />
        {me?.isHost && canStart(roomData) ? (
          <button onClick={() => updateRoom(roomCode, start)} className="btn-game">Begin the Quest</button>
        ) : (
          <button
            onClick={() => updateRoom(roomCode, d => toggleReady(d, playerName))}
            className={`btn-game ${me?.isReady ? 'btn-game-secondary' : ''}`}
          >
            {me?.isReady ? 'Cancel Ready' : 'Ready'}
          </button>
        )}
      </div>
    </div>
  );
}
