// Ember Clash: shared constants for the fighting game.
// All tuning lives here so the other modules stay small and readable.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 600;
export const GRAVITY = 0.75;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -14.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;

// Frames are 1/60s ticks; the loop runs at a fixed 60Hz step.
export const FRAME = 1000 / 60;

// Move table: startup / active / recovery in frames, damage, reach in px,
// knockback in px per frame, and how much super meter the move builds.
export const MOVES = {
  light:   { startup: 4,  active: 3,  recovery: 9,  damage: 5,  reach: 78,  knock: 3.0, meter: 7,  height: 46 },
  heavy:   { startup: 11, active: 4,  recovery: 17, damage: 12, reach: 104, knock: 7.5, meter: 12, height: 52 },
  special: { startup: 15, active: 1,  recovery: 20, damage: 9,  reach: 60,  knock: 5.0, meter: -25, height: 40 },
};

// Fighter definitions: original characters, their colours and their kit.
export const FIGHTERS = {
  sola: {
    id: 'sola',
    name: 'SOLA',
    title: 'the Ember Blade',
    skin: '#f2c29b',
    cloth: '#c62f2f',
    clothDark: '#7e1b1b',
    trim: '#ffb347',
    hair: '#ff7a1a',
    weapon: 'katana',
    specialName: 'Ember Wave',
    specialColor: '#ff8c1a',
    height: 148,
    width: 46,
  },
  nix: {
    id: 'nix',
    name: 'NIX',
    title: 'the Frost Warden',
    skin: '#cfe4ef',
    cloth: '#2f6fb2',
    clothDark: '#1b3f6e',
    trim: '#9fe8ff',
    hair: '#bfe9ff',
    weapon: 'hammer',
    specialName: 'Glacier Spike',
    specialColor: '#6fd3ff',
    height: 158,
    width: 58,
  },
};

// Keyboard controls. P1 left side, P2 right side; mouse drives the menus.
export const CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
    light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
    light: 'Comma', heavy: 'Period', special: 'Slash',
  },
};

// Menu buttons (canvas coordinates) for mouse play.
export const BUTTONS = {
  start: { x: 490, y: 470, w: 300, h: 64 },
  cpu: { x: 490, y: 548, w: 300, h: 44 },
  help: { x: 490, y: 604, w: 300, h: 44 },
  rematch: { x: 490, y: 500, w: 300, h: 64 },
};
