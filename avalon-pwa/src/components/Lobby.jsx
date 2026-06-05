import { useState } from 'react';
import { db } from '../firebase';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';

export default function Lobby({ roomCode, roomData, playerName, setView }) {
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  if (!roomData || !roomData.players) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#0a0f16]">
        <div className="w-12 h-12 border-4 border-stone-700 border-t-amber-500 rounded-full animate-spin mb-4" />
        <p className="text-amber-500 font-bold tracking-widest animate-pulse uppercase">Entering Realm...</p>
      </div>
    );
  }

  const me             = roomData.players.find(p => p.name === playerName);
  const isHost         = me?.isHost;
  const maxPlayers     = roomData.settings.playerCount;
  const currentPlayers = roomData.players.length;
  const allReady       = currentPlayers === maxPlayers && roomData.players.every(p => p.isReady);

  const toggleReady = async () => {
    const updated = roomData.players.map(p =>
      p.name === playerName ? { ...p, isReady: !p.isReady } : p
    );
    await updateDoc(doc(db, 'rooms', roomCode), { players: updated });
  };

  const handleLeaveRealm = async () => {
    setShowLeaveConfirm(false);
    if (isHost) {
      await deleteDoc(doc(db, 'rooms', roomCode));
    } else {
      const updated = roomData.players.filter(p => p.name !== playerName);
      await updateDoc(doc(db, 'rooms', roomCode), { players: updated });
      setView('HOME');
    }
  };

  const startGame = async () => {
    const numPlayers = roomData.players.length;

    // Use the preset deck stored at room creation time
    const presetRoles = roomData.settings?.roles;

    let deck;
    if (presetRoles && presetRoles.length === numPlayers) {
      deck = [...presetRoles].sort(() => Math.random() - 0.5);
    } else {
      // Fallback: original logic
      const EVIL_ROLES  = ['Assassin', 'Morgana', 'Mordred', 'Minion of Mordred', 'Oberon'];
      const good = ['Merlin', 'Percival', 'Loyal Servant of Arthur', 'Loyal Servant of Arthur', 'Loyal Servant of Arthur', 'Loyal Servant of Arthur'];
      const evil = ['Assassin', 'Morgana', 'Mordred', 'Minion of Mordred'];
      const ratios = { 5:[3,2], 6:[4,2], 7:[4,3], 8:[5,3], 9:[6,3], 10:[6,4] };
      const [gCount, eCount] = ratios[numPlayers];
      deck = [...good.slice(0, gCount), ...evil.slice(0, eCount)].sort(() => Math.random() - 0.5);
    }

    // Normalise role names between old/new naming conventions
    const EVIL_ROLES = ['Assassin', 'Morgana', 'Mordred', 'Minion', 'Minion of Mordred', 'Oberon'];

    const configuredPlayers = roomData.players.map((p, i) => ({
      ...p,
      role:            deck[i],
      side:            EVIL_ROLES.includes(deck[i]) ? 'Evil' : 'Good',
      hasAcknowledged: false,
    }));

    await updateDoc(doc(db, 'rooms', roomCode), {
      status:      'REVEAL',
      players:     configuredPlayers,
      leaderIndex: Math.floor(Math.random() * numPlayers),
    });
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0f16] relative">

      {/* Leave confirm modal */}
      {showLeaveConfirm && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1a1c1a] border-2 border-stone-600 rounded-xl p-6 w-full max-w-[300px] shadow-2xl text-center">
            <h3 className="text-amber-500 font-black tracking-widest uppercase mb-4 text-xl">Abandon Realm?</h3>
            <p className="text-stone-300 text-sm mb-8 font-bold">
              {isHost
                ? 'As the Host, leaving will destroy this realm for everyone.'
                : 'Are you sure you want to return to the menu?'}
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

      {/* Top bar */}
      <div className="p-6 pt-8 flex justify-between items-start">
        <div className="flex flex-col">
          <button
            onClick={() => setShowLeaveConfirm(true)}
            className="text-amber-500 text-3xl font-black hover:text-amber-400 transition-colors inline-block rotate-180 self-start mb-6"
          >
            ⮑
          </button>
          <p className="text-stone-400 text-sm tracking-widest uppercase font-bold">
            Room ID <span className="text-amber-500 font-mono font-black ml-1 text-lg">{roomCode}</span>
          </p>
        </div>
      </div>

      {/* Player grid */}
      <div className="grid grid-cols-3 gap-3 px-6 mt-4">
        {roomData.players.map((p, i) => (
          <div key={i} className="aspect-square bg-[#111827] rounded-xl border border-stone-800 flex flex-col items-center justify-center p-2 relative shadow-[inset_0_4px_8px_rgba(0,0,0,0.4)]">
            {p.isReady && <span className="absolute top-1 right-1 text-emerald-500 text-xs font-black">✓ Ready</span>}
            <img src="/Avatar.png" alt="Avatar" className="w-12 h-12 rounded-full border-2 border-amber-600/50 mb-2 object-cover" />
            <span className="text-xs font-bold text-amber-500 truncate w-full text-center">{p.name}</span>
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

      <div className="flex-1" />

      {/* Action button */}
      <div className="pb-10 px-8 flex justify-center w-full">
        {isHost && allReady ? (
          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] hover:shadow-[0_0_25px_rgba(245,158,11,0.8)] hover:brightness-110 transition-all active:scale-95"
          >
            BEGIN
          </button>
        ) : (
          <button
            onClick={toggleReady}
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