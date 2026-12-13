import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from './game.js';

const apply = (d, patch) => {
  assert.ok(patch, 'move was refused');
  const next = { ...d, ...patch };
  return { ...next, ...g.advance(next) };
};
const names = (n) => Array.from({ length: n }, (_, i) => `P${i}.x`); // a dot used to break voting

function newGame(n, { optional = g.presetsFor(n).at(-1).roles, ...modes } = {}) {
  let d = { status: 'LOBBY', settings: { playerCount: n, roles: g.buildRoles(n, optional), ...modes }, players: [] };
  for (const name of names(n)) d = apply(d, g.join(d, name, name));
  for (const name of names(n)) d = apply(d, g.toggleReady(d, name));
  d = apply(d, g.start(d));
  for (const name of names(n)) d = apply(d, g.ackRole(d, name));
  assert.equal(d.status, 'TEAM_PROPOSAL');
  return d;
}
function vote(d, approvals) {
  d = { ...d, status: 'VOTING', votes: {}, voteRevealed: false, voteAcks: [] };
  d.players.forEach((p, i) => { d = apply(d, g.castVote(d, p.name, i < approvals ? 'Approve' : 'Reject')); });
  assert.equal(d.voteRevealed, true);
  const leader = d.players[d.leaderIndex].name;
  for (const p of d.players) if (p.name !== leader) assert.equal(g.ackVote(d, p.name), null, 'only the leader continues');
  return apply(d, g.ackVote(d, leader));
}
function quest(d, fails) {
  const size = g.QUEST_SIZES[d.players.length][d.round - 1];
  const evil = d.players.filter(p => p.side === 'Evil').slice(0, fails);
  const team = [...evil, ...d.players.filter(p => !evil.includes(p))].slice(0, size).map(p => p.name);
  d = vote({ ...d, proposedTeam: team }, d.players.length);
  assert.equal(d.status, 'QUEST');
  team.forEach((name, i) => { d = apply(d, g.playQuestCard(d, name, i < fails ? 'Fail' : 'Success')); });
  assert.equal(d.questRevealed, true);
  for (const p of d.players) d = apply(d, g.ackQuest(d, p.name));
  return d;
}

