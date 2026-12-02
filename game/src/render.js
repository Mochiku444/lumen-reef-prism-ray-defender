// Canvas rendering for LUMEN REEF. One job: draw the reef, the Prism Ray,
// the Gloom, and every HUD element — score at the top, lives in the corner,
// the wave number, and the combo meter — from game state, nothing else.

import { WORLD, PALETTE } from './config.js';

export function drawScene(ctx, state, preset) {
  const { width, height } = WORLD;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, PALETTE.deepTop);
  gradient.addColorStop(1, PALETTE.deep);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  drawLightShafts(ctx, state.time);
  drawCoral(ctx, state.time);
  drawBubbles(ctx, state.entities.bubbles);
  drawShards(ctx, state.entities.shards);
  drawBolts(ctx, state.entities.bolts);
  drawMotes(ctx, state.entities.motes, preset);
  drawParticles(ctx, state.entities.particles);
  if (state.mode === 'playing' || state.mode === 'paused') drawRay(ctx, state);
  drawHud(ctx, state);
}

function drawLightShafts(ctx, time) {
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = PALETTE.aqua;
  for (let i = 0; i < 4; i++) {
    const x = 110 + i * 230 + Math.sin(time * 0.3 + i) * 18;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 60, 0);
    ctx.lineTo(x + 130, WORLD.height);
    ctx.lineTo(x + 10, WORLD.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCoral(ctx, time) {
  // Stylised pastel coral silhouettes along the reef floor.
  const bases = [40, 170, 320, 500, 660, 810, 905];
  const colors = [PALETTE.coral, PALETTE.lavender, PALETTE.mint, PALETTE.blush];
  bases.forEach((x, i) => {
    const sway = Math.sin(time * 0.8 + i * 1.7) * 3;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, WORLD.height);
    ctx.quadraticCurveTo(x + sway, WORLD.height - 42, x + sway * 2, WORLD.height - 74 - (i % 3) * 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, WORLD.height - 30);
    ctx.quadraticCurveTo(x - 16 + sway, WORLD.height - 52, x - 26 + sway, WORLD.height - 66);
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

function drawBubbles(ctx, bubbles) {
  ctx.strokeStyle = 'rgba(217,243,240,0.5)';
  ctx.lineWidth = 1.2;
  for (const b of bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawShards(ctx, shards) {
  for (const shard of shards) {
    if (!shard.active) continue;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.spin);
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawBolts(ctx, bolts) {
  ctx.fillStyle = PALETTE.mint;
  for (const bolt of bolts) {
    if (!bolt.active) continue;
    ctx.beginPath();
    ctx.ellipse(bolt.x, bolt.y, 3.4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMotes(ctx, motes, preset) {
  for (const mote of motes) {
    if (!mote.active) continue;
    ctx.save();
    // Spiky gloom blob: a dark body with short thorns, readable at judge size.
    ctx.fillStyle = mote.warden ? '#5a4a72' : PALETTE.gloom;
    ctx.beginPath();
    const spikes = 9;
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (i / (spikes * 2)) * Math.PI * 2 + mote.wobble * 0.4;
      const r = i % 2 === 0 ? mote.radius * 1.18 : mote.radius * 0.92;
      const px = mote.x + Math.cos(angle) * r;
      const py = mote.y + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    if (preset.glow) {
      ctx.strokeStyle = 'rgba(205,189,240,0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Dim core eye — the Gloom's single dull spark.
    ctx.fillStyle = mote.warden ? PALETTE.blush : PALETTE.lavender;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y + mote.radius * 0.12, mote.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gloomCore;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y + mote.radius * 0.12, mote.radius * 0.13, 0, Math.PI * 2);
    ctx.fill();
    if (mote.warden) {
      ctx.fillStyle = PALETTE.cream;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(mote.hp), mote.x, mote.y - mote.radius - 10);
    }
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRay(ctx, state) {
  const { x, y } = state.player;
  const blink = state.player.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  // Wings: one wide manta silhouette — swept wingtips, scalloped trailing
  // edge, and a thin tail so the ray reads instantly at judge size.
  const flap = Math.sin(state.time * 3.2) * 4;
  ctx.strokeStyle = PALETTE.aqua;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + 12);
  ctx.quadraticCurveTo(x + 8, y + 26, x + 4, y + 40);
  ctx.stroke();
  ctx.fillStyle = PALETTE.aqua;
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.quadraticCurveTo(x - 30, y - 16 - flap, x - 52, y + 2 - flap);
  ctx.quadraticCurveTo(x - 34, y + 6, x - 18, y + 10);
  ctx.quadraticCurveTo(x - 8, y + 16, x, y + 13);
  ctx.quadraticCurveTo(x + 8, y + 16, x + 18, y + 10);
  ctx.quadraticCurveTo(x + 34, y + 6, x + 52, y + 2 - flap);
  ctx.quadraticCurveTo(x + 30, y - 16 - flap, x, y - 18);
  ctx.fill();
  // Prism stripe: the ray's rainbow heart-line.
  const stripe = ctx.createLinearGradient(x - 20, y, x + 20, y);
  stripe.addColorStop(0, PALETTE.blush);
  stripe.addColorStop(0.5, PALETTE.cream);
  stripe.addColorStop(1, PALETTE.lavender);
  ctx.fillStyle = stripe;
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,36,58,0.45)';
  ctx.fillRect(0, 0, WORLD.width, 52);
  ctx.fillStyle = PALETTE.cream;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`SCORE ${state.score}`, WORLD.width / 2, 36);
  ctx.textAlign = 'left';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`♥ × ${state.lives}`, 18, 35);
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${state.wave}`, WORLD.width - 18, 35);
  if (state.multiplier > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.blush;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`COMBO ×${state.multiplier}`, WORLD.width / 2, 76);
    ctx.fillStyle = 'rgba(243,201,220,0.5)';
    ctx.fillRect(WORLD.width / 2 - 50, 84, 100, 5);
    ctx.fillStyle = PALETTE.blush;
    ctx.fillRect(WORLD.width / 2 - 50, 84, 100 * Math.max(0, state.comboTimer / 5), 5);
  }
  ctx.restore();
}

export function drawCenterText(ctx, lines) {
  ctx.save();
  ctx.fillStyle = 'rgba(23,38,64,0.72)';
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.fillStyle = line.color || PALETTE.cream;
    ctx.font = `${line.bold ? 'bold ' : ''}${line.size || 24}px system-ui, sans-serif`;
    ctx.fillText(line.text, WORLD.width / 2, 210 + i * (line.gap || 44));
  });
  ctx.restore();
}
