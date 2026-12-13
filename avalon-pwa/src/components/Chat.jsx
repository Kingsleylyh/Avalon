import { useEffect, useRef, useState } from 'react';
import { say } from '../game';
import { updateRoom } from '../room';
import { CloseIcon } from './Controls';
import { useLanguage } from '../LanguageContext';

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
  </svg>
);

// Chat button that opens a sheet over the bottom half. Place it inside a `relative` bar:
// the button sits just above that bar, and the sheet grows up from its bottom edge.
export default function Chat({ roomCode, roomData, playerName }) {
  const { t } = useLanguage();
  const chat = roomData.chat || [];
  const lastAt = chat.at(-1)?.at ?? 0;
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState(lastAt);
  const [text, setText] = useState('');
  const listRef = useRef(null);
  const seat = (name) => roomData.players.find(p => p.name === name);

  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight);
  }, [open, lastAt]);

  const toggle = () => {
    setOpen(!open);
    setSeenAt(lastAt);
  };

  const send = async (e) => {
    e.preventDefault();
    const message = text;
    setText('');
    if (!(await updateRoom(roomCode, d => say(d, playerName, message)))) setText(message);
  };

  return (
    <>
      <button
        onClick={toggle}
        aria-label={t('chat')}
        aria-expanded={open}
        className="absolute left-3 -top-14 w-12 h-12 rounded-full card-game !border-[#a8741f] flex items-center justify-center text-[#e9c062] hover:text-[#fff0b8] shadow-[0_4px_12px_rgba(0,0,0,0.8)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#e9c062]"
      >
        <ChatIcon />
        {!open && lastAt > seenAt && <span className="absolute top-1 right-1 w-3 h-3 rounded-full bg-red-500 border border-black" aria-label={t('newMessages')} />}
      </button>

      {open && (
        <section
          aria-label={t('chat')}
          onKeyDown={(e) => e.key === 'Escape' && toggle()}
          className="panel-game !p-0 absolute inset-x-0 bottom-0 h-[50dvh] z-30 flex flex-col text-left"
        >
          <div className="flex items-center justify-between pl-4 pr-1 border-b border-[#5a3b12]">
            <h2 className="title-game !text-lg">{t('chatTitle')}</h2>
            <button onClick={toggle} aria-label={t('closeChat')} className="icon-btn"><CloseIcon /></button>
          </div>

          <ol ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {chat.length === 0 && <li className="text-center text-sm text-[#a8997a] mt-6">{t('noMessages')}</li>}
            {chat.map((m, i) => m.kind ? (
              <li key={i} className="text-center text-xs italic text-[#a8997a]">
                {t(m.kind === 'joined' ? 'chatJoined' : 'chatLeft', { name: m.name })}
              </li>
            ) : (
              <li key={i} className="flex gap-2.5">
                <img src={seat(m.name)?.avatar || '/avatars/Avatar.png'} alt="" className={`w-9 h-9 flex-shrink-0 rounded-full border-2 border-[#a8741f] object-cover ${seat(m.name)?.hasLeft ? 'grayscale' : ''}`} />
                <div className="min-w-0">
                  <p className={`text-sm font-bold ${m.name === playerName ? 'text-[#fff0b8]' : 'text-[#e9c062]'}`}>{m.name}</p>
                  <p className="text-sm break-words">{m.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <form onSubmit={send} className="flex gap-2 p-3 border-t border-[#5a3b12]">
            <input
              autoFocus
              aria-label={t('message')}
              placeholder={t('chatPlaceholder')}
              maxLength={200}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="input-game !text-base !text-left flex-1 min-w-0"
            />
            <button type="submit" disabled={!text.trim()} aria-label={t('send')} className="chip-game !px-4">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
              </svg>
            </button>
          </form>
        </section>
      )}
    </>
  );
}
