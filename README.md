<div align="center">

<img src="avalon-pwa/public/avatars/Cover.png" width="120" alt="Avalon" />

# Avalon

**A game of hidden loyalty for 5 to 10 players, played on your phones.**

### [▶ Play now](https://avalon-green.vercel.app)

English · 中文

</div>

---

## The Legend

Arthur's kingdom stands on the edge of a golden age. The Knights of the Round Table ride out on quests that will decide the fate of the realm, and every victory brings Britain closer to peace.

But not every knight at the table is loyal. Mordred's agents sit among them, smiling, swearing the same oaths, riding on the same quests, waiting for the moment to fail them from within.

Only Merlin knows who the traitors are. He cannot simply name them, though: if the forces of evil discover who he is, they will strike him down, and the kingdom falls with him. So the wizard must guide the loyal knights in whispers and hints, while the traitors try to bluff their way onto every quest.

Who do you trust? Who is lying? And if you are the one with secrets, how long can you keep them?

## The Characters

Every player is secretly dealt a character. **Good** wants three quests to succeed; **Evil** wants three to fail.

### Loyal Servants of Arthur

| | Character | What they know |
|:-:|---|---|
| <img src="avalon-pwa/public/Merlin.png" width="64" /> | **Merlin** | Sees every Evil player, except Mordred. Must guide Good without being found out, because the Assassin gets one shot at him at the end. |
| <img src="avalon-pwa/public/Percival.png" width="64" /> | **Percival** | Knows who Merlin is. If Morgana is in play, he sees two candidates and has to work out which one is real. |
| <img src="avalon-pwa/public/Servant.png" width="64" /> | **Loyal Servant** | Knows nothing but their own loyalty. Their weapons are logic, memory and reading the table. |

### Minions of Mordred

| | Character | What they know |
|:-:|---|---|
| <img src="avalon-pwa/public/Assassin.png" width="64" /> | **Assassin** | Knows the other Evil players. If Good wins three quests, the Assassin may name Merlin; a correct guess steals the win. |
| <img src="avalon-pwa/public/Morgana.png" width="64" /> | **Morgana** | Appears as Merlin to Percival, to muddy his only clue. |
| <img src="avalon-pwa/public/Mordred.png" width="64" /> | **Mordred** | Hidden even from Merlin. The traitor no one can see coming. |
| <img src="avalon-pwa/public/Oberon.png" width="64" /> | **Oberon** | Evil, but unknown to the other Evil players and blind to them. Merlin can still see him. |
| <img src="avalon-pwa/public/Minion.png" width="64" /> | **Minion of Mordred** | Knows the other Evil players (except Oberon) and sabotages from the shadows. |

Merlin and the Assassin are in every game. The host can add Percival, Morgana, Mordred and Oberon, or pick one of the suggested line-ups.

## How to Play

1. **Gather the knights.** One player creates a realm and shares the 4-character room code. Everyone joins, taps *Ready*, and the host begins the quest.
2. **Learn your role.** Each phone shows only its owner's character and what they know about the others. Keep your screen to yourself.
3. **Propose a team.** The leader (👑) picks knights for the current quest. Leadership passes clockwise each round.
4. **Vote.** Everyone approves or rejects the team at the same time, and the votes are revealed together. A team goes ahead with a majority of approvals. **Five rejected teams in a row and Evil wins.**
5. **Go on the quest.** Team members secretly play a card. Good players can only play *Success*; Evil players may choose *Success* or *Fail*. The cards are flipped one by one, with no way to tell who played which. A single *Fail* sinks the quest.
6. **Win or be betrayed.** Three failed quests win the game for Evil. Three successful quests seem to win it for Good, but then the Assassin gets one guess at Merlin. Name him, and Evil snatches victory at the last moment.

Talk, accuse, defend, bluff. The app handles the secrets; the table handles the drama.

### Team sizes

| Players | Good vs Evil | Quest 1 | Quest 2 | Quest 3 | Quest 4 | Quest 5 |
|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| 5  | 3 vs 2 | 2 | 3 | 2 | 3 | 3 |
| 6  | 4 vs 2 | 2 | 3 | 4 | 3 | 4 |
| 7  | 4 vs 3 | 2 | 3 | 3 | 4* | 4 |
| 8  | 5 vs 3 | 3 | 4 | 4 | 5* | 5 |
| 9  | 6 vs 3 | 3 | 4 | 4 | 5* | 5 |
| 10 | 6 vs 4 | 3 | 4 | 4 | 5* | 5 |

\* With 7 or more players, the 4th quest needs **two** *Fail* cards to fail.

### Additional modes

- **Lady of the Lake 💧.** After quests 2, 3 and 4, whoever holds the Lady secretly learns one player's loyalty, then passes her to that player. They may share what they saw, or lie about it.
- **Targeting.** The leader also chooses *which* quest to attempt, in any order. The 5th quest stays locked until two quests have succeeded.

## Built With

React · Vite · Tailwind CSS · Firebase · deployed on Vercel 

## Credits

- Crest animals by Lorc, Delapouite and Caro Asercion from [game-icons.net](https://game-icons.net), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
