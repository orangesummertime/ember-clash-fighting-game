// Ember Clash: all drawing of fighters, HUD and screens.
// Fighters are vector characters: distinct silhouettes, colours and
// weapons, posed from their state machine. No sprites, no images.

import { BUTTONS, GROUND_Y, MOVES, VIEW_H, VIEW_W } from './config.js';
import { STATES } from './fighters.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawKatana(ctx, hx, hy, angle, len = 74) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.strokeStyle = '#e8ecf2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(len, -3);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, -2);
  ctx.lineTo(len, -5);
  ctx.stroke();
  ctx.restore();
}

function drawHammer(ctx, hx, hy, angle) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();
  ctx.fillStyle = '#8fa3b5';
  ctx.fillRect(48, -16, 34, 32);
  ctx.fillStyle = '#6fd3ff';
  ctx.fillRect(48, -16, 34, 6);
  ctx.restore();
}

// Pose numbers for a fighter in its current state. Returns joint angles
// and offsets the draw step uses; attacks animate through their frames.
function poseFor(f) {
  const p = {
    lean: 0, crouch: 0, armFront: 0.5, armBack: -0.4,
    legFront: 0.25, legBack: -0.25, bob: Math.sin(f.animTime * 0.09) * 2,
    weaponAngle: -0.5,
  };
  const st = f.state;
  if (st === STATES.WALK) {
    const s = Math.sin(f.walkPhase);
    p.legFront = s * 0.55;
    p.legBack = -s * 0.55;
    p.armFront = -s * 0.3;
    p.armBack = s * 0.3;
    p.bob = Math.abs(Math.cos(f.walkPhase)) * -3;
  } else if (st === STATES.JUMP) {
    p.legFront = 0.9;
    p.legBack = -0.7;
    p.armFront = -1.6;
    p.armBack = -1.2;
    p.lean = -0.12;
  } else if (st === STATES.CROUCH || st === STATES.BLOCK) {
    p.crouch = 26;
    p.legFront = 0.7;
    p.legBack = -0.5;
    p.lean = 0.18;
    p.armFront = -0.9;
    p.armBack = -0.7;
    p.weaponAngle = -1.1;
  } else if (st === STATES.ATTACK && f.move) {
    const m = MOVES[f.move];
    const total = m.startup + m.active + m.recovery;
    const k = Math.min(1, f.stateTime / total);
    if (f.move === 'light') {
      p.armFront = -1.5 + Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.4;
      p.lean = 0.28 * Math.sin(Math.min(1, k * 1.6) * Math.PI);
      p.weaponAngle = -1.5;
    } else if (f.move === 'heavy') {
      p.armFront = -2.4 + k * 1.6;
      p.armBack = -1.8 + k * 1.2;
      p.lean = 0.35;
      p.weaponAngle = -2.6 + k * 2.4;
      p.legFront = 0.5;
      p.legBack = -0.45;
    } else {
      p.armFront = -1.5;
      p.armBack = -1.5;
      p.lean = -0.1;
      p.weaponAngle = -1.5;
    }
  } else if (st === STATES.HIT) {
    p.lean = -0.35;
    p.armFront = -0.3;
    p.armBack = 0.4;
    p.legFront = 0.4;
    p.legBack = -0.2;
  } else if (st === STATES.BLOCKSTUN) {
    p.lean = -0.18;
    p.crouch = 8;
    p.armFront = -0.9;
    p.weaponAngle = -1.1;
  } else if (st === STATES.WIN) {
    p.armFront = -2.8;
    p.armBack = -0.4;
    p.lean = -0.12;
    p.weaponAngle = -2.6;
    p.bob = -4;
  }
  return p;
}

export function drawFighter(ctx, f) {
  const d = f.def;
  const p = poseFor(f);
  const h = d.height;
  const hipY = -h * 0.48 + p.crouch * 0.6;
  const shoulderY = -h * 0.8 + p.crouch * 0.6;
  const headY = -h * 0.92 + p.crouch * 0.6;

  ctx.save();
  ctx.translate(f.x, f.y + p.bob * 0.4);
  ctx.scale(f.facing, 1);

  if (f.state === STATES.KO) {
    // Lying flat on the floor, weapon dropped beside the body.
    ctx.rotate(-Math.PI / 2 + 0.12);
    ctx.translate(0, 6);
  } else {
    ctx.rotate(p.lean * 0.4);
  }

  const dark = d.clothDark;
  const cloth = d.cloth;
  const skin = d.skin;
  const wide = d.id === 'nix';

  // Back leg and back arm first.
  const footBackX = -12 + Math.sin(p.legBack) * 26;
  const footFrontX = 14 + Math.sin(p.legFront) * 26;
  const footY = -hipY;
  limb(ctx, -4, hipY, footBackX, footY - 4, wide ? 13 : 10, dark);
  limb(ctx, -4, hipY, footBackX, footY - 4, wide ? 13 : 10, dark);
  // Torso.
  ctx.fillStyle = cloth;
  ctx.beginPath();
  const torsoW = wide ? 34 : 26;
  ctx.roundRect(-torsoW / 2, shoulderY, torsoW, hipY - shoulderY + 6, 8);
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-torsoW / 2, hipY - 8, torsoW, 6);
  if (wide) {
    // Shoulder plates for the warden.
    ctx.fillStyle = '#8fa3b5';
    ctx.beginPath();
    ctx.arc(-6, shoulderY + 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(10, shoulderY + 8, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (d.id === 'sola') {
    // Flame ponytail and headband.
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 10);
    ctx.quadraticCurveTo(-26, headY - 26, -18, headY + 6);
    ctx.quadraticCurveTo(-30, headY + 26, -12, headY + 30);
    ctx.quadraticCurveTo(-8, headY + 8, -2, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.fillRect(-11, headY - 13, 30, 5);
  } else {
    // Horned helm.
    ctx.fillStyle = '#7d94a8';
    ctx.beginPath();
    ctx.arc(4, headY - 2, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-12, headY - 4, 32, 6);
    ctx.fillStyle = '#dfe9f2';
    ctx.beginPath();
    ctx.moveTo(-10, headY - 8);
    ctx.quadraticCurveTo(-26, headY - 26, -28, headY - 30);
    ctx.quadraticCurveTo(-14, headY - 22, -8, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, headY - 8);
    ctx.quadraticCurveTo(34, headY - 26, 36, headY - 30);
    ctx.quadraticCurveTo(22, headY - 22, 16, headY - 10);
    ctx.closePath();
    ctx.fill();
  }
  // Feet: small flats that ground the figure on the floor.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(footBackX + 4, footY - 3, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(footFrontX + 6, footY - 3, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Front leg.
  limb(ctx, 4, hipY, footFrontX, footY - 4, wide ? 13 : 10, cloth);
  // Front arm + weapon.
  const handX = 16 + Math.cos(p.armFront) * 30;
  const handY = shoulderY + 22 + Math.sin(p.armFront) * 30;
  limb(ctx, 6, shoulderY + 10, handX, handY, 9, skin);
  limb(ctx, -6, shoulderY + 10, -16 + Math.cos(p.armBack) * 22, shoulderY + 22 + Math.sin(p.armBack) * 22, 9, skin);
  if (d.weapon === 'katana') drawKatana(ctx, handX, handY, p.weaponAngle);
  else drawHammer(ctx, handX, handY, p.weaponAngle);
  ctx.restore();

  // Special projectile is drawn by the game loop, not here.
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe08a');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = '#f5d9a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

export function drawHud(ctx, game) {
  const { p1, p2, timer, round } = game;
  const bw = 480;
  const by = 26;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 4;
  ctx.strokeText('SOLA', 40, by - 4);
  ctx.fillText('SOLA', 40, by - 4);
  ctx.textAlign = 'right';
  ctx.strokeText('NIX', 1240, by - 4);
  ctx.fillText('NIX', 1240, by - 4);

  healthBar(ctx, 40, by + 6, bw, 22, p1.health / 100, '#ff5a3c', false);
  healthBar(ctx, 1240 - bw, by + 6, bw, 22, p2.health / 100, '#6fd3ff', true);

  // Super meter under each health bar.
  for (const [fx, frac, col] of [[40, p1.meter / 100, '#ffb347'], [1240 - bw, p2.meter / 100, '#9fe8ff']]) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(fx - 1, by + 34, bw + 2, 9);
    ctx.fillStyle = col;
    ctx.fillRect(fx, by + 35, bw * frac, 7);
  }

  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(640, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5d9a8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), 640, 56);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffb347' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(596 - i * 26, 92, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#9fe8ff' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(684 + i * 26, 92, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f5d9a8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`ROUND ${round}`, 640, 116);
}

export function drawBanner(ctx, text, sub, color = '#ffffff') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText(text, 640, 330);
  if (sub) {
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

function button(ctx, b, label, sub, hover) {
  ctx.save();
  ctx.fillStyle = hover ? 'rgba(255, 179, 71, 0.95)' : 'rgba(20, 12, 30, 0.85)';
  ctx.strokeStyle = '#f5d9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hover ? '#241a2e' : '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(label, b.x + b.w / 2, b.y + (sub ? 26 : 38));
  if (sub) {
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = hover ? '#4a3a52' : '#f5d9a8';
    ctx.fillText(sub, b.x + b.w / 2, b.y + 48);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, mouse) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 90, 26, 0.7)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Sola, the Ember Blade  vs  Nix, the Frost Warden', 640, 240);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#f5d9a8';
  ctx.fillText('Two fighters. One screen. Best of three rounds.', 640, 272);
  ctx.fillText('P1: A / D move · W jump · S crouch · hold back to block · F light · G heavy · H special', 640, 312);
  ctx.fillText('P2: Arrow keys move · hold back to block · , light · . heavy · / special', 640, 340);
  ctx.fillText('First to 25 meter casts a special. Click the buttons or press Enter to fight.', 640, 368);

  const hover = (b) => mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h;
  button(ctx, BUTTONS.start, 'START FIGHT', 'Enter', hover(BUTTONS.start));
  button(ctx, BUTTONS.cpu, game.cpu ? 'P2: CPU — ON' : 'P2: CPU — OFF', null, hover(BUTTONS.cpu));
  button(ctx, BUTTONS.help, 'HOW TO PLAY', null, hover(BUTTONS.help));
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(12, 8, 20, 0.92)';
  ctx.fillRect(240, 120, 800, 480);
  ctx.strokeStyle = '#f5d9a8';
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 120, 800, 480);
  ctx.fillStyle = '#ffb347';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 170);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '20px system-ui, sans-serif';
  const lines = [
    'Goal: drain the other fighter’s health bar before the 60-second timer ends.',
    'Win 2 rounds to take the match. A draw round goes to the fighter with more health.',
    '',
    'P1 — Sola (left):  A / D move · W jump · S crouch · hold A or D away to block',
    '                    F light slash · G heavy slash · H Ember Wave (needs 25 meter)',
    'P2 — Nix (right):  Arrow keys move · hold the away arrow to block',
    '                    , light swing · . heavy swing · / Glacier Spike (needs 25 meter)',
    '',
    'Meter builds when you land hits, take hits, or block. Specials cost 25 meter.',
    'Blocking cuts damage to a fifth. Heavy attacks break through a careless guard.',
    'Click START FIGHT, or press Enter. Click the CPU button to let the machine play Nix.',
    '',
    'Press Esc to close this panel. Press Enter on the results screen to rematch.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 280, 210 + i * 30));
}

export function drawMatchEnd(ctx, game, mouse) {
  const winner = game.matchWinner;
  ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawBanner(ctx, `${winner.def.name} WINS`, `${winner.def.name}, ${winner.def.title} — ${winner.roundsWon} rounds to ${winner === game.p1 ? game.p2.roundsWon : game.p1.roundsWon}`, winner.def.id === 'sola' ? '#ffb347' : '#9fe8ff');
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press Enter or click below for a rematch.', 640, 420);
  const hover = mouse.x >= BUTTONS.rematch.x && mouse.x <= BUTTONS.rematch.x + BUTTONS.rematch.w
    && mouse.y >= BUTTONS.rematch.y && mouse.y <= BUTTONS.rematch.y + BUTTONS.rematch.h;
  button(ctx, BUTTONS.rematch, 'REMATCH', 'Enter', hover);
}

export { VIEW_H, VIEW_W, GROUND_Y };
