import { useEffect, useState, useRef } from 'react';
import { db } from '../firebase';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';

const QUEST_MATRIX = {
  5:  [2, 3, 2, 3, 3],
  6:  [2, 3, 4, 3, 4],
  7:  [2, 3, 3, 4, 4],
  8:  [3, 4, 4, 5, 5],
  9:  [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5]
};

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

function computeKnowledge(me, allPlayers) {
  const knownEvil = new Set();
  const knownBlue = new Set();

  const evilRoles      = ['Assassin', 'Morgana', 'Mordred', 'Minion of Mordred', 'Minion', 'Oberon'];
  const evilNotMordred = ['Assassin', 'Morgana', 'Minion of Mordred', 'Minion', 'Oberon'];
  const evilVisibleToTeam = ['Assassin', 'Morgana', 'Mordred', 'Minion of Mordred', 'Minion'];

  allPlayers.forEach(p => {
    if (p.name === me.name) return; // skip self in evil/blue checks (self is handled separately)

    switch (me.role) {
      // ── MERLIN: sees all evil except Mordred ──────────────────────────────
      case 'Merlin':
        if (evilNotMordred.includes(p.role)) knownEvil.add(p.name);
        break;

      // ── PERCIVAL: sees Merlin + Morgana as "blue" (can't tell which is which)
      case 'Percival':
        if (p.role === 'Merlin' || p.role === 'Morgana') knownBlue.add(p.name);
        break;

      case 'Assassin':
      case 'Morgana':
      case 'Mordred':
      case 'Minion of Mordred':
      case 'Minion':
        if (evilVisibleToTeam.includes(p.role)) knownEvil.add(p.name);
        break;
      case 'Oberon':
        if (evilVisibleToTeam.includes(p.role)) knownEvil.add(p.name);
        break;
      case 'Loyal Servant of Arthur':
      case 'Servant':
      default:
        break;
    }
  });

  return { knownEvil, knownBlue };
}

function getRoleInfo(role) {
  switch (role) {
    case 'Merlin':
      return {
        title: 'Merlin',
        color: 'text-blue-300',
        border: 'border-blue-400',
        glow: 'shadow-[0_0_20px_rgba(59,130,246,0.6)]',
        badge: '🔮',
        description: 'You know all Evil agents — except Mordred. Guide the Good side without revealing yourself.',
      };
    case 'Percival':
      return {
        title: 'Percival',
        color: 'text-blue-300',
        border: 'border-blue-400',
        glow: 'shadow-[0_0_20px_rgba(59,130,246,0.6)]',
        badge: '🛡️',
        description: 'You can see Merlin and Morgana — but not which is which. Protect the real Merlin.',
      };
    case 'Loyal Servant of Arthur':
    case 'Servant':
      return {
        title: 'Loyal Servant',
        color: 'text-blue-300',
        border: 'border-blue-400',
        glow: 'shadow-[0_0_20px_rgba(59,130,246,0.4)]',
        badge: '⚔️',
        description: 'You have no special knowledge. Use your wits to find the Evil agents.',
      };
    case 'Assassin':
      return {
        title: 'Assassin',
        color: 'text-red-400',
        border: 'border-red-600',
        glow: 'shadow-[0_0_20px_rgba(220,38,38,0.7)]',
        badge: '🗡️',
        description: 'You know your Evil allies. If Good succeeds 3 quests, you get one chance to assassinate Merlin.',
      };
    case 'Morgana':
      return {
        title: 'Morgana',
        color: 'text-red-400',
        border: 'border-red-600',
        glow: 'shadow-[0_0_20px_rgba(220,38,38,0.7)]',
        badge: '🌙',
        description: 'You appear as Merlin to Percival. Mislead Good while coordinating with your Evil allies.',
      };
    case 'Mordred':
      return {
        title: 'Mordred',
        color: 'text-red-400',
        border: 'border-red-600',
        glow: 'shadow-[0_0_20px_rgba(220,38,38,0.7)]',
        badge: '💀',
        description: 'Merlin cannot see you. You know your Evil allies. Stay hidden and sow chaos.',
      };
    case 'Oberon':
      return {
        title: 'Oberon',
        color: 'text-red-400',
        border: 'border-red-600',
        glow: 'shadow-[0_0_20px_rgba(220,38,38,0.7)]',
        badge: '👁️',
        description: 'You are hidden from your Evil allies and they from you. Merlin can see you. Act alone.',
      };
    case 'Minion of Mordred':
    case 'Minion':
      return {
        title: 'Minion of Mordred',
        color: 'text-red-400',
        border: 'border-red-600',
        glow: 'shadow-[0_0_20px_rgba(220,38,38,0.7)]',
        badge: '🩸',
        description: 'You know your Evil allies. Sabotage quests and protect Merlin\'s secret.',
      };
    default:
      return {
        title: role,
        color: 'text-stone-300',
        border: 'border-stone-500',
        glow: '',
        badge: '❓',
        description: '',
      };
  }
}

export default function GameBoard({ roomCode, roomData, playerName }) {

  const me = roomData.players.find(p => p.name === playerName);
  if (!me) { window.location.reload(); return null; }

  const isHost          = me.isHost;
  const isLeader        = roomData.players[roomData.leaderIndex].name === playerName;
  const currentRound    = roomData.round;
  const requiredKnights = QUEST_MATRIX[roomData.settings.playerCount][currentRound - 1];
  const numPlayers      = roomData.players.length;
  const radius          = 130;

  const { knownEvil, knownBlue } = computeKnowledge(me, roomData.players);

  const [showSettings,    setShowSettings]    = useState(false);
  const [volume,          setVolume]          = useState(0.3);
  const [showVoteReveal,  setShowVoteReveal]  = useState(false);
  const [voteSummary,     setVoteSummary]     = useState(null);
  const [showQuestReveal, setShowQuestReveal] = useState(false);
  const [revealCards,     setRevealCards]     = useState([]);
  const [flippedIdx,      setFlippedIdx]      = useState(-1);
  const [questResult,     setQuestResult]     = useState(null);

  // Whether this player has clicked "I Understand" — used to show role image on avatar
  const hasAcknowledged = me.hasAcknowledged;

  const audioRef = useRef(null);

  useEffect(() => {
    audioRef.current = new Audio('/bgm.mp3');
    audioRef.current.loop   = true;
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

  useEffect(() => {
    if (!isHost) return;
    const evaluateGame = async () => {
      const ref = doc(db, 'rooms', roomCode);

      if (roomData.status === 'REVEAL' && roomData.players.every(p => p.hasAcknowledged)) {
        await updateDoc(ref, { status: 'TEAM_PROPOSAL', proposedTeam: [], votes: {} });
      }

      if (
        roomData.status === 'VOTING' &&
        roomData.votes &&
        Object.keys(roomData.votes).length === numPlayers &&
        !roomData.voteRevealed
      ) {
        await updateDoc(ref, { voteRevealed: true });
      }

      if (
        roomData.status === 'VOTING' &&
        roomData.voteRevealed &&
        roomData.voteAcknowledgedCount >= numPlayers
      ) {
        const approves = Object.values(roomData.votes).filter(v => v === 'Approve').length;
        if (approves > numPlayers / 2) {
          await updateDoc(ref, { status: 'QUEST', questCards: [], voteRevealed: false, voteAcknowledgedCount: 0 });
        } else {
          const newTrack = roomData.voteTrack + 1;
          if (newTrack === 5) {
            await updateDoc(ref, { status: 'GAME_OVER', winner: 'Evil', reason: '5 Rejected Teams', voteRevealed: false, voteAcknowledgedCount: 0 });
          } else {
            await updateDoc(ref, {
              status: 'TEAM_PROPOSAL', voteTrack: newTrack,
              leaderIndex: (roomData.leaderIndex + 1) % numPlayers,
              proposedTeam: [], votes: {}, voteRevealed: false, voteAcknowledgedCount: 0
            });
          }
        }
      }

      if (
        roomData.status === 'QUEST' &&
        roomData.questCards &&
        roomData.questCards.length === requiredKnights &&
        !roomData.questRevealed
      ) {
        await updateDoc(ref, { questRevealed: true });
      }

      if (
        roomData.status === 'QUEST' &&
        roomData.questRevealed &&
        roomData.questAcknowledgedCount >= numPlayers
      ) {
        const fails         = roomData.questCards.filter(c => c === 'Fail').length;
        const requiredFails = (roomData.settings.playerCount >= 7 && currentRound === 4) ? 2 : 1;
        const result        = fails >= requiredFails ? 'Fail' : 'Success';
        const newResults    = [...(roomData.missionResults || []), result];
        const goodWins      = newResults.filter(r => r === 'Success').length === 3;
        const evilWins      = newResults.filter(r => r === 'Fail').length === 3;

        if (goodWins) {
          await updateDoc(ref, { status: 'ASSASSIN', missionResults: newResults, questRevealed: false, questAcknowledgedCount: 0 });
        } else if (evilWins) {
          await updateDoc(ref, { status: 'GAME_OVER', winner: 'Evil', reason: '3 Failed Quests', missionResults: newResults, questRevealed: false, questAcknowledgedCount: 0 });
        } else {
          await updateDoc(ref, {
            status: 'TEAM_PROPOSAL', round: currentRound + 1, voteTrack: 0,
            leaderIndex: (roomData.leaderIndex + 1) % numPlayers,
            proposedTeam: [], votes: {}, questCards: [], missionResults: newResults,
            questRevealed: false, questAcknowledgedCount: 0
          });
        }
      }
    };
    evaluateGame();
  }, [roomData, isHost, roomCode, currentRound, requiredKnights, numPlayers]);

  useEffect(() => {
    if (roomData.status === 'VOTING' && roomData.voteRevealed && roomData.votes) {
      const approves = Object.values(roomData.votes).filter(v => v === 'Approve').length;
      setVoteSummary({ votes: roomData.votes, approved: approves > numPlayers / 2 });
      setShowVoteReveal(true);
    } else {
      setShowVoteReveal(false);
    }
  }, [roomData.voteRevealed]);

  useEffect(() => {
    if (roomData.status === 'QUEST' && roomData.questRevealed && roomData.questCards?.length) {
      const shuffled = [...roomData.questCards].sort(() => Math.random() - 0.5);
      const fails    = shuffled.filter(c => c === 'Fail').length;
      const req      = (roomData.settings.playerCount >= 7 && currentRound === 4) ? 2 : 1;
      setRevealCards(shuffled);
      setFlippedIdx(-1);
      setQuestResult(fails >= req ? 'Fail' : 'Success');
      setShowQuestReveal(true);
    } else {
      setShowQuestReveal(false);
    }
  }, [roomData.questRevealed]);

  const acknowledgeReveal = async () => {
    const updated = roomData.players.map(p =>
      p.name === playerName ? { ...p, hasAcknowledged: true } : p
    );
    await updateDoc(doc(db, 'rooms', roomCode), { players: updated });
  };

  const toggleTeamMember = async (targetName) => {
    if (!isLeader || roomData.status !== 'TEAM_PROPOSAL') return;
    let team = [...(roomData.proposedTeam || [])];
    if (team.includes(targetName)) {
      team = team.filter(n => n !== targetName);
    } else if (team.length < requiredKnights) {
      team.push(targetName);
    }
    await updateDoc(doc(db, 'rooms', roomCode), { proposedTeam: team });
  };

  const submitAction = async (field, value) => {
    if (field === 'questCards' && me.side === 'Good' && value === 'Fail')
      return alert('Good MUST play Success!');
    const update = {};
    if (field === 'votes')      update[`votes.${playerName}`] = value;
    if (field === 'questCards') update['questCards'] = [...(roomData.questCards || []), value];
    await updateDoc(doc(db, 'rooms', roomCode), update);
  };

  const acknowledgeVoteReveal = async () => {
    await updateDoc(doc(db, 'rooms', roomCode), {
      voteAcknowledgedCount: (roomData.voteAcknowledgedCount || 0) + 1
    });
    setShowVoteReveal(false);
  };

  const acknowledgeQuestReveal = async () => {
    await updateDoc(doc(db, 'rooms', roomCode), {
      questAcknowledgedCount: (roomData.questAcknowledgedCount || 0) + 1
    });
    setShowQuestReveal(false);
  };

  const executeAssassination = async (targetName) => {
    if (me.role !== 'Assassin') return;
    const target = roomData.players.find(p => p.name === targetName);
    const winner = target.role === 'Merlin' ? 'Evil' : 'Good';
    const reason = target.role === 'Merlin' ? 'Merlin was Assassinated!' : 'Assassin missed Merlin.';
    await updateDoc(doc(db, 'rooms', roomCode), { status: 'GAME_OVER', winner, reason });
  };

  const handleLeaveRealm = async () => {
    if (isHost) {
      await deleteDoc(doc(db, 'rooms', roomCode));
    } else {
      const updated = roomData.players.filter(p => p.name !== playerName);
      await updateDoc(doc(db, 'rooms', roomCode), { players: updated });
    }
  };

  const renderPlayersInCircle = () => {
    return roomData.players.map((p, i) => {
      const angle        = (i * (360 / numPlayers)) * (Math.PI / 180);
      const x            = Math.sin(angle) * radius;
      const y            = -Math.cos(angle) * radius;
      const isProposed   = (roomData.proposedTeam || []).includes(p.name);
      const isLeaderIcon = roomData.players[roomData.leaderIndex].name === p.name;
      const isSelf       = p.name === playerName;

      const thisIsKnownEvil  = knownEvil.has(p.name);
      const thisIsKnownBlue  = knownBlue.has(p.name);

      let borderClass = 'border-stone-400';
      let glowClass   = '';
      if (isSelf) {
        borderClass = me.side === 'Evil' ? 'border-red-500'  : 'border-blue-400';
        glowClass   = me.side === 'Evil'
          ? 'shadow-[0_0_12px_rgba(220,38,38,0.7)]'
          : 'shadow-[0_0_12px_rgba(59,130,246,0.6)]';
      } else if (thisIsKnownEvil) {
        borderClass = 'border-red-600';
        glowClass   = 'shadow-[0_0_15px_rgba(220,38,38,0.8)]';
      } else if (thisIsKnownBlue) {
        borderClass = 'border-blue-400';
        glowClass   = 'shadow-[0_0_15px_rgba(59,130,246,0.7)]';
      }

      const avatarSrc = isSelf && hasAcknowledged
        ? (ROLE_IMAGES[me.role] || '/Avatar.png')
        : '/Avatar.png';

      const clickable =
        (roomData.status === 'ASSASSIN' && me.role === 'Assassin' && !isSelf) ||
        (roomData.status === 'TEAM_PROPOSAL' && isLeader);

      return (
        <div
          key={p.name}
          onClick={() => {
            if (roomData.status === 'ASSASSIN' && me.role === 'Assassin') executeAssassination(p.name);
            else toggleTeamMember(p.name);
          }}
          className={`absolute flex flex-col items-center justify-center transition-all
            ${isProposed ? 'scale-110 drop-shadow-[0_0_15px_#06b6d4]' : 'scale-100'}
            ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
          style={{ transform: `translate(${x}px, ${y}px)` }}
        >
          {isLeaderIcon && <div className="absolute -top-4 text-xl z-20">👑</div>}
          <div className={`w-14 h-14 rounded-full border-[3px] ${borderClass} ${glowClass} relative overflow-hidden`}>
            <img src={avatarSrc} alt={p.name} className="w-full h-full object-cover object-top" />
            {isProposed && <div className="absolute inset-0 bg-cyan-500/30" />}
          </div>
          <span className="bg-black/80 text-stone-200 text-[10px] px-2 py-0.5 rounded mt-1 border border-stone-600 font-bold uppercase truncate max-w-[70px]">
            {p.name}
          </span>
        </div>
      );
    });
  };

  const renderMissionDots = () => {
    return QUEST_MATRIX[roomData.settings.playerCount].map((req, i) => {
      const res       = (roomData.missionResults || [])[i];
      const isCurrent = currentRound === i + 1;
      if (res === 'Success') {
        return (
          <div key={i} className={`w-8 h-8 rounded-full overflow-hidden border-2 border-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)] ${isCurrent ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}>
            <img src="/BlueIndicator.png" alt="Success" className="w-full h-full object-cover" />
          </div>
        );
      }
      if (res === 'Fail') {
        return (
          <div key={i} className={`w-8 h-8 rounded-full overflow-hidden border-2 border-red-500 shadow-[0_0_8px_rgba(220,38,38,0.6)] ${isCurrent ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}>
            <img src="/RedIndicator.png" alt="Fail" className="w-full h-full object-cover" />
          </div>
        );
      }
      return (
        <div key={i} className={`w-8 h-8 rounded-full border-2 border-stone-500 bg-stone-800 flex items-center justify-center text-xs font-bold text-stone-300 ${isCurrent ? 'ring-2 ring-amber-400 animate-pulse' : ''}`}>
          {req}
        </div>
      );
    });
  };

  const RevealPanel = () => {
    const info = getRoleInfo(me.role);

    // Players that should be highlighted to me
    const highlightedPlayers = roomData.players.filter(p => {
      if (p.name === me.name) return false;
      return knownEvil.has(p.name) || knownBlue.has(p.name);
    });

    return (
      <div className="flex flex-col h-full overflow-y-auto">
        {/* Role card */}
        <div className="flex gap-3 mb-3">
          {/* Portrait */}
          <div className={`flex-shrink-0 w-20 h-24 rounded-xl overflow-hidden border-2 ${info.border} ${info.glow}`}>
            <img
              src={ROLE_IMAGES[me.role] || '/Avatar.png'}
              alt={me.role}
              className="w-full h-full object-cover object-top"
            />
          </div>
          {/* Role info */}
          <div className="flex flex-col justify-center flex-1 min-w-0">
            <div className="flex items-center gap-1 mb-1">
              <span className="text-lg">{info.badge}</span>
              <span className={`font-black text-sm uppercase tracking-widest ${info.color}`}>
                {info.title}
              </span>
            </div>
            <p className="text-stone-400 text-[10px] leading-relaxed">{info.description}</p>
          </div>
        </div>

        {highlightedPlayers.length > 0 && (
          <div className="mb-3">
            <p className="text-[9px] text-stone-500 uppercase tracking-widest font-bold mb-2">
              {me.role === 'Percival' ? 'Merlin & Morgana (you cannot tell which):' : 'Known to you:'}
            </p>
            <div className="flex flex-wrap gap-2">
              {highlightedPlayers.map(p => {
                const isEvil = knownEvil.has(p.name);
                const img    = ROLE_IMAGES[p.role] || '/Avatar.png';
                return (
                  <div key={p.name} className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full overflow-hidden border-2
                      ${isEvil
                        ? 'border-red-500 shadow-[0_0_10px_rgba(220,38,38,0.7)]'
                        : 'border-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.7)]'}`}>
                      <img src={img} alt={p.name} className="w-full h-full object-cover object-top" />
                    </div>
                    <span className={`text-[8px] font-black mt-0.5 uppercase
                      ${isEvil ? 'text-red-400' : 'text-blue-300'}`}>
                      {p.name}
                    </span>
                    {/* Percival sees both as blue — no role label */}
                    {me.role !== 'Percival' && (
                      <span className={`text-[7px] ${isEvil ? 'text-red-600' : 'text-blue-500'}`}>
                        {p.role}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {hasAcknowledged ? (
          <p className="text-stone-500 text-xs italic text-center mt-1">Awaiting other knights…</p>
        ) : (
          <button
            onClick={acknowledgeReveal}
            className={`w-full py-3 font-black rounded-lg uppercase tracking-widest transition-all active:scale-95 border-2 text-sm
              ${me.side === 'Evil'
                ? 'bg-red-900/80 border-red-600 text-red-200 shadow-[0_0_15px_rgba(220,38,38,0.4)] hover:bg-red-800'
                : 'bg-blue-900/80 border-blue-500 text-blue-200 shadow-[0_0_15px_rgba(59,130,246,0.4)] hover:bg-blue-800'}`}
          >
            I Understand
          </button>
        )}
      </div>
    );
  };

  const VoteRevealOverlay = () => {
    if (!showVoteReveal || !voteSummary) return null;
    const approveCount = Object.values(voteSummary.votes).filter(v => v === 'Approve').length;
    const rejectCount  = numPlayers - approveCount;
    return (
      <div className="absolute inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-6 backdrop-blur-sm">
        <h2 className="text-amber-500 font-black text-xl tracking-widest uppercase mb-1">Votes Revealed</h2>
        <p className={`text-sm font-black tracking-widest mb-5 ${voteSummary.approved ? 'text-blue-400' : 'text-red-400'}`}>
          Team {voteSummary.approved ? 'APPROVED' : 'REJECTED'}
        </p>
        <div className="flex gap-8 mb-6">
          <div className="flex flex-col items-center">
            <img src="/Accept.png" alt="Approve" className="w-12 h-12 object-contain mb-1" />
            <span className="text-blue-400 font-black text-2xl">{approveCount}</span>
            <span className="text-stone-400 text-[10px] uppercase tracking-widest">Approve</span>
          </div>
          <div className="flex flex-col items-center">
            <img src="/Reject.png" alt="Reject" className="w-12 h-12 object-contain mb-1" />
            <span className="text-red-400 font-black text-2xl">{rejectCount}</span>
            <span className="text-stone-400 text-[10px] uppercase tracking-widest">Reject</span>
          </div>
        </div>
        <div className="w-full max-w-xs space-y-2 mb-6">
          {roomData.players.map(p => {
            const vote     = voteSummary.votes[p.name];
            const approved = vote === 'Approve';
            return (
              <div key={p.name} className="flex items-center justify-between bg-stone-900/80 border border-stone-700 rounded-lg px-4 py-2">
                <span className="text-stone-200 font-bold text-sm uppercase tracking-wide">{p.name}</span>
                <div className="flex items-center gap-2">
                  <img src={approved ? '/Accept.png' : '/Reject.png'} alt={vote} className="w-6 h-6 object-contain" />
                  <span className={`text-xs font-black ${approved ? 'text-blue-400' : 'text-red-400'}`}>{vote}</span>
                </div>
              </div>
            );
          })}
        </div>
        <button
          onClick={acknowledgeVoteReveal}
          className="w-full max-w-xs py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] active:scale-95 transition-all"
        >
          Continue
        </button>
      </div>
    );
  };

  const QuestRevealOverlay = () => {
    if (!showQuestReveal) return null;
    const allFlipped = flippedIdx >= revealCards.length - 1;
    return (
      <div className="absolute inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-6 backdrop-blur-sm">
        <h2 className="text-amber-500 font-black text-xl tracking-widest uppercase mb-1">Quest Cards</h2>
        <p className="text-stone-400 text-xs mb-6 tracking-widest">
          {allFlipped ? (questResult === 'Success' ? '🛡️ Quest Succeeded!' : '💀 Quest Failed!') : 'Tap a card to reveal it'}
        </p>
        <div className="flex gap-3 flex-wrap justify-center mb-8">
          {revealCards.map((card, idx) => {
            const isFlipped = idx <= flippedIdx;
            const isSuccess = card === 'Success';
            return (
              <div
                key={idx}
                onClick={() => { if (idx === flippedIdx + 1) setFlippedIdx(idx); }}
                className={`w-16 h-24 rounded-xl border-2 overflow-hidden shadow-lg transition-all duration-500 cursor-pointer
                  ${isFlipped
                    ? (isSuccess ? 'border-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.6)]' : 'border-red-500 shadow-[0_0_15px_rgba(220,38,38,0.6)]')
                    : 'border-stone-600 bg-stone-800 hover:border-amber-500'}
                  ${idx === flippedIdx + 1 ? 'animate-pulse' : ''}`}
              >
                {isFlipped ? (
                  <img src={isSuccess ? '/Success.png' : '/Fail.png'} alt={card} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-stone-700 to-stone-900">
                    <img src="/CardReveal.png" alt="Hidden" className="w-full h-full object-cover opacity-60" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {allFlipped && (
          <div className={`w-full max-w-xs text-center rounded-xl border-2 py-3 mb-6 font-black text-lg tracking-widest uppercase
            ${questResult === 'Success' ? 'bg-blue-900/60 border-blue-400 text-blue-300 shadow-[0_0_20px_rgba(59,130,246,0.4)]' : 'bg-red-900/60 border-red-500 text-red-300 shadow-[0_0_20px_rgba(220,38,38,0.4)]'}`}>
            {questResult === 'Success' ? '🛡️ Quest Succeeded!' : '⚔️ Quest Failed!'}
          </div>
        )}
        {allFlipped && (
          <button onClick={acknowledgeQuestReveal}
            className="w-full max-w-xs py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] active:scale-95 transition-all">
            Continue
          </button>
        )}
      </div>
    );
  };

  const IdentityRevealPanel = () => (
    <div className="mt-3">
      <h3 className="text-amber-500 font-black text-xs tracking-widest uppercase text-center mb-3">All Identities Revealed</h3>
      <div className="flex flex-wrap justify-center gap-2">
        {roomData.players.map(p => {
          const img    = ROLE_IMAGES[p.role] || '/Avatar.png';
          const isGood = p.side === 'Good';
          return (
            <div key={p.name} className="flex flex-col items-center w-14">
              <div className={`w-14 h-14 rounded-full border-2 overflow-hidden shadow-md
                ${isGood ? 'border-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'border-red-500 shadow-[0_0_8px_rgba(220,38,38,0.5)]'}`}>
                <img src={img} alt={p.role} className="w-full h-full object-cover object-top" />
              </div>
              <span className="text-[9px] font-bold text-stone-300 mt-1 text-center leading-tight truncate w-full uppercase">{p.name}</span>
              <span className={`text-[8px] font-black tracking-wide truncate w-full text-center ${isGood ? 'text-blue-400' : 'text-red-400'}`}>{p.role}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[url('/room-bg.png')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-black/60" />

      {showSettings && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1a1c1a] border-2 border-stone-600 rounded-xl p-6 w-full max-w-[300px] shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-amber-500 font-bold tracking-widest uppercase">Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-stone-400 hover:text-white font-bold text-xl">✕</button>
            </div>
            <div className="mb-8">
              <label className="text-stone-300 text-sm font-bold mb-3 block">Music Volume: {Math.round(volume * 100)}%</label>
              <input type="range" min="0" max="1" step="0.05" value={volume} onChange={handleVolumeChange} className="w-full accent-cyan-500 cursor-pointer" />
            </div>
            <button onClick={handleLeaveRealm} className="w-full py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black uppercase tracking-widest rounded shadow-[0_0_15px_rgba(220,38,38,0.4)] transition-colors">
              {isHost ? 'Abandon Realm' : 'Leave Realm'}
            </button>
          </div>
        </div>
      )}

      <VoteRevealOverlay />
      <QuestRevealOverlay />

      <div className="relative z-10 p-4 flex justify-between items-center text-stone-300 text-xs font-mono">
        <button onClick={() => setShowSettings(true)} className="text-amber-500 text-2xl font-black hover:text-amber-400">⮑</button>
        <div className="flex space-x-4">
          <span className="underline cursor-pointer hover:text-white" onClick={() => navigator.clipboard.writeText(roomCode)}>Copy pin-code</span>
          <span>|</span>
          <span className="font-bold text-white">{roomCode}</span>
        </div>
        <button onClick={() => setShowSettings(true)} className="text-stone-400 hover:text-cyan-400 text-2xl transition-colors">⚙</button>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="absolute w-[320px] h-[320px] rounded-full border-4 border-stone-600/50 bg-black/40 shadow-[inset_0_0_50px_rgba(0,0,0,0.8)]" />
        <div className="absolute flex items-center justify-center">
          {renderPlayersInCircle()}
        </div>

        <div className="absolute flex flex-col items-center justify-center w-[180px]">
          <div className="flex space-x-1 mb-3">{renderMissionDots()}</div>
          {roomData.settings.playerCount >= 7 && <span className="text-[10px] text-stone-400 mb-1">Round 4 needs 2 Fails</span>}
          <div className="flex items-center space-x-1 mt-1">
            {[1,2,3,4,5].map(v => (
              <div key={v} className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold
                ${v <= roomData.voteTrack ? 'bg-red-600 text-white' : 'bg-stone-700 text-stone-400'}`}>
                {v}
              </div>
            ))}
          </div>
          <span className="text-[10px] text-stone-400 mt-2 uppercase text-center leading-tight">
            STATUS:<br /><span className="text-cyan-400">{roomData.status.replace(/_/g, ' ')}</span>
          </span>
        </div>
      </div>

      <div className={`relative z-20 bg-[#141211] border-t border-stone-800 px-4 pt-3 pb-4 shadow-[0_-10px_20px_rgba(0,0,0,0.8)]
        ${roomData.status === 'REVEAL' ? 'min-h-[220px]' : 'min-h-[140px]'} flex flex-col justify-start`}>

        {roomData.status === 'REVEAL' && <RevealPanel />}

        {roomData.status === 'TEAM_PROPOSAL' && (
          <div className="text-center">
            {isLeader ? (
              <>
                <p className="text-stone-300 text-sm mb-4">
                  Select <span className="text-amber-500 font-bold text-lg">{requiredKnights}</span> Knights for the Quest.
                </p>
                <button
                  onClick={() => updateDoc(doc(db, 'rooms', roomCode), { status: 'VOTING', votes: {}, voteRevealed: false, voteAcknowledgedCount: 0 })}
                  disabled={(roomData.proposedTeam || []).length !== requiredKnights}
                  className="w-full py-4 bg-amber-600 disabled:bg-stone-700 disabled:text-stone-500 text-white font-black rounded-lg uppercase tracking-widest transition-all">
                  Propose Team ({(roomData.proposedTeam || []).length}/{requiredKnights})
                </button>
              </>
            ) : (
              <p className="text-stone-400">
                Waiting for Leader (<span className="text-amber-500 font-bold">{roomData.players[roomData.leaderIndex].name}</span>) to propose a team…
              </p>
            )}
          </div>
        )}

        {roomData.status === 'VOTING' && !showVoteReveal && (
          <div className="text-center">
            <p className="text-stone-300 text-sm mb-2">
              Proposed Team: <span className="text-cyan-400 font-bold">{(roomData.proposedTeam || []).join(', ')}</span>
            </p>
            <p className="text-stone-400 text-xs mb-4">Votes cast: {Object.keys(roomData.votes || {}).length}/{numPlayers}</p>
            {roomData.votes?.[playerName] ? (
              <p className="text-stone-500 text-sm italic">Vote cast. Waiting for others…</p>
            ) : (
              <div className="flex gap-4">
                <button onClick={() => submitAction('votes', 'Approve')}
                  className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 rounded-lg font-black text-white shadow-[0_0_15px_rgba(37,99,235,0.4)] tracking-widest flex items-center justify-center gap-2">
                  <img src="/Accept.png" alt="" className="w-5 h-5 object-contain" /> APPROVE
                </button>
                <button onClick={() => submitAction('votes', 'Reject')}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-500 rounded-lg font-black text-white shadow-[0_0_15px_rgba(220,38,38,0.4)] tracking-widest flex items-center justify-center gap-2">
                  <img src="/Reject.png" alt="" className="w-5 h-5 object-contain" /> REJECT
                </button>
              </div>
            )}
          </div>
        )}

        {roomData.status === 'QUEST' && !showQuestReveal && (
          <div className="text-center">
            {(roomData.proposedTeam || []).includes(playerName) ? (
              <>
                <p className="text-stone-300 text-sm mb-2">You are on the Quest.</p>
                <p className="text-stone-500 text-xs mb-4">Cards submitted: {(roomData.questCards || []).length}/{requiredKnights}</p>
                {roomData[`questSubmitted_${playerName}`] ? (
                  <p className="text-stone-500 text-sm italic">Card submitted. Awaiting others…</p>
                ) : (
                  <div className="flex gap-4">
                    <button onClick={async () => {
                      await submitAction('questCards', 'Success');
                      await updateDoc(doc(db, 'rooms', roomCode), { [`questSubmitted_${playerName}`]: true });
                    }} className="flex-1 py-5 bg-blue-600 hover:bg-blue-500 rounded-lg font-black text-white shadow-[0_0_20px_rgba(37,99,235,0.6)] border border-blue-400 tracking-widest flex items-center justify-center gap-2">
                      <img src="/Success.png" alt="" className="w-6 h-6 object-contain" /> SUCCESS
                    </button>
                    {me.side === 'Evil' && (
                      <button onClick={async () => {
                        await submitAction('questCards', 'Fail');
                        await updateDoc(doc(db, 'rooms', roomCode), { [`questSubmitted_${playerName}`]: true });
                      }} className="flex-1 py-5 bg-red-600 hover:bg-red-500 rounded-lg font-black text-white shadow-[0_0_20px_rgba(220,38,38,0.6)] border border-red-400 tracking-widest flex items-center justify-center gap-2">
                        <img src="/Fail.png" alt="" className="w-6 h-6 object-contain" /> FAIL
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="text-stone-500 italic">The Quest is underway. Await their return…</p>
            )}
          </div>
        )}

        {roomData.status === 'ASSASSIN' && (
          <div className="text-center">
            <h3 className="text-red-500 font-bold mb-2 tracking-widest">ASSASSINATION PHASE</h3>
            {me.role === 'Assassin'
              ? <p className="text-stone-300 text-sm">Tap a player on the board to assassinate who you think is Merlin.</p>
              : me.side === 'Evil'
                ? <p className="text-stone-400 text-sm italic">Discuss with your allies, then let the Assassin strike.</p>
                : <p className="text-stone-500 text-sm italic">Good has prevailed… but the Assassin lurks. Stay calm.</p>
            }
          </div>
        )}

        {roomData.status === 'GAME_OVER' && (
          <div className="text-center">
            <h2 className={`text-3xl font-black mb-1 tracking-widest uppercase ${roomData.winner === 'Evil' ? 'text-red-500' : 'text-blue-400'}`}>
              {roomData.winner} WINS!
            </h2>
            <p className="text-stone-400 text-sm mb-2">{roomData.reason}</p>
            <IdentityRevealPanel />
            {isHost && (
              <button onClick={() => deleteDoc(doc(db, 'rooms', roomCode))}
                className="w-full mt-4 py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black uppercase tracking-widest rounded shadow-[0_0_15px_rgba(220,38,38,0.4)] transition-colors">
                Destroy Realm (End Game)
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}