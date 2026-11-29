// Ember Clash: staged scenes for the entry's screenshots.
// Each shot freezes one readable moment of a real match: the title,
// a mid-fight clash, a special in flight, and the knockout. The game
// sets these states up from its own objects, so every pixel on screen
// is a render of the game's own code.

import { GROUND_Y } from './config.js';
import { STATES } from './fighters.js';

export function applyShot(game, name) {
  const { p1, p2, fx } = game;
  game.shot = name;
  game.phase = 'fight';
  game.banner = null;
  game.bannerTime = 0;
  game.timer = 60;
  game.round = 1;
  p1.roundsWon = 0;
  p2.roundsWon = 0;
  fx.particles = [];
  fx.texts = [];
  fx.slashes = [];
  fx.shake = 0;
  fx.hitstop = 0;

  if (name === 'title') {
    game.phase = 'title';
    p1.reset(330);
    p2.reset(950);
    return;
  }

  if (name === 'fight') {
    p1.reset(520);
    p2.reset(700);
    p1.health = 62;
    p2.health = 55;
    p1.meter = 48;
    p2.meter = 30;
    game.timer = 43;
    // Sola mid heavy slash, the blade about to land; Nix blocking.
    p1.state = STATES.ATTACK;
    p1.move = 'heavy';
    p1.stateTime = 12;
    p2.state = STATES.BLOCK;
    p2.blocking = true;
    fx.slashArc(640, GROUND_Y - 96, 1, '#ffb347', 110);
    fx.burst(690, GROUND_Y - 100, '#ffe08a', 10, 5);
    return;
  }

  if (name === 'special') {
    p1.reset(400);
    p2.reset(900);
    p1.health = 80;
    p2.health = 71;
    p1.meter = 12;
    p2.meter = 64;
    game.timer = 31;
    // Sola has just loosed an Ember Wave; Nix is jumping clear of it.
    p1.state = STATES.ATTACK;
    p1.move = 'special';
    p1.stateTime = 20;
    p2.state = STATES.JUMP;
    p2.y = GROUND_Y - 130;
    p2.vy = 2;
    game.projectiles.push({
      x: 640, y: GROUND_Y - 130, vx: 9, owner: p1,
      color: '#ff8c1a', radius: 26, damage: 9, kind: 'special',
    });
    fx.projectileTrail(590, GROUND_Y - 130, '#ff8c1a');
    fx.projectileTrail(610, GROUND_Y - 130, '#ffb347');
    return;
  }

  if (name === 'ko') {
    p1.reset(560);
    p2.reset(760);
    p1.health = 34;
    p2.health = 0;
    p1.meter = 88;
    p2.meter = 10;
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    game.timer = 18;
    game.round = 2;
    p1.state = STATES.WIN;
    p2.state = STATES.KO;
    p2.vy = 0;
    game.banner = 'K.O.!';
    game.bannerSub = 'Sola takes round 2';
    game.bannerTime = 0;
    fx.koBurst(760, GROUND_Y - 80);
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.phase = 'title';
}
