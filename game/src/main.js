// LUMEN REEF — Prism Ray Defender: game loop and state machine.
// One job: run lobby → playing → wave-clear → game-over, wire input, audio,
// entities and rendering together, and stage deterministic screenshot scenes.

import { WORLD, PLAYER, COMBO, GRAPHICS_PRESETS, wavePlan, PALETTE } from './config.js';
import { createRandom, randomRange } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createEntities } from './entities.js';
import { drawScene, drawCenterText } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = createRandom(seed * 1000 + 17);
const input = createInput(canvas);
const audio = createAudio();
const entities = createEntities(rng);

const state = {
  mode: 'lobby', // lobby | playing | waveclear | gameover | paused
  time: 0,
  score: 0,
  lives: PLAYER.startLives,
  wave: 1,
  multiplier: 1,
  shardsBanked: 0,
  comboTimer: 0,
  player: { x: WORLD.width / 2, y: WORLD.height - 90, invulnerable: 0, fireTimer: 0 },
  entities,
  spawnLeft: 0,
  spawnTimer: 0,
  wavePlan: wavePlan(1),
  bannerTimer: 0,
  presetName: pickDefaultPreset(),
  muted: false,
};

function pickDefaultPreset() {
  return window.innerWidth < 760 ? 'medium' : 'high';
}

function preset() { return GRAPHICS_PRESETS[state.presetName]; }

function applyPreset() {
  const p = preset();
  const ratio = Math.min(window.devicePixelRatio || 1, p.pixelRatio);
  canvas.width = WORLD.width * ratio;
  canvas.height = WORLD.height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  entities.seedBubbles(p.bubbles);
}

function startWave(wave) {
  state.wave = wave;
  state.wavePlan = wavePlan(wave);
  state.spawnLeft = state.wavePlan.motes + state.wavePlan.wardens;
  state.spawnTimer = 0.4;
}

function startGame() {
  state.score = 0;
  state.lives = PLAYER.startLives;
  state.multiplier = 1;
  state.shardsBanked = 0;
  state.comboTimer = 0;
  state.player.x = WORLD.width / 2;
  state.player.y = WORLD.height - 90;
  state.player.invulnerable = 0;
  entities.clearAllEntities();
  startWave(1);
  state.mode = 'playing';
}

function panFor(x) { return (x / WORLD.width) * 2 - 1; }

function stepPlaying(dt) {
  const p = state.player;
  const s = input.state;
  let dx = (s.right ? 1 : 0) - (s.left ? 1 : 0);
  let dy = (s.down ? 1 : 0) - (s.up ? 1 : 0);
  if (s.pointerActive || (s.pointerX > 0 && document.pointerLockElement)) {
    // Pointer steers the ray toward the pointer's world position.
  }
  if (s.pointerActive) {
    const tx = s.pointerX * WORLD.width;
    const ty = s.pointerY * WORLD.height;
    dx = Math.max(-1, Math.min(1, (tx - p.x) / 40));
    dy = Math.max(-1, Math.min(1, (ty - p.y) / 40));
  }
  p.x = Math.max(30, Math.min(WORLD.width - 30, p.x + dx * PLAYER.speed * dt));
  p.y = Math.max(80, Math.min(WORLD.height - 26, p.y + dy * PLAYER.speed * dt));
  if (p.invulnerable > 0) p.invulnerable -= dt;

  p.fireTimer -= dt;
  if (s.firing && p.fireTimer <= 0) {
    p.fireTimer = PLAYER.fireCooldown;
    entities.fireBolt(p.x, p.y - 20, PLAYER.boltSpeed);
    audio.shoot(panFor(p.x));
  }

  if (state.spawnLeft > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = state.wavePlan.spawnInterval;
      state.spawnLeft--;
      const warden = state.spawnLeft < state.wavePlan.wardens;
      entities.spawnMote(randomRange(rng, 50, WORLD.width - 50), state.wavePlan.speed, warden);
    }
  }

  entities.stepEntities(dt);
  resolveCollisions();

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) { state.multiplier = 1; state.shardsBanked = 0; }
  }

  if (state.mode === 'playing' && state.spawnLeft <= 0 && entities.countActiveMotes() === 0) {
    state.mode = 'waveclear';
    state.bannerTimer = 1.8;
    audio.waveClear();
  }
}

