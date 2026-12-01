# STARFORGE — Neon Arcade

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/TonyWanders/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/TonyWanders/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

![STARFORGE](https://img.shields.io/badge/make.fun-arcade--game-37e6ff)
![STARFORGE](https://img.shields.io/badge/STARFORGE-neon--arcade-ff5d7a)

A complete, original arcade game for the make.fun **best arcade game** bounty.
Blast the swarm, chain kills to raise your score multiplier, grab shards,
shields and overdrive — and every fifth wave wakes the Dreadnought.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with
`node serve.ts` and open http://localhost:8080). No network, no build step.

| Control | Action |
| --- | --- |
| Arrows / WASD | Fly the ship |
| Mouse | Steer the ship |
| Space / Click (hold) | Fire |
| P / Esc | Pause |
| M | Mute |

## The rules, in ten seconds

- **Shoot the swarm.** Drifters, Weavers, Gunners and Splitters come in waves.
  Splitters burst into two minis. Gunners shoot back.
- **Chain kills.** Eight kills without taking a hit raises your multiplier,
  up to x8. Taking a hit resets it to x1 — risk pays, carelessness costs.
- **Grab pickups.** Shards pay bonus score, shields block one hit, overdrive
  doubles your fire rate, repairs restore a hull.
- **Survive the waves.** Each wave is bigger and faster. Every fifth wave a
  Dreadnought boss arrives with a radial bullet storm and a health bar.
- **Three hulls.** Lose them all and the game is over — the final score,
  wave reached and kills are shown, and Space flies again instantly.

## What is in this repo

- `game/` — the playable game, plain static files: `index.html` plus ES
  modules under `game/src/`, one file per job.
  - `config.js` — every tuning number and colour
  - `random.js` — seeded randomness (same seed, same game)
  - `world.js` — state, spawning, combat, scoring, waves
  - `render.js` — all canvas art, the HUD and the four screens
  - `input.js` — keyboard and mouse
  - `audio.js` — synthesised sound effects and music (WebAudio, no files)
  - `shots.js` — the staged screenshot scenes (`?shot=start|play|boss|end`)
  - `main.js` — boot and the fixed-step game loop
- `screenshots/` — four real renders of the game's own code
- `main.ts` — the make.fun hand-in program (Node 22, standard library only)
- `serve.ts` — a tiny local static server for playing the game
- `tests/` — headless logic tests: `node --test tests/world.test.mjs`

## Screenshots

The cover is the title screen; then live play, the Dreadnought boss fight,
and game over with the final score. Every shot is a real render of the game
in a browser (`?shot=…&seed=1`), never edited or composited.

## Tests

```sh
node --test tests/world.test.mjs   # 13 tests: combat, scoring, waves, boss, determinism
```
