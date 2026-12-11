import { useState } from 'react';
import { canStart, leave, start, toggleReady } from '../game';
import { updateRoom } from '../room';
import { useLanguage } from '../LanguageContext';
import RoleList from './RoleList';
import SpecialRules from './SpecialRules';

export default function Lobby({ roomCode, roomData, playerName, onLeave }) {
  const { t } = useLanguage();
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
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

  return (
    <div className="flex flex-col h-full bg-[#0a0f16] relative overflow-y-auto">
      {showRules && <SpecialRules settings={roomData.settings} onClose={() => setShowRules(false)} />}
      {showLeaveConfirm && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1a1c1a] border-2 border-stone-600 rounded-xl p-6 w-full max-w-[320px] shadow-2xl text-center">
            <h3 className="text-amber-500 font-black tracking-widest uppercase mb-4 text-xl">Leave Realm?</h3>
            <p className="text-stone-300 text-sm mb-8 font-bold">
              This frees your seat. You can come back with the room ID while there is still space.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowLeaveConfirm(false)}
                className="flex-1 py-3 bg-stone-700 hover:bg-stone-600 text-stone-200 font-black tracking-widest uppercase rounded transition-colors"
              >
                Stay
              </button>
              <button
                onClick={handleLeaveRealm}
                className="flex-1 py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black tracking-widest uppercase rounded shadow-[0_0_15px_rgba(220,38,38,0.4)] transition-colors"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-6 pt-8 flex justify-between items-start">
        <div className="flex flex-col">
          <button
            onClick={() => setShowLeaveConfirm(true)}
            className="text-amber-500 text-lg font-black hover:text-amber-400 transition-colors self-start mb-6"
          >
            Back
          </button>
          <p className="text-stone-400 text-sm tracking-widest uppercase font-bold">
            Room ID <span className="text-amber-500 font-mono font-black ml-1 text-lg">{roomCode}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 px-6 mt-4">
        {roomData.players.map(p => (
            <div
              key={p.name}
              className="aspect-square bg-[#111827] rounded-xl border border-stone-800 flex flex-col items-center justify-center p-2 relative shadow-[inset_0_4px_8px_rgba(0,0,0,0.4)]"
            >
              {p.isReady && <span className="absolute top-1 right-1 text-emerald-500 text-xs font-black">Ready</span>}
              <img src="/Avatar.png" alt="Avatar" className="w-12 h-12 rounded-full border-2 border-amber-600/50 mb-2 object-cover" />
              <span className="text-xs font-bold truncate w-full text-center text-amber-500">
                {p.name}
              </span>
            </div>
        ))}
        {[...Array(maxPlayers - currentPlayers)].map((_, i) => (
          <div key={`empty-${i}`} className="aspect-square bg-[#111827]/50 rounded-xl border border-stone-800/50 flex flex-col items-center justify-center opacity-50">
            <div className="w-12 h-12 rounded-full border-2 border-stone-600 border-dashed mb-2 flex items-center justify-center">
              <span className="text-stone-500 font-bold">+</span>
            </div>
            <span className="text-xs text-stone-500 font-bold uppercase tracking-widest text-center mt-1">Invite Friend</span>
          </div>
        ))}
      </div>

      <div className="px-6 my-6 text-center">
        <RoleList roles={roomData.settings.roles} />
        {hasSpecialRules && (
          <button onClick={() => setShowRules(true)} className="mt-2 min-h-11 px-3 text-sm font-bold text-amber-500 underline underline-offset-4 hover:text-amber-400">
            {t('specialTitle')}
          </button>
        )}
      </div>

      <div className="flex-1" />

      <div className="pb-10 px-8 flex justify-center w-full">
        {me?.isHost && canStart(roomData) ? (
          <button
            onClick={() => updateRoom(roomCode, start)}
            className="w-full py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] hover:shadow-[0_0_25px_rgba(245,158,11,0.8)] hover:brightness-110 transition-all active:scale-95"
          >
            BEGIN
          </button>
        ) : (
          <button
            onClick={() => updateRoom(roomCode, d => toggleReady(d, playerName))}
            className={`w-full py-4 font-black uppercase tracking-widest border-2 rounded transition-all active:scale-95
              ${me?.isReady
                ? 'bg-stone-700 border-stone-500 text-stone-300 hover:bg-stone-600'
                : 'bg-gradient-to-b from-amber-400 to-amber-700 border-amber-300 text-stone-900 shadow-[0_0_15px_rgba(245,158,11,0.5)] hover:shadow-[0_0_25px_rgba(245,158,11,0.8)] hover:brightness-110'}`}
          >
            {me?.isReady ? 'Cancel Ready' : 'Ready'}
          </button>
        )}
      </div>
    </div>
  );
}

