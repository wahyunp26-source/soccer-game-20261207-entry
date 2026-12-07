[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/wahyunp26-source/soccer-game-20261207-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/wahyunp26-source/soccer-game-20261207-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Night Strikers — Lumen Cup Soccer

A complete five-a-side soccer game played under the floodlights. Solaris FC
take on the Lunar Rovers in a three-minute Lumen Cup final: striped mowed
pitch, marked areas, two goals with nets, a seeded crowd that jumps when the
ball crosses the line, confetti, screen shake, charged shots that rise, and a
full-time whistle with a result screen.

Entry for the [make.fun bounty](https://make.fun/bounty/best-soccer-game-20261207-1600)

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step — every file the game loads lives
under `game/`.

- **WASD / Arrow keys** — move (you control the ringed player; control
  switches to the home player nearest the ball)
- **SPACE (hold, then release)** — charge a shot and let it fly; longer hold,
  harder and higher
- **X** — pass to the best-placed teammate
- **SHIFT** — sprint (drains stamina, shown bottom-left)
- **Mouse** — click KICK OFF / PLAY AGAIN, or press Enter / R

The match lasts 3:00. Goals pause for a celebration, then play restarts with
a kickoff for the team that conceded. At full time the result screen shows
the final score and the cup winner.

## What is inside

- `game/src/config.js` — pitch, teams, tuning and the seeded crowd
- `game/src/input.js` — keyboard and mouse state
- `game/src/audio.js` — WebAudio whistles, kicks and crowd (all synthesized)
- `game/src/physics.js` — ball flight, bounces, tackles and goal detection
- `game/src/ai.js` — teammates, pressing opponents and the goalkeeper
- `game/src/match.js` — menu / kickoff / play / goal / full-time state machine
- `game/src/render.js` — the night stadium, pitch, players, ball and HUD
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=menu|kickoff|play|goal|fulltime`)
- `game/src/main.js` — the frame loop and wiring
- `main.ts` — the entry program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` with the kit's
  `vendor/makefun-game.ts`

## Screenshots

`1-cover.jpg` is the cover: live play with the ball rising toward goal.
`2-kickoff.jpg`, `3-goal.jpg` and `4-fulltime.jpg` show the kickoff, a goal
celebration and the full-time result. All four are real renders of this
game's own code in headless Chrome.

---

Built for the make.fun best soccer game bounty. If you like building games
like this, come and play: https://make.fun — refer a friend and we both get
a boost.