function resolveCollisions() {
  const p = state.player;
  for (const bolt of entities.bolts) {
    if (!bolt.active) continue;
    for (const mote of entities.motes) {
      if (!mote.active) continue;
      const dist = Math.hypot(bolt.x - mote.x, bolt.y - mote.y);
      if (dist < mote.radius + 6) {
        bolt.active = false;
        mote.hp--;
        if (mote.hp <= 0) {
          mote.active = false;
          state.score += COMBO.killValue * state.multiplier;
          entities.burst(mote.x, mote.y, mote.warden ? PALETTE.lavender : PALETTE.aqua, mote.warden ? 26 : 12, preset().particles);
          if (rng() < 0.55 || mote.warden) entities.dropShard(mote.x, mote.y);
          audio.motePop(panFor(mote.x));
        } else {
          audio.wardenHit(panFor(mote.x));
        }
        break;
      }
    }
  }
  for (const shard of entities.shards) {
    if (!shard.active) continue;
    if (Math.hypot(shard.x - p.x, shard.y - p.y) < PLAYER.radius + 12) {
      shard.active = false;
      state.score += COMBO.shardValue * state.multiplier;
      state.shardsBanked++;
      state.comboTimer = COMBO.decaySeconds;
      if (state.shardsBanked % COMBO.multiplierStep === 0 && state.multiplier < COMBO.maxMultiplier) state.multiplier++;
      audio.shard(panFor(shard.x));
    }
  }
  if (p.invulnerable <= 0) {
    for (const mote of entities.motes) {
      if (!mote.active) continue;
      if (Math.hypot(mote.x - p.x, mote.y - p.y) < mote.radius + PLAYER.radius - 4) {
        mote.active = false;
        entities.burst(p.x, p.y, PALETTE.blush, 22, preset().particles);
        audio.hurt();
        state.lives--;
        state.multiplier = 1;
        state.shardsBanked = 0;
        p.invulnerable = PLAYER.invulnerableSeconds;
        if (state.lives <= 0) {
          state.mode = 'gameover';
          audio.gameOver();
        }
        break;
      }
    }
  }
  // A mote that slips past the reef floor costs a life too.
  for (const mote of entities.motes) {
    if (mote.active && mote.y - mote.radius > WORLD.height) {
      mote.active = false;
      if (state.mode === 'playing') {
        state.lives--;
        audio.hurt();
        if (state.lives <= 0) { state.mode = 'gameover'; audio.gameOver(); }
      }
    }
  }
}

function step(dt) {
  state.time += dt;
  if (input.consumePause()) {
    if (state.mode === 'playing') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'playing';
  }
  const confirmed = input.consumeConfirm();
  if (state.mode === 'lobby' && confirmed) { audio.unlock(); startGame(); }
  else if (state.mode === 'gameover' && confirmed) startGame();
  else if (state.mode === 'playing') stepPlaying(dt);
  else if (state.mode === 'waveclear') {
    entities.stepEntities(dt);
    state.bannerTimer -= dt;
    if (state.bannerTimer <= 0) { startWave(state.wave + 1); state.mode = 'playing'; }
  }
}

function render() {
  drawScene(ctx, state, preset());
  if (state.mode === 'lobby') {
    drawCenterText(ctx, [
      { text: 'LUMEN REEF', size: 54, bold: true, color: PALETTE.mint },
      { text: 'Prism Ray Defender', size: 27, color: PALETTE.blush, gap: 40 },
      { text: 'Blast the Gloom Motes. Bank Lume Shards to raise your combo.', size: 20, gap: 58 },
      { text: 'Move: WASD / arrows / drag · Shoot: Space / hold · Pause: P', size: 19, gap: 34 },
      { text: `Graphics: ${preset().label} — change it in the lobby panel`, size: 18, color: PALETTE.aqua, gap: 34 },
      { text: 'Press Enter, Space, or tap START', size: 22, bold: true, color: PALETTE.cream, gap: 52 },
    ]);
  } else if (state.mode === 'waveclear') {
    drawCenterText(ctx, [
      { text: `WAVE ${state.wave} CLEAR`, size: 42, bold: true, color: PALETTE.mint },
      { text: `Score ${state.score}`, size: 24, gap: 48 },
    ]);
  } else if (state.mode === 'gameover') {
    drawCenterText(ctx, [
      { text: 'GAME OVER', size: 50, bold: true, color: PALETTE.blush },
      { text: `Final score: ${state.score}`, size: 30, bold: true, gap: 54 },
      { text: `You held the reef for ${state.wave} wave${state.wave === 1 ? '' : 's'}`, size: 21, gap: 40 },
      { text: 'Press Enter or tap RESTART', size: 21, color: PALETTE.aqua, gap: 50 },
    ]);
  } else if (state.mode === 'paused') {
    drawCenterText(ctx, [
      { text: 'PAUSED', size: 42, bold: true },
      { text: 'Press P to resume', size: 21, gap: 48 },
    ]);
  }
}

