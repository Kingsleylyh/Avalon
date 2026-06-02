import React, { useState, useEffect } from 'react';
import { LanguageProvider } from './LanguageContext';
import { db } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import Home from './components/Home';
import JoinRoom from './components/JoinRoom';
import CreateRoom from './components/CreateRoom';
import Lobby from './components/Lobby';
import GameBoard from './components/GameBoard';

export default function App() {
  const [currentView, setCurrentView] = useState('HOME');
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [roomData, setRoomData] = useState(null);

  useEffect(() => {
    if (roomCode) {
      const unsubscribe = onSnapshot(doc(db, 'rooms', roomCode), (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setRoomData(data);
          if (data.status === 'LOBBY') setCurrentView('LOBBY');
          if (['REVEAL', 'TEAM_PROPOSAL', 'VOTING', 'QUEST', 'ASSASSIN', 'GAME_OVER'].includes(data.status)) {
            setCurrentView('GAME');
          }
        } else {
          alert("Realm dissolved.");
          setCurrentView('HOME');
        }
      });
      return () => unsubscribe();
    }
  }, [roomCode]);

  return (
    <LanguageProvider>
      <div className="min-h-screen bg-[#0a0f16] flex justify-center font-sans text-stone-200 selection:bg-cyan-900">
        <div className="w-full max-w-md bg-[#111827] h-screen overflow-hidden shadow-2xl relative border-x border-[#1e293b] flex flex-col">
          {currentView === 'HOME' && <Home setView={setCurrentView} name={playerName} setName={setPlayerName} />}
          {currentView === 'JOIN' && <JoinRoom setView={setCurrentView} name={playerName} setCode={setRoomCode} />}
          {currentView === 'CREATE' && <CreateRoom setView={setCurrentView} name={playerName} setCode={setRoomCode} />}
          {currentView === 'LOBBY' && <Lobby setView={setCurrentView} roomCode={roomCode} roomData={roomData} playerName={playerName} />}
          {currentView === 'GAME' && <GameBoard roomCode={roomCode} roomData={roomData} playerName={playerName} />}
        </div>
      </div>
    </LanguageProvider>
  );
}