import { useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { BackButton } from './Controls';
import { useLanguage } from '../LanguageContext';
import { OPTIONAL_ROLES, buildRoles, evilSlotsLeft, percivalNeedsCover, presetsFor, sideOf } from '../game';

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

const SPECIAL_RULES = [
  { key: 'ladyOfTheLake', label: 'ladyTitle',      hint: 'ladyHint' },
  { key: 'targeting',     label: 'targetingTitle', hint: 'targetingHint' },
];

const randomCode = () => Math.random().toString(36).substring(2, 6).toUpperCase();

// ─── Character card ──────────────────────────────────────────────────────────
function CharCard({ role, isFixed = false }) {
  const { t } = useLanguage();
  const isGood = sideOf(role) === 'Good';
  return (
    <div className="flex flex-col items-center" style={{ width: 52 }}>
      <div
        className={`relative rounded-lg overflow-hidden shadow-lg border-2
          ${isGood
            ? 'border-blue-500 shadow-blue-900/40'
            : 'border-red-600 shadow-red-900/40'}`}
        style={{ width: 52, height: 68 }}
      >
        <img src={IMG[role]} alt="" className="w-full h-full object-cover object-top" draggable={false} />
        {/* fixed lock badge */}
        {isFixed && (
          <div className="absolute top-0.5 right-0.5 bg-black/70 rounded-full w-4 h-4 flex items-center justify-center">
            <span style={{ fontSize: 9 }}>🔒</span>
          </div>
        )}
      </div>
      <span className={`mt-1 text-xs font-bold text-center leading-tight ${isGood ? 'text-blue-300' : 'text-red-400'}`}>
        {t(`role_${role}`)}
      </span>
    </div>
  );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function CreateRoom({ setView, user, setCode }) {
  const { t } = useLanguage();
  const [playerCount, setPlayerCount]   = useState(5);
  const [optional, setOptional]         = useState(presetsFor(5).at(-1).roles);
  const [special, setSpecial]           = useState({ ladyOfTheLake: false, targeting: false });
  const [isProcessing, setIsProcessing] = useState(false);

  // Start each player count from its default line-up
  const handlePlayerCount = (n) => {
    setPlayerCount(n);
    setOptional(presetsFor(n).at(-1).roles);
  };

  const toggleRole = (role) =>
    setOptional(optional.includes(role) ? optional.filter(r => r !== role) : [...optional, role]);

  const isPreset = (preset) =>
    preset.roles.length === optional.length && preset.roles.every(r => optional.includes(r));

  const roles     = buildRoles(playerCount, optional);
  const evilFull  = evilSlotsLeft(playerCount, optional) === 0;
  const needCover = percivalNeedsCover(playerCount, optional);

  const handleCreate = async () => {
    setIsProcessing(true);
    try {
      let newCode, room;
      do {
        newCode = randomCode();
        room = doc(db, 'rooms', newCode);
      } while ((await getDoc(room)).exists()); // never overwrite a realm already in use

      await setDoc(room, {
        status:   'LOBBY',
        host:     user.name,
        settings: { playerCount, roles, ...special },
        players:  [{ name: user.name, id: user.uid, avatar: user.avatar, isHost: true, isReady: false, hasAcknowledged: false, isConnected: true, hasLeft: false }],
      });
      setCode(newCode);
    } catch (e) {
      console.error(e);
      alert(t('createFailed'));
      setIsProcessing(false);
    }
  };

  return (
    <div className="screen-game !overflow-hidden">

      {/* Header */}
      <div className="flex items-center px-3 pt-3 pb-2">
        <BackButton onClick={() => setView('HOME')} />
        <h2 className="title-game flex-1 text-center pr-11">{t('forgeTitle')}</h2>
      </div>

      {/* Player count selector */}
      <div className="px-4 mb-4">
        <p className="label-game mb-2 text-center">{t('knightCount')}</p>
        <div className="flex justify-between gap-1.5">
          {[5, 6, 7, 8, 9, 10].map(num => (
            <button
              key={num}
              onClick={() => handlePlayerCount(num)}
              aria-pressed={playerCount === num}
              className="chip-game flex-1 font-engraved !text-lg font-bold"
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-6">
        <section>
          <h3 className="label-game mb-2">{t('suggested')}</h3>
          <div className="flex flex-wrap gap-2">
            {presetsFor(playerCount).map(preset => (
              <button
                key={preset.label}
                onClick={() => setOptional(preset.roles)}
                aria-pressed={isPreset(preset)}
                className="chip-game"
              >
                {t(preset.label)}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="label-game">{t('chooseRoles')}</h3>
          <p className="text-xs text-[#a8997a] mb-2">{t('alwaysInPlay')}</p>
          <div className="grid grid-cols-4 gap-2">
            {OPTIONAL_ROLES.map(role => {
              const on = optional.includes(role);
              return (
                <button
                  key={role}
                  onClick={() => toggleRole(role)}
                  disabled={!on && evilFull && sideOf(role) === 'Evil'}
                  aria-pressed={on}
                  className="chip-game flex flex-col items-center py-2"
                >
                  <CharCard role={role} />
                  <span className="text-xs font-bold mt-1">{on ? t('inPlay') : t('add')}</span>
                </button>
              );
            })}
          </div>
          {evilFull && <p className="text-xs text-[#a8997a] mt-2">{t('evilFull')}</p>}
          {needCover && <p role="alert" className="text-sm text-red-300 mt-2">{t('needCover')}</p>}
        </section>

        <section>
          <h3 className="label-game mb-2">{t('everyone')}</h3>
          <div className="card-game flex gap-3 p-3">
            {['Good', 'Evil'].map(side => {
              const team = roles.filter(r => sideOf(r) === side);
              return (
                <div key={side} className="flex-1">
                  <p className={`text-xs font-bold mb-1.5 ${side === 'Good' ? 'text-blue-300' : 'text-red-400'}`}>{t('sideCount', { side: t(side), n: team.length })}</p>
                  <div className="flex flex-wrap gap-1">
                    {team.map((role, i) => <CharCard key={i} role={role} isFixed={role === 'Merlin' || role === 'Assassin'} />)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h3 className="label-game">{t('optionalRules')}</h3>
          <p className="text-xs text-[#a8997a] mb-2">{t('optionalHint')}</p>
          <div className="space-y-2">
            {SPECIAL_RULES.map(({ key, label, hint }) => (
              <label key={key} className="chip-game flex items-center gap-3 !p-3">
                <input
                  type="checkbox"
                  checked={special[key]}
                  onChange={(e) => setSpecial({ ...special, [key]: e.target.checked })}
                  className="w-5 h-5 flex-shrink-0 accent-[#e9c062]"
                />
                <span>
                  <span className="block text-sm font-bold">{t(label)}</span>
                  <span className="block text-xs font-normal text-[#a8997a]">{t(hint)}</span>
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Create button */}
      <div className="px-4 pb-8 pt-3 border-t border-[#5a3b12]">
        <button
          onClick={handleCreate}
          disabled={isProcessing || needCover}
          className="btn-game"
        >
          {isProcessing ? t('forging') : t('complete')}
        </button>
      </div>
    </div>
  );
}
