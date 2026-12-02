// LUMEN REEF — Prism Ray Defender: tuning, wave table and graphics presets.
// One job: every number the rest of the game balances against lives here.

export const WORLD = { width: 960, height: 640 };

export const PLAYER = {
  radius: 20,
  speed: 340,
  fireCooldown: 0.16,
  boltSpeed: 560,
  startLives: 3,
  invulnerableSeconds: 1.6,
};

export const COMBO = {
  shardValue: 25,
  killValue: 100,
  multiplierStep: 4, // shards banked per multiplier level
  maxMultiplier: 8,
  decaySeconds: 5, // combo timer; collecting a shard refills it
};

export const GRAPHICS_PRESETS = {
  low: { label: 'LOW', pixelRatio: 1, particles: 0.3, glow: false, bubbles: 10 },
  medium: { label: 'MEDIUM', pixelRatio: 1.5, particles: 0.6, glow: true, bubbles: 22 },
  high: { label: 'HIGH', pixelRatio: 2, particles: 1, glow: true, bubbles: 40 },
};

// Wave table: each wave names how many Gloom Motes drift down, how fast the
// reef current pushes them, and how often a wide Warden Mote appears.
export function wavePlan(wave) {
  const motes = Math.min(6 + wave * 3, 34);
  const speed = 46 + wave * 9;
  const wardens = wave >= 3 ? Math.floor((wave - 1) / 2) : 0;
  const spawnInterval = Math.max(0.45, 1.15 - wave * 0.07);
  return { motes, speed, wardens, spawnInterval };
}

export const PALETTE = {
  deep: '#1d3350',
  deepTop: '#2a4a6e',
  mint: '#b9e5df',
  aqua: '#8fd8e8',
  lavender: '#cdbdf0',
  blush: '#f3c9dc',
  cream: '#fff3df',
  coral: '#e8a2b4',
  gloom: '#4a4364',
  gloomCore: '#2e2a45',
};
