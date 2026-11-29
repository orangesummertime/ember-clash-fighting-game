// Ember Clash: the stage. A sunset mountain dojo drawn in flat vector
// shapes: gradient sky, low sun, layered ridges, a torii gate, paper
// lanterns and a stone floor. No images, no network.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

function ridge(ctx, baseY, color, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, baseY + peaks[0]);
  for (let i = 1; i < peaks.length; i++) {
    const x = (VIEW_W / (peaks.length - 1)) * i;
    ctx.lineTo(x, baseY + peaks[i]);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

function torii(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  // Top lintel with a slight upward curve.
  ctx.beginPath();
  ctx.moveTo(-150, -190);
  ctx.quadraticCurveTo(0, -210, 150, -190);
  ctx.lineTo(140, -168);
  ctx.quadraticCurveTo(0, -186, -140, -168);
  ctx.closePath();
  ctx.fill();
  // Second lintel.
  ctx.fillRect(-118, -158, 236, 14);
  // Pillars.
  ctx.fillRect(-108, -158, 20, 158);
  ctx.fillRect(88, -158, 20, 158);
  // Centre plaque.
  ctx.fillStyle = '#f5d9a8';
  ctx.fillRect(-16, -158, 32, 40);
  ctx.restore();
}

function lantern(ctx, x, y, scale, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (glow) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 90);
    g.addColorStop(0, 'rgba(255, 190, 90, 0.5)');
    g.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(-4, -52, 8, 10);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a32e1d';
  ctx.lineWidth = 2;
  for (const dy of [-24, -8, 8, 24]) {
    ctx.beginPath();
    ctx.moveTo(-24, dy);
    ctx.quadraticCurveTo(0, dy + 6, 24, dy);
    ctx.stroke();
  }
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(-14, 40, 28, 6);
  ctx.fillRect(-4, 46, 8, 10);
  ctx.restore();
}

export function drawArena(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2c1e4e');
  sky.addColorStop(0.45, '#7e2f5e');
  sky.addColorStop(0.75, '#e2603f');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Low sun with a soft halo.
  const sunX = 640;
  const sunY = 430;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 220, 140, 0.9)');
  halo.addColorStop(0.5, 'rgba(255, 150, 80, 0.35)');
  halo.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fill();

  // Mountain ridges, far to near.
  ridge(ctx, 420, '#5b2a52', [0, -46, -12, -58, -20, -40, -8, -52, 0]);
  ridge(ctx, 480, '#3d1f3e', [0, -30, -58, -18, -44, -10, -50, -22, 0]);
  ridge(ctx, 540, '#2a1830', [0, -18, -34, -8, -26, -14, -30, -10, 0]);

  // Torii gate and lanterns behind the fighters.
  torii(ctx, 640, 560, 0.62, '#a32e1d');
  lantern(ctx, 150, 470, 0.9, true);
  lantern(ctx, 1130, 470, 0.9, true);

  // Stone floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#4a3a52');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const y = GROUND_Y + 18 + i * 24;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW_W, y);
    ctx.stroke();
  }
  // Warm light pooling under the sun.
  const pool = ctx.createRadialGradient(640, GROUND_Y + 10, 10, 640, GROUND_Y + 10, 420);
  pool.addColorStop(0, 'rgba(255, 180, 90, 0.22)');
  pool.addColorStop(1, 'rgba(255, 180, 90, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

  // Drifting embers and petals, slow and ambient.
  for (let i = 0; i < 26; i++) {
    const px = (i * 137 + t * (0.12 + (i % 3) * 0.05)) % (VIEW_W + 40) - 20;
    const py = 60 + ((i * 89) % 480) + Math.sin(t * 0.02 + i) * 12;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 150, 60, 0.7)' : 'rgba(255, 200, 220, 0.55)';
    ctx.beginPath();
    ctx.arc(px, py, i % 2 === 0 ? 2.4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
