// Cinder Clash — main.js
// Game loop (fixed 60 Hz logic, decoupled from render), state machine, HUD
// updates, particles and announcements. The one file that wires the rest
// together: config, input, fighters, combat, render, audio, shots.

import { COMBAT, STAGE } from './config.js';
import { P1_KEYS, P2_KEYS, createInput } from './input.js';
import { canUseSpecial, matchWinner, resolveAttack, roundWinner } from './combat.js';
import { canAct, createFighter, resetFighterForRound, separateBodies, setFighterState, startAttack, stepFighter } from './fighters.js';
import { buildArenaDecor, drawArena, drawFighter, drawParticles } from './render.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const hud = {
  emberHealth: document.getElementById('ember-health'),
  emberGhost: document.getElementById('ember-ghost'),
  galeHealth: document.getElementById('gale-health'),
  galeGhost: document.getElementById('gale-ghost'),
  emberMeter: document.getElementById('ember-meter'),
  galeMeter: document.getElementById('gale-meter'),
  emberPips: document.getElementById('ember-pips'),
  galePips: document.getElementById('gale-pips'),
  timer: document.getElementById('timer'),
  roundLabel: document.getElementById('round-label'),
  banner: document.getElementById('banner'),
  bannerText: document.getElementById('banner-text'),
  bannerSub: document.getElementById('banner-sub'),
  title: document.getElementById('title'),
  startButton: document.getElementById('start-button'),
  rematchButton: document.getElementById('rematch-button'),
  pauseNote: document.getElementById('pause-note'),
  muteNote: document.getElementById('mute-note'),
};

export function poseOf(f) {
  // What the renderer needs: how far the striking limb extends, whether the
  // fighter is blocking, leaning, walking or celebrating.
  const pose = { reach: 0, block: false, walk: false, heavy: false, lean: 0, win: false };
  if (f.state === 'block') {
    pose.block = true;
    pose.lean = -0.4;
  } else if (f.state === 'walk') {
    pose.walk = true;
  } else if (f.state === 'hit') {
    pose.lean = -1.2;
  } else if (f.state === 'win') {
    pose.win = true;
  } else if (f.state === 'attack' && f.attack) {
    const atk = f.attack;
    const move = atk.move;
    const active = atk.phaseT > move.startup && atk.phaseT <= move.startup + move.active;
    const winding = atk.phaseT <= move.startup;
    if (atk.kind === 'light') {
      pose.reach = active ? 34 : winding ? 8 : 14;
    } else if (atk.kind === 'heavy') {
      pose.heavy = true;
      pose.reach = active ? 52 : winding ? -6 : 18;
      pose.lean = winding ? -0.5 : 0.6;
    } else if (atk.kind === 'special') {
      pose.reach = 40;
      pose.lean = 0.9;
    } else if (atk.kind === 'air') {
      pose.reach = 20;
      pose.lean = 0.5;
    }
  } else if (f.state === 'jump') {
    pose.lean = 0.3;
  }
  return pose;
}

function createGame() {
  const ember = createFighter('ember', 640 - 170, 1);
  const gale = createFighter('gale', 640 + 170, -1);
  ember.displayHealth = 100;
  gale.displayHealth = 100;
  return {
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseT: 0,
    paused: false,
    round: 1,
    timerFrames: COMBAT.roundTimeSeconds * 60,
    fighters: [ember, gale],
    particles: [],
    sparks: [],
    hitstop: 0,
    shake: 0,
    slowmoT: 0,
    time: 0,
    announcement: null,
    shotMode: null,
    decor: buildArenaDecor(),
    muted: false,
    roundWinnerId: null,
  };
}

const game = createGame();
const input = createInput();
const audio = createAudio();
window.__game = game; // exposed for play-testing: read phase/health from the console

// ---- Announcements and HUD ----

function announce(text, sub, frames = 90) {
  game.announcement = { text, sub: sub || '', until: game.time + frames };
  hud.bannerText.textContent = text;
  hud.bannerSub.textContent = sub || '';
  hud.banner.classList.remove('hidden');
}

function clearAnnouncement() {
  game.announcement = null;
  hud.banner.classList.add('hidden');
}

function updateHud() {
  const [a, b] = game.fighters;
  // The ghost bar drains toward the real health over a few frames.
  a.displayHealth += (a.health - a.displayHealth) * 0.2;
  b.displayHealth += (b.health - b.displayHealth) * 0.2;
  if (Math.abs(a.health - a.displayHealth) < 0.3) a.displayHealth = a.health;
  if (Math.abs(b.health - b.displayHealth) < 0.3) b.displayHealth = b.health;
  hud.emberHealth.style.width = `${a.health}%`;
  hud.emberGhost.style.width = `${a.displayHealth}%`;
  hud.galeHealth.style.width = `${b.health}%`;
  hud.galeGhost.style.width = `${b.displayHealth}%`;
  hud.emberMeter.style.width = `${a.meter}%`;
  hud.galeMeter.style.width = `${b.meter}%`;
  hud.emberMeter.classList.toggle('full', a.meter >= 100);
  hud.galeMeter.classList.toggle('full', b.meter >= 100);
  hud.emberPips.textContent = '●'.repeat(a.wins) + '○'.repeat(Math.max(0, 2 - a.wins));
  hud.galePips.textContent = '●'.repeat(b.wins) + '○'.repeat(Math.max(0, 2 - b.wins));
  const seconds = Math.max(0, Math.ceil(game.timerFrames / 60));
  hud.timer.textContent = String(seconds);
  hud.timer.classList.toggle('low', seconds <= 10);
  hud.roundLabel.textContent = `ROUND ${game.round}`;
  hud.muteNote.textContent = game.muted ? 'M — Sound OFF' : 'M — Sound ON';
}

// ---- Flow ----

function startMatch() {
  const [a, b] = game.fighters;
  a.wins = 0;
  b.wins = 0;
  game.round = 1;
  startRound();
  hud.title.classList.add('hidden');
}

function startRound() {
  const [a, b] = game.fighters;
  resetFighterForRound(a, 640 - STAGE.startGap / 2, 1);
  resetFighterForRound(b, 640 + STAGE.startGap / 2, -1);
  a.displayHealth = 100;
  b.displayHealth = 100;
  game.timerFrames = COMBAT.roundTimeSeconds * 60;
  game.hitstop = 0;
  game.shake = 0;
  game.slowmoT = 0;
  game.particles.length = 0;
  game.sparks.length = 0;
  game.phase = 'intro';
  game.phaseT = 0;
  announce(`ROUND ${game.round}`, 'Get ready…', 75);
  audio.playBell();
}

function endRound(winnerId) {
  const [a, b] = game.fighters;
  game.roundWinnerId = winnerId;
  const winner = winnerId === 'ember' ? a : b;
  const loser = winnerId === 'ember' ? b : a;
  winner.wins += 1;
  setFighterState(winner, 'win');
  setFighterState(loser, 'ko');
  game.phase = 'roundEnd';
  game.phaseT = 0;
  const isKO = loser.health <= 0;
  announce(isKO ? 'K.O.!' : 'TIME UP', `${winner.name.toUpperCase()} TAKES ROUND ${game.round}`, 150);
  audio.playKO();
  game.slowmoT = 30;
  game.shake = 14;
}

function endMatch(winnerId) {
  const winner = winnerId === 'ember' ? game.fighters[0] : game.fighters[1];
  game.phase = 'matchEnd';
  game.phaseT = 0;
  announce(`${winner.name.toUpperCase()} WINS`, `Final score ${game.fighters[0].wins} — ${game.fighters[1].wins} · Press R for a rematch`, Infinity);
  hud.rematchButton.classList.remove('hidden');
}

function nextAfterRoundEnd() {
  const winner = matchWinner(game.fighters[0], game.fighters[1]);
  if (winner) {
    endMatch(winner);
    return;
  }
  game.round += 1;
  startRound();
}

// ---- Particles ----

function spawnHitSpark(x, y, color, big) {
  game.sparks.push({ x, y, color, life: big ? 18 : 12, maxLife: big ? 18 : 12, spin: Math.random() * Math.PI });
  for (let i = 0; i < (big ? 10 : 5); i++) {
    game.particles.push({
      kind: 'ember',
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 30,
      vx: (Math.random() - 0.5) * 4,
      vy: -Math.random() * 3,
      life: 0.8,
      size: 2 + Math.random() * 3,
    });
  }
}

function spawnTrail(f) {
  const kind = f.id === 'ember' ? 'flame' : 'wind';
  game.particles.push({
    kind,
    x: f.x - f.facing * 30,
    y: f.y - 70 - Math.random() * 50,
    vx: -f.facing * 3,
    vy: -0.5,
    life: 0.9,
    size: 3 + Math.random() * 3,
  });
}

function spawnDust(x, y) {
  for (let i = 0; i < 6; i++) {
    game.particles.push({
      kind: 'dust',
      x: x + (Math.random() - 0.5) * 40,
      y,
      vx: (Math.random() - 0.5) * 2,
      vy: -Math.random() * 1.5,
      life: 0.7,
      size: 3 + Math.random() * 4,
    });
  }
}

function stepParticles() {
  for (const p of game.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy -= 0.02;
    p.life -= 0.03;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const s of game.sparks) s.life -= 1;
  game.sparks = game.sparks.filter((s) => s.life > 0);
  // Brazier embers drift up, always, so the courtyard feels alive.
  if (game.time % 6 === 0) {
    const bx = Math.random() < 0.5 ? 150 : 1130;
    game.particles.push({
      kind: 'ember',
      x: bx + (Math.random() - 0.5) * 24,
      y: 470,
      vx: (Math.random() - 0.5) * 0.6,
      vy: -1.2 - Math.random(),
      life: 1,
      size: 1.5 + Math.random() * 2,
    });
  }
}

// ---- One logic frame ----

function logicFrame() {
  game.time += 1;
  const [a, b] = game.fighters;

  if (game.hitstop > 0) {
    game.hitstop -= 1;
    stepParticles();
    return;
  }
  if (game.shake > 0) game.shake -= 0.5;

  const pressed = input.drainPressed();
  const has = (code) => pressed.includes(code);

  // Menu keys work in every phase.
  if (has('KeyM')) {
    game.muted = !game.muted;
    audio.setMuted(game.muted);
    updateHud();
  }
  if (game.phase === 'title' && (has('Enter') || has('Space'))) {
    audio.ensure();
    startMatch();
    return;
  }
  if (game.phase === 'matchEnd' && has('KeyR')) {
    hud.rematchButton.classList.add('hidden');
    startMatch();
    return;
  }
  if (has('KeyP') && (game.phase === 'fight' || game.phase === 'intro')) {
    game.paused = !game.paused;
    hud.pauseNote.classList.toggle('hidden', !game.paused);
    if (!game.paused) clearAnnouncement();
    else announce('PAUSED', 'Press P to resume', Infinity);
    return;
  }
  if (game.paused) return;

  if (game.phase === 'intro') {
    game.phaseT += 1;
    if (game.phaseT === 75) announce('FIGHT!', '', 40);
    if (game.phaseT >= 110) {
      game.phase = 'fight';
      game.phaseT = 0;
      clearAnnouncement();
    }
    stepParticles();
    return;
  }

  if (game.phase === 'roundEnd') {
    game.phaseT += 1;
    if (game.slowmoT > 0) game.slowmoT -= 1;
    stepParticles();
    if (game.phaseT >= 130) {
      // A drawn round replays with the same round number; a decided round
      // advances (or ends the match at two round wins).
      if (game.roundWinnerId === null) startRound();
      else nextAfterRoundEnd();
    }
    return;
  }

  if (game.phase !== 'fight') {
    stepParticles();
    return;
  }

  // --- Fight: timer, facing, intents, attacks, resolution. ---
  game.timerFrames -= 1;
  if (game.timerFrames <= 0) {
    game.timerFrames = 0;
    const winner = roundWinner(a, b, true);
    if (winner === 'tie') {
      announce('DRAW', 'Round replayed', 110);
      game.phase = 'roundEnd';
      game.phaseT = 0;
      game.roundWinnerId = null;
    } else if (winner) {
      endRound(winner);
    }
    return;
  }

  const towardA = b.x >= a.x ? 1 : -1;
  const towardB = -towardA;
  const intentA = input.readFighter(P1_KEYS, towardA);
  const intentB = input.readFighter(P2_KEYS, towardB);

  // Edge-triggered attacks and jumps.
  for (const [f, keys, intent] of [
    [a, P1_KEYS, intentA],
    [b, P2_KEYS, intentB],
  ]) {
    if (!canAct(f)) continue;
    if (has(keys.jump) && f.onGround) {
      f.vy = -f.def.jumpSpeed;
      f.onGround = false;
      setFighterState(f, 'jump');
      audio.ensure();
      audio.playJump();
    } else if (has(keys.special) && canUseSpecial(f)) {
      startAttack(f, 'special');
      audio.ensure();
      audio.playSpecial();
      audio.playWhoosh();
    } else if (has(keys.light)) {
      if (!f.onGround) startAttack(f, 'air', true);
      else startAttack(f, 'light');
      audio.ensure();
      audio.playWhoosh();
    } else if (has(keys.heavy) && f.onGround) {
      startAttack(f, 'heavy');
      audio.ensure();
      audio.playWhoosh();
    }
  }

  stepFighter(a, intentA, b);
  stepFighter(b, intentB, a);
  separateBodies(a, b);

  // Landing splash for a diving stomp.
  for (const f of [a, b]) {
    if (f.landedHard) {
      f.landedHard = false;
      spawnDust(f.x, STAGE.groundY + 4);
      audio.playLand();
    }
  }

  // Special trails while the dash is active.
  for (const f of [a, b]) {
    if (f.state === 'attack' && f.attack && f.attack.kind === 'special') spawnTrail(f);
  }

  // Resolve hits both ways.
  for (const [atk, def] of [
    [a, b],
    [b, a],
  ]) {
    const event = resolveAttack(atk, def);
    if (!event) continue;
    const big = event.move === 'heavy' || event.move === 'special';
    if (event.type === 'hit') {
      spawnHitSpark(event.x, event.y, atk.def.color, big);
      game.hitstop = atk.attack.move.hitstop;
      if (big) game.shake = 9;
      if (event.move === 'heavy') audio.playHeavy();
      else if (event.move === 'special') audio.playSpecial();
      else audio.playLight();
      if (event.ko) {
        endRound(atk.id);
        return;
      }
    } else {
      spawnHitSpark(event.x, event.y, '#a0dcff', false);
      game.hitstop = 3;
      audio.playBlock();
    }
  }

  stepParticles();
  updateHud();
}

// ---- Render ----

function render() {
  const frozen = game.shotMode !== null;
  const t = frozen ? 30 : game.time;
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawArena(ctx, game.decor, t, frozen);
  const [a, b] = game.fighters;
  // The fighter further back (higher y) draws first; ties go by x.
  const order = [a, b].sort((p, q) => p.y - q.y);
  for (const f of order) drawFighter(ctx, f, poseOf(f), t);
  drawParticles(ctx, game.particles, game.sparks, t);
  ctx.restore();
}

// ---- Loop: fixed 60 Hz logic, render decoupled ----

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  if (game.shotMode) {
    // Posed screenshots: render the frozen frame, never advance logic.
    render();
    updateHud();
    return;
  }
  acc += Math.min(100, now - last);
  last = now;
  // KO slow-motion: logic runs at one third speed while slowmoT lasts.
  const stepMs = game.slowmoT > 0 ? STEP * 3 : STEP;
  let steps = 0;
  while (acc >= stepMs && steps < 4) {
    logicFrame();
    acc -= stepMs;
    steps += 1;
  }
  if (steps === 4) acc = 0;
  render();
  updateHud();
}

// ---- Wiring ----

input.setTapHandler((code) => {
  if (code === 'Enter' || code === 'Space') audio.ensure();
});
hud.startButton.addEventListener('click', () => {
  audio.ensure();
  startMatch();
});
hud.rematchButton.addEventListener('click', () => {
  hud.rematchButton.classList.add('hidden');
  startMatch();
});
input.attachClicks(canvas);
input.setClickHandler((x, y) => {
  if (game.phase === 'title') {
    audio.ensure();
    startMatch();
  } else if (game.phase === 'matchEnd') {
    hud.rematchButton.classList.add('hidden');
    startMatch();
  }
});

// Deterministic screenshots: ?shot=start|fight|special|ko
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  hud.title.classList.add('hidden');
  hud.rematchButton.classList.add('hidden');
  updateHud();
  if (game.announcement) {
    hud.bannerText.textContent = game.announcement.text;
    hud.bannerSub.textContent = game.announcement.sub;
    hud.banner.classList.remove('hidden');
  }
}

requestAnimationFrame(frame);
