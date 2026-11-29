// Ember Clash: the game loop, input, rounds and collisions.
// The match runs at a fixed 60Hz step. Phases: title, fight, match end.
// A `?shot=<name>` query freezes one staged moment for screenshots.

import { BUTTONS, CONTROLS, FRAME, GROUND_Y, MOVES, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W } from './config.js';
import { drawArena } from './arena.js';
import { Effects } from './effects.js';
import { Fighter, STATES } from './fighters.js';
import { FIGHTERS } from './config.js';
import { drawBanner, drawFighter, drawHelp, drawHud, drawMatchEnd, drawTitle } from './render.js';
import { applyShot } from './shots.js';
import { Sfx } from './audio.js';

// Surface load errors in the page title so a headless run can see them.
window.addEventListener('error', (e) => { document.title = `ERR: ${e.message}`; });

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class Game {
  constructor() {
    this.p1 = new Fighter(FIGHTERS.sola, 0, 430);
    this.p2 = new Fighter(FIGHTERS.nix, 1, 850);
    this.fx = new Effects();
    this.sfx = new Sfx();
    this.phase = 'title';
    this.cpu = true;
    this.showHelp = false;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerTick = 0;
    this.fighting = false;
    this.banner = null;
    this.bannerSub = null;
    this.bannerTime = 0;
    this.matchWinner = null;
    this.projectiles = [];
    this.shot = null;
    this.frame = 0;
    this.mouse = { x: -1, y: -1 };
    this.keys = new Set();
    this.pressed = new Set();
    this.cpuThink = 0;
    this.cpuPlan = null;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(430);
    this.p2.reset(850);
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.timerTick = 0;
    this.fighting = false;
    this.roundWinner = null;
    this.roundHow = null;
    this.phase = 'fight';
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = null;
    this.bannerTime = 0;
    this.sfx.round();
  }

  endRound(winner, how) {
    this.fighting = false;
    this.banner = how === 'ko' ? 'K.O.!' : 'TIME UP';
    this.bannerSub = winner ? `${winner.def.name} takes round ${this.round}` : 'Draw round — replay';
    this.bannerTime = 0;
    if (how === 'ko') {
      this.sfx.ko();
      this.fx.koBurst(winner === this.p1 ? this.p2.x : this.p1.x, GROUND_Y - 80);
    }
    this.roundWinner = winner;
    this.roundHow = how;
  }

  resolveRound() {
    const w = this.roundWinner;
    if (w) {
      w.roundsWon += 1;
      if (w.roundsWon >= ROUNDS_TO_WIN) {
        this.matchWinner = w;
        w.state = STATES.WIN;
        this.phase = 'matchEnd';
        return;
      }
      this.round += 1;
    }
    this.startRound();
  }

  // Read the held keys into one fighter's input for this frame.
  readInput(fighter, foe) {
    const c = fighter.side === 0 ? CONTROLS.p1 : CONTROLS.p2;
    const awayLeft = foe.x < fighter.x; // foe on the left: away is right
    const held = (code) => this.keys.has(code);
    const hit = (code) => this.pressed.has(code);
    const blockKey = awayLeft ? c.right : c.left;
    return {
      left: held(c.left),
      right: held(c.right),
      jump: hit(c.jump),
      crouch: held(c.crouch),
      block: held(blockKey) && !held(awayLeft ? c.left : c.right),
      light: hit(c.light),
      heavy: hit(c.heavy),
      special: hit(c.special),
    };
  }

  // A small CPU for Nix (or Sola): walk in, strike in range, block sometimes.
  cpuInput(me, foe) {
    this.cpuThink -= 1;
    if (this.cpuThink <= 0) {
      this.cpuThink = 10 + Math.floor(Math.random() * 8);
      const dist = Math.abs(foe.x - me.x);
      const plan = { left: false, right: false, jump: false, crouch: false, block: false, light: false, heavy: false, special: false };
      const toward = foe.x > me.x ? 'right' : 'left';
      if (foe.state === STATES.ATTACK && Math.random() < 0.45) {
        plan.block = true;
      } else if (dist > 150) {
        plan[toward] = true;
        if (Math.random() < 0.08) plan.jump = true;
      } else if (dist > 100) {
        plan[toward] = true;
        if (Math.random() < 0.25) plan.light = true;
      } else {
        const r = Math.random();
        if (r < 0.4) plan.light = true;
        else if (r < 0.6) plan.heavy = true;
        else if (r < 0.7 && me.meter >= 25) plan.special = true;
        else if (r < 0.8) plan.block = true;
        else plan[toward] = true;
      }
      this.cpuPlan = plan;
    }
    return this.cpuPlan;
  }

  fireSpecial(fighter) {
    const dir = fighter.facing;
    this.projectiles.push({
      x: fighter.x + dir * 60,
      y: GROUND_Y - 96,
      vx: dir * 9,
      owner: fighter,
      color: fighter.def.specialColor,
      radius: 20,
      damage: MOVES.special.damage,
      kind: 'special',
      hit: false,
    });
    this.sfx.fireball();
  }

  update() {
    this.frame += 1;
    if (this.shot) return; // Staged screenshot: frozen frame.

    if (this.phase === 'fight') {
      if (this.banner) {
        this.bannerTime += 1;
        // Round intro: ROUND n -> FIGHT! — only while no round has a winner.
        if (!this.fighting && !this.roundWinner && this.bannerTime === 70) {
          this.banner = 'FIGHT!';
          this.bannerSub = null;
          this.fighting = true;
        } else if (this.bannerTime > 110 && this.fighting) {
          this.banner = null;
        }
        if (!this.fighting && this.roundWinner && this.bannerTime > 140) this.resolveRound();
      }
      if (this.fighting) {
        if (this.fx.hitstop > 0) {
          // Hitstop: the whole fight freezes for a beat on a solid hit.
          this.fx.update();
          this.pressed.clear();
          return;
        }
        this.timerTick += 1;
        if (this.timerTick >= 60) {
          this.timerTick = 0;
          this.timer -= 1;
        }
        const in1 = this.readInput(this.p1, this.p2);
        const in2 = this.cpu ? this.cpuInput(this.p2, this.p1) : this.readInput(this.p2, this.p1);
        this.p1.update(in1, this.p2);
        this.p2.update(in2, this.p1);
        this.checkHits(this.p1, this.p2);
        this.checkHits(this.p2, this.p1);
        this.updateProjectiles();
        if (this.p1.health <= 0 || this.p2.health <= 0) {
          const winner = this.p1.health <= 0 ? this.p2 : this.p1;
          this.endRound(winner, 'ko');
        } else if (this.timer <= 0) {
          const winner = this.p1.health === this.p2.health ? null
            : this.p1.health > this.p2.health ? this.p1 : this.p2;
          this.endRound(winner, 'time');
        }
      }
    }
    this.fx.update();
    this.pressed.clear();
  }

  checkHits(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || attacker.moveHitDone) return;
    if (attacker.move === 'special') {
      // The projectile leaves on the first active frame; the shot itself
      // is fired from here so the code path stays in one place.
      if (attacker.stateTime === MOVES.special.startup) {
        this.fireSpecial(attacker);
      }
      attacker.moveHitDone = true;
      return;
    }
    const hb = defender.hurtbox();
    const overlap = box.x < hb.x + hb.w && box.x + box.w > hb.x
      && box.y < hb.y + hb.h && box.y + box.h > hb.y;
    if (!overlap) return;
    attacker.moveHitDone = true;
    const result = defender.takeHit(attacker.move, attacker);
    const hx = defender.x - defender.facing * 20;
    const hy = GROUND_Y - 100;
    if (result === 'block') {
      this.fx.blockSpark(hx, hy);
      this.sfx.block();
    } else {
      const heavy = attacker.move === 'heavy';
      this.fx.sparks(hx, hy, heavy);
      this.fx.slashArc(attacker.x + attacker.facing * 50, hy, attacker.facing,
        attacker.def.specialColor, MOVES[attacker.move].reach);
      this.fx.damageNumber(hx, hy - 30, `-${MOVES[attacker.move].damage}`, heavy ? '#ffb347' : '#ffffff');
      if (heavy) this.sfx.heavyHit();
      else this.sfx.hit();
    }
  }

  updateProjectiles() {
    for (const pr of this.projectiles) {
      pr.x += pr.vx;
      this.fx.projectileTrail(pr.x, pr.y, pr.color);
      const foe = pr.owner === this.p1 ? this.p2 : this.p1;
      const hb = foe.hurtbox();
      const hit = !pr.hit && pr.x + pr.radius > hb.x && pr.x - pr.radius < hb.x + hb.w
        && pr.y + pr.radius > hb.y && pr.y - pr.radius < hb.y + hb.h;
      if (hit) {
        pr.hit = true;
        const result = foe.takeHit('special', pr.owner);
        if (result === 'block') {
          this.fx.blockSpark(pr.x, pr.y);
          this.sfx.block();
        } else {
          this.fx.sparks(pr.x, pr.y, true);
          this.fx.damageNumber(pr.x, pr.y - 30, `-${pr.damage}`, pr.color);
          this.sfx.heavyHit();
        }
      }
    }
    this.projectiles = this.projectiles.filter((pr) => !pr.hit && pr.x > -60 && pr.x < VIEW_W + 60);
  }

  draw() {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    const t = this.shot ? 600 : this.frame;
    drawArena(ctx, t);
    ctx.save();
    if (this.fx.shake > 0 && !this.shot) {
      ctx.translate((Math.random() - 0.5) * this.fx.shake, (Math.random() - 0.5) * this.fx.shake);
    }
    drawFighter(ctx, this.p1);
    drawFighter(ctx, this.p2);
    // Projectiles: a hot core with a wide glow so they read at a glance.
    for (const pr of this.projectiles) {
      const g = ctx.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, pr.radius + 16);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, pr.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius + 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pr.color;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    this.fx.draw(ctx);
    if (this.phase === 'title') {
      drawTitle(ctx, this, this.mouse);
      if (this.showHelp) drawHelp(ctx);
    } else {
      drawHud(ctx, this);
      if (this.banner) drawBanner(ctx, this.banner, this.bannerSub);
      if (this.phase === 'matchEnd') drawMatchEnd(ctx, this, this.mouse);
    }
  }
}

const game = new Game();

function inside(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function clickAt(x, y) {
  game.sfx.ensure();
  if (game.showHelp) {
    game.showHelp = false;
    return;
  }
  if (game.phase === 'title') {
    if (inside(BUTTONS.start, x, y)) {
      game.sfx.select();
      game.startMatch();
    } else if (inside(BUTTONS.cpu, x, y)) {
      game.cpu = !game.cpu;
      game.sfx.select();
    } else if (inside(BUTTONS.help, x, y)) {
      game.showHelp = true;
      game.sfx.select();
    }
  } else if (game.phase === 'matchEnd' && inside(BUTTONS.rematch, x, y)) {
    game.sfx.select();
    game.startMatch();
  }
}

window.addEventListener('keydown', (e) => {
  game.sfx.ensure();
  if (e.repeat) return;
  game.keys.add(e.code);
  game.pressed.add(e.code);
  if (e.code === 'Enter') {
    if (game.phase === 'title') game.startMatch();
    else if (game.phase === 'matchEnd') game.startMatch();
  }
  if (e.code === 'Escape') game.showHelp = false;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => game.keys.delete(e.code));
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  game.mouse.x = ((e.clientX - r.left) / r.width) * VIEW_W;
  game.mouse.y = ((e.clientY - r.top) / r.height) * VIEW_H;
});
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  clickAt(((e.clientX - r.left) / r.width) * VIEW_W, ((e.clientY - r.top) / r.height) * VIEW_H);
});

// Staged screenshot mode: ?shot=title|fight|special|ko
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Fixed-step loop.
let last = performance.now();
let acc = 0;
function loop(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= FRAME) {
    acc -= FRAME;
    game.update();
  }
  game.draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
