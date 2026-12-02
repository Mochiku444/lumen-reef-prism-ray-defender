# lumen-reef-prism-ray-defender

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Mochiku444/lumen-reef-prism-ray-defender/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Mochiku444/lumen-reef-prism-ray-defender/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**LUMEN REEF — Prism Ray Defender.** An original pastel reef-defense arcade
game for make.fun's [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty ($100 in USDC, top 50 paid). You are the Prism Ray, the reef's last
light-keeper: Gloom Motes drift down through the light shafts to smother the
coral, and every mote that slips past the reef floor costs a life. Blast them
with light bolts, bank the Lume Shards they drop to raise your combo
multiplier up to ×8, survive escalating waves, and bring down the wide
Warden Motes that appear from wave 3. One screen shows it all: score at the
top, lives in the corner, the wave number, a combo meter, and a game-over
screen with your final score.

## How to play

- **Move:** WASD / arrow keys, mouse drag, or touch drag
- **Shoot:** Space or hold pointer · **Pause:** P · **Restart:** Enter on the game-over screen
- Graphics presets (LOW / MEDIUM / HIGH) live in the lobby panel under the
  game and switch any time without resetting a run; sound toggles there too.
- Synthesised Web Audio effects (no audio files), stereo-panned by position.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `game/` with any static file
server and open `game/index.html`. The game is plain static files and plays
fully offline; nothing loads over the network.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library, unchanged from the official kit.

## Layout

- `game/index.html` + `game/style.css` — the page and its pastel reef styling
- `game/src/config.js` — tuning, wave table, graphics presets, palette
- `game/src/main.js` — game loop and state machine (lobby → waves → game over)
- `game/src/entities.js` — pooled motes, bolts, shards, particles, bubbles
- `game/src/render.js` — canvas drawing: reef, ray, Gloom, HUD
- `game/src/input.js` — keyboard / mouse / touch input state
- `game/src/audio.js` — synthesised stereo sound effects and mute
- `game/src/random.js` — seeded RNG so runs and screenshots are reproducible
- `screenshots/` — three genuine renders of this game's own code

## License

MIT — see `LICENSE`.
