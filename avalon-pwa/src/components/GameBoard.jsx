import { useEffect, useState, useRef } from 'react';
import { db } from '../firebase';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import {
  QUEST_SIZES, ackQuest, ackRole, ackVote, assassinTargets, assassinate, castVote, computeKnowledge, continueWithout,
  failsNeeded, join, ladyExamine, ladyPass, ladyTargets, leave, playQuestCard, questAvailable, questResult as resultOf,
  striker, takeOverHost, teamApproved,
} from '../game';
import { updateRoom } from '../room';
import { useLanguage } from '../LanguageContext';
import RoleList from './RoleList';
import SpecialRules from './SpecialRules';

// ── Constants ─────────────────────────────────────────────────────────────────
const ROLE_IMAGES = {
  'Merlin':                  '/Merlin.png',
  'Percival':                '/Percival.png',
  'Loyal Servant of Arthur': '/Servant.png',
  'Servant':                 '/Servant.png',
  'Assassin':                '/Assassin.png',
  'Morgana':                 '/Morgana.png',
  'Mordred':                 '/Mordred.png',
  'Oberon':                  '/Oberon.png',
  'Minion of Mordred':       '/Minion.png',
  'Minion':                  '/Minion.png',
};

// ── Role info ─────────────────────────────────────────────────────────────────
function getRoleInfo(role) {
  const map = {
    'Merlin':                  { title:'Merlin',            color:'text-blue-300', border:'border-blue-400', glow:'shadow-[0_0_20px_rgba(59,130,246,0.6)]',  badge:'🔮', description:'You know all Evil agents — except Mordred, if he is in play. Guide the Good side without revealing yourself.' },
    'Percival':                { title:'Percival',          color:'text-blue-300', border:'border-blue-400', glow:'shadow-[0_0_20px_rgba(59,130,246,0.6)]',  badge:'🛡️', description:'You can see Merlin. If Morgana is in play, she looks the same to you. Protect the real Merlin.' },
    'Loyal Servant of Arthur': { title:'Loyal Servant',     color:'text-blue-300', border:'border-blue-400', glow:'shadow-[0_0_20px_rgba(59,130,246,0.4)]',  badge:'⚔️', description:'You have no special knowledge. Use your wits to find the Evil agents.' },
    'Servant':                 { title:'Loyal Servant',     color:'text-blue-300', border:'border-blue-400', glow:'shadow-[0_0_20px_rgba(59,130,246,0.4)]',  badge:'⚔️', description:'You have no special knowledge. Use your wits to find the Evil agents.' },
    'Assassin':                { title:'Assassin',          color:'text-red-400',  border:'border-red-600',  glow:'shadow-[0_0_20px_rgba(220,38,38,0.7)]',   badge:'🗡️', description:"You know your Evil allies. If Good succeeds 3 quests, you get one chance to assassinate Merlin." },
    'Morgana':                 { title:'Morgana',           color:'text-red-400',  border:'border-red-600',  glow:'shadow-[0_0_20px_rgba(220,38,38,0.7)]',   badge:'🌙', description:'You appear as Merlin to Percival. Mislead Good while coordinating with your Evil allies.' },
    'Mordred':                 { title:'Mordred',           color:'text-red-400',  border:'border-red-600',  glow:'shadow-[0_0_20px_rgba(220,38,38,0.7)]',   badge:'💀', description:'Merlin cannot see you. You know your Evil allies. Stay hidden and sow chaos.' },
    'Oberon':                  { title:'Oberon',            color:'text-red-400',  border:'border-red-600',  glow:'shadow-[0_0_20px_rgba(220,38,38,0.7)]',   badge:'👁️', description:'You are hidden from your Evil allies and they from you. Merlin can see you. Act alone.' },
    'Minion of Mordred':       { title:'Minion of Mordred', color:'text-red-400',  border:'border-red-600',  glow:'shadow-[0_0_20px_rgba(220,38,38,0.7)]',   badge:'🩸', description:"You know your Evil allies. Sabotage quests and protect Merlin's secret." },
    'Minion':                  { title:'Minion of Mordred', color:'text-red-400',  border:'border-red-600',  glow:'shadow-[0_0_20px_rgba(220,38,38,0.7)]',   badge:'🩸', description:"You know your Evil allies. Sabotage quests and protect Merlin's secret." },
  };
  return map[role] || { title:role, color:'text-stone-300', border:'border-stone-500', glow:'', badge:'❓', description:'' };
}

// ── CSS injected once for 3-D card-flip & wipe animations ────────────────────
const GLOBAL_STYLES = `
  .card-scene { perspective: 700px; }
  .card-inner {
    position: relative; width: 100%; height: 100%;
    transform-style: preserve-3d;
    transition: transform 0.55s cubic-bezier(0.4,0,0.2,1);
  }
  .card-inner.flipped { transform: rotateY(180deg); }
  .card-face {
    position: absolute; inset: 0;
    backface-visibility: hidden; -webkit-backface-visibility: hidden;
    border-radius: inherit; overflow: hidden;
  }
  .card-back  { transform: rotateY(0deg); }
  .card-front { transform: rotateY(180deg); }

  @keyframes wipeIn {
    from { clip-path: inset(0 100% 0 0); opacity:0.4; }
    to   { clip-path: inset(0 0% 0 0);   opacity:1; }
  }
  .wipe-in { animation: wipeIn 0.6s cubic-bezier(0.4,0,0.2,1) forwards; }

  @keyframes cardDrop {
    0%   { opacity:0; transform: translateY(-40px) scale(0.85); }
    100% { opacity:1; transform: translateY(0)     scale(1); }
  }
  .card-drop { animation: cardDrop 0.4s cubic-bezier(0.34,1.3,0.64,1) forwards; }

  @keyframes goldenPulse {
    0%,100% { box-shadow: 0 0 18px 4px rgba(245,158,11,0.7); }
    50%      { box-shadow: 0 0 32px 10px rgba(245,158,11,1); }
  }
  .golden-pulse { animation: goldenPulse 1s ease-in-out infinite; }

  @keyframes fadeScrim {
    from { opacity:0; } to { opacity:1; }
  }
  .fade-scrim { animation: fadeScrim 0.35s ease forwards; }
`;

