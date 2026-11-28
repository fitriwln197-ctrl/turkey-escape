// The simulation: scrolling, stages, the farmer's gap, hazards, corn, particles and
// the win / lose conditions. The renderer only paints this state; it never moves it.

import {
  FIELD, STEP, METER_PX, GOAL_METRES, PLAYER, LIVES, FARMER, CORN, STAGES, HAYSTACK,
} from './config.js';
import { createPlayer, resetPlayer, playerBox, stepPlayer } from './player.js';
import { createFarmer, resetFarmer, stepFarmer, stumbleFarmer, hitFarmer, cornFarmer, tripFarmer } from './farmer.js';
import {
  createHazards, resetHazards, stepHazards,
  KIND_FIRE, KIND_THROWN, KIND_SWING, KIND_HAY, KIND_CORN,
  FIRE_BURN, fireHit, thrownHit, swingHit, overlaps, swingTip,
} from './hazards.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_CORN = 8;
export const EVENT_SPOTTED = 16;

/** Particle kinds: running dust, oven sparks, autumn-leaf confetti, loose feathers. */
export const PARTICLE_DUST = 'dust';
export const PARTICLE_SPARK = 'spark';
export const PARTICLE_LEAF = 'leaf';
export const PARTICLE_FEATHER = 'feather';

const LEAF_COLORS = ['#e8873a', '#d2691e', '#e8a33c', '#c94f2e', '#f2c94c'];

export function createWorld(random) {
  const world = {
    random,
    time: 0,
    distance: 0,
    metres: 0,
    score: 0,
    lives: LIVES,
    invulnerable: 0,
    stageIndex: 0,
    spotted: false,
    escaped: false,
    caught: false,
    shake: 0,
    player: createPlayer(),
    farmer: createFarmer(),
    hazards: createHazards(random),
    particles: [],
    dustTimer: 0,
    confettiTimer: 0,
  };
  world.state = world;
  return world;
}

export function resetWorld(world) {
  world.time = 0;
  world.distance = 0;
  world.metres = 0;
  world.score = 0;
  world.lives = LIVES;
  world.invulnerable = 0;
  world.stageIndex = 0;
  world.spotted = false;
  world.escaped = false;
  world.caught = false;
  world.shake = 0;
  world.particles.length = 0;
  world.dustTimer = 0;
  world.confettiTimer = 0;
  resetPlayer(world.player);
  resetFarmer(world.farmer);
  resetHazards(world.hazards);
}

export function stageOf(metres) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (metres >= STAGES[i].from) index = i;
  }
  return index;
}

export function stageName(world) {
  return STAGES[world.stageIndex].name;
}

function addParticle(world, particle) {
  if (world.particles.length < 240) world.particles.push(particle);
}

function burstFeathers(world, box) {
  for (let i = 0; i < 10; i += 1) {
    addParticle(world, {
      kind: PARTICLE_FEATHER,
      x: box.x + box.width / 2, y: box.y + box.height / 2,
      vx: world.random.range(-160, 60), vy: world.random.range(-260, -60),
      life: world.random.range(0.5, 1.1), maxLife: 1.1,
      size: world.random.range(5, 9), color: world.random.pick(['#a0522d', '#d2691e', '#e8a33c']),
      spin: world.random.range(-6, 6), angle: world.random.range(0, Math.PI * 2),
    });
  }
}

function burstConfetti(world) {
  for (let i = 0; i < 90; i += 1) {
    addParticle(world, {
      kind: PARTICLE_LEAF,
      x: world.random.range(80, FIELD.width - 80), y: world.random.range(-40, 120),
      vx: world.random.range(-40, 40), vy: world.random.range(30, 110),
      life: world.random.range(1.5, 3.2), maxLife: 3.2,
      size: world.random.range(7, 13), color: world.random.pick(LEAF_COLORS),
      spin: world.random.range(-5, 5), angle: world.random.range(0, Math.PI * 2),
    });
  }
}

function stepParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    if (p.life <= 0) { world.particles.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === PARTICLE_DUST) { p.vy -= 20 * dt; p.size += 14 * dt; }
    if (p.kind === PARTICLE_SPARK) { p.vy -= 320 * dt; }
    if (p.kind === PARTICLE_LEAF) { p.vx += Math.sin(world.time * 3 + p.angle) * 24 * dt; p.angle += p.spin * dt; }
    if (p.kind === PARTICLE_FEATHER) { p.vy += 300 * dt; p.vx *= 0.98; p.angle += p.spin * dt; }
  }
}

/**
 * Advance the world one fixed step. `input` is { jump: bool, duck: bool }.
 * `attract` runs the title-screen demo (the turkey runs, no hazards hurt it).
 * Returns an event bitmask.
 */
export function stepWorld(world, dt, input, attract) {
  world.time += dt;
  let events = EVENT_NONE;
  const stage = STAGES[world.stageIndex];
  const speed = stage.speed;

  // Scroll and distance.
  world.distance += speed * dt;
  world.metres = world.distance / METER_PX;
  world.stageIndex = stageOf(world.metres);
  world.score += (speed * dt) / METER_PX; // a point a metre, plus corn bonuses

  // Turkey.
  const wasOnGround = world.player.onGround;
  stepPlayer(world.player, dt, input.jump, input.duck);
  if (!wasOnGround && world.player.onGround) {
    // Landing kicks up a dust puff.
    addParticle(world, {
      kind: PARTICLE_DUST, x: world.player.x + 10, y: FIELD.groundY - 4,
      vx: -40, vy: -10, life: 0.5, maxLife: 0.5, size: 8, color: '#d9c48f', spin: 0, angle: 0,
    });
  }
  if (world.invulnerable > 0) world.invulnerable -= dt;
  if (world.shake > 0) world.shake -= dt;

  // Running dust at the turkey's feet.
  world.dustTimer -= dt;
  if (world.player.onGround && world.dustTimer <= 0) {
    addParticle(world, {
      kind: PARTICLE_DUST, x: world.player.x + 6, y: FIELD.groundY - 3,
      vx: -world.random.range(50, 90), vy: -world.random.range(8, 30),
      life: 0.45, maxLife: 0.45, size: world.random.range(5, 9), color: '#d9c48f', spin: 0, angle: 0,
    });
    world.dustTimer = 0.14;
  }

  // Hazards, corn and haystacks.
  stepHazards(world.hazards, dt, speed, world.stageIndex, world.distance, world.player.x);

  // Oven sparks from every burning fire jet.
  for (const item of world.hazards.list) {
    if (item.kind === KIND_FIRE && item.phase === FIRE_BURN && world.random.next() < dt * 22) {
      addParticle(world, {
        kind: PARTICLE_SPARK, x: item.x + world.random.range(-16, 16), y: FIELD.groundY - 10,
        vx: world.random.range(-30, 30), vy: -world.random.range(120, 260),
        life: world.random.range(0.25, 0.6), maxLife: 0.6,
        size: world.random.range(2, 4), color: world.random.pick(['#f2c94c', '#ef8f2e', '#ffd76a']),
        spin: 0, angle: 0,
      });
    }
  }

  // Hiding: ducking while overlapping a haystack breaks the farmer's line of sight.
  const box = playerBox(world.player);
  let hidden = false;
  for (const item of world.hazards.list) {
    if (item.kind !== KIND_HAY) continue;
    if (overlaps(box, { x: item.x - HAYSTACK.width / 2, y: FIELD.groundY - HAYSTACK.height, width: HAYSTACK.width, height: HAYSTACK.height })) {
      if (world.player.ducking) hidden = true;
    }
  }
  world.player.hidden = hidden;

  // Farmer gap.
  stepFarmer(world.farmer, dt, hidden);
  const wasSpotted = world.spotted;
  world.spotted = world.farmer.gap < FARMER.spottedGap && !world.farmer.tripped;
  if (world.spotted && !wasSpotted) events |= EVENT_SPOTTED;
  world.player.panicTarget = world.spotted ? 1 : 0;

  if (!attract) {
    // Collisions (skipped while invulnerable, except corn).
    if (world.invulnerable <= 0) {
      let hit = false;
      for (const item of world.hazards.list) {
        if (item.kind === KIND_FIRE && fireHit(item, box)) { hit = true; break; }
        if (item.kind === KIND_THROWN && thrownHit(item, box)) { hit = true; break; }
        if (item.kind === KIND_SWING && swingHit(item, world.time, box)) { hit = true; break; }
      }
      if (hit) {
        world.lives -= 1;
        world.invulnerable = PLAYER.invulnerable;
        world.shake = 0.35;
        hitFarmer(world.farmer);
        burstFeathers(world, box);
        events |= EVENT_HIT;
        if (world.lives <= 0) {
          world.caught = true;
          events |= EVENT_OVER;
        }
      }
    }
    // Corn pickup.
    for (let i = world.hazards.list.length - 1; i >= 0; i -= 1) {
      const item = world.hazards.list[i];
      if (item.kind !== KIND_CORN) continue;
      if (overlaps(box, { x: item.x - CORN.size / 2, y: item.y - CORN.size / 2, width: CORN.size, height: CORN.size })) {
        world.hazards.list.splice(i, 1);
        world.score += CORN.points;
        cornFarmer(world.farmer);
        events |= EVENT_CORN;
      }
    }
    // Stumble: clipping a fire jet's edge while it is only warning costs gap.
    // (A full hit is handled above; a near miss just rattles the turkey.)
  }

  // Caught: the farmer closes the gap.
  if (!world.caught && !world.escaped && world.farmer.gap <= FARMER.catchGap) {
    world.caught = true;
    events |= EVENT_OVER;
  }

  // Escaped: the forest gate at 1000 m.
  if (!world.caught && !world.escaped && world.metres >= GOAL_METRES) {
    world.escaped = true;
    tripFarmer(world.farmer);
    burstConfetti(world);
    events |= EVENT_ESCAPED;
  }

  // Confetti keeps falling while the win screen shows.
  if (world.escaped) {
    world.confettiTimer -= dt;
    if (world.confettiTimer <= 0) {
      burstConfetti(world);
      world.confettiTimer = 1.6;
    }
  }

  stepParticles(world, dt);
  return events;
}

export { swingTip };
