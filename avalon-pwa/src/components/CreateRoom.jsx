import { useState } from 'react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

// ─── Character image map ────────────────────────────────────────────────────
const IMG = {
  Merlin:   '/Merlin.png',
  Percival: '/Percival.png',
  Servant:  '/Servant.png',
  Assassin: '/Assassin.png',
  Morgana:  '/Morgana.png',
  Mordred:  '/Mordred.png',
  Oberon:   '/Oberon.png',
  Minion:   '/Minion.png',
};

const SIDE = {
  Merlin: 'Good', Percival: 'Good', Servant: 'Good',
  Assassin: 'Evil', Morgana: 'Evil', Mordred: 'Evil',
  Oberon: 'Evil', Minion: 'Evil',
};

// ─── Preset combinations per player count ───────────────────────────────────
// Each entry: { label, good: [...roles], evil: [...roles] }
// "Servant" and "Minion" can repeat; we de-dupe by index when rendering
const PRESETS = {
  5: [
    {
      label: 'Standard',
      good: ['Merlin', 'Percival', 'Servant'],
      evil: ['Assassin', 'Morgana'],
    },
  ],
  6: [
    {
      label: '2 Loyal Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana'],
    },
    {
      label: '1 Minion + 1 Servant',
      good: ['Merlin', 'Percival', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion'],
    },
    {
      label: '1 Mordred + 1 Servant',
      good: ['Merlin', 'Percival', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Mordred'],
    },
  ],
  7: [
    {
      label: 'Mordred + 2 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Mordred'],
    },
    {
      label: '2 Minions + 1 Servant',
      good: ['Merlin', 'Percival', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion', 'Minion'],
    },
    {
      label: '2 Servants + 1 Minion',
      good: ['Merlin', 'Percival', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion'],
    },
  ],
  8: [
    {
      label: 'Mordred + 3 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Mordred'],
    },
    {
      label: 'Mordred + Minion + 2 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Mordred', 'Minion'],
    },
    {
      label: '2 Minions + 2 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion', 'Minion'],
    },
    {
      label: '3 Servants + 1 Minion',
      good: ['Merlin', 'Percival', 'Servant', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion'],
    },
  ],
  9: [
    {
      label: 'Mordred + 4 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Mordred'],
    },
    {
      label: '2 Minions + 3 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion', 'Minion'],
    },
    {
      label: '3 Minions + 2 Servants',
      good: ['Merlin', 'Percival', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Minion', 'Minion', 'Minion'],
    },
  ],
  10: [
    {
      label: 'Standard (Fixed)',
      good: ['Merlin', 'Percival', 'Servant', 'Servant', 'Servant', 'Servant'],
      evil: ['Assassin', 'Morgana', 'Mordred', 'Oberon'],
    },
  ],
};

// ─── Character card ──────────────────────────────────────────────────────────
function CharCard({ role, isFixed = false, dimLabel }) {
  const isGood = SIDE[role] === 'Good';
  // Display name: shorten for space
  const displayName =
    role === 'Servant' ? 'Servant' :
    role === 'Minion'  ? 'Minion'  :
    role;

  return (
    <div className="flex flex-col items-center" style={{ width: 52 }}>
      <div
        className={`relative rounded-lg overflow-hidden shadow-lg border-2
          ${isGood
            ? 'border-blue-500 shadow-blue-900/40'
            : 'border-red-600 shadow-red-900/40'}
          ${isFixed ? 'opacity-100' : 'opacity-100'}`}
        style={{ width: 52, height: 68 }}
      >
        <img
          src={IMG[role]}
          alt={displayName}
          className="w-full h-full object-cover object-top"
          draggable={false}
        />
        {/* fixed lock badge */}
        {isFixed && (
          <div className="absolute top-0.5 right-0.5 bg-black/70 rounded-full w-4 h-4 flex items-center justify-center">
            <span style={{ fontSize: 9 }}>🔒</span>
          </div>
        )}
      </div>
      <span
        className={`mt-1 font-bold uppercase text-center leading-tight
          ${isGood ? 'text-blue-300' : 'text-red-400'}`}
        style={{ fontSize: 9, maxWidth: 52 }}
      >
        {displayName}
      </span>
    </div>
  );
}

