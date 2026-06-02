import { useState } from 'react';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';

export default function JoinRoom({ setView, name, setCode }) {
  const [inputCode, setInputCode] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleJoin = async () => {
    if (!inputCode.trim()) return alert("Code required!");
    setIsProcessing(true);
    
    const code = inputCode.toUpperCase();
    const roomRef = doc(db, 'rooms', code);
    const roomSnap = await getDoc(roomRef);

    if (roomSnap.exists()) {
      const data = roomSnap.data();
      const alreadyInRoom = data.players.some(p => p.name === name);
      
      if (!alreadyInRoom) {
        if (data.players.length >= data.settings.playerCount) {
          alert("The realm is already full!");
          setIsProcessing(false);
          return;
        }
        await updateDoc(roomRef, {
          players: arrayUnion({ name: name, isHost: false, isReady: false })
        });
      }
      
      setCode(code);
      setView('LOBBY');
    } else {
      alert("Realm not found!");
    }
    setIsProcessing(false);
  };

  return (
    <div className="flex flex-col h-full px-4 pt-6 bg-[#0a0f16]">
      <div className="flex items-center justify-between mb-8 pb-4 border-b-2 border-stone-800">
        <button onClick={() => setView('HOME')} className="text-stone-400 hover:text-cyan-500 font-bold uppercase tracking-wider text-sm">◀ Flee</button>
        <h2 className="text-2xl font-black text-cyan-500 tracking-widest uppercase font-serif drop-shadow-lg">Enter Realm</h2>
        <div className="w-12"></div>
      </div>

      <div className="space-y-6">
        <div className="bg-[#111827] border-2 border-stone-800 rounded-xl p-4 shadow-[inset_0_4px_8px_rgba(0,0,0,0.8)]">
          <label className="text-xs text-cyan-600/80 font-black uppercase tracking-widest mb-2 block">Secret Code</label>
          <input 
            type="text" 
            placeholder="XYZ1" 
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value)}
            className="w-full bg-transparent text-center text-3xl text-stone-200 placeholder-stone-600 focus:outline-none focus:text-cyan-400 font-black tracking-[0.2em] uppercase" 
          />
        </div>
      </div>
      
      <div className="flex-1"></div>
      
      <div className="pb-8">
        <button 
          onClick={handleJoin} 
          disabled={isProcessing} 
          className="w-full py-4 bg-gradient-to-r from-cyan-600 to-cyan-400 text-white font-black uppercase tracking-widest rounded-xl border-b-4 border-cyan-800 active:border-b-0 active:translate-y-1 transition-all disabled:opacity-50"
        >
          {isProcessing ? "Breaching..." : "Breach the Gates"}
        </button>
      </div>
    </div>
  );
}