// Cinder Clash — combat.js
// Hitboxes, ranges, damage, blocking, meter and round outcomes. Pure rules:
// given the two fighters and a frame of events, decide what connects and what
// it costs. The caller (main.js) owns particles, sound and announcements.

import { COMBAT, MOVES } from './config.js';

// Where an attack's hitbox reaches, in stage coordinates. The box starts at
// the attacker's front edge and extends `range` forward; it is tall enough to
// catch a standing or jumping foe, but a high jump clears a low jab.
export function attackHitbox(attacker) {
  const atk = attacker.attack;
  if (!atk) return null;
  const move = atk.move;
  const front = attacker.x + attacker.facing * attacker.def.halfWidth;
  const reach = move.range;
  const x0 = attacker.facing === 1 ? front : front - reach;
  const top = attacker.y - attacker.def.height - 10;
  const bottom = attacker.y + 4;
  return { x0, x1: x0 + reach, top, bottom };
}

function bodiesOverlap(box, defender) {
  const dLeft = defender.x - defender.def.halfWidth;
  const dRight = defender.x + defender.def.halfWidth;
  const dTop = defender.y - defender.def.height;
  const dBottom = defender.y;
  const xHit = box.x1 > dLeft && box.x0 < dRight;
  const yHit = box.bottom > dTop && box.top < dBottom;
  return xHit && yHit;
}

// Is the defender's attack window open right now?
export function attackIsActive(attacker) {
  const atk = attacker.attack;
  if (!atk) return false;
  const move = atk.move;
  if (atk.kind === 'air') return !attacker.onGround || atk.phaseT < 6;
  return atk.phaseT > move.startup && atk.phaseT <= move.startup + move.active;
}

// Try to land the attacker's current attack on the defender. Returns an event
// object ({ type: 'hit' | 'block' | 'whiff' } plus details) or null when the
// attack is not active or has already connected.
export function resolveAttack(attacker, defender) {
  const atk = attacker.attack;
  if (!atk || atk.didHit) return null;
  if (!attackIsActive(attacker)) return null;
  const box = attackHitbox(attacker);
  if (!box || !bodiesOverlap(box, defender)) return null;

  atk.didHit = true;
  const move = atk.move;
  const baseDamage = move.damage[attacker.id];

  if (defender.state === 'block' || defender.blockHeld) {
    // Blocked: chip only, never a KO, small blockstun, defender stays put.
    const chip = Math.min(COMBAT.chipDamage, defender.health - COMBAT.minHealthAfterChip);
    defender.health = Math.max(COMBAT.minHealthAfterChip, defender.health - COMBAT.chipDamage);
    defender.state = 'hit';
    defender.stateT = 0;
    defender.hitstunFrames = COMBAT.blockstunFrames;
    defender.vx = attacker.facing * 1.5;
    defender.blockedHit = true;
    defender.meter = Math.min(100, defender.meter + 3);
    return {
      type: 'block',
      move: atk.kind,
      attacker: attacker.id,
      defender: defender.id,
      damage: chip,
      x: defender.x - attacker.facing * defender.def.halfWidth,
      y: defender.y - defender.def.height * 0.6,
    };
  }

  defender.health = Math.max(0, defender.health - baseDamage);
  defender.state = 'hit';
  defender.stateT = 0;
  defender.hitstunFrames = move.hitstun;
  defender.vx = attacker.facing * move.knockback;
  defender.flashT = 6;
  defender.blockedHit = false;
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  defender.meter = Math.min(100, defender.meter + move.meterTaken);
  if (defender.health <= 0) defender.state = 'ko';

  return {
    type: 'hit',
    move: atk.kind,
    attacker: attacker.id,
    defender: defender.id,
    damage: baseDamage,
    ko: defender.health <= 0,
    x: defender.x - attacker.facing * defender.def.halfWidth,
    y: defender.y - defender.def.height * 0.62,
  };
}

// Can this fighter fire their special right now?
export function canUseSpecial(f) {
  return (
    f.meter >= MOVES.special.meterCost &&
    f.specialCooldown <= 0 &&
    (f.state === 'idle' || f.state === 'walk' || f.state === 'block' || f.state === 'jump')
  );
}

// Decide a round that just ended: 'ember' | 'gale' | 'tie' (replay) | null.
export function roundWinner(a, b, timerExpired) {
  if (a.health <= 0 && b.health <= 0) return 'tie';
  if (a.health <= 0) return 'gale';
  if (b.health <= 0) return 'ember';
  if (timerExpired) {
    if (a.health === b.health) return 'tie';
    return a.health > b.health ? 'ember' : 'gale';
  }
  return null;
}

export function matchWinner(a, b) {
  if (a.wins >= COMBAT.roundsToWin) return 'ember';
  if (b.wins >= COMBAT.roundsToWin) return 'gale';
  return null;
}
