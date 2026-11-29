// Cinder Clash — render.js
// Everything on the canvas: the Sunken Courtyard at dusk, the two fighters as
// distinct vector figures, hit sparks, flame and wind particles. The stage is
// painted in muted stone so bright orange Ember and bright teal Gale always
// stand out. Decoration is seeded, so every load paints the same courtyard.

import { ARENA_SEED, COLORS, STAGE } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-computed decoration: cracks, pebbles, stars, banner tears.
export function buildArenaDecor() {
  const rng = mulberry32(ARENA_SEED);
  const cracks = [];
  for (let i = 0; i < 26; i++) {
    cracks.push({
      x: 60 + rng() * 1160,
      y: STAGE.groundY + 6 + rng() * 104,
      angle: rng() * Math.PI,
      len: 14 + rng() * 42,
    });
  }
  const pebbles = [];
  for (let i = 0; i < 60; i++) {
    pebbles.push({ x: 40 + rng() * 1200, y: STAGE.groundY + 4 + rng() * 108, r: 1 + rng() * 3 });
  }
  const stars = [];
  for (let i = 0; i < 46; i++) {
    stars.push({ x: rng() * 1280, y: rng() * 210, r: 0.6 + rng() * 1.4, tw: rng() * Math.PI * 2 });
  }
  const roofWindows = [];
  for (let i = 0; i < 14; i++) {
    roofWindows.push({ x: 30 + rng() * 1220, y: 300 + rng() * 46, lit: rng() > 0.45 });
  }
  return { cracks, pebbles, stars, roofWindows };
}

function drawSky(ctx, decor, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 430);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 430);
  // Early stars, gently twinkling.
  for (const s of decor.stars) {
    const a = 0.35 + 0.3 * Math.sin(time * 0.03 + s.tw);
    ctx.fillStyle = `rgba(255,244,214,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Low sun sinking behind the rooftops.
  const sun = ctx.createRadialGradient(980, 330, 8, 980, 330, 120);
  sun.addColorStop(0, 'rgba(255,196,110,0.95)');
  sun.addColorStop(0.4, 'rgba(255,140,70,0.55)');
  sun.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(840, 190, 280, 280);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(980, 330, 34, 0, Math.PI * 2);
  ctx.fill();
}

function drawRooftops(ctx, decor) {
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  const roofs = [0, 150, 320, 470, 640, 820, 990, 1130, 1280];
  const peaks = [352, 318, 372, 330, 358, 322, 366, 340, 352];
  for (let i = 0; i < roofs.length; i++) ctx.lineTo(roofs[i], peaks[i]);
  ctx.lineTo(1280, 430);
  ctx.closePath();
  ctx.fill();
  // Chimneys and lit windows.
  ctx.fillStyle = '#1b1327';
  for (const cx of [120, 470, 860, 1140]) ctx.fillRect(cx, 300, 26, 60);
  for (const w of decor.roofWindows) {
    ctx.fillStyle = w.lit ? 'rgba(255,190,90,0.85)' : 'rgba(20,14,30,0.9)';
    ctx.fillRect(w.x, w.y, 10, 14);
  }
}

function drawWallAndFloor(ctx, decor) {
  // Stone wall behind the fighters.
  ctx.fillStyle = COLORS.stone;
  ctx.fillRect(0, 430, 1280, 170);
  ctx.fillStyle = COLORS.stoneDark;
  for (let row = 0; row < 4; row++) {
    const y = 438 + row * 42;
    ctx.fillRect(0, y, 1280, 3);
    for (let x = (row % 2) * 70; x < 1280; x += 140) ctx.fillRect(x, y, 3, 42);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 430, 1280, 10);
  // Dry fountain, centre-back, behind the fighters.
  ctx.fillStyle = COLORS.fountain;
  ctx.beginPath();
  ctx.ellipse(640, 520, 120, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#554f63';
  ctx.beginPath();
  ctx.ellipse(640, 516, 100, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.stoneLight;
  ctx.fillRect(632, 440, 16, 80);
  ctx.beginPath();
  ctx.ellipse(640, 442, 34, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Torn banners hanging from the wall.
  drawBanner(ctx, 210, 430, COLORS.bannerRed, 0.12);
  drawBanner(ctx, 1070, 430, COLORS.bannerTeal, -0.1);
  // Flagstones.
  ctx.fillStyle = COLORS.flagstone;
  ctx.fillRect(0, STAGE.groundY, 1280, 120);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 1280; x += 106) {
    ctx.beginPath();
    ctx.moveTo(x, STAGE.groundY);
    ctx.lineTo(x - 18, 720);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.lineTo(1280, 660);
  ctx.stroke();
  // Cracks and pebbles.
  ctx.strokeStyle = 'rgba(20,16,26,0.5)';
  ctx.lineWidth = 1.5;
  for (const c of decor.cracks) {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + Math.cos(c.angle) * c.len, c.y + Math.sin(c.angle) * c.len * 0.4);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const p of decor.pebbles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBanner(ctx, x, y, color, sway) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(26, 0);
  ctx.lineTo(26, 96);
  ctx.lineTo(0, 78);
  ctx.lineTo(-26, 96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,150,0.85)';
  ctx.beginPath();
  ctx.arc(0, 34, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 34, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBrazier(ctx, x, time, frozen) {
  // Stone bowl on a post.
  ctx.fillStyle = '#3a3442';
  ctx.fillRect(x - 7, 500, 14, 100);
  ctx.fillStyle = '#544e5e';
  ctx.beginPath();
  ctx.ellipse(x, 500, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Flame: three licking tongues, flicker from time (frozen in screenshots).
  const t = frozen ? 0.6 : time;
  const flick = Math.sin(t * 0.35 + x) * 4 + Math.sin(t * 0.9 + x * 2) * 2;
  const flame = ctx.createLinearGradient(0, 500, 0, 440);
  flame.addColorStop(0, '#ff7a1a');
  flame.addColorStop(0.6, '#ffb347');
  flame.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(x - 18, 500);
  ctx.quadraticCurveTo(x - 20, 468 + flick, x - 4, 452 + flick);
  ctx.quadraticCurveTo(x + 2, 470, x + 6, 450 + flick * 0.5);
  ctx.quadraticCurveTo(x + 16, 468, x + 18, 500);
  ctx.closePath();
  ctx.fill();
  const glow = ctx.createRadialGradient(x, 478, 4, x, 478, 90);
  glow.addColorStop(0, 'rgba(255,150,50,0.35)');
  glow.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 90, 388, 180, 180);
}

export function drawArena(ctx, decor, time, frozen) {
  drawSky(ctx, decor, time);
  drawRooftops(ctx, decor);
  drawWallAndFloor(ctx, decor);
  drawBrazier(ctx, 150, time, frozen);
  drawBrazier(ctx, 1130, time, frozen);
}

// ---- Fighters ----
// Each fighter is a vector figure drawn from its pose. Ember: broad shoulders,
// flame hair, heavy gloves. Gale: slim, long scarf trailing, light boots.
// `pose` is derived from fighter state by poseOf() in main.js and passed in.

export function drawFighter(ctx, f, pose, time) {
  const d = f.def;
  const dir = f.facing;
  const groundY = f.y;
  const h = d.height;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + (f.id === 'gale' ? 2 : 0)) * 2 : 0;
  const topY = groundY - h + bob;
  const cx = f.x;
  const flash = f.flashT > 0;

  ctx.save();
  if (f.state === 'ko') {
    // Flat on the ground, head away from the foe.
    ctx.translate(cx, groundY - 14);
    ctx.rotate(dir * 0.06);
    drawLyingBody(ctx, f, d);
    ctx.restore();
    return;
  }

  // Shadow.
  const airH = Math.max(0, STAGE.groundY - groundY);
  const shadowScale = Math.max(0.4, 1 - airH / 400);
  ctx.fillStyle = `rgba(0,0,0,${(0.35 * shadowScale).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(cx, STAGE.groundY + 8, 44 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  const lean = pose.lean || 0;
  ctx.translate(cx, topY);
  ctx.rotate(lean * 0.12);
  if (flash) {
    ctx.globalCompositeOperation = 'lighter';
  }

  if (f.id === 'ember') drawEmber(ctx, f, pose, dir, time);
  else drawGale(ctx, f, pose, dir, time);

  ctx.restore();

  // Block shield arc, drawn unflashed so it always reads.
  if (pose.block) {
    ctx.save();
    ctx.strokeStyle = 'rgba(160,220,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx + dir * 34, groundY - h * 0.55, 44, -1.1 * dir, 1.1 * dir, dir < 0);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(160,220,255,0.35)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx + dir * 34, groundY - h * 0.55, 44, -1.1 * dir, 1.1 * dir, dir < 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawEmber(ctx, f, pose, dir, time) {
  const d = f.def;
  const legSwing = pose.walk ? Math.sin(f.walkCycle * 0.45) * 12 : 0;
  const crouch = pose.block ? 10 : 0;
  const h = d.height;
  // Legs: thick, planted.
  ctx.fillStyle = '#2e2a33';
  ctx.fillRect(-16 + legSwing * 0.4, h - 52 + crouch, 13, 52 - crouch);
  ctx.fillRect(4 - legSwing * 0.4, h - 52 + crouch, 13, 52 - crouch);
  // Heavy boots.
  ctx.fillStyle = '#1c181f';
  ctx.fillRect(-19 + legSwing * 0.4, h - 12, 20, 12);
  ctx.fillRect(2 - legSwing * 0.4, h - 12, 20, 12);
  // Torso: broad, ember-orange tunic over charcoal.
  ctx.fillStyle = '#3a3230';
  ctx.beginPath();
  ctx.moveTo(-30, h - 52);
  ctx.lineTo(30, h - 52);
  ctx.lineTo(26, h - 108);
  ctx.lineTo(-26, h - 108);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(-26, h - 108);
  ctx.lineTo(26, h - 108);
  ctx.lineTo(22, h - 88);
  ctx.lineTo(-22, h - 88);
  ctx.closePath();
  ctx.fill();
  // Belt with a coal buckle.
  ctx.fillStyle = '#14100e';
  ctx.fillRect(-28, h - 62, 56, 9);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(-6, h - 63, 12, 11);
  // Arms. Attack poses extend the striking arm; block crosses both.
  const reach = pose.reach || 0;
  const armY = h - 96;
  ctx.strokeStyle = '#3a3230';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  if (pose.block) {
    ctx.beginPath();
    ctx.moveTo(-20, armY);
    ctx.lineTo(dir * 26, armY + 12);
    ctx.moveTo(20, armY);
    ctx.lineTo(dir * 26, armY - 8);
    ctx.stroke();
  } else if (pose.win) {
    ctx.beginPath();
    ctx.moveTo(-24, armY);
    ctx.lineTo(-34, armY - 34);
    ctx.moveTo(24, armY);
    ctx.lineTo(30, armY + 6);
    ctx.stroke();
  } else {
    // Rear arm stays back; lead arm punches.
    ctx.beginPath();
    ctx.moveTo(-dir * 22, armY);
    ctx.lineTo(-dir * 30, armY + 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dir * 22, armY);
    ctx.lineTo(dir * (26 + reach), armY + (pose.heavy ? 6 : 0));
    ctx.stroke();
  }
  // Heavy gloves: big orange fists.
  ctx.fillStyle = d.color;
  const fistX = pose.block ? dir * 26 : pose.win ? -34 : dir * (26 + reach);
  const fistY = pose.win ? armY - 34 : armY + (pose.heavy ? 6 : pose.block ? 4 : 0);
  ctx.beginPath();
  ctx.arc(fistX, fistY, pose.heavy ? 15 : 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.arc(-dir * 30, armY + 16, 11, 0, Math.PI * 2);
  ctx.fill();
  // Head with wild flame hair.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(0, h - 122, 15, 0, Math.PI * 2);
  ctx.fill();
  const flame = ctx.createLinearGradient(0, h - 140, 0, h - 118);
  flame.addColorStop(0, '#ffe9a8');
  flame.addColorStop(0.5, '#ff9a2a');
  flame.addColorStop(1, '#e2481a');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-15, h - 126);
  ctx.quadraticCurveTo(-20, h - 158 - Math.sin(time * 0.2) * 3, -6, h - 140);
  ctx.quadraticCurveTo(-2, h - 162 - Math.sin(time * 0.23 + 1) * 3, 4, h - 142);
  ctx.quadraticCurveTo(12, h - 156, 15, h - 126);
  ctx.quadraticCurveTo(0, h - 118, -15, h - 126);
  ctx.fill();
  // Eyes: determined, facing the foe.
  ctx.fillStyle = '#1c181f';
  ctx.fillRect(dir * 3, h - 126, 4, 3);
}

function drawGale(ctx, f, pose, dir, time) {
  const d = f.def;
  const legSwing = pose.walk ? Math.sin(f.walkCycle * 0.55) * 16 : 0;
  const crouch = pose.block ? 8 : 0;
  const h = d.height;
  // Legs: slim, light boots.
  ctx.fillStyle = '#3d4a52';
  ctx.fillRect(-11 + legSwing * 0.4, h - 56 + crouch, 9, 56 - crouch);
  ctx.fillRect(3 - legSwing * 0.4, h - 56 + crouch, 9, 56 - crouch);
  ctx.fillStyle = '#dfe9ea';
  ctx.fillRect(-14 + legSwing * 0.4, h - 10, 16, 10);
  ctx.fillRect(0 - legSwing * 0.4, h - 10, 16, 10);
  // Torso: slim storm-teal gi.
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.moveTo(-19, h - 56);
  ctx.lineTo(19, h - 56);
  ctx.lineTo(15, h - 112);
  ctx.lineTo(-15, h - 112);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8f4f2';
  ctx.fillRect(-15, h - 84, 30, 5);
  // Long scarf trailing behind, waving.
  const wave = Math.sin(time * 0.18 + f.x * 0.02) * 7;
  ctx.strokeStyle = '#7df0e6';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-dir * 10, h - 108);
  ctx.quadraticCurveTo(-dir * 44, h - 104 + wave, -dir * 72, h - 92 + wave * 1.6);
  ctx.stroke();
  ctx.strokeStyle = '#19c2b8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-dir * 10, h - 108);
  ctx.quadraticCurveTo(-dir * 44, h - 104 + wave, -dir * 72, h - 92 + wave * 1.6);
  ctx.stroke();
  // Arms. Light palm strike, heavy roundhouse leg is drawn by reach + leg.
  const reach = pose.reach || 0;
  const armY = h - 100;
  ctx.strokeStyle = d.color;
  ctx.lineWidth = 9;
  if (pose.block) {
    ctx.beginPath();
    ctx.moveTo(-14, armY);
    ctx.lineTo(dir * 20, armY + 10);
    ctx.moveTo(14, armY);
    ctx.lineTo(dir * 20, armY - 6);
    ctx.stroke();
  } else if (pose.win) {
    ctx.beginPath();
    ctx.moveTo(-16, armY);
    ctx.lineTo(-26, armY - 36);
    ctx.moveTo(16, armY);
    ctx.lineTo(22, armY + 6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-dir * 14, armY);
    ctx.lineTo(-dir * 22, armY + 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dir * 14, armY);
    ctx.lineTo(dir * (18 + reach), armY);
    ctx.stroke();
  }
  // Open palm / fist.
  ctx.fillStyle = '#e8f4f2';
  ctx.beginPath();
  ctx.arc(dir * (18 + reach), armY, pose.heavy ? 10 : 8, 0, Math.PI * 2);
  ctx.fill();
  // Heavy roundhouse: the striking leg sweeps high.
  if (pose.heavy) {
    ctx.strokeStyle = '#3d4a52';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, h - 56);
    ctx.lineTo(dir * 52, h - 96);
    ctx.stroke();
    ctx.fillStyle = '#dfe9ea';
    ctx.fillRect(dir * 44, h - 102, 18, 10);
  }
  // Head: pale grey hair tied back, calm eyes.
  ctx.fillStyle = '#f0e6d8';
  ctx.beginPath();
  ctx.arc(0, h - 126, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8ccd0';
  ctx.beginPath();
  ctx.moveTo(-13, h - 130);
  ctx.quadraticCurveTo(0, h - 152, 13, h - 130);
  ctx.quadraticCurveTo(6, h - 136, -6, h - 136);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c8ccd0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-dir * 10, h - 138);
  ctx.quadraticCurveTo(-dir * 26, h - 128 + wave * 0.5, -dir * 38, h - 118);
  ctx.stroke();
  ctx.fillStyle = '#12262b';
  ctx.fillRect(dir * 3, h - 130, 4, 3);
}

function drawLyingBody(ctx, f, d) {
  // KO: the fighter lies flat, limbs slack.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-70, -12, 140, 24);
  ctx.fillStyle = d.color;
  ctx.fillRect(-46, -12, 52, 24);
  ctx.fillStyle = '#e8b48c';
  if (f.id === 'gale') ctx.fillStyle = '#f0e6d8';
  ctx.beginPath();
  ctx.arc(78, -4, 14, 0, Math.PI * 2);
  ctx.fill();
  // Dizzy stars above the head.
  ctx.fillStyle = '#ffe9a8';
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(78 + Math.cos(a) * 26, -26 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Slack limbs.
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.lineTo(-84, -14);
  ctx.moveTo(66, 0);
  ctx.lineTo(84, 10);
  ctx.stroke();
}

// ---- Particles, sparks, trails ----

export function drawParticles(ctx, particles, sparks, time) {
  for (const p of particles) {
    if (p.kind === 'ember') {
      ctx.fillStyle = `rgba(255,${140 + Math.floor(p.life * 60)},40,${(p.life * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'wind') {
      ctx.strokeStyle = `rgba(125,240,230,${(p.life * 0.8).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(180,170,150,${(p.life * 0.5).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.6 - p.life), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'flame') {
      ctx.fillStyle = `rgba(255,${120 + Math.floor(p.life * 80)},30,${(p.life * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const s of sparks) {
    const life = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = life;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = 8 + (1 - life) * 26;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 5 * life + 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