test('every preset gives the rulebook Good/Evil split', () => {
  const evil = { 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
  for (const n of [5, 6, 7, 8, 9, 10]) for (const p of g.presetsFor(n)) {
    const roles = g.buildRoles(n, p.roles);
    assert.equal(roles.length, n);
    assert.equal(roles.filter(r => g.sideOf(r) === 'Evil').length, evil[n], `${n} ${p.label}`);
    assert.ok(!g.percivalNeedsCover(n, p.roles));
  }
  assert.ok(g.percivalNeedsCover(5, ['Percival']));
});

test('roles are dealt evenly', () => {
  let merlin = 0;
  for (let i = 0; i < 20000; i++) {
    const players = names(5).map(name => ({ name, isReady: true }));
    const d = g.start({ status: 'LOBBY', settings: { playerCount: 5, roles: g.buildRoles(5, []) }, players });
    if (d.players[0].role === 'Merlin') merlin++;
  }
  assert.ok(Math.abs(merlin / 20000 - 0.2) < 0.02, String(merlin / 20000));
});

test('role knowledge', () => {
  const players = ['Merlin', 'Percival', 'Servant', 'Assassin', 'Morgana', 'Mordred', 'Oberon']
    .map(role => ({ name: role, role, side: g.sideOf(role) }));
  const sees = (role) => {
    const k = g.computeKnowledge(players.find(p => p.role === role), players);
    return [...k.knownEvil, ...k.knownBlue];
  };
  assert.deepEqual(sees('Merlin'), ['Assassin', 'Morgana', 'Oberon']);
  assert.deepEqual(sees('Percival'), ['Merlin', 'Morgana']);
  assert.deepEqual(sees('Servant'), []);
  assert.deepEqual(sees('Assassin'), ['Morgana', 'Mordred']);
  assert.deepEqual(sees('Oberon'), []);
});

test('a tie rejects, and five rejections give Evil the win', () => {
  let d = newGame(6);
  const leader = d.leaderIndex;
  d = vote(d, 3);
  assert.equal(d.voteTrack, 1);
  assert.equal(d.leaderIndex, (leader + 1) % 6);
  for (let i = 0; i < 4; i++) d = vote(d, 0);
  assert.deepEqual([d.status, d.winner, d.voteTrack], ['GAME_OVER', 'Evil', 5]);
});

test('quest 4 needs two fails with 7+ players, and three fails end the game', () => {
  let d = newGame(7);
  for (const fails of [1, 0, 1, 1]) d = quest(d, fails);
  assert.deepEqual(d.missionResults, ['Fail', 'Success', 'Fail', 'Success', null]);
  d = quest(d, 1);
  assert.deepEqual([d.status, d.winner], ['GAME_OVER', 'Evil']);
});

test('Good cannot fail, nobody plays twice, and the Assassin can only name Good', () => {
  let d = newGame(5);
  const good = d.players.find(p => p.side === 'Good').name;
  const q = { ...d, status: 'QUEST', proposedTeam: [good], questCards: [], questSubmitted: [] };
  assert.equal(g.playQuestCard(q, good, 'Fail'), null);
  assert.equal(g.playQuestCard({ ...q, questSubmitted: [good] }, good, 'Success'), null);
  for (let i = 0; i < 3; i++) d = quest(d, 0);
  assert.equal(d.status, 'ASSASSIN');
  const by = (role) => d.players.find(p => p.role === role).name;
  assert.equal(g.assassinate(d, by('Assassin'), by('Assassin')), null);
  assert.equal(g.assassinate(d, by('Assassin'), by('Morgana')), null);
  assert.equal(g.assassinate(d, by('Merlin'), by('Percival')), null);
  assert.equal(g.assassinate(d, by('Assassin'), by('Merlin')).winner, 'Evil');
  assert.equal(g.assassinate(d, by('Assassin'), by('Percival')).winner, 'Good');
});

test('Lady of the Lake: after quests 2, 3 and 4, never on a past holder', () => {
  let d = newGame(7, { ladyOfTheLake: true });
  assert.equal(d.ladyHolder, d.players[(d.leaderIndex + 6) % 7].name);
  d = quest(d, 0);
  assert.equal(d.status, 'TEAM_PROPOSAL');
  const held = [];
  for (const fails of [1, 0, 2]) {
    d = quest(d, fails);
    assert.equal(d.status, 'LADY');
    const holder = d.ladyHolder;
    held.push(holder);
    for (const past of held) assert.equal(g.ladyExamine(d, holder, past), null);
    const target = g.ladyTargets(d)[0];
    assert.equal(g.ladyExamine(d, target, holder), null, 'only the holder may examine');
    d = apply(d, g.ladyExamine(d, holder, target));
    d = apply(d, g.ladyPass(d, holder));
    assert.deepEqual([d.status, d.ladyHolder], ['TEAM_PROPOSAL', target]);
  }
  d = quest(d, 0);
  assert.equal(d.status, 'ASSASSIN');
});

test('Targeting: quests in any order, the 5th only after two successes', () => {
  let d = newGame(8, { targeting: true });
  assert.ok(g.questAvailable([], 4));
  assert.ok(!g.questAvailable([], 5));
  d = quest({ ...d, round: 4 }, 1); // one fail is still a success on quest 4
  assert.deepEqual(d.missionResults, [null, null, null, 'Success', null]);
  assert.ok(!g.questAvailable(d.missionResults, 4));
  d = quest({ ...d, round: 2 }, 0);
  assert.ok(g.questAvailable(d.missionResults, 5));
  d = quest({ ...d, round: 5 }, 0);
  assert.equal(d.status, 'ASSASSIN');
});

test('leaving: lobby seats are freed, the host seat passes on, and the last one out closes the realm', () => {
  let d = { status: 'LOBBY', settings: { playerCount: 5 }, players: [{ name: 'A', id: '1', isHost: true }] };
  assert.equal(g.leave(d, 'A'), g.DISSOLVE);
  d = apply(d, g.join(d, 'B', '2'));
  assert.equal(d.players[1].avatar, '/avatars/Avatar.png');
  assert.throws(() => g.join(d, 'A', 'stranger'), /Another account/);
  d = apply(d, g.leave(d, 'A'));
  assert.deepEqual(d.players.map(p => [p.name, p.isHost]), [['B', true]]);

  d = newGame(5);
  d = { ...d, players: d.players.map((p, i) => ({ ...p, isHost: i === 0 })) };
  d = apply(d, g.leave(d, 'P0.x'));
  assert.deepEqual(d.players.map(p => p.isHost), [false, true, false, false, false]);
  assert.equal(d.status, 'TEAM_PROPOSAL');
  d = apply(d, g.join(d, 'P0.x', 'P0.x', '/avatars/3.png'));
  assert.equal(d.players[0].hasLeft, false);
  assert.equal(d.players[0].avatar, '/avatars/3.png');
  for (const name of names(5).slice(0, 4)) d = apply(d, g.leave(d, name));
  assert.equal(g.leave(d, 'P4.x'), g.DISSOLVE);
});

test('Continue screens do not wait for players who left', () => {
  let d;
  d = newGame(5);
  d = { ...d, status: 'VOTING', voteRevealed: true, votes: {}, voteAcks: [] };
  d = apply(d, g.leave(d, d.players[d.leaderIndex].name));
  assert.equal(d.status, 'VOTING', 'the bot clicks Continue, after a pause');
  assert.equal(apply(d, g.botStep(d)).status, 'TEAM_PROPOSAL');
  d = newGame(5);
  d = { ...d, status: 'QUEST', questRevealed: true, questCards: [], questSubmitted: [], questAcks: names(5).slice(1) };
  assert.equal(apply(d, g.leave(d, 'P0.x')).status, 'TEAM_PROPOSAL');
});

test('a bot plays for players who left, at random but within the rules', () => {
  for (let run = 0; run < 200; run++) {
    let d = newGame(7, { ladyOfTheLake: true, targeting: run % 2 === 0 });
    // three players leave; the others always approve, play Success and continue
    for (const name of names(7).slice(0, 3)) d = apply(d, g.leave(d, name));
    assert.deepEqual(d.chat.slice(-3).map(m => m.kind), ['left', 'left', 'left']);
    const here = d.players.filter(p => !p.hasLeft).map(p => p.name);
    for (let turn = 0; turn < 300 && d.status !== 'GAME_OVER'; turn++) {
      const bot = g.botStep(d);
      if (bot) { d = apply(d, bot); continue; }
      if (d.status === 'TEAM_PROPOSAL') {
        const size = g.QUEST_SIZES[7][d.round - 1]; // a present leader proposes, as the board does
        d = apply(d, { proposedTeam: names(7).slice(0, size), status: 'VOTING', votes: {}, voteRevealed: false, voteAcks: [] });
      } else if (d.status === 'VOTING' && !d.voteRevealed) {
        for (const n of here) if (!Object.hasOwn(d.votes, n)) d = apply(d, g.castVote(d, n, 'Approve'));
      } else if (d.status === 'VOTING') d = apply(d, g.ackVote(d, d.players[d.leaderIndex].name));
      else if (d.status === 'QUEST' && !d.questRevealed) {
        for (const n of d.proposedTeam) if (here.includes(n) && !d.questSubmitted.includes(n)) d = apply(d, g.playQuestCard(d, n, 'Success'));
      } else if (d.status === 'QUEST') { for (const n of here) d = apply(d, g.ackQuest(d, n)); }
      else if (d.status === 'LADY') { d = apply(d, g.ladyExamine(d, d.ladyHolder, g.ladyTargets(d)[0])); d = apply(d, g.ladyPass(d, d.ladyHolder)); }
      else if (d.status === 'ASSASSIN') d = apply(d, g.assassinate(d, g.striker(d), g.assassinTargets(d)[0]));
      else assert.fail(`${d.status} waits on players who left`);
    }
    assert.equal(d.status, 'GAME_OVER', `run ${run} got stuck`);
  }
});

test('a Good bot never fails a quest', () => {
  let d = newGame(5);
  const good = d.players.find(p => p.side === 'Good').name;
  d = apply(d, g.leave(d, good));
  d = { ...d, status: 'QUEST', proposedTeam: [good], questCards: [], questSubmitted: [], questRevealed: false, questAcks: [] };
  for (let i = 0; i < 50; i++) assert.deepEqual(g.botStep(d).questCards, ['Success']);
});

test('chat: messages are trimmed, capped and announce joins', () => {
  let d = { status: 'LOBBY', settings: { playerCount: 5 }, players: [{ name: 'A', id: '1', isHost: true }] };
  assert.equal(g.say(d, 'A', '   '), null);
  d = apply(d, g.say(d, 'A', '  hi  '));
  assert.equal(d.chat[0].text, 'hi');
  assert.equal(g.say(d, 'A', 'x'.repeat(500)).chat[1].text.length, 200);
  for (let i = 0; i < 120; i++) d = apply(d, g.say(d, 'A', String(i)));
  assert.equal(d.chat.length, 100);
  d = apply(d, g.join(d, 'B', '2'));
  assert.equal(d.chat.at(-1).name + d.chat.at(-1).kind, 'Bjoined');
  assert.equal(g.join(d, 'B', '2').chat, undefined, 'no announcement when already seated');
});
