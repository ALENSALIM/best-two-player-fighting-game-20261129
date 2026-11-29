// Cinder Clash — fighters.js
// Fighter state: one object per fighter, a small state machine, and the pose
// the renderer reads. Combat numbers live in config.js; hit resolution lives
// in combat.js; this file only owns "what is this fighter doing right now".

import { COMBAT, FIGHTER_DEFS, MOVES, STAGE } from './config.js';

export function createFighter(id, x, facing) {
  const def = FIGHTER_DEFS[id];
  return {
    id,
    name: def.name,
    def,
    x,
    y: STAGE.groundY, // feet position; y decreases as the fighter jumps
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    health: COMBAT.maxHealth,
    meter: 0,
    wins: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateT: 0, // frames spent in this state
    attack: null, // { move, kind, phaseT, didHit, fromAir }
    specialCooldown: 0,
    blockHeld: false,
    flashT: 0, // white damage flash, frames left
    walkCycle: 0,
    // Last attack that landed, for the HUD/screenshot state.
    lastMove: null,
  };
}

export function resetFighterForRound(f, x, facing) {
  f.x = x;
  f.y = STAGE.groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.onGround = true;
  f.health = COMBAT.maxHealth;
  f.meter = 0;
  f.state = 'idle';
  f.stateT = 0;
  f.attack = null;
  f.specialCooldown = 0;
  f.blockHeld = false;
  f.flashT = 0;
  f.walkCycle = 0;
  f.lastMove = null;
}

export function setFighterState(f, state) {
  if (f.state === state) return;
  f.state = state;
  f.stateT = 0;
}

function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}

export function startAttack(f, kind, fromAir = false) {
  const move = MOVES[kind];
  f.attack = { move, kind, phaseT: 0, didHit: false, fromAir };
  f.lastMove = kind;
  setFighterState(f, 'attack');
  if (kind === 'special') {
    f.meter = Math.max(0, f.meter - move.meterCost);
    f.specialCooldown = move.cooldownFrames;
  }
}

export function canAct(f) {
  return (
    f.state === 'idle' ||
    f.state === 'walk' ||
    f.state === 'block' ||
    f.state === 'jump'
  );
}

export function isBusy(f) {
  return f.state === 'attack' || f.state === 'hit' || f.state === 'ko';
}

// Advance one fighter one logic frame: input intent, physics, attack phases.
// `intent` is { walk, jump, block } plus edge flags the caller folds in;
// attack starts are issued by the caller through startAttack.
export function stepFighter(f, intent, foe) {
  f.stateT += 1;
  if (f.flashT > 0) f.flashT -= 1;
  if (f.specialCooldown > 0) f.specialCooldown -= 1;

  if (f.state === 'ko' || f.state === 'win') {
    f.vx *= 0.8;
    f.x += f.vx;
    f.x = clampToArena(f);
    return;
  }

  if (f.state === 'hit') {
    // Hitstun: the fighter slides back, then recovers to idle.
    f.x += f.vx;
    f.vx *= 0.82;
    f.x = clampToArena(f);
    if (f.stateT >= f.hitstunFrames) setFighterState(f, 'idle');
    return;
  }

  if (f.state === 'attack') {
    const atk = f.attack;
    atk.phaseT += 1;
    if (atk.kind === 'special' && atk.phaseT > atk.move.startup && atk.phaseT <= atk.move.startup + atk.move.active) {
      // The special is a lunging dash: it carries the fighter forward.
      f.vx = atk.move.dashSpeed * f.facing;
      f.x += f.vx;
      f.x = clampToArena(f);
    } else if (atk.kind === 'air') {
      // Diving stomp: gravity pulls the fighter down fast onto the foe.
      f.vy = Math.max(f.vy, 9);
    } else {
      f.vx = 0;
    }
    if (atk.phaseT >= moveDuration(atk.move)) {
      f.attack = null;
      setFighterState(f, f.onGround ? 'idle' : 'jump');
    }
    applyVertical(f);
    return;
  }

  // Idle / walk / jump / block: free movement.
  if (!f.onGround) {
    setFighterState(f, 'jump');
  } else if (intent.block && f.state !== 'jump') {
    setFighterState(f, 'block');
  } else if (intent.walk !== 0) {
    setFighterState(f, 'walk');
    f.walkCycle += 1;
  } else {
    setFighterState(f, 'idle');
  }

  f.blockHeld = f.state === 'block';

  if (f.state === 'walk') {
    f.vx = intent.walk * f.def.walkSpeed;
  } else if (f.state === 'block') {
    f.vx = 0;
  } else {
    f.vx *= 0.6;
  }

  if (intent.jump && f.onGround) {
    f.vy = -f.def.jumpSpeed;
    f.onGround = false;
    setFighterState(f, 'jump');
  }

  f.x += f.vx;
  f.x = clampToArena(f);
  applyVertical(f);

  // Face the foe while standing on the ground and free to act.
  if (f.onGround && canAct(f)) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }
}

function applyVertical(f) {
  if (f.onGround && f.vy === 0) return;
  f.vy += COMBAT.gravity;
  f.y += f.vy;
  if (f.y >= STAGE.groundY) {
    const landedHard = f.vy > 8;
    f.y = STAGE.groundY;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') setFighterState(f, 'idle');
    if (f.state === 'attack' && f.attack && f.attack.kind === 'air') {
      f.attack = null;
      setFighterState(f, 'idle');
    }
    f.landedHard = landedHard;
  } else {
    f.onGround = false;
  }
}

function clampToArena(f) {
  return Math.max(STAGE.leftWall + f.def.halfWidth, Math.min(STAGE.rightWall - f.def.halfWidth, f.x));
}

// Keep the two bodies from passing through each other.
export function separateBodies(a, b) {
  const gap = COMBAT.minBodyGap;
  const overlap = gap - Math.abs(a.x - b.x);
  if (overlap <= 0) return;
  if (a.y > STAGE.groundY - 40 || b.y > STAGE.groundY - 40) {
    // Only push apart when both are near the ground; air passes are allowed.
    const push = overlap / 2;
    if (a.x < b.x) {
      a.x -= push;
      b.x += push;
    } else {
      a.x += push;
      b.x -= push;
    }
    a.x = clampToArena(a);
    b.x = clampToArena(b);
  }
}
