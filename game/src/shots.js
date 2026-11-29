// Cinder Clash — shots.js
// Posed deterministic states for the four screenshots. Each shot is a frozen
// frame of the running game: same seed, same positions, same health every
// load, so the screenshots are identical renders of the real game.

import { COMBAT, STAGE } from './config.js';
import { resetFighterForRound, setFighterState, startAttack } from './fighters.js';

// The jab's active frame, so the fight shot shows the fist extended.
const MOVES_ACTIVE_FRAME = 5;

function faceOff(game) {
  const [a, b] = game.fighters;
  resetFighterForRound(a, 640 - 170, 1);
  resetFighterForRound(b, 640 + 170, -1);
  a.wins = 0;
  b.wins = 0;
  game.round = 1;
  game.timerFrames = COMBAT.roundTimeSeconds * 60;
}

// A bright star-burst at the point of contact, coloured to the attacker.
// `lifeFrac` lets a posed shot show the burst mid-bloom instead of at birth.
function addSpark(game, x, y, color, maxLife = 14, lifeFrac = 1) {
  game.sparks.push({ x, y, color, life: Math.round(maxLife * lifeFrac), maxLife, spin: 0.5 });
}

export function applyShot(game, name) {
  game.shotMode = name;
  game.phase = 'fight';
  game.hitstop = 0;
  game.shake = 0;
  game.slowmoT = 0;
  game.particles.length = 0;
  game.sparks.length = 0;
  game.announcement = null;

  if (name === 'start') {
    faceOff(game);
    game.phase = 'intro';
    game.phaseT = 0;
    game.announcement = { text: 'ROUND 1', sub: 'FIGHT!', until: Infinity };
  } else if (name === 'fight') {
    faceOff(game);
    const [a, b] = game.fighters;
    // Mid-exchange: Ember's jab is connecting on Gale, both bars part-drained.
    a.x = 560;
    b.x = 640;
    a.health = 78;
    b.health = 64;
    a.meter = 46;
    b.meter = 58;
    a.displayHealth = 78;
    b.displayHealth = 64;
    startAttack(a, 'light');
    a.attack.phaseT = MOVES_ACTIVE_FRAME;
    setFighterState(b, 'hit');
    b.stateT = 3;
    b.hitstunFrames = 11;
    b.flashT = 6;
    game.timerFrames = 47 * 60;
    addSpark(game, 606, STAGE.groundY - 96, '#ffb347', 14, 0.45);
  } else if (name === 'special') {
    faceOff(game);
    const [a, b] = game.fighters;
    // Gale's special dashes across the arena; Ember blocks with a spark.
    a.x = 470;
    b.x = 900;
    a.facing = 1;
    b.facing = -1;
    a.health = 61;
    b.health = 82;
    a.meter = 30;
    b.meter = 0;
    a.displayHealth = 61;
    b.displayHealth = 82;
    setFighterState(a, 'block');
    a.blockHeld = true;
    startAttack(b, 'special');
    b.attack.phaseT = 16;
    b.x = 760;
    // Wind trail behind the dashing Gale.
    for (let i = 0; i < 14; i++) {
      game.particles.push({
        kind: 'wind',
        x: 900 - i * 14,
        y: STAGE.groundY - 92 + ((i * 37) % 26) - 13,
        vx: -9,
        vy: 0,
        life: 0.9 - i * 0.05,
        size: 3,
      });
    }
    // Flame trail where the dash began.
    for (let i = 0; i < 8; i++) {
      game.particles.push({
        kind: 'flame',
        x: 880 - i * 10,
        y: STAGE.groundY - 70 + ((i * 53) % 30) - 15,
        vx: -2,
        vy: -1,
        life: 0.8 - i * 0.08,
        size: 4,
      });
    }
    addSpark(game, 436, STAGE.groundY - 92, '#a0dcff');
    game.timerFrames = 38 * 60;
  } else if (name === 'ko') {
    faceOff(game);
    const [a, b] = game.fighters;
    // Ember is flat on the ground; Gale stands over him, match won.
    a.x = 520;
    b.x = 660;
    a.facing = 1;
    b.facing = -1;
    a.health = 0;
    a.displayHealth = 0;
    b.health = 44;
    b.displayHealth = 44;
    a.meter = 12;
    b.meter = 100;
    a.wins = 1;
    b.wins = 2;
    setFighterState(a, 'ko');
    a.stateT = 40;
    setFighterState(b, 'win');
    b.stateT = 30;
    game.phase = 'matchEnd';
    game.round = 3;
    game.timerFrames = 12 * 60;
    game.announcement = { text: 'K.O. — GALE WINS', sub: 'Press R for a rematch', until: Infinity };
  }
}
