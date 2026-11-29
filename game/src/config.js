// Cinder Clash — config.js
// Arena, fighter and move data: every number the combat and the renderer share.
// Ember is the heavy hitter (slow, hard); Gale is the rangy speedster (fast, light).

export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 600,
  leftWall: 64,
  rightWall: 1216,
  // Fighters stand this far apart at the round start.
  startGap: 340,
};

// Per-fighter base numbers. Health is 100 for both; the match-up lives in speed,
// reach and damage, not in health.
export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'Ember',
    title: 'The Cinder Brawler',
    color: '#ff7a1a',
    dark: '#8a3c00',
    glow: '#ffb347',
    height: 148,
    halfWidth: 34,
    walkSpeed: 3.1,
    jumpSpeed: 13.2,
    weight: 1.0,
    desc: 'Heavy fists. Slow feet. Hits like a falling anvil.',
  },
  gale: {
    id: 'gale',
    name: 'Gale',
    title: 'The Storm Striker',
    color: '#19c2b8',
    dark: '#0a5e63',
    glow: '#7df0e6',
    height: 162,
    halfWidth: 28,
    walkSpeed: 4.3,
    jumpSpeed: 14.0,
    weight: 0.85,
    desc: 'Long reach. Quick feet. Cuts like the wind.',
  },
};

// One move shape, two sets of numbers. Startup/active/recovery are in frames
// at 60 Hz. Range is the reach of the hitbox past the attacker's front edge.
export const MOVES = {
  light: {
    kind: 'light',
    label: 'Jab',
    startup: 4,
    active: 3,
    recovery: 7,
    range: 78,
    damage: { ember: 6, gale: 5 },
    knockback: 3,
    hitstun: 11,
    hitstop: 4,
    meterGain: 10,
    meterTaken: 5,
  },
  heavy: {
    kind: 'heavy',
    label: 'Haymaker',
    startup: 12,
    active: 4,
    recovery: 19,
    range: 114,
    damage: { ember: 16, gale: 13 },
    knockback: 10,
    hitstun: 17,
    hitstop: 8,
    meterGain: 18,
    meterTaken: 8,
  },
  special: {
    kind: 'special',
    label: 'Cinder Rush',
    labelGale: 'Gale Slice',
    startup: 8,
    active: 22,
    recovery: 14,
    range: 400,
    damage: { ember: 22, gale: 18 },
    knockback: 15,
    hitstun: 23,
    hitstop: 10,
    meterGain: 0,
    meterTaken: 10,
    meterCost: 100,
    cooldownFrames: 240,
    dashSpeed: 11,
  },
  air: {
    kind: 'air',
    label: 'Diving Stomp',
    startup: 0,
    active: 999,
    recovery: 8,
    range: 74,
    damage: { ember: 10, gale: 8 },
    knockback: 7,
    hitstun: 14,
    hitstop: 5,
    meterGain: 12,
    meterTaken: 6,
  },
};

export const COMBAT = {
  maxHealth: 100,
  roundTimeSeconds: 60,
  roundsToWin: 2,
  chipDamage: 2,
  blockstunFrames: 11,
  gravity: 0.72,
  minBodyGap: 58,
  // A fighter at 1 health can never be chipped out: no chip KOs.
  minHealthAfterChip: 1,
};

export const COLORS = {
  skyTop: '#2b1d4e',
  skyMid: '#7a3a5e',
  skyLow: '#e07b39',
  stone: '#6f6a72',
  stoneDark: '#4a4550',
  stoneLight: '#8d8894',
  flagstone: '#5d5866',
  wood: '#6b4a2f',
  bannerRed: '#a33327',
  bannerTeal: '#1f7a72',
  fountain: '#3e3a4a',
  emberFlame: '#ff9a2a',
  galeWind: '#7df0e6',
  spark: '#ffe9a8',
};

// Deterministic decoration seed: the same courtyard on every load.
export const ARENA_SEED = 20261129;