// Deterministic staged scenes for genuine screenshots (?shot=play|combo|end).
function stageShotScene() {
  const shot = params.get('shot');
  if (!shot) return;
  startGame();
  if (shot === 'play' || shot === 'combo') {
    const isCombo = shot === 'combo';
    state.wave = isCombo ? 5 : 3;
    startWave(state.wave);
    state.spawnLeft = 0;
    state.score = isCombo ? 4850 : 1250;
    state.multiplier = isCombo ? 4 : 2;
    state.comboTimer = 3.4;
    state.shardsBanked = 6;
    state.lives = isCombo ? 2 : 3;
    const spots = isCombo
      ? [[140, 120], [260, 210], [390, 110], [520, 200], [650, 120], [790, 220], [860, 130], [450, 300], [700, 330], [200, 340]]
      : [[180, 150], [330, 230], [480, 130], [620, 250], [770, 160], [540, 320], [250, 330]];
    spots.forEach(([x, y], i) => { entities.spawnMote(x, 60, isCombo ? i === 3 || i === 7 : i === 3); const m = entities.motes.find((mm) => mm.active && mm.x === x); if (m) m.y = y; });
    entities.dropShard(430, 420); entities.dropShard(560, 470);
    if (isCombo) {
      entities.dropShard(310, 380); entities.dropShard(350, 430);
      entities.burst(650, 300, PALETTE.aqua, 18, 1);
      entities.burst(650, 300, PALETTE.blush, 10, 1);
    }
    state.player.x = isCombo ? 320 : 470;
    state.player.y = 520;
    entities.fireBolt(state.player.x, 470, PLAYER.boltSpeed);
    entities.fireBolt(state.player.x, 400, PLAYER.boltSpeed);
    state.mode = 'playing';
  } else if (shot === 'end') {
    state.score = 7350;
    state.wave = 6;
    state.lives = 0;
    state.mode = 'gameover';
  }
  // Freeze the staged frame: draw once, skip the live loop's motion.
  state.time = 2.4;
  entities.stepEntities(0.016);
  render();
  state.mode = `shot-${shot}`;
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 0.016);
  lastTimestamp = timestamp;
  if (!state.mode.startsWith('shot-')) {
    step(dt);
    render();
  }
  requestAnimationFrame(frame);
}

// Lobby controls (graphics preset lives here in the lobby, never in gameplay).
const presetSelect = document.getElementById('preset');
const soundButton = document.getElementById('sound');
const startButton = document.getElementById('start');
presetSelect.value = state.presetName;
presetSelect.addEventListener('change', () => { state.presetName = presetSelect.value; applyPreset(); if (state.mode.startsWith('shot-')) render(); });
soundButton.addEventListener('click', () => {
  audio.unlock();
  state.muted = audio.toggleMute();
  soundButton.textContent = state.muted ? 'Sound: OFF' : 'Sound: ON';
});
startButton.addEventListener('click', () => {
  audio.unlock();
  if (state.mode === 'lobby' || state.mode === 'gameover') startGame();
});
document.getElementById('lobby-panel').style.display = 'flex';
canvas.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('resize', () => { /* canvas is fixed-aspect; CSS scales it */ });

applyPreset();
if (params.get('shot')) document.getElementById('lobby-panel').style.display = 'none';
stageShotScene();
requestAnimationFrame(frame);
