import { useState } from 'react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

export default function CreateRoom({ setView, name, setCode }) {
  const [playerCount, setPlayerCount] = useState(5);
  const [roles, setRoles] = useState({ percival: false, morgana: false, mordred: false, assassin: true });
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCreate = async () => {
    setIsProcessing(true);
    const newCode = Math.random().toString(36).substring(2, 6).toUpperCase();
    
    await setDoc(doc(db, 'rooms', newCode), {
      status: 'LOBBY',
      host: name,
      settings: { playerCount, roles },
      players: [{ name, isHost: true, isReady: false, hasAcknowledged: false }],
      round: 1, voteTrack: 0, missionResults: []
    });
    
    setCode(newCode);
    setView('LOBBY');
  };

  return (
    <div className="flex flex-col h-full px-4 pt-6 bg-[#0a0f16]">
      <div className="flex justify-between items-center mb-6">
        <button 
          onClick={() => setView('HOME')} 
          className="text-amber-500 text-3xl font-black hover:text-amber-400 transition-colors inline-block rotate-180"
        >
          ⮑
        </button>
      </div>

      <h2 className="text-center text-amber-500 font-bold mb-4 tracking-widest uppercase">Select Knights</h2>
      
      {/* Shield Selectors */}
      <div className="flex justify-between px-2 mb-8">
        {[5, 6, 7, 8, 9, 10].map(num => (
          <button 
            key={num}
            onClick={() => setPlayerCount(num)}
            className={`w-10 h-12 flex items-center justify-center font-black text-xl transition-all ${
              playerCount === num 
                ? 'bg-amber-500 text-stone-900 shadow-[0_0_15px_rgba(245,158,11,0.6)]' 
                : 'bg-stone-700 text-stone-400 hover:bg-stone-600'
            } rounded-t-sm rounded-b-xl`}
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%)' }}
          >
            {num}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        <div className="bg-[#0f172a] border border-blue-900/50 rounded-xl p-4">
          <h3 className="text-center text-blue-400 font-bold mb-4 text-sm tracking-widest uppercase">Blue Camp (Good)</h3>
          <div className="flex justify-center gap-4">
            <div className="text-center">
              <div className="w-16 h-20 bg-blue-900/50 rounded-md mb-1 border border-blue-500 flex items-center justify-center overflow-hidden shadow-lg">
                <img src="/Avatar.png" alt="Merlin" className="w-full h-full object-cover opacity-80" />
              </div>
              <span className="text-xs font-bold text-stone-300">Merlin</span>
            </div>
            <div className="text-center opacity-50 cursor-pointer hover:opacity-100 transition-opacity" onClick={() => setRoles({...roles, percival: !roles.percival})}>
              <div className={`w-16 h-20 rounded-md mb-1 border flex items-center justify-center overflow-hidden transition-all shadow-lg ${roles.percival ? 'border-blue-400 bg-blue-900 shadow-blue-900/50' : 'border-stone-700 bg-stone-800'}`}>
                <img src="/Avatar.png" alt="Percival" className="w-full h-full object-cover opacity-80" />
              </div>
              <span className="text-xs font-bold text-stone-300">Percival</span>
            </div>
          </div>
        </div>

        <div className="bg-[#1a0f14] border border-red-900/50 rounded-xl p-4">
          <h3 className="text-center text-red-500 font-bold mb-4 text-sm tracking-widest uppercase">Red Camp (Evil)</h3>
          <div className="flex justify-center gap-4">
            <div className="text-center opacity-50 cursor-pointer hover:opacity-100 transition-opacity" onClick={() => setRoles({...roles, morgana: !roles.morgana})}>
              <div className={`w-16 h-20 rounded-md mb-1 border flex items-center justify-center overflow-hidden transition-all shadow-lg ${roles.morgana ? 'border-red-500 bg-red-900 shadow-red-900/50' : 'border-stone-700 bg-stone-800'}`}>
                <img src="/Avatar.png" alt="Morgana" className="w-full h-full object-cover opacity-80" />
              </div>
              <span className="text-xs font-bold text-stone-300">Morgana</span>
            </div>
            <div className="text-center">
              <div className="w-16 h-20 bg-red-900/50 rounded-md mb-1 border border-red-500 flex items-center justify-center overflow-hidden shadow-lg">
                <img src="/Avatar.png" alt="Assassin" className="w-full h-full object-cover opacity-80" />
              </div>
              <span className="text-xs font-bold text-stone-300">Assassin</span>
            </div>
          </div>
        </div>
      </div>

      <div className="pb-6 pt-2">
        <button 
          onClick={handleCreate} 
          disabled={isProcessing} 
          className="w-full py-4 bg-gradient-to-b from-amber-400 to-amber-700 text-stone-900 font-black uppercase tracking-widest border-2 border-amber-300 rounded shadow-[0_0_15px_rgba(245,158,11,0.5)] hover:shadow-[0_0_25px_rgba(245,158,11,0.8)] hover:brightness-110 transition-all active:scale-95 disabled:opacity-50"
        >
          {isProcessing ? 'Forging...' : 'Complete'}
        </button>
      </div>
    </div>
  );
}