import { useEffect, useState, useRef } from 'react';
import { db } from '../firebase';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';

const QUEST_MATRIX = {
  5: [2, 3, 2, 3, 3],
  6: [2, 3, 4, 3, 4],
  7: [2, 3, 3, 4, 4],
  8: [3, 4, 4, 5, 5],
  9: [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5]
};

export default function GameBoard({ roomCode, roomData, playerName }) {

  const me = roomData.players.find(p => p.name === playerName);
  if (!me) {
    window.location.reload();
    return null; 
  }

  const isHost = me.isHost;
  const isLeader = roomData.players[roomData.leaderIndex].name === playerName;
  const currentRound = roomData.round;
  const requiredKnights = QUEST_MATRIX[roomData.settings.playerCount][currentRound - 1];

  const radius = 130; 
  const numPlayers = roomData.players.length;
  const [showSettings, setShowSettings] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const audioRef = useRef(null);

  useEffect(() => {
    audioRef.current = new Audio('/bgm.mp3');
    audioRef.current.loop = true;
    audioRef.current.volume = volume;

    const playPromise = audioRef.current.play();
    if (playPromise !== undefined) {
      playPromise.catch(error => console.log("Audio autoplay was prevented:", error));
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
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

      if (roomData.status === 'VOTING' && roomData.votes && Object.keys(roomData.votes).length === numPlayers) {
        const approves = Object.values(roomData.votes).filter(v => v === 'Approve').length;
        if (approves > numPlayers / 2) {
          await updateDoc(ref, { status: 'QUEST', questCards: [] });
        } else {
          const newTrack = roomData.voteTrack + 1;
          if (newTrack === 5) {
            await updateDoc(ref, { status: 'GAME_OVER', winner: 'Evil', reason: '5 Rejected Teams' });
          } else {
            await updateDoc(ref, { 
              status: 'TEAM_PROPOSAL', 
              voteTrack: newTrack, 
              leaderIndex: (roomData.leaderIndex + 1) % numPlayers,
              proposedTeam: [], 
              votes: {}
            });
          }
        }
      }

      if (roomData.status === 'QUEST' && roomData.questCards && roomData.questCards.length === requiredKnights) {
        const fails = roomData.questCards.filter(c => c === 'Fail').length;
        const requiredFails = (roomData.settings.playerCount >= 7 && currentRound === 4) ? 2 : 1;
        const result = fails >= requiredFails ? 'Fail' : 'Success';
        
        const newResults = [...(roomData.missionResults || []), result];
        const goodWins = newResults.filter(r => r === 'Success').length === 3;
        const evilWins = newResults.filter(r => r === 'Fail').length === 3;

        if (goodWins) {
          await updateDoc(ref, { status: 'ASSASSIN', missionResults: newResults });
        } else if (evilWins) {
          await updateDoc(ref, { status: 'GAME_OVER', winner: 'Evil', reason: '3 Failed Quests', missionResults: newResults });
        } else {
          await updateDoc(ref, {
            status: 'TEAM_PROPOSAL', round: currentRound + 1, voteTrack: 0,
            leaderIndex: (roomData.leaderIndex + 1) % numPlayers,
            proposedTeam: [], votes: {}, questCards: [], missionResults: newResults
          });
        }
      }
    };
    evaluateGame();
  }, [roomData, isHost, roomCode, currentRound, requiredKnights, numPlayers]);

  const acknowledgeReveal = async () => {
    const updated = roomData.players.map(p => p.name === playerName ? { ...p, hasAcknowledged: true } : p);
    await updateDoc(doc(db, 'rooms', roomCode), { players: updated });
  };

  const toggleTeamMember = async (targetName) => {
    if (!isLeader || roomData.status !== 'TEAM_PROPOSAL') return;
    let team = roomData.proposedTeam || [];
    if (team.includes(targetName)) {
      team = team.filter(n => n !== targetName);
    } else if (team.length < requiredKnights) {
      team.push(targetName);
    }
    await updateDoc(doc(db, 'rooms', roomCode), { proposedTeam: team });
  };

  const submitAction = async (field, value) => {
    if (field === 'questCards' && me.side === 'Good' && value === 'Fail') return alert("Good MUST play Success!");
    const update = {};
    if (field === 'votes') update[`votes.${playerName}`] = value;
    if (field === 'questCards') update['questCards'] = [...(roomData.questCards || []), value];
    await updateDoc(doc(db, 'rooms', roomCode), update);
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
      const angle = (i * (360 / numPlayers)) * (Math.PI / 180);
      const x = Math.sin(angle) * radius;
      const y = -Math.cos(angle) * radius;
      
      const isProposed = (roomData.proposedTeam || []).includes(p.name);
      const isLeaderIcon = roomData.players[roomData.leaderIndex].name === p.name;
      
      let isKnownEvil = false;
      if (me.role === 'Merlin') {
        isKnownEvil = ['Assassin', 'Morgana', 'Oberon', 'Minion of Mordred'].includes(p.role);
      } else if (me.side === 'Evil' && me.role !== 'Oberon') {
        isKnownEvil = p.name !== me.name && ['Assassin', 'Morgana', 'Mordred', 'Minion of Mordred'].includes(p.role);
      }

      return (
        <div 
          key={p.name} 
          onClick={() => roomData.status === 'ASSASSIN' ? executeAssassination(p.name) : toggleTeamMember(p.name)}
          className={`absolute flex flex-col items-center justify-center cursor-pointer transition-all ${isProposed ? 'scale-110 drop-shadow-[0_0_15px_#06b6d4]' : 'scale-100'}`}
          style={{ transform: `translate(${x}px, ${y}px)` }}
        >
          {isLeaderIcon && <div className="absolute -top-4 text-xl z-20">👑</div>}
          <div className={`w-14 h-14 rounded-full border-[3px] shadow-lg relative overflow-hidden ${isKnownEvil ? 'border-red-600 shadow-[0_0_15px_rgba(220,38,38,0.8)]' : 'border-stone-400'}`}>
            <img src="/Avatar.png" alt={p.name} className="w-full h-full object-cover" />
            {isProposed && <div className="absolute inset-0 bg-cyan-500/30"></div>}
          </div>
          <span className="bg-black/80 text-stone-200 text-[10px] px-2 py-0.5 rounded mt-1 border border-stone-600 font-bold uppercase truncate max-w-[70px]">
            {p.name}
          </span>
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-[url('/room-bg.png')] bg-cover bg-center relative">
      <div className="absolute inset-0 bg-black/60"></div>
      
      {showSettings && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#1a1c1a] border-2 border-stone-600 rounded-xl p-6 w-full max-w-[300px] shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-amber-500 font-bold tracking-widest uppercase">Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-stone-400 hover:text-white font-bold text-xl">✕</button>
            </div>
            
            <div className="mb-8">
              <label className="text-stone-300 text-sm font-bold mb-3 block">Music Volume: {Math.round(volume * 100)}%</label>
              <input 
                type="range" 
                min="0" max="1" step="0.05" 
                value={volume} 
                onChange={handleVolumeChange}
                className="w-full accent-cyan-500 cursor-pointer"
              />
            </div>

            <button 
              onClick={handleLeaveRealm}
              className="w-full py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black uppercase tracking-widest rounded shadow-[0_0_15px_rgba(220,38,38,0.4)] transition-colors"
            >
              {isHost ? 'Abandon Realm' : 'Leave Realm'}
            </button>
          </div>
        </div>
      )}

      <div className="relative z-10 p-4 flex justify-between items-center text-stone-300 text-xs font-mono">
        <button onClick={() => setShowSettings(true)} className="text-amber-500 text-2xl font-black hover:text-amber-400">⮑</button>
        <div className="flex space-x-4">
          <span className="underline cursor-pointer hover:text-white" onClick={() => navigator.clipboard.writeText(roomCode)}>Copy pin-code</span>
          <span>|</span>
          <span className="font-bold text-white">{roomCode}</span>
        </div>
        <button onClick={() => setShowSettings(true)} className="text-stone-400 hover:text-cyan-400 text-2xl transition-colors">
          ⚙
        </button>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="absolute w-[320px] h-[320px] rounded-full border-4 border-stone-600/50 bg-black/40 shadow-[inset_0_0_50px_rgba(0,0,0,0.8)]"></div>
        <div className="absolute flex items-center justify-center">
           {renderPlayersInCircle()}
        </div>

        <div className="absolute flex flex-col items-center justify-center w-[180px]">
           <div className="flex space-x-1 mb-4">
              {QUEST_MATRIX[roomData.settings.playerCount].map((req, i) => {
                 const res = (roomData.missionResults || [])[i];
                 let bg = "bg-stone-800 border-stone-500";
                 let icon = req;
                 if (res === 'Success') { bg = "bg-blue-600 border-blue-400"; icon = '🛡️'; }
                 if (res === 'Fail') { bg = "bg-red-600 border-red-900"; icon = '⚔️'; }
                 if (currentRound === i + 1) bg += " ring-2 ring-amber-400 animate-pulse";
                 
                 return (
                   <div key={i} className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold text-white ${bg}`}>
                     {icon}
                   </div>
                 );
              })}
           </div>
           {roomData.settings.playerCount >= 7 && <span className="text-[10px] text-stone-400 mb-2">Round 4 Fails req: 2</span>}
           <div className="flex items-center space-x-1 mt-2">
              {[1,2,3,4,5].map(v => (
                 <div key={v} className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${v <= roomData.voteTrack ? 'bg-red-600 text-white' : 'bg-stone-700 text-stone-400'}`}>
                   {v}
                 </div>
              ))}
           </div>
           <span className="text-[10px] text-stone-400 mt-1 uppercase text-center leading-tight mt-3">STATUS: <br/> <span className="text-cyan-400">{roomData.status.replace('_', ' ')}</span></span>
        </div>
      </div>

      <div className="relative z-20 bg-[#141211] border-t border-stone-800 p-4 min-h-[140px] flex flex-col justify-center shadow-[0_-10px_20px_rgba(0,0,0,0.8)]">
        
        {roomData.status === 'REVEAL' && (
          <div className="text-center">
            <h3 className="text-amber-500 font-bold mb-4 tracking-widest uppercase">Your Role: {me.role}</h3>
            {me.hasAcknowledged ? (
              <p className="text-stone-500 text-sm italic">Awaiting other knights...</p>
            ) : (
              <button onClick={acknowledgeReveal} className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-lg uppercase tracking-widest shadow-[0_0_15px_rgba(8,145,178,0.5)] transition-all">I Understand</button>
            )}
          </div>
        )}

        {roomData.status === 'TEAM_PROPOSAL' && (
          <div className="text-center">
            {isLeader ? (
              <>
                <p className="text-stone-300 text-sm mb-4">Select <span className="text-amber-500 font-bold text-lg">{requiredKnights}</span> Knights for the Quest.</p>
                <button 
                  onClick={() => updateDoc(doc(db, 'rooms', roomCode), { status: 'VOTING', votes: {} })} 
                  disabled={(roomData.proposedTeam || []).length !== requiredKnights}
                  className="w-full py-4 bg-amber-600 disabled:bg-stone-700 disabled:text-stone-500 text-white font-black rounded-lg uppercase tracking-widest transition-all"
                >
                  Propose Team
                </button>
              </>
            ) : (
              <p className="text-stone-400">Waiting for Leader (<span className="text-amber-500 font-bold">{roomData.players[roomData.leaderIndex].name}</span>) to propose team...</p>
            )}
          </div>
        )}

        {roomData.status === 'VOTING' && (
          <div className="text-center">
            <p className="text-stone-300 text-sm mb-4">Vote on the proposed team.</p>
            {roomData.votes?.[playerName] ? (
              <p className="text-stone-500 text-sm italic">Vote cast. Waiting for others...</p>
            ) : (
              <div className="flex gap-4">
                <button onClick={() => submitAction('votes', 'Approve')} className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 rounded-lg font-black text-white shadow-[0_0_15px_rgba(37,99,235,0.4)] tracking-widest">APPROVE</button>
                <button onClick={() => submitAction('votes', 'Reject')} className="flex-1 py-4 bg-red-600 hover:bg-red-500 rounded-lg font-black text-white shadow-[0_0_15px_rgba(220,38,38,0.4)] tracking-widest">REJECT</button>
              </div>
            )}
          </div>
        )}

        {roomData.status === 'QUEST' && (
          <div className="text-center">
            {(roomData.proposedTeam || []).includes(playerName) ? (
              <>
                <p className="text-stone-300 text-sm mb-4">You are on the Quest.</p>
                <div className="flex gap-4">
                  <button onClick={() => submitAction('questCards', 'Success')} className="flex-1 py-5 bg-blue-600 hover:bg-blue-500 rounded-lg font-black text-white shadow-[0_0_20px_rgba(37,99,235,0.6)] border border-blue-400 tracking-widest">SUCCESS</button>
                  {me.side === 'Evil' && (
                    <button onClick={() => submitAction('questCards', 'Fail')} className="flex-1 py-5 bg-red-600 hover:bg-red-500 rounded-lg font-black text-white shadow-[0_0_20px_rgba(220,38,38,0.6)] border border-red-400 tracking-widest">FAIL</button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-stone-500 italic">The Quest is underway. Await their return.</p>
            )}
          </div>
        )}

        {roomData.status === 'ASSASSIN' && (
           <div className="text-center">
             <h3 className="text-red-500 font-bold mb-2 tracking-widest">ASSASSINATION PHASE</h3>
             {me.role === 'Assassin' ? (
                <p className="text-stone-300 text-sm">Tap a player on the board to assassinate Merlin.</p>
             ) : (
                <p className="text-stone-500 text-sm italic">The Assassin is making their choice...</p>
             )}
           </div>
        )}

        {roomData.status === 'GAME_OVER' && (
           <div className="text-center">
             <h2 className={`text-3xl font-black mb-2 tracking-widest uppercase ${roomData.winner === 'Evil' ? 'text-red-500' : 'text-blue-500'}`}>
               {roomData.winner} WINS!
             </h2>
             <p className="text-stone-400 text-sm mb-4">{roomData.reason}</p>
             
             {isHost && (
               <button 
                 onClick={() => deleteDoc(doc(db, 'rooms', roomCode))} 
                 className="w-full py-3 bg-red-900/80 hover:bg-red-600 border border-red-500 text-white font-black uppercase tracking-widest rounded shadow-[0_0_15px_rgba(220,38,38,0.4)] transition-colors"
               >
                 Destroy Realm (End Game)
               </button>
             )}
           </div>
        )}

      </div>
    </div>
  );
}