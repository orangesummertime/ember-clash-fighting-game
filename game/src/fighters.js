// Ember Clash: the fighter. One class, two characters.
// A fighter is a small state machine: idle, walk, jump, crouch, block,
// attack (light / heavy / special, each with startup, active, recovery),
// hitstun, blockstun, ko and win. Positions are in canvas pixels, the
// ground is GROUND_Y, and x is the fighter's centre.

import { ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, JUMP_VELOCITY, MOVES, WALK_SPEED } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch', BLOCK: 'block',
  ATTACK: 'attack', HIT: 'hit', BLOCKSTUN: 'blockstun', KO: 'ko', WIN: 'win',
};

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 0 = left (P1), 1 = right (P2)
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 0 ? 1 : -1;
    this.state = STATES.IDLE;
    this.stateTime = 0; // frames spent in the current state
    this.move = null; // active move key: light | heavy | special
    this.moveHitDone = false;
    this.specialCooldown = 0;
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.animTime = Math.random() * 100;
    this.walkPhase = 0;
    this.blocking = false;
  }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === 0 ? 1 : -1;
    this.state = STATES.IDLE;
    this.stateTime = 0;
    this.move = null;
    this.moveHitDone = false;
    this.specialCooldown = 0;
    this.health = 100;
    this.meter = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get alive() { return this.health > 0; }
  get busy() {
    return this.state === STATES.ATTACK || this.state === STATES.HIT
      || this.state === STATES.BLOCKSTUN || this.state === STATES.KO || this.state === STATES.WIN;
  }
  get onGround() { return this.y >= GROUND_Y; }

  // Hurtbox: the body rectangle attacks test against.
  hurtbox() {
    const crouch = this.state === STATES.CROUCH || this.state === STATES.BLOCK;
    const h = crouch ? this.height * 0.72 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // Attack box while a move is in its active frames, or null.
  attackBox() {
    if (this.state !== STATES.ATTACK || !this.move) return null;
    const m = MOVES[this.move];
    const t = this.stateTime - m.startup;
    if (t < 0 || t >= m.active) return null;
    const front = this.x + (this.facing * this.width) / 2;
    const x = this.facing === 1 ? front : front - m.reach;
    return { x, y: this.y - this.height * 0.62 - m.height / 2, w: m.reach, h: m.height };
  }

  startMove(name) {
    if (this.busy || !this.onGround) return false;
    if (name === 'special') {
      if (this.meter < 25 || this.specialCooldown > 0) return false;
      this.meter -= 25;
      this.specialCooldown = 180;
    }
    this.move = name;
    this.moveHitDone = false;
    this.state = STATES.ATTACK;
    this.stateTime = 0;
    return true;
  }

  // Damage from the other fighter. Returns 'hit' | 'block' | 'ko'.
  takeHit(moveKey, attacker) {
    const m = MOVES[moveKey];
    const isBlocking = this.state === STATES.BLOCK
      || (this.onGround && !this.busy && this.blocking);
    if (isBlocking && this.facing !== attacker.facing) {
      this.health = Math.max(0, this.health - Math.ceil(m.damage * 0.2));
      this.meter = Math.min(100, this.meter + 4);
      this.state = STATES.BLOCKSTUN;
      this.stateTime = 0;
      this.vx = attacker.facing * 2.2;
      return 'block';
    }
    this.health = Math.max(0, this.health - m.damage);
    this.meter = Math.min(100, this.meter + 5);
    attacker.meter = Math.min(100, attacker.meter + m.meter);
    this.vx = attacker.facing * m.knock;
    if (this.health <= 0) {
      this.state = STATES.KO;
      this.stateTime = 0;
      this.vy = -7;
      return 'ko';
    }
    this.state = STATES.HIT;
    this.stateTime = 0;
    return 'hit';
  }

  update(input, foe) {
    this.animTime += 1;
    this.stateTime += 1;
    if (this.specialCooldown > 0) this.specialCooldown -= 1;

    // Face the opponent while standing on the ground.
    if (this.onGround && this.state !== STATES.KO && this.state !== STATES.WIN) {
      this.facing = foe.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case STATES.ATTACK: {
        const m = MOVES[this.move];
        const total = m.startup + m.active + m.recovery;
        if (this.stateTime >= total) {
          this.state = STATES.IDLE;
          this.stateTime = 0;
          this.move = null;
        }
        break;
      }
      case STATES.HIT:
        if (this.stateTime >= 12) { this.state = STATES.IDLE; this.stateTime = 0; }
        break;
      case STATES.BLOCKSTUN:
        if (this.stateTime >= 9) { this.state = STATES.IDLE; this.stateTime = 0; }
        break;
      case STATES.KO:
      case STATES.WIN:
        break;
      default: {
        // Free states: idle, walk, jump, crouch, block.
        this.blocking = !!input.block;
        if (!this.onGround) {
          this.state = STATES.JUMP;
        } else if (input.crouch) {
          this.state = input.block ? STATES.BLOCK : STATES.CROUCH;
        } else if (input.block) {
          this.state = STATES.BLOCK;
        } else if (input.left || input.right) {
          this.state = STATES.WALK;
          const dir = input.left ? -1 : 1;
          this.vx = dir * WALK_SPEED;
          this.walkPhase += 0.18;
        } else {
          this.state = STATES.IDLE;
          this.vx = 0;
        }
        if (input.jump && this.onGround) {
          this.vy = JUMP_VELOCITY;
          this.state = STATES.JUMP;
        }
        if (input.light) this.startMove('light');
        else if (input.heavy) this.startMove('heavy');
        else if (input.special) this.startMove('special');
        break;
      }
    }

    // Physics: gravity, ground, arena walls, friction.
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      this.y = GROUND_Y;
      this.vy = 0;
      if (this.state === STATES.JUMP) { this.state = STATES.IDLE; this.stateTime = 0; }
    }
    if (this.state === STATES.HIT || this.state === STATES.BLOCKSTUN) {
      this.vx *= 0.82;
    } else if (this.state !== STATES.WALK) {
      this.vx *= 0.6;
    }
    const half = this.width / 2;
    this.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, this.x));

    // Fighters never pass through each other.
    const push = (this.width + foe.width) / 2 - 6;
    const gap = foe.x - this.x;
    if (Math.abs(gap) < push && this.y > GROUND_Y - 120 && foe.y > GROUND_Y - 120) {
      const shove = (push - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.x -= dir * shove;
      foe.x += dir * shove;
    }
  }
}
