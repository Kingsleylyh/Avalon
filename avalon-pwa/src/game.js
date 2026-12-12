// Avalon rules as pure functions: (room data, ...) => fields to change, or null when the move is not allowed.
// room.js runs them inside Firestore transactions.

// ── Setup ─────────────────────────────────────────────────────────────────────
export const QUEST_SIZES = {
  5:  [2, 3, 2, 3, 3],
  6:  [2, 3, 4, 3, 4],
  7:  [2, 3, 3, 4, 4],
  8:  [3, 4, 4, 5, 5],
  9:  [3, 4, 4, 5, 5],
  10: [3, 4, 4, 5, 5],
};
export const EVIL_COUNT = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };

const EVIL_ROLES = ['Assassin', 'Morgana', 'Mordred', 'Oberon', 'Minion'];
export const sideOf = (role) => (EVIL_ROLES.includes(role) ? 'Evil' : 'Good');

// Merlin and the Assassin are in every game; the host chooses from these
export const OPTIONAL_ROLES = ['Percival', 'Morgana', 'Mordred', 'Oberon'];

// Smallest to largest: the last one that fits is the default for a player count
const PRESETS = [
  { label: 'Classic',            roles: [] },
  { label: 'Percival & Mordred', roles: ['Percival', 'Mordred'] },
  { label: 'Percival & Morgana', roles: ['Percival', 'Morgana'] },
  { label: 'Lone Oberon',        roles: ['Percival', 'Morgana', 'Oberon'] },
  { label: 'Hidden Mordred',     roles: ['Percival', 'Morgana', 'Mordred'] },
  { label: 'Full Court',         roles: ['Percival', 'Morgana', 'Mordred', 'Oberon'] },
];

// Evil seats left for optional roles once the Assassin is seated
export const evilSlotsLeft = (playerCount, optional) =>
  EVIL_COUNT[playerCount] - 1 - optional.filter(r => sideOf(r) === 'Evil').length;

export const presetsFor = (playerCount) => PRESETS.filter(p => evilSlotsLeft(playerCount, p.roles) >= 0);

export function buildRoles(playerCount, optional) {
  const evil = ['Assassin', ...optional.filter(r => sideOf(r) === 'Evil')];
  const good = ['Merlin', ...optional.filter(r => sideOf(r) === 'Good')];
  while (evil.length < EVIL_COUNT[playerCount]) evil.push('Minion');
  while (good.length < playerCount - EVIL_COUNT[playerCount]) good.push('Servant');
  return [...good, ...evil];
}

// Rulebook: "For games of 5, be sure to add either Mordred or Morgana when playing with Percival."
export const percivalNeedsCover = (playerCount, optional) =>
  playerCount === 5 && optional.includes('Percival') &&
  !optional.includes('Morgana') && !optional.includes('Mordred');

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ── What each player may know or pick ─────────────────────────────────────────
export function computeKnowledge(me, players) {
  const others = players.filter(p => p.name !== me.name);
  const names = (test) => new Set(others.filter(test).map(p => p.name));
  let knownEvil = new Set();
  let knownBlue = new Set();
  if (me.role === 'Merlin') knownEvil = names(p => p.side === 'Evil' && p.role !== 'Mordred');
  else if (me.role === 'Percival') knownBlue = names(p => p.role === 'Merlin' || p.role === 'Morgana');
  else if (me.side === 'Evil' && me.role !== 'Oberon') knownEvil = names(p => p.side === 'Evil' && p.role !== 'Oberon');
  return { knownEvil, knownBlue };
}

export const failsNeeded = (playerCount, quest) => (playerCount >= 7 && quest === 4 ? 2 : 1);

export const questResult = (d) =>
  d.questCards.filter(c => c === 'Fail').length >= failsNeeded(d.settings.playerCount, d.round) ? 'Fail' : 'Success';

const teamSize = (d) => QUEST_SIZES[d.settings.playerCount][d.round - 1];

// Targeting: any unattempted quest, but the 5th only after two successes
export const questAvailable = (results, quest) =>
  !results?.[quest - 1] && (quest !== 5 || results.filter(r => r === 'Success').length >= 2);

// Nobody who has held the Lady can be examined
export const ladyTargets = (d) => d.players
  .map(p => p.name)
  .filter(n => n !== d.ladyHolder && !d.ladyLog.some(use => use.by === n));

// The Assassin must name a Good player
export const assassinTargets = (d) => d.players.filter(p => p.side === 'Good').map(p => p.name);

// The Assassin, or another Evil player if the game went on without them
export const striker = (d) => {
  const evil = d.players.filter(p => p.side === 'Evil' && !p.absent);
  return (evil.find(p => p.role === 'Assassin') || evil[0])?.name;
};

// More than half of the votes cast; a tie rejects
export const teamApproved = (votes) => {
  const cast = Object.values(votes);
  return cast.filter(v => v === 'Approve').length > cast.length / 2;
};

// ── Moves ─────────────────────────────────────────────────────────────────────
const changePlayer = (d, name, changes) => ({
  players: d.players.map(p => (p.name === name ? { ...p, ...changes } : p)),
});

export function join(d, name, id) {
  const seat = d.players.find(p => p.name === name);
  if (seat) {
    if (seat.id && seat.id !== id) throw new Error('Another account already has a seat with that name.');
    return changePlayer(d, name, { isConnected: true, hasLeft: false, absent: false });
  }
  if (d.players.length >= d.settings.playerCount) throw new Error('The realm is already full!');
  return { players: [...d.players, { name, id, isHost: false, isReady: false, hasAcknowledged: false, isConnected: true, hasLeft: false }] };
}

export const toggleReady = (d, name) => d.status === 'LOBBY'
  ? changePlayer(d, name, { isReady: !d.players.find(p => p.name === name).isReady, isConnected: true, hasLeft: false })
  : null;

// Returned instead of fields when the room should be deleted
export const DISSOLVE = 'DISSOLVE';

export function leave(d, name) {
  // Before the game starts a seat can simply be freed for someone else
  const players = d.status === 'LOBBY'
    ? d.players.filter(p => p.name !== name)
    : changePlayer(d, name, { isConnected: false, hasLeft: true, isReady: false }).players;
  const heir = players.find(p => !p.hasLeft && !p.absent);
  if (!heir) return DISSOLVE; // nobody is left to play or close the realm
  const wasHost = d.players.find(p => p.name === name)?.isHost;
  return { players: wasHost ? players.map(p => ({ ...p, isHost: p === heir })) : players };
}

// For when the host vanished without pressing Leave
export const takeOverHost = (d, name) => ({ players: d.players.map(p => ({ ...p, isHost: p.name === name })) });

// The host stops waiting for a missing player. Rejoining clears it.
export const continueWithout = (d, name, missing) =>
  d.players.find(p => p.name === name)?.isHost && name !== missing && d.status !== 'LOBBY'
    ? changePlayer(d, missing, { absent: true })
    : null;

export const canStart = (d) =>
  d.status === 'LOBBY' && d.players.length === d.settings.playerCount && d.players.every(p => p.isReady);

export function start(d) {
  if (!canStart(d)) return null;
  const n = d.players.length;
  const deck = shuffle(d.settings.roles);
  const leaderIndex = Math.floor(Math.random() * n);
  return {
    status: 'REVEAL',
    players: d.players.map((p, i) => ({ ...p, role: deck[i], side: sideOf(deck[i]), hasAcknowledged: false })),
    leaderIndex,
    round: 1,
    voteTrack: 0,
    missionResults: [],
    // The leader passes clockwise (+1), so the leader's right is -1
    ladyHolder: d.settings.ladyOfTheLake ? d.players[(leaderIndex - 1 + n) % n].name : null,
    ladyTarget: null,
    ladyLog: [],
  };
}

export const ackRole = (d, name) => d.status === 'REVEAL' ? changePlayer(d, name, { hasAcknowledged: true }) : null;

export const castVote = (d, name, vote) =>
  d.status === 'VOTING' && !d.voteRevealed && !Object.hasOwn(d.votes, name)
    ? { votes: { ...d.votes, [name]: vote } }
    : null;

export const ackVote = (d, name) =>
  d.status === 'VOTING' && d.voteRevealed && d.players[d.leaderIndex].name === name && !d.voteAcks.includes(name) ? { voteAcks: [...d.voteAcks, name] } : null;

export function playQuestCard(d, name, card) {
  const me = d.players.find(p => p.name === name);
  if (d.status !== 'QUEST' || !d.proposedTeam.includes(name) || d.questSubmitted.includes(name)) return null;
  if (card === 'Fail' && me.side === 'Good') return null;
  return { questCards: [...d.questCards, card], questSubmitted: [...d.questSubmitted, name] };
}

export const ackQuest = (d, name) =>
  d.status === 'QUEST' && d.questRevealed && !d.questAcks.includes(name) ? { questAcks: [...d.questAcks, name] } : null;

export const ladyExamine = (d, name, target) =>
  d.status === 'LADY' && d.ladyHolder === name && !d.ladyTarget && ladyTargets(d).includes(target)
    ? { ladyTarget: target }
    : null;

export const ladyPass = (d, name) =>
  d.status === 'LADY' && d.ladyHolder === name && d.ladyTarget
    ? { status: 'TEAM_PROPOSAL', ladyLog: [...d.ladyLog, { by: name, target: d.ladyTarget }], ladyHolder: d.ladyTarget, ladyTarget: null }
    : null;

export function assassinate(d, name, target) {
  if (d.status !== 'ASSASSIN' || striker(d) !== name || !assassinTargets(d).includes(target)) return null;
  return d.players.find(p => p.name === target).role === 'Merlin'
    ? { status: 'GAME_OVER', winner: 'Evil', reason: 'Merlin was Assassinated!' }
    : { status: 'GAME_OVER', winner: 'Good', reason: 'Assassin missed Merlin.' };
}

// ── Automatic phase changes ───────────────────────────────────────────────────
// Runs after every move, in the same transaction, so no one device has to drive the game.
export function advance(d) {
  const changes = {};
  for (;;) {
    const step = nextStep({ ...d, ...changes });
    if (!Object.keys(step).length) return changes;
    Object.assign(changes, step);
  }
}

// "absent" players are the ones the host chose to continue without: nothing waits for them
function nextStep(d) {
  if (d.status === 'LOBBY') return {};
  const n = d.players.length;
  const seats = d.players.map((_, i) => (d.leaderIndex + 1 + i) % n);
  const nextLeader = { leaderIndex: seats.find(i => !d.players[i].absent) ?? d.leaderIndex, proposedTeam: [], votes: {} };
  // Players who left don't hold up "Continue" screens
  const everyoneContinued = (acks) => d.players.every(p => p.hasLeft || p.absent || acks.includes(p.name));

  if (d.status === 'TEAM_PROPOSAL' && d.players[d.leaderIndex].absent && d.players.some(p => !p.absent))
    return nextLeader;
  if (d.status === 'LADY' && d.players.find(p => p.name === d.ladyHolder).absent)
    return { status: 'TEAM_PROPOSAL', ladyTarget: null };
  if (d.status === 'ASSASSIN' && !striker(d))
    return { status: 'GAME_OVER', winner: 'Good', reason: 'No Evil player was left to name Merlin.' };

  if (d.status === 'REVEAL' && d.players.every(p => p.absent || p.hasAcknowledged))
    return { status: 'TEAM_PROPOSAL', proposedTeam: [], votes: {} };

  if (d.status === 'VOTING' && !d.voteRevealed)
    return d.players.every(p => p.absent || Object.hasOwn(d.votes, p.name)) ? { voteRevealed: true, voteAcks: [] } : {};

  const leader = d.players[d.leaderIndex];
  if (d.status === 'VOTING' && (leader.hasLeft || leader.absent || d.voteAcks.includes(leader.name))) {
    if (teamApproved(d.votes))
      return { status: 'QUEST', voteRevealed: false, questCards: [], questSubmitted: [], questRevealed: false, questAcks: [] };
    const voteTrack = d.voteTrack + 1;
    if (voteTrack === 5) return { status: 'GAME_OVER', winner: 'Evil', reason: '5 Rejected Teams', voteTrack, voteRevealed: false };
    return { status: 'TEAM_PROPOSAL', voteTrack, voteRevealed: false, ...nextLeader };
  }

  // A missing team member's card can't be guessed, so the leader picks a new team at no penalty
  if (d.status === 'QUEST' && !d.questRevealed &&
      d.players.some(p => p.absent && d.proposedTeam.includes(p.name) && !d.questSubmitted.includes(p.name)))
    return { status: 'TEAM_PROPOSAL', proposedTeam: [], votes: {} };

  if (d.status === 'QUEST' && !d.questRevealed)
    return d.questCards.length === teamSize(d) ? { questRevealed: true, questAcks: [] } : {};

  if (d.status === 'QUEST' && everyoneContinued(d.questAcks)) {
    const missionResults = [1, 2, 3, 4, 5].map(q => (q === d.round ? questResult(d) : d.missionResults[q - 1] ?? null));
    const count = (result) => missionResults.filter(r => r === result).length;
    const done = { missionResults, questRevealed: false };
    if (count('Success') === 3) return { ...done, status: 'ASSASSIN' };
    if (count('Fail') === 3) return { ...done, status: 'GAME_OVER', winner: 'Evil', reason: '3 Failed Quests' };
    const useLady = d.settings.ladyOfTheLake && count('Success') + count('Fail') >= 2;
    return {
      ...done,
      ...nextLeader,
      status: useLady ? 'LADY' : 'TEAM_PROPOSAL',
      round: [1, 2, 3, 4, 5].find(q => questAvailable(missionResults, q)),
      voteTrack: 0,
    };
  }
  return {};
}