// ── Interactive choice card (vote / quest) ────────────────────────────────────
// `selected`  — this card is currently highlighted (first tap)
// `confirmed` — another card (or this one on second tap) was confirmed
function ChoiceCard({ backSrc, frontSrc, label, onSelect, onConfirm, selected, confirmed, size = 'md' }) {
  const [flipped, setFlipped] = useState(false);

  // Auto-flip after 500ms on mount
  useEffect(() => {
    const t = setTimeout(() => setFlipped(true), 500);
    return () => clearTimeout(t);
  }, []);

  const w = size === 'lg' ? 100 : 72;
  const h = size === 'lg' ? 140 : 100;

  const handleClick = () => {
    if (!flipped) return;
    if (!selected) {
      onSelect();           // first tap → select this card (deselects the other)
    } else {
      onConfirm();          // second tap on already-selected card → confirm
    }
  };

  return (
    <div className="flex flex-col items-center" style={{ minWidth: w + 32 }}>
      <div
        onClick={handleClick}
        className={`card-scene cursor-pointer transition-all duration-300
          ${selected  ? 'scale-125 z-10 golden-pulse rounded-xl' : 'scale-100'}
          ${confirmed ? 'opacity-30 scale-90 pointer-events-none' : ''}`}
        style={{ width: w, height: h }}
      >
        <div className={`card-inner rounded-xl border-2
          ${selected ? 'border-amber-400' : 'border-stone-600'}
          ${flipped  ? 'flipped' : ''}`}>
          <div className="card-face card-back">
            <img src={backSrc} alt="back" className="w-full h-full object-cover" />
          </div>
          <div className="card-face card-front">
            <img src={frontSrc} alt="front" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>
      {/* Fixed-height label area — enough room so scale-125 never overlaps */}
      <div className="flex items-center justify-center" style={{ height: 32, marginTop: 8 }}>
        <span className={`text-[10px] font-black uppercase tracking-widest transition-colors text-center leading-tight
          ${selected ? 'text-amber-400' : 'text-stone-400'}`}>
          {selected ? 'Tap again\nto confirm' : label}
        </span>
      </div>
    </div>
  );
}

// ── Card-choice overlay (voting & quest) ──────────────────────────────────────
// choices: [{ frontSrc, label, value }]
// Owns the selectedValue so that picking one card deselects the other.
function CardChoiceOverlay({ choices, onChoice, title, subtitle, size = 'md' }) {
  const [selectedValue, setSelectedValue] = useState(null);
  const [confirmedValue, setConfirmedValue] = useState(null);

  const handleSelect = (value) => {
    // Toggle off if tapping same card again would confirm — but we handle
    // confirm on second tap inside ChoiceCard, so here just switch selection.
    setSelectedValue(value);
  };

  const handleConfirm = async (value) => {
    setConfirmedValue(value);
    if (!(await onChoice(value))) setConfirmedValue(null); // not saved: let them try again
  };

  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center fade-scrim"
         style={{ background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(4px)' }}>
      <p className="text-amber-500 font-black text-lg uppercase tracking-widest mb-1">{title}</p>
      {subtitle && <p className="text-stone-400 text-xs mb-8 tracking-wide">{subtitle}</p>}
      <div className={`flex items-center justify-center ${choices.length === 1 ? '' : 'gap-10'}`}>
        {choices.map((c, i) => (
          <div key={c.value} className="card-drop" style={{ animationDelay: `${i * 80}ms`, animationFillMode: 'both' }}>
            <ChoiceCard
              backSrc="/Avatar.png"
              frontSrc={c.frontSrc}
              label={c.label}
              selected={selectedValue === c.value}
              confirmed={confirmedValue !== null}
              onSelect={() => handleSelect(c.value)}
              onConfirm={() => handleConfirm(c.value)}
              size={size}
            />
          </div>
        ))}
      </div>
      <p className="text-stone-500 text-[10px] mt-6 uppercase tracking-widest">Tap once to select · Tap again to confirm</p>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function GameBoard(props) {
  const { roomData, playerName } = props;
  if (!roomData?.players?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#0a0f16]">
        <div className="w-12 h-12 border-4 border-stone-700 border-t-amber-500 rounded-full animate-spin mb-4" />
        <p className="text-amber-500 font-bold tracking-widest animate-pulse uppercase">Rejoining Realm...</p>
      </div>
    );
  }

  const me = roomData.players.find(p => p.name === playerName);
  if (!me) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#0a0f16] px-6 text-center">
        <p className="text-red-300 font-black uppercase tracking-widest mb-2">Player not found</p>
        <p className="text-stone-400 text-sm">We’re waiting for your seat to sync back into the room.</p>
      </div>
    );
  }

  return <Board {...props} me={me} />;
}

function Board({ roomCode, roomData, playerName, onLeave, me }) {
  const { t } = useLanguage();
  const { settings, status } = roomData;
  const isHost          = me.isHost;
  const isLeader        = roomData.players[roomData.leaderIndex].name === playerName;
  const currentRound    = roomData.round;
  const requiredKnights = QUEST_SIZES[settings.playerCount][currentRound - 1];
  const numPlayers      = roomData.players.length;
  const playing         = roomData.players.filter(p => !p.absent).length;
  const hostName        = roomData.players.find(p => p.isHost)?.name;
  // Left, and the host hasn't yet chosen to continue without them
  const missing         = status === 'GAME_OVER' ? [] : roomData.players.filter(p => p.hasLeft && !p.absent);
  const radius          = 130;
  const { knownEvil, knownBlue } = computeKnowledge(me, roomData.players);
  const hasSpecialRules = settings.ladyOfTheLake || settings.targeting;
  const isLady          = roomData.ladyHolder === playerName;
  // Players I can pick on the board right now, outside team building
  const isStriker = status === 'ASSASSIN' && striker(roomData) === playerName;
  const targets = isStriker ? assassinTargets(roomData)
    : status === 'LADY' && isLady && !roomData.ladyTarget ? ladyTargets(roomData)
    : [];

  // ── State ─────────────────────────────────────────────────────────────────
  const [showSettings,    setShowSettings]    = useState(false);
  const [showRules,       setShowRules]       = useState(false);
  const [picked,          setPicked]          = useState(null);
  const [volume,          setVolume]          = useState(0.3);
  // Vote reveal
  const [showVoteReveal,  setShowVoteReveal]  = useState(false);
  const [voteSummary,     setVoteSummary]     = useState(null);
  // Quest card reveal
  const [showQuestReveal, setShowQuestReveal] = useState(false);
  const [revealCards,     setRevealCards]     = useState([]);   // sorted: Successes first, Fails right
  const [flippedSet,      setFlippedSet]      = useState(new Set());
  const [questResult,     setQuestResult]     = useState(null);

  const hasAcknowledged = me.hasAcknowledged;
  const audioRef = useRef(null);

  // Inject styles once
  useEffect(() => {
    if (document.getElementById('gb-styles')) return;
    const s = document.createElement('style');
    s.id = 'gb-styles';
    s.textContent = GLOBAL_STYLES;
    document.head.appendChild(s);
  }, []);

  // ── Audio ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    audioRef.current = new Audio('/bgm.mp3');
    audioRef.current.loop = true;
    audioRef.current.volume = volume;
    const p = audioRef.current.play();
    if (p) p.catch(() => {});
    return () => { audioRef.current?.pause(); };
  }, []);

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
  };

  // ── Vote reveal trigger — stays open until the status moves on ──────────
  useEffect(() => {
    if (roomData.status === 'VOTING' && roomData.voteRevealed && roomData.votes) {
      setVoteSummary({ votes: roomData.votes, approved: teamApproved(roomData.votes) });
      setShowVoteReveal(true);
    } else {
      setShowVoteReveal(false);
      setVoteSummary(null);
    }
  }, [roomData.status, roomData.voteRevealed]);

  // ── Quest reveal trigger — synced via Firestore questRevealed flag ────────
  // All clients react to the same Firestore event, so they show the overlay
  // at the same moment. 2s local delay is cosmetic (everyone has same base).
  // Overlay stays open until the status moves on (questRevealed → false).
  useEffect(() => {
    if (roomData.status === 'QUEST' && roomData.questRevealed && roomData.questCards?.length) {
      const sorted = [...roomData.questCards].sort((a, b) =>
        a === 'Success' && b === 'Fail' ? -1 :
        a === 'Fail'    && b === 'Success' ? 1 : 0
      );
      setRevealCards(sorted);
      setFlippedSet(new Set());
      setQuestResult(resultOf(roomData));

      // 2s pause then show overlay + auto-flip 1s apart
      const timers = [];
      const showTimer = setTimeout(() => {
        setShowQuestReveal(true);
        sorted.forEach((_, i) => {
          const t = setTimeout(() => {
            setFlippedSet(prev => new Set([...prev, i]));
          }, (i + 1) * 1000);
          timers.push(t);
        });
      }, 2000);

      return () => {
        clearTimeout(showTimer);
        timers.forEach(clearTimeout);
      };
    } else {
      // The game has moved on — close the overlay on all clients
      setShowQuestReveal(false);
      setFlippedSet(new Set());
    }
  }, [roomData.questRevealed, roomData.status]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const play = (move, ...args) => updateRoom(roomCode, d => move(d, playerName, ...args));

  const toggleTeamMember = async (targetName) => {
    if (!isLeader || roomData.status !== 'TEAM_PROPOSAL') return;
    let team = [...(roomData.proposedTeam || [])];
    team = team.includes(targetName) ? team.filter(n => n !== targetName)
      : team.length < requiredKnights ? [...team, targetName] : team;
    await updateDoc(doc(db, 'rooms', roomCode), { proposedTeam: team });
  };

  const chooseQuest = (quest) =>
    updateDoc(doc(db, 'rooms', roomCode), { round: quest, proposedTeam: [] });

  const confirmPick = async () => {
    if (await play(status === 'LADY' ? ladyExamine : assassinate, picked)) setPicked(null);
  };

  // Leave the screen first, so closing the realm doesn't also alert the person who closed it
  const handleLeaveRealm = () => {
    onLeave();
    play(leave);
  };

  const endGame = () => {
    if (status !== 'GAME_OVER' && !confirm('End this game for everyone? It can’t be resumed.')) return;
    onLeave();
    deleteDoc(doc(db, 'rooms', roomCode)).catch((e) => {
      console.error(e);
      alert('Could not end the game. Check your connection and try again.');
    });
  };

  // ── Circle renderer ───────────────────────────────────────────────────────
  const renderPlayersInCircle = () => {
    const questTeam   = roomData.proposedTeam || [];
    const votedNames  = Object.keys(roomData.votes || {});
    const questDone   = roomData.status === 'QUEST'
      ? roomData.questSubmitted
      : [];

    return roomData.players.map((p, i) => {
      const angle        = (i * (360 / numPlayers)) * (Math.PI / 180);
      const x            = Math.sin(angle) * radius;
      const y            = -Math.cos(angle) * radius;
      const isProposed   = questTeam.includes(p.name);
      const isLeaderIcon = roomData.players[roomData.leaderIndex].name === p.name;
      const isSelf       = p.name === playerName;
      const isDisconnected = p.hasLeft || p.absent;
      const hasVoted     = roomData.status === 'VOTING'  && votedNames.includes(p.name);
      const hasQuestDone = roomData.status === 'QUEST'   && questDone.includes(p.name);

      let borderClass = 'border-stone-400', glowClass = '';
      if (isSelf) {
        borderClass = me.side === 'Evil' ? 'border-red-500' : 'border-blue-400';
        glowClass   = me.side === 'Evil' ? 'shadow-[0_0_12px_rgba(220,38,38,0.7)]' : 'shadow-[0_0_12px_rgba(59,130,246,0.6)]';
      } else if (knownEvil.has(p.name)) {
        borderClass = 'border-red-600'; glowClass = 'shadow-[0_0_15px_rgba(220,38,38,0.8)]';
      } else if (knownBlue.has(p.name)) {
        borderClass = 'border-blue-400'; glowClass = 'shadow-[0_0_15px_rgba(59,130,246,0.7)]';
      }
      if (isDisconnected) {
        borderClass = 'border-red-800';
        glowClass = 'shadow-[0_0_10px_rgba(120,18,18,0.55)] grayscale';
      }

      const avatarSrc = isSelf && hasAcknowledged ? (ROLE_IMAGES[me.role] || '/Avatar.png') : '/Avatar.png';
      const isTarget  = targets.includes(p.name);
      const canTeam   = status === 'TEAM_PROPOSAL' && isLeader && !isDisconnected;
      const isPicked  = isTarget && picked === p.name;

      return (
        <div
          key={p.name}
          onClick={() => {
            if (isTarget) setPicked(p.name);
            else if (canTeam) toggleTeamMember(p.name);
          }}
          className={`absolute flex flex-col items-center transition-all
            ${isPicked ? 'scale-110 drop-shadow-[0_0_15px_#f59e0b]' : isProposed ? 'scale-110 drop-shadow-[0_0_15px_#06b6d4]' : 'scale-100'}
            ${targets.length && !isTarget ? 'opacity-50' : ''}
            ${isDisconnected ? 'opacity-65' : ''}
            ${isTarget || canTeam ? 'cursor-pointer' : 'cursor-default'}`}
          style={{ transform: `translate(${x}px, ${y}px)` }}
        >
          {isLeaderIcon && <div className="absolute -top-4 text-xl z-20">👑</div>}
          {roomData.ladyHolder === p.name && <div className="absolute -top-3 -left-2 text-lg z-20" role="img" aria-label="Holds the Lady of the Lake">💧</div>}

          {isDisconnected && (
            <div className="absolute -top-4 -right-2 z-20 text-[9px] font-black uppercase tracking-widest text-red-300 bg-red-950/80 border border-red-500 rounded px-1.5 py-0.5">
              Left
            </div>
          )}

          {/* Voted / quest-done indicator ring */}
          {(hasVoted || hasQuestDone) && (
            <div className="absolute -top-1 -right-1 z-20 w-4 h-4 bg-emerald-500 rounded-full border border-black flex items-center justify-center shadow">
              <span style={{ fontSize: 8 }}>✓</span>
            </div>
          )}

          <div className={`w-14 h-14 rounded-full border-[3px] ${borderClass} ${glowClass} relative overflow-hidden`}>
            <img src={avatarSrc} alt={p.name} className="w-full h-full object-cover object-top" />
            {isProposed && <div className="absolute inset-0 bg-cyan-500/30" />}
          </div>
          <span className="bg-black/80 text-stone-200 text-[10px] px-2 py-0.5 rounded mt-1 border border-stone-600 font-bold truncate max-w-[70px]">
            {p.name}
          </span>
        </div>
      );
    });
  };

  // ── Mission dots ──────────────────────────────────────────────────────────
  const renderMissionDots = () =>
    QUEST_SIZES[settings.playerCount].map((req, i) => {
      const res = (roomData.missionResults || [])[i];
      const cur = currentRound === i + 1;
      if (res === 'Success') return (
        <div key={i} className={`w-8 h-8 rounded-full overflow-hidden border-2 border-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)] ${cur ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}>
          <img src="/BlueIndicator.png" alt="Success" className="w-full h-full object-cover" />
        </div>
      );
      if (res === 'Fail') return (
        <div key={i} className={`w-8 h-8 rounded-full overflow-hidden border-2 border-red-500 shadow-[0_0_8px_rgba(220,38,38,0.6)] ${cur ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}>
          <img src="/RedIndicator.png" alt="Fail" className="w-full h-full object-cover" />
        </div>
      );
      return (
        <div key={i} className={`w-8 h-8 rounded-full border-2 border-stone-500 bg-stone-800 flex items-center justify-center text-xs font-bold text-stone-300 ${cur ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}>
          {req}
        </div>
      );
    });

  // ── REVEAL panel ──────────────────────────────────────────────────────────
  const renderRevealPanel = () => {
    const info = getRoleInfo(me.role);
    const highlighted = roomData.players.filter(p => p.name !== me.name && (knownEvil.has(p.name) || knownBlue.has(p.name)));
    return (
      <div className="flex flex-col overflow-y-auto">
        <div className="flex gap-3 mb-3">
          <div className={`flex-shrink-0 w-20 h-24 rounded-xl overflow-hidden border-2 ${info.border} ${info.glow}`}>
            <img src={ROLE_IMAGES[me.role] || '/Avatar.png'} alt={me.role} className="w-full h-full object-cover object-top" />
          </div>
          <div className="flex flex-col justify-center flex-1 min-w-0">
            <div className="flex items-center gap-1 mb-1">
              <span className="text-lg">{info.badge}</span>
              <span className={`font-black text-sm uppercase tracking-widest ${info.color}`}>{info.title}</span>
            </div>
            <p className="text-stone-400 text-[10px] leading-relaxed">{info.description}</p>
          </div>
        </div>
        {highlighted.length > 0 && (
          <div className="mb-3">
            <p className="text-[9px] text-stone-500 uppercase tracking-widest font-bold mb-2">
              {me.role !== 'Percival' ? 'Known to you:' : highlighted.length > 1 ? 'Merlin & Morgana (cannot tell which):' : 'Merlin:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {highlighted.map(p => {
                const isEvil = knownEvil.has(p.name);
                return (
                  <div key={p.name} className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full overflow-hidden border-2 ${isEvil ? 'border-red-500 shadow-[0_0_10px_rgba(220,38,38,0.7)]' : 'border-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.7)]'}`}>
                      <img src="/Avatar.png" alt={p.name} className="w-full h-full object-cover object-top" />
                    </div>
                    <span className={`text-[8px] font-black mt-0.5 ${isEvil ? 'text-red-400' : 'text-blue-300'}`}>{p.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {hasAcknowledged ? (
          <p className="text-stone-500 text-xs italic text-center mt-1">Awaiting other knights…</p>
        ) : (
          <button onClick={() => play(ackRole)}
            className={`w-full py-3 font-black rounded-lg uppercase tracking-widest transition-all active:scale-95 border-2 text-sm
              ${me.side === 'Evil' ? 'bg-red-900/80 border-red-600 text-red-200 shadow-[0_0_15px_rgba(220,38,38,0.4)] hover:bg-red-800' : 'bg-blue-900/80 border-blue-500 text-blue-200 shadow-[0_0_15px_rgba(59,130,246,0.4)] hover:bg-blue-800'}`}>
            I Understand
          </button>
        )}
      </div>
    );
  };

  // ── Vote player-status strip ──────────────────────────────────────────────
  const renderVotingStatusStrip = () => {
    const votes  = roomData.votes || {};
    const castCount = Object.keys(votes).length;
    return (
      <div className="w-full text-center">
        <p className="text-stone-300 text-sm mb-1">
          Team: <span className="text-cyan-400 font-bold">{(roomData.proposedTeam || []).join(', ')}</span>
        </p>
        <div className="flex flex-wrap justify-center gap-1 mb-3">
          {roomData.players.map(p => {
            const done = !!votes[p.name];
            return (
              <div key={p.name} className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase
                ${done ? 'border-emerald-600 bg-emerald-900/50 text-emerald-400' : 'border-stone-700 bg-stone-900/50 text-stone-500'}`}>
                <span>{done ? '✓' : '…'}</span>
                <span className="normal-case">{p.name}</span>
              </div>
            );
          })}
        </div>
        <p className="text-stone-500 text-xs">{castCount}/{playing} votes cast</p>
      </div>
    );
  };

  // ── Quest player-status strip ─────────────────────────────────────────────
  const renderQuestStatusStrip = () => {
    const team = roomData.proposedTeam || [];
    return (
      <div className="w-full text-center">
        <p className="text-stone-400 text-xs mb-2">Quest is underway…</p>
        <div className="flex flex-wrap justify-center gap-1">
          {team.map(name => {
            const done = roomData.questSubmitted.includes(name);
            return (
              <div key={name} className={`flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase
                ${done ? 'border-emerald-600 bg-emerald-900/50 text-emerald-400' : 'border-amber-700 bg-amber-900/20 text-amber-500'}`}>
                <span>{done ? '✓' : '⌛'}</span>
                <span>{name}</span>
              </div>
            );
          })}
        </div>
        <p className="text-stone-500 text-xs mt-2">
          {(roomData.questCards || []).length}/{requiredKnights} cards submitted
        </p>
      </div>
    );
  };

  // ── Vote reveal overlay ───────────────────────────────────────────────────
  const renderVoteRevealOverlay = () => {
    if (!showVoteReveal || !voteSummary) return null;
    const approveCount = Object.values(voteSummary.votes).filter(v => v === 'Approve').length;
    const rejectCount  = Object.keys(voteSummary.votes).length - approveCount;
    const iHaveAcked   = roomData.voteAcks.includes(playerName);
    const ackedCount   = roomData.voteAcks.length;
    return (
      <div className="absolute inset-0 z-40 flex flex-col items-center justify-center p-5 wipe-in"
           style={{ background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(6px)' }}>
        <h2 className="text-amber-500 font-black text-xl tracking-widest uppercase mb-1">Votes Revealed</h2>
        <p className={`text-sm font-black tracking-widest mb-4 ${voteSummary.approved ? 'text-blue-400' : 'text-red-400'}`}>
          Team {voteSummary.approved ? 'APPROVED ✓' : 'REJECTED ✗'}
        </p>
        {/* Tally */}
        <div className="flex gap-10 mb-5">
          <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-blue-400 shadow-[0_0_12px_rgba(37,99,235,0.5)]">
              <img src="/Accept.png" alt="Approve" className="w-full h-full object-cover" />
            </div>
            <span className="text-blue-400 font-black text-2xl">{approveCount}</span>
            <span className="text-stone-400 text-[9px] uppercase tracking-widest">Approve</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-red-500 shadow-[0_0_12px_rgba(220,38,38,0.5)]">
              <img src="/Reject.png" alt="Reject" className="w-full h-full object-cover" />
            </div>
            <span className="text-red-400 font-black text-2xl">{rejectCount}</span>
            <span className="text-stone-400 text-[9px] uppercase tracking-widest">Reject</span>
          </div>
        </div>
        {/* Per-player */}
        <div className="w-full max-w-xs space-y-1.5 mb-5 max-h-44 overflow-y-auto">
          {roomData.players.filter(p => voteSummary.votes[p.name]).map(p => {
            const vote     = voteSummary.votes[p.name];
            const approved = vote === 'Approve';
            return (
              <div key={p.name} className="flex items-center justify-between bg-stone-900/80 border border-stone-700 rounded-lg px-3 py-1.5">
                <span className="text-stone-200 font-bold text-xs uppercase tracking-wide">{p.name}</span>
                <div className="flex items-center gap-1.5">
                  <div className={`w-6 h-6 rounded overflow-hidden border ${approved ? 'border-blue-500' : 'border-red-600'}`}>
                    <img src={approved ? '/Accept.png' : '/Reject.png'} alt={vote} className="w-full h-full object-cover" />
                  </div>
                  <span className={`text-[10px] font-black ${approved ? 'text-blue-400' : 'text-red-400'}`}>{vote}</span>
                </div>
              </div>
            );
          })}
        </div>
        {/* Continue / waiting button */}
        {iHaveAcked ? (
          <div className="w-full max-w-xs">
            <div className="w-full py-3 bg-stone-800 border-2 border-stone-600 rounded text-center">
              <span className="text-stone-400 font-black uppercase tracking-widest text-sm">
                Waiting for others…
              </span>
            </div>
            <p className="text-stone-600 text-[10px] text-center mt-2 uppercase tracking-widest">
              {ackedCount}/{playing} ready
            </p>
          </div>
        ) : (
          <button onClick={() => play(ackVote)}
            className="w-full max-w-xs py-3 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] active:scale-95 transition-all">
            Continue
          </button>
        )}
      </div>
    );
  };

  // ── Quest card reveal overlay ─────────────────────────────────────────────
  const renderQuestRevealOverlay = () => {
    if (!showQuestReveal) return null;
    const allFlipped   = flippedSet.size >= revealCards.length && revealCards.length > 0;
    const iHaveAcked   = roomData.questAcks.includes(playerName);
    const ackedCount   = roomData.questAcks.length;
    return (
      <div className="absolute inset-0 z-40 flex flex-col items-center justify-center px-4 wipe-in"
           style={{ background: 'rgba(0,0,0,0.92)', backdropFilter: 'blur(6px)' }}>
        <h2 className="text-amber-500 font-black text-2xl tracking-widest uppercase mb-1">Results</h2>
        <p className="text-stone-500 text-xs tracking-widest mb-8">
          {allFlipped
            ? (questResult === 'Success' ? '🛡️ Quest Succeeded!' : '⚔️ Quest Failed!')
            : 'Revealing…'}
        </p>

        {/* Cards row */}
        <div className="flex gap-4 justify-center mb-8">
          {revealCards.map((card, idx) => {
            const isFlipped = flippedSet.has(idx);
            const isSuccess = card === 'Success';
            return (
              <div key={idx} className="card-scene" style={{ width: 72, height: 104 }}>
                <div className={`card-inner rounded-xl border-2 transition-all duration-500
                  ${isFlipped
                    ? (isSuccess ? 'border-blue-400 shadow-[0_0_14px_rgba(59,130,246,0.7)] flipped' : 'border-red-500 shadow-[0_0_14px_rgba(220,38,38,0.8)] flipped')
                    : 'border-stone-600'}`}>
                  <div className="card-face card-back">
                    <img src="/CardReveal.png" alt="back" className="w-full h-full object-cover" />
                  </div>
                  <div className="card-face card-front">
                    <img src={isSuccess ? '/Success.png' : '/Fail.png'} alt={card} className="w-full h-full object-cover" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Result banner */}
        {allFlipped && (
          <div className={`w-full max-w-xs text-center rounded-xl border-2 py-3 mb-5 font-black text-lg tracking-widest uppercase
            ${questResult === 'Success' ? 'bg-blue-900/60 border-blue-400 text-blue-300 shadow-[0_0_20px_rgba(59,130,246,0.4)]' : 'bg-red-900/60 border-red-500 text-red-300 shadow-[0_0_20px_rgba(220,38,38,0.5)]'}`}>
            {questResult === 'Success' ? '🛡️ Quest Succeeded!' : '⚔️ Quest Failed!'}
          </div>
        )}

        {/* Continue / waiting */}
        {allFlipped && (
          iHaveAcked ? (
            <div className="w-full max-w-xs">
              <div className="w-full py-3 bg-stone-800 border-2 border-stone-600 rounded text-center">
                <span className="text-stone-400 font-black uppercase tracking-widest text-sm">
                  Waiting for others…
                </span>
              </div>
              <p className="text-stone-600 text-[10px] text-center mt-2 uppercase tracking-widest">
                {ackedCount}/{playing} ready
              </p>
            </div>
          ) : (
            <button onClick={() => play(ackQuest)}
              className="w-full max-w-xs py-3 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] active:scale-95 transition-all">
              Continue
            </button>
          )
        )}
      </div>
    );
  };

  // ── Identity panel (game over) ────────────────────────────────────────────
  const renderIdentityRevealPanel = () => (
    <div className="mt-3">
      <h3 className="text-amber-500 font-black text-xs tracking-widest uppercase text-center mb-3">All Identities Revealed</h3>
      <div className="flex flex-wrap justify-center gap-2">
        {roomData.players.map(p => {
          const img = ROLE_IMAGES[p.role] || '/Avatar.png';
          const good = p.side === 'Good';
          return (
            <div key={p.name} className="flex flex-col items-center w-14">
              <div className={`w-14 h-14 rounded-full border-2 overflow-hidden shadow-md ${good ? 'border-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'border-red-500 shadow-[0_0_8px_rgba(220,38,38,0.5)]'}`}>
                <img src={img} alt={p.role} className="w-full h-full object-cover object-top" />
              </div>
              <span className="text-[9px] font-bold text-stone-300 mt-1 text-center leading-tight truncate w-full">{p.name}</span>
              <span className={`text-[8px] font-black tracking-wide truncate w-full text-center ${good ? 'text-blue-400' : 'text-red-400'}`}>{p.role}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ── Local voting/quest states for current player ───────────────────────────
  const alreadyVoted  = !!roomData.votes?.[playerName];
  const alreadyQuested = !!roomData.questSubmitted?.includes(playerName);
  const isOnQuestTeam = (roomData.proposedTeam || []).includes(playerName);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full bg-[url('/room-bg.png')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-black/60" />

      {/* Settings overlay */}
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1a1c1a] border-2 border-stone-600 rounded-xl p-6 w-full max-w-[320px] max-h-full overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-amber-500 font-bold tracking-widest uppercase">Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-stone-400 hover:text-white font-bold text-xl">✕</button>
            </div>
            <div className="mb-8">
              <label className="text-stone-300 text-sm font-bold mb-3 block">Music Volume: {Math.round(volume * 100)}%</label>
              <input type="range" min="0" max="1" step="0.05" value={volume} onChange={handleVolumeChange} className="w-full accent-cyan-500 cursor-pointer" />
            </div>
            <div className="mb-6">
              <RoleList roles={settings.roles} />
              {hasSpecialRules && (
                <button onClick={() => { setShowSettings(false); setShowRules(true); }} className="min-h-11 text-sm font-bold text-amber-500 underline underline-offset-4 hover:text-amber-400">
                  {t('specialTitle')}
                </button>
              )}
            </div>
            {status !== 'GAME_OVER' && (isHost ? (
              <div className="mb-6">
                <p className="text-stone-300 text-sm font-bold">Someone missing?</p>
                <p className="text-stone-400 text-xs mb-2">Continue without them. They can return at any time.</p>
                {roomData.players.filter(p => p.name !== playerName).map(p => (
                  <div key={p.name} className="flex items-center justify-between gap-2 min-h-11">
                    <span className="text-sm truncate">{p.name}{p.hasLeft && ' (left)'}</span>
                    {p.absent
                      ? <span className="text-xs text-stone-400">Playing without</span>
                      : <button onClick={() => play(continueWithout, p.name)} aria-label={`Continue without ${p.name}`} className="min-h-9 px-3 rounded border border-stone-500 text-xs font-bold text-stone-200 hover:bg-stone-700">Continue without</button>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mb-6">
                <p className="text-stone-400 text-xs mb-2">{hostName} is the host. If they have disappeared, you can take over.</p>
                <button onClick={() => play(takeOverHost)} className="w-full min-h-11 rounded border border-stone-500 text-sm font-bold text-stone-200 hover:bg-stone-700">Become host</button>
              </div>
            ))}
            <button onClick={handleLeaveRealm} className="w-full py-3 bg-stone-700 hover:bg-stone-600 border border-stone-500 text-white font-black uppercase tracking-widest rounded transition-colors">
              Leave Realm
            </button>
            <p className="text-stone-400 text-xs mt-2 text-center">Your seat is kept, so you can rejoin with the room code.</p>
            {isHost && (
              <button onClick={endGame} className="w-full mt-4 py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black uppercase tracking-widest rounded transition-colors">
                End Game for Everyone
              </button>
            )}
          </div>
        </div>
      )}

      {showRules && <SpecialRules settings={settings} onClose={() => setShowRules(false)} />}

      {/* Animated overlays — rendered at root so they cover everything */}
      {renderVoteRevealOverlay()}
      {renderQuestRevealOverlay()}

      {/* ── VOTING card-choice overlay (shown before voting) ── */}
      {roomData.status === 'VOTING' && !alreadyVoted && !showVoteReveal && !me.absent && (
        <CardChoiceOverlay
          title="Cast Your Vote"
          subtitle={`Quest ${currentRound} · Team: ${(roomData.proposedTeam || []).join(', ')}`}
          size="md"
          choices={[
            { frontSrc: '/Accept.png', label: 'Approve', value: 'Approve' },
            { frontSrc: '/Reject.png', label: 'Reject',  value: 'Reject' },
          ]}
          onChoice={value => play(castVote, value)}
        />
      )}

      {/* ── QUEST card-choice overlay (only for team members) ── */}
      {roomData.status === 'QUEST' && isOnQuestTeam && !alreadyQuested && !showQuestReveal && !me.absent && (
        <CardChoiceOverlay
          title="Play Your Card"
          subtitle="Choose wisely — your choice is secret"
          size="lg"
          choices={
            me.side === 'Evil'
              ? [{ frontSrc: '/Success.png', label: 'Success', value: 'Success' },
                 { frontSrc: '/Fail.png',    label: 'Fail',    value: 'Fail' }]
              : [{ frontSrc: '/Success.png', label: 'Success', value: 'Success' }]
          }
          onChoice={value => play(playQuestCard, value)}
        />
      )}

      {/* Top bar */}
      <div className="relative z-[45] p-4 flex justify-between items-center text-stone-300 text-xs font-mono">
        <button onClick={() => setShowSettings(true)} className="text-amber-500 text-2xl font-black hover:text-amber-400">⮑</button>
        <div className="flex space-x-4">
          <span className="underline cursor-pointer hover:text-white" onClick={() => navigator.clipboard.writeText(roomCode)}>Copy pin-code</span>
          <span>|</span>
          <span className="font-bold text-white">{roomCode}</span>
        </div>
        <button onClick={() => setShowSettings(true)} className="text-stone-400 hover:text-cyan-400 text-2xl transition-colors">⚙</button>
      </div>

      {/* Circle arena */}
      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="absolute w-[320px] h-[320px] rounded-full border-4 border-stone-600/50 bg-black/40 shadow-[inset_0_0_50px_rgba(0,0,0,0.8)]" />
        <div className="absolute flex items-center justify-center">{renderPlayersInCircle()}</div>
        {/* Centre HUD */}
        <div className="absolute flex flex-col items-center justify-center w-[180px]">
          <div className="flex space-x-1 mb-3">{renderMissionDots()}</div>
          {failsNeeded(settings.playerCount, 4) === 2 && <span className="text-[10px] text-stone-400 mb-1">Quest 4 needs 2 Fails</span>}
          <div className="flex items-center space-x-1 mt-1">
            {[1,2,3,4,5].map(v => (
              <div key={v} className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${v <= roomData.voteTrack ? 'bg-red-600 text-white' : 'bg-stone-700 text-stone-400'}`}>{v}</div>
            ))}
          </div>
          <span className="text-[10px] text-stone-400 mt-2 uppercase text-center leading-tight">
            STATUS:<br /><span className="text-cyan-400">{roomData.status.replace(/_/g, ' ')}</span>
          </span>
        </div>
      </div>

      {/* Bottom action panel */}
      <div className={`relative z-20 bg-[#141211] border-t border-stone-800 px-4 pt-3 pb-4 shadow-[0_-10px_20px_rgba(0,0,0,0.8)] flex flex-col justify-start
        ${roomData.status === 'REVEAL' ? 'min-h-[220px]' : 'min-h-[130px]'}`}>

        {me.absent && (
          <div className="mb-3 pb-3 border-b border-stone-700 text-center">
            <p className="text-stone-300 text-sm mb-2">The game carried on without you.</p>
            <button onClick={() => play(join, me.id)} className="btn-game">I’m back</button>
          </div>
        )}
        {missing.map(p => (
          <div key={p.name} className="mb-3 pb-3 border-b border-stone-700 text-center text-sm text-stone-300">
            <span className="text-amber-500 font-bold">{p.name}</span> has left.{' '}
            {isHost ? (
              <>
                Wait for them to rejoin, or:
                <button onClick={() => play(continueWithout, p.name)} className="block w-full mt-2 min-h-11 rounded border border-amber-500 font-bold text-amber-400 hover:bg-amber-950">
                  Continue without {p.name}
                </button>
              </>
            ) : <>Waiting for them to rejoin, or for <span className="text-amber-500 font-bold">{hostName}</span> to continue without them.</>}
          </div>
        ))}

        {roomData.status === 'REVEAL' && renderRevealPanel()}

        {roomData.status === 'TEAM_PROPOSAL' && (
          <div className="text-center">
            {isLeader ? (
              <>
                {settings.targeting && (
                  <div className="mb-3">
                    <p className="text-stone-300 text-sm mb-1.5">Choose a quest</p>
                    <div className="flex gap-2">
                      {QUEST_SIZES[settings.playerCount].map((size, i) => (
                        <button
                          key={i}
                          onClick={() => chooseQuest(i + 1)}
                          disabled={!questAvailable(roomData.missionResults, i + 1)}
                          aria-pressed={currentRound === i + 1}
                          aria-label={`Quest ${i + 1}, ${size} knights`}
                          className={`flex-1 min-h-11 rounded-lg border-2 text-sm font-bold disabled:opacity-35 ${currentRound === i + 1 ? 'bg-amber-600 border-amber-300 text-white' : 'bg-stone-800 border-stone-600 text-stone-300'}`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <p className="text-stone-300 text-sm mb-3">Select <span className="text-amber-500 font-bold text-lg">{requiredKnights}</span> Knights for Quest {currentRound}.</p>
                <button
                  onClick={() => updateDoc(doc(db, 'rooms', roomCode), { status: 'VOTING', votes: {}, voteRevealed: false, voteAcks: [] })}
                  disabled={(roomData.proposedTeam || []).length !== requiredKnights}
                  className="w-full py-4 bg-amber-600 disabled:bg-stone-700 disabled:text-stone-500 text-white font-black rounded-lg uppercase tracking-widest transition-all">
                  Propose Team ({(roomData.proposedTeam || []).length}/{requiredKnights})
                </button>
              </>
            ) : (
              <p className="text-stone-400 text-sm">Waiting for <span className="text-amber-500 font-bold">{roomData.players[roomData.leaderIndex].name}</span> to propose a team…</p>
            )}
          </div>
        )}

        {/* VOTING — bottom strip shows status for all players */}
        {roomData.status === 'VOTING' && !showVoteReveal && (
          alreadyVoted
            ? renderVotingStatusStrip()
            : <p className="text-stone-400 text-sm text-center">Choose your vote above…</p>
        )}

        {/* QUEST — bottom strip */}
        {roomData.status === 'QUEST' && !showQuestReveal && (
          isOnQuestTeam
            ? (alreadyQuested
                ? renderQuestStatusStrip()
                : <p className="text-stone-400 text-sm text-center">Choose your card above…</p>)
            : renderQuestStatusStrip()
        )}

        {status === 'LADY' && (
          <div className="text-center">
            <h3 className="text-sky-300 font-bold mb-2">Lady of the Lake</h3>
            {!isLady ? (
              <p className="text-stone-300 text-sm">
                <span className="text-amber-500 font-bold">{roomData.ladyHolder}</span>
                {roomData.ladyTarget
                  ? <> is examining <span className="text-amber-500 font-bold">{roomData.ladyTarget}</span>…</>
                  : ' is choosing a player to examine…'}
              </p>
            ) : roomData.ladyTarget ? (
              <>
                <p className="text-stone-200 text-lg mb-1">
                  {roomData.ladyTarget} is{' '}
                  {roomData.players.find(p => p.name === roomData.ladyTarget).side === 'Good'
                    ? <span className="font-black text-blue-400">Good</span>
                    : <span className="font-black text-red-400">Evil</span>}
                </p>
                <p className="text-stone-400 text-sm mb-3">Only you can see this. Say what you like, but don’t show your screen.</p>
                <button onClick={() => play(ladyPass)} className="btn-game">Pass the Lady on</button>
              </>
            ) : (
              <>
                <p className="text-stone-300 text-sm mb-3">Tap a player to secretly learn their loyalty.</p>
                <button onClick={confirmPick} disabled={!targets.includes(picked)} className="btn-game">
                  {targets.includes(picked) ? `Examine ${picked}` : 'Examine'}
                </button>
              </>
            )}
          </div>
        )}

        {roomData.status === 'ASSASSIN' && (
          <div className="text-center">
            <h3 className="text-red-500 font-bold mb-2 tracking-widest">ASSASSINATION PHASE</h3>
            {isStriker
              ? <>
                  <p className="text-stone-300 text-sm mb-3">Tap the player you think is Merlin, then strike. You get one chance.</p>
                  <button onClick={confirmPick} disabled={!targets.includes(picked)} className="btn-game btn-game-danger">
                    {targets.includes(picked) ? `Assassinate ${picked}` : 'Assassinate'}
                  </button>
                </>
              : me.side === 'Evil'
                ? <p className="text-stone-400 text-sm italic">Discuss with your allies, then let the Assassin strike.</p>
                : <p className="text-stone-500 text-sm italic">Good has prevailed… but the Assassin lurks. Stay calm.</p>}
          </div>
        )}

        {roomData.status === 'GAME_OVER' && (
          <div className="text-center">
            <h2 className={`text-3xl font-black mb-1 tracking-widest uppercase ${roomData.winner === 'Evil' ? 'text-red-500' : 'text-blue-400'}`}>
              {roomData.winner} WINS!
            </h2>
            <p className="text-stone-400 text-sm mb-2">{roomData.reason}</p>
            {renderIdentityRevealPanel()}
            <button onClick={handleLeaveRealm} className="w-full mt-4 py-3 bg-stone-700 hover:bg-stone-600 border border-stone-500 text-white font-black uppercase tracking-widest rounded transition-colors">
              Leave Realm
            </button>
            {isHost && (
              <button onClick={endGame}
                className="w-full mt-2 py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black uppercase tracking-widest rounded transition-colors">
                Close Realm for Everyone
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
