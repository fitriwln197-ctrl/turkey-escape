// Hazards and pickups: oven fire jets, thrown carving knives, swinging blades,
// haystacks to hide in, and corn to collect. Everything spawns ahead of the turkey
// and scrolls left at the world's speed.

import {
  FIELD, FIRE, THROWN_KNIFE, SWING_BLADE, HAYSTACK, CORN, STAGES,
} from './config.js';

export const KIND_FIRE = 'fire';
export const KIND_THROWN = 'thrown';
export const KIND_SWING = 'swing';
export const KIND_HAY = 'hay';
export const KIND_CORN = 'corn';

/** A fire jet's cycle: smoke warning, then burning, then cooling off. */
export const FIRE_TELEGRAPH = 0;
export const FIRE_BURN = 1;
export const FIRE_COOL = 2;

export function createHazards(random) {
  return {
    random,
    list: [],
    hazardTimer: 0.8,
    cornTimer: 0.5,
    hayTimer: 3.0,
  };
}

export function resetHazards(hazards) {
  hazards.list.length = 0;
  hazards.hazardTimer = 0.8;
  hazards.cornTimer = 0.5;
  hazards.hayTimer = 3.0;
}

function spawnFire(hazards, x) {
  hazards.list.push({ kind: KIND_FIRE, x, phase: FIRE_TELEGRAPH, t: 0, seed: hazards.random.next() });
}

function spawnThrown(hazards, x) {
  hazards.list.push({
    kind: KIND_THROWN, x, y: FIELD.groundY - THROWN_KNIFE.yAboveGround - THROWN_KNIFE.height / 2,
  });
}

function spawnSwing(hazards, x) {
  hazards.list.push({ kind: KIND_SWING, x, offset: hazards.random.range(0, Math.PI * 2) });
}

function spawnHay(hazards, x) {
  hazards.list.push({ kind: KIND_HAY, x });
}

function spawnCorn(hazards, x, high) {
  hazards.list.push({
    kind: KIND_CORN,
    x,
    y: high ? FIELD.groundY - 150 : FIELD.groundY - 46,
    bob: hazards.random.range(0, Math.PI * 2),
  });
}

/**
 * Pick the next hazard kind for this stage. The kitchen leans on ovens and
 * swinging blades, the barn on swinging blades, the farmyard on fire pits
 * and thrown knives.
 */
function pickKind(hazards, stageIndex) {
  const roll = hazards.random.next();
  if (stageIndex === 2) {
    if (roll < 0.45) return KIND_FIRE;
    if (roll < 0.8) return KIND_SWING;
    return KIND_THROWN;
  }
  if (stageIndex === 1) {
    if (roll < 0.35) return KIND_SWING;
    if (roll < 0.65) return KIND_FIRE;
    return KIND_THROWN;
  }
  return roll < 0.4 ? KIND_FIRE : KIND_THROWN;
}

function approachSpeed(kind, speed) {
  return kind === KIND_THROWN ? speed + THROWN_KNIFE.extraSpeed : speed;
}

/**
 * Would a hazard spawning at the right edge now arrive too close to a hazard
 * already on screen? Thrown knives travel faster than everything else, so they
 * catch up to hazards spawned before them: judge by arrival time, not spawn
 * time. Two hazards arriving within 0.9 s of each other force an impossible
 * duck-and-jump at once, so the later one waits for the next spawn tick.
 */
function arrivalTooClose(hazards, kind, speed, playerX) {
  const spawnX = FIELD.width + 80;
  const newArrival = (spawnX - playerX) / approachSpeed(kind, speed);
  for (const item of hazards.list) {
    if (item.kind === KIND_CORN || item.kind === KIND_HAY) continue;
    const arrival = (item.x - playerX) / approachSpeed(item.kind, speed);
    // A swinging blade's tip sweeps ~220 px sideways, so its danger zone
    // starts well before its x arrives and ends well after: give it a wider gap.
    const gap = (kind === KIND_SWING || item.kind === KIND_SWING) ? 1.6 : 0.9;
    if (arrival > -0.2 && Math.abs(arrival - newArrival) < gap) return true;
  }
  return false;
}

/** Spawn one hazard of a kind that does not crowd the hazards already out. */
export function spawnHazard(hazards, stageIndex, speed, playerX) {
  const tried = new Set();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const kind = pickKind(hazards, stageIndex);
    if (tried.has(kind)) continue;
    tried.add(kind);
    if (arrivalTooClose(hazards, kind, speed, playerX)) continue;
    const x = FIELD.width + 80;
    if (kind === KIND_FIRE) spawnFire(hazards, x);
    else if (kind === KIND_SWING) spawnSwing(hazards, x);
    else spawnThrown(hazards, x);
    return;
  }
  // Every kind would arrive too close: skip this tick, the timer retries soon.
}

export function stepHazards(hazards, dt, speed, stageIndex, distance, playerX) {
  const stage = STAGES[stageIndex];
  hazards.hazardTimer -= dt;
  if (hazards.hazardTimer <= 0) {
    spawnHazard(hazards, stageIndex, speed, playerX);
    // A second hazard close behind in the kitchen keeps the pressure on.
    if (stageIndex === 2 && hazards.random.next() < 0.35) spawnHazard(hazards, stageIndex, speed, playerX);
    hazards.hazardTimer = stage.hazardInterval * hazards.random.range(0.85, 1.2);
  }
  hazards.cornTimer -= dt;
  if (hazards.cornTimer <= 0) {
    // Corn in little trails of three, sometimes up in the jump arc.
    const high = hazards.random.next() < 0.4;
    const x = FIELD.width + 80;
    for (let i = 0; i < 3; i += 1) spawnCorn(hazards, x + i * 44, high);
    hazards.cornTimer = stage.cornInterval * hazards.random.range(0.9, 1.3);
  }
  hazards.hayTimer -= dt;
  if (hazards.hayTimer <= 0) {
    spawnHay(hazards, FIELD.width + 80);
    hazards.hayTimer = stage.hayInterval * hazards.random.range(0.9, 1.2);
  }

  // Move everything left; fire jets cycle through their warning / burn / cool.
  for (let i = hazards.list.length - 1; i >= 0; i -= 1) {
    const item = hazards.list[i];
    if (item.kind === KIND_THROWN) item.x -= (speed + THROWN_KNIFE.extraSpeed) * dt;
    else item.x -= speed * dt;
    if (item.kind === KIND_FIRE) {
      item.t += dt;
      if (item.phase === FIRE_TELEGRAPH && item.t >= FIRE.telegraph) { item.phase = FIRE_BURN; item.t = 0; }
      else if (item.phase === FIRE_BURN && item.t >= FIRE.burn) { item.phase = FIRE_COOL; item.t = 0; }
      else if (item.phase === FIRE_COOL && item.t >= FIRE.cool) { item.phase = FIRE_TELEGRAPH; item.t = 0; }
    }
    if (item.kind === KIND_CORN) item.bob += dt * 3;
    if (item.x < -180) hazards.list.splice(i, 1);
  }
}

/** The swinging blade's tip position right now. */
export function swingTip(item, time) {
  const angle = Math.sin((time / SWING_BLADE.period) * Math.PI * 2 + item.offset) * SWING_BLADE.maxAngle;
  return {
    x: item.x + Math.sin(angle) * SWING_BLADE.length,
    y: SWING_BLADE.pivotY + Math.cos(angle) * SWING_BLADE.length,
    angle,
  };
}

/** AABB test between the turkey's box and a rectangle. */
export function overlaps(box, rect) {
  return box.x < rect.x + rect.width && box.x + box.width > rect.x
    && box.y < rect.y + rect.height && box.y + box.height > rect.y;
}

/** Is the turkey's box touching a burning fire jet? */
export function fireHit(item, box) {
  if (item.phase !== FIRE_BURN) return false;
  return overlaps(box, {
    x: item.x - FIRE.width / 2, y: FIELD.groundY - FIRE.flameHeight,
    width: FIRE.width, height: FIRE.flameHeight,
  });
}

/** Is the turkey's box touching a thrown knife? (Ducking clears it.) */
export function thrownHit(item, box) {
  return overlaps(box, {
    x: item.x - THROWN_KNIFE.width / 2, y: item.y - THROWN_KNIFE.height / 2,
    width: THROWN_KNIFE.width, height: THROWN_KNIFE.height,
  });
}

/** Is the turkey's box touching a swinging blade's tip? */
export function swingHit(item, time, box) {
  const tip = swingTip(item, time);
  const cx = Math.max(box.x, Math.min(tip.x, box.x + box.width));
  const cy = Math.max(box.y, Math.min(tip.y, box.y + box.height));
  const dx = tip.x - cx;
  const dy = tip.y - cy;
  return dx * dx + dy * dy < SWING_BLADE.tipRadius * SWING_BLADE.tipRadius;
}
