// Pooled entities: Gloom Motes, Warden Motes, light bolts, Lume Shards,
// particles and rising bubbles. One job: own every moving thing's state and
// per-frame motion, with pools so the hot loop never allocates.

import { WORLD } from './config.js';
import { randomRange } from './random.js';

const MAX_MOTES = 40;
const MAX_BOLTS = 60;
const MAX_SHARDS = 40;
const MAX_PARTICLES = 220;

function makePool(size, factory) {
  const pool = [];
  for (let i = 0; i < size; i++) pool.push(factory());
  return pool;
}

export function createEntities(rng) {
  const motes = makePool(MAX_MOTES, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, radius: 16, hp: 1, warden: false, wobble: 0 }));
  const bolts = makePool(MAX_BOLTS, () => ({ active: false, x: 0, y: 0, vy: 0 }));
  const shards = makePool(MAX_SHARDS, () => ({ active: false, x: 0, y: 0, vy: 0, spin: 0 }));
  const particles = makePool(MAX_PARTICLES, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' }));
  const bubbles = [];
  let particleCursor = 0;

  function spawnMote(x, speed, warden) {
    const mote = motes.find((m) => !m.active);
    if (!mote) return;
    mote.active = true;
    mote.x = x;
    mote.y = warden ? -46 : -24;
    mote.vx = randomRange(rng, -14, 14);
    mote.vy = speed * (warden ? 0.55 : randomRange(rng, 0.85, 1.2));
    mote.radius = warden ? 34 : randomRange(rng, 13, 20);
    mote.hp = warden ? 6 : 1;
    mote.warden = warden;
    mote.wobble = randomRange(rng, 0, Math.PI * 2);
  }

  function fireBolt(x, y, speed) {
    const bolt = bolts.find((b) => !b.active);
    if (!bolt) return;
    bolt.active = true;
    bolt.x = x;
    bolt.y = y;
    bolt.vy = -speed;
  }

  function dropShard(x, y) {
    const shard = shards.find((s) => !s.active);
    if (!shard) return;
    shard.active = true;
    shard.x = x;
    shard.y = y;
    shard.vy = 62;
    shard.spin = randomRange(rng, 0, Math.PI * 2);
  }

  function burst(x, y, color, count, particleScale) {
    const total = Math.round(count * particleScale);
    for (let i = 0; i < total; i++) {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      const angle = rng() * Math.PI * 2;
      const speed = randomRange(rng, 30, 150);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = randomRange(rng, 0.3, 0.7);
      p.life = p.maxLife;
      p.size = randomRange(rng, 2, 4.5);
      p.color = color;
    }
  }

  function seedBubbles(count) {
    bubbles.length = 0;
    for (let i = 0; i < count; i++) {
      bubbles.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: randomRange(rng, 1.5, 4.5), speed: randomRange(rng, 12, 34) });
    }
  }

  function stepEntities(dt) {
    for (const mote of motes) {
      if (!mote.active) continue;
      mote.wobble += dt * 2.2;
      mote.x += (mote.vx + Math.sin(mote.wobble) * 18) * dt;
      mote.y += mote.vy * dt;
      // Motes that pass the reef floor stay active: main.js charges the life.
    }
    for (const bolt of bolts) {
      if (!bolt.active) continue;
      bolt.y += bolt.vy * dt;
      if (bolt.y < -16) bolt.active = false;
    }
    for (const shard of shards) {
      if (!shard.active) continue;
      shard.y += shard.vy * dt;
      shard.spin += dt * 3;
      if (shard.y > WORLD.height + 14) shard.active = false;
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (const bubble of bubbles) {
      bubble.y -= bubble.speed * dt;
      if (bubble.y < -6) { bubble.y = WORLD.height + 6; bubble.x = rng() * WORLD.width; }
    }
  }

  function countActiveMotes() {
    let n = 0;
    for (const mote of motes) if (mote.active) n++;
    return n;
  }

  function clearAllEntities() {
    for (const list of [motes, bolts, shards, particles]) {
      for (const item of list) item.active = false;
    }
  }

  return { motes, bolts, shards, particles, bubbles, spawnMote, fireBolt, dropShard, burst, seedBubbles, stepEntities, countActiveMotes, clearAllEntities };
}