// ─── Preset option card ──────────────────────────────────────────────────────
function PresetCard({ preset, isSelected, onSelect, isOnly }) {
  const goodOptional = preset.good.filter(r => r !== 'Merlin' && r !== 'Percival');
  const evilOptional = preset.evil.filter(r => r !== 'Assassin' && r !== 'Morgana');
  const allOptional  = [...goodOptional, ...evilOptional];

  return (
    <button
      onClick={onSelect}
      disabled={isOnly}
      className={`w-full text-left rounded-xl border-2 p-3 transition-all active:scale-[0.98]
        ${isSelected
          ? 'border-amber-400 bg-amber-950/60 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
          : 'border-stone-700 bg-stone-900/60 hover:border-stone-500'}
        ${isOnly ? 'cursor-default' : 'cursor-pointer'}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span
          className={`text-xs font-black uppercase tracking-widest
            ${isSelected ? 'text-amber-400' : 'text-stone-400'}`}
        >
          {preset.label}
        </span>
        {!isOnly && (
          <div
            className={`w-4 h-4 rounded-full border-2 flex-shrink-0
              ${isSelected ? 'border-amber-400 bg-amber-400' : 'border-stone-600 bg-transparent'}`}
          />
        )}
      </div>

      {/* Full roster split Good | Evil */}
      <div className="flex gap-3">
        {/* Good side */}
        <div className="flex-1">
          <p className="text-[9px] text-blue-400 font-black uppercase tracking-widest mb-1.5">
            Good ({preset.good.length})
          </p>
          <div className="flex flex-wrap gap-1">
            {preset.good.map((role, i) => {
              const isFixed = role === 'Merlin' || role === 'Percival';
              return <CharCard key={`g-${i}`} role={role} isFixed={isFixed} />;
            })}
          </div>
        </div>

        {/* Divider */}
        <div className="w-px bg-stone-700 self-stretch mx-1" />

        {/* Evil side */}
        <div className="flex-1">
          <p className="text-[9px] text-red-400 font-black uppercase tracking-widest mb-1.5">
            Evil ({preset.evil.length})
          </p>
          <div className="flex flex-wrap gap-1">
            {preset.evil.map((role, i) => {
              const isFixed = role === 'Assassin' || role === 'Morgana';
              return <CharCard key={`e-${i}`} role={role} isFixed={isFixed} />;
            })}
          </div>
        </div>
      </div>
    </button>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function CreateRoom({ setView, name, setCode }) {
  const [playerCount, setPlayerCount]   = useState(5);
  const [presetIndex, setPresetIndex]   = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  // Reset preset to 0 when player count changes
  const handlePlayerCount = (n) => {
    setPlayerCount(n);
    setPresetIndex(0);
  };

  const currentPresets = PRESETS[playerCount];
  const selectedPreset = currentPresets[presetIndex];

  // Build roles array for Firestore
  const buildRoles = () => {
    const good = selectedPreset.good;
    const evil = selectedPreset.evil;
    return [...good, ...evil];
  };

  const handleCreate = async () => {
    setIsProcessing(true);
    const newCode = Math.random().toString(36).substring(2, 6).toUpperCase();

    await setDoc(doc(db, 'rooms', newCode), {
      status:        'LOBBY',
      host:          name,
      settings: {
        playerCount,
        preset: presetIndex,
        roles:  buildRoles(),        // full ordered deck
      },
      players:       [{ name, isHost: true, isReady: false, hasAcknowledged: false }],
      round:         1,
      voteTrack:     0,
      missionResults: [],
    });

    setCode(newCode);
    setView('LOBBY');
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0f16]">

      {/* Header */}
      <div className="flex items-center px-4 pt-6 pb-3">
        <button
          onClick={() => setView('HOME')}
          className="text-amber-500 text-3xl font-black hover:text-amber-400 transition-colors rotate-180 mr-4"
        >
          ⮑
        </button>
        <h2 className="text-amber-500 font-black tracking-widest uppercase text-base flex-1 text-center pr-8">
          Forge Your Realm
        </h2>
      </div>

      {/* Player count selector */}
      <div className="px-4 mb-4">
        <p className="text-stone-500 text-[10px] uppercase tracking-widest font-bold mb-2 text-center">
          Number of Knights
        </p>
        <div className="flex justify-between gap-1.5">
          {[5, 6, 7, 8, 9, 10].map(num => (
            <button
              key={num}
              onClick={() => handlePlayerCount(num)}
              className={`flex-1 py-2.5 flex items-center justify-center font-black text-base transition-all rounded-lg border-2
                ${playerCount === num
                  ? 'bg-amber-500 border-amber-300 text-stone-900 shadow-[0_0_12px_rgba(245,158,11,0.55)]'
                  : 'bg-stone-800 border-stone-700 text-stone-400 hover:bg-stone-700 hover:border-stone-500'}`}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      {/* Good / Evil ratio badge */}
      <div className="flex justify-center gap-3 mb-3 px-4">
        <span className="bg-blue-900/50 border border-blue-700 text-blue-300 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
          Good ×{selectedPreset.good.length}
        </span>
        <span className="bg-red-900/50 border border-red-800 text-red-400 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
          Evil ×{selectedPreset.evil.length}
        </span>
      </div>

      {/* Preset list */}
      <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-4">
        {currentPresets.length === 1 ? (
          // Single fixed preset — just show the one card, no radio
          <PresetCard
            preset={currentPresets[0]}
            isSelected
            onSelect={() => {}}
            isOnly
          />
        ) : (
          currentPresets.map((preset, idx) => (
            <PresetCard
              key={idx}
              preset={preset}
              isSelected={presetIndex === idx}
              onSelect={() => setPresetIndex(idx)}
              isOnly={false}
            />
          ))
        )}
      </div>

      {/* Create button */}
      <div className="px-4 pb-8 pt-2">
        <button
          onClick={handleCreate}
          disabled={isProcessing}
          className="w-full py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] hover:shadow-[0_0_25px_rgba(245,158,11,0.8)] hover:brightness-110 transition-all active:scale-95 disabled:opacity-50"
        >
          {isProcessing ? 'Forging Realm…' : 'Complete'}
        </button>
      </div>
    </div>
  );
}