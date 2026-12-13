import { useState, useEffect, useRef } from 'react';
import { LanguageProvider } from './LanguageContext';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { toPlayer } from './auth';
import { currentLanguage, translate } from './translations';
import { bgm } from './music';
import Home from './components/Home';
import Profile from './components/Profile';
import About from './components/About';
import JoinRoom from './components/JoinRoom';
import CreateRoom from './components/CreateRoom';
import Lobby from './components/Lobby';
import GameBoard from './components/GameBoard';

// Outside the language provider, so it reads the saved choice directly
const say = (key) => translate(currentLanguage(), key);

const Loading = () => (
  <div className="flex flex-col items-center justify-center h-full bg-[#0a0f16]">
    <div className="w-12 h-12 border-4 border-stone-700 border-t-amber-500 rounded-full animate-spin mb-4" />
    <p className="text-amber-500 font-bold tracking-widest animate-pulse uppercase">{say('loading')}</p>
  </div>
);

export default function App() {
  const [currentView, setCurrentView] = useState('HOME'); // screens outside a room
  const [user, setUser] = useState(undefined); // undefined until Firebase has checked for a saved sign-in
  // Remembered, so closing or refreshing the app mid-game brings the player straight back
  const [roomCode, setRoomCode] = useState(() => localStorage.getItem('avalon_room') || '');
  const [roomData, setRoomData] = useState(null);

  const stopUpdates = useRef(null);

  // Updates stop at once, so whoever closes the realm isn't told that it dissolved
  const exitRoom = () => {
    stopUpdates.current?.();
    setRoomCode('');
    setRoomData(null);
    setCurrentView('HOME');
  };

  useEffect(() => onAuthStateChanged(auth, (u) => setUser(toPlayer(u))), []);

  useEffect(() => {
    if (roomCode) localStorage.setItem('avalon_room', roomCode);
    else localStorage.removeItem('avalon_room');
  }, [roomCode]);

  const inGame = !!roomData && roomData.status !== 'LOBBY';
  useEffect(() => {
    if (inGame) return bgm.pause();
    const start = () => bgm.play().catch(() => {});
    start();
    document.addEventListener('pointerdown', start, { once: true }); // browsers block sound until the first tap
    return () => document.removeEventListener('pointerdown', start);
  }, [inGame]);

  const uid = user?.uid;
  useEffect(() => {
    if (!roomCode || !uid) return;
    stopUpdates.current = onSnapshot(doc(db, 'rooms', roomCode), (docSnap) => {
      if (!docSnap.exists()) {
        alert(say('realmDissolved'));
        exitRoom();
        return;
      }
      const data = docSnap.data();
      // A remembered code can belong to a realm this account has no seat in
      if (data.players.some(p => p.id === uid)) setRoomData(data);
      else exitRoom();
    }, (e) => {
      console.error(e);
      alert(say('realmOpenFailed'));
      exitRoom();
    });
    return stopUpdates.current;
  }, [roomCode, uid]);

  const renderScreen = () => {
    if (user === undefined) return <Loading />;
    if (currentView === 'ABOUT' && !roomCode) return <About setView={setCurrentView} />;
    if (!user) return <Home setView={setCurrentView} user={null} setUser={setUser} />;
    if (roomCode) {
      if (!roomData) return <Loading />;
      const Room = roomData.status === 'LOBBY' ? Lobby : GameBoard;
      return <Room onLeave={exitRoom} roomCode={roomCode} roomData={roomData} playerName={user.name} />;
    }
    if (currentView === 'JOIN') return <JoinRoom setView={setCurrentView} user={user} setCode={setRoomCode} />;
    if (currentView === 'PROFILE') return <Profile setView={setCurrentView} user={user} setUser={setUser} />;
    if (currentView === 'CREATE') return <CreateRoom setView={setCurrentView} user={user} setCode={setRoomCode} />;
    return <Home setView={setCurrentView} user={user} setUser={setUser} />;
  };

  return (
    <LanguageProvider>
      <div className="min-h-screen bg-[#0a0f16] flex justify-center font-sans text-stone-200 selection:bg-cyan-900">
        <div className="w-full max-w-md bg-[#111827] h-dvh overflow-hidden shadow-2xl relative border-x border-[#1e293b] flex flex-col">
          {renderScreen()}
        </div>
      </div>
    </LanguageProvider>
  );
}
