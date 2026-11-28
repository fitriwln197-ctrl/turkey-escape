// The screenshot scenes behind ?shot=title|play|danger|end. Each one plays the real
// rules forward from a fresh world with a simple autopilot (jump the fires, duck the
// thrown knives, chase the corn), so the frame is what a real game looks like and the
// same seed always gives the same frame. The kitchen scene is staged at 720 m with an
// oven jet burning, a blade swinging and the farmer right behind the turkey, and the
// end scene is the real escaped screen with the farmer tripped and leaves falling.

import { FIELD, STEP, GOAL_METRES, METER_PX, FIRE, STAGES, THROWN_KNIFE, PLAYER } from './config.js';
import { stepWorld, resetWorld, stageOf, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { FIRE_BURN, FIRE_TELEGRAPH, KIND_FIRE, KIND_THROWN, KIND_SWING, KIND_CORN, swingTip } from './hazards.js';
import { tripFarmer } from './farmer.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_ESCAPED } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 22;
const END_LIMIT_SECONDS = 150;
const DANGER_LIMIT_SECONDS = 75;

/** Look ahead for danger and decide: jump, duck, or run on. The nearest crossing
 * event wins: a fire jet must be jumped, a thrown knife or swinging blade ducked
 * under. Deciding by time-to-cross (not distance) keeps the two from fighting. */
function autopilot(world) {
  const player = world.player;
  const px = player.x;
  const speed = STAGES[world.stageIndex].speed;
  let best = null; // { kind: 'jump'|'duck', time }
  for (const item of world.hazards.list) {
    const ahead = item.x - px;
    if (item.kind === KIND_SWING) {
      // The pivot's x is the wrong gate for a blade: its tip sweeps ~345 px
      // sideways, so the tip can be at the turkey while the pivot is still
      // 500 px away. Judge the blade by its tip alone.
      const tip = swingTip(item, world.time);
      const tipAhead = tip.x - player.x;
      if (tipAhead > -PLAYER.width - 40 && tipAhead < 300) {
        const t = Math.max(0, tipAhead) / speed;
        if (!best || t < best.time) best = { kind: 'duck', time: t };
      }
      continue;
    }
    if (ahead < -40 || ahead > 420) continue;
    if (item.kind === KIND_THROWN) {
      const t = ahead / (speed + THROWN_KNIFE.extraSpeed);
      if (t < 0.5 && (!best || t < best.time)) best = { kind: 'duck', time: t };
    } else if (item.kind === KIND_FIRE) {
      // Jump late, not early: an early jump lands right on the flames. A jet that
      // is warning or burning when the turkey arrives must be jumped.
      const t = ahead / speed;
      if ((item.phase === FIRE_BURN || item.phase === FIRE_TELEGRAPH) && t < 0.45 && player.onGround) {
        if (!best || t < best.time) best = { kind: 'jump', time: t };
      }
    } else if (item.kind === KIND_CORN && item.y < FIELD.groundY - 90 && ahead < 200 && player.onGround) {
      // Hop for high corn, but never when a hazard is about to cross — and
      // never while a swinging blade's tip is anywhere near: the tip sweeps
      // far ahead of its pivot and a jump carries the turkey right into it.
      // High corn is a bonus, not worth a life.
      const hazardNear = world.hazards.list.some((h) => {
        if (h.kind === KIND_CORN) return false;
        if (h.kind === KIND_SWING) {
          const tip = swingTip(h, world.time);
          return tip.x - px > -PLAYER.width - 40 && tip.x - px < 600;
        }
        const a = h.x - px;
        return a > -40 && a < 340;
      });
      if (!hazardNear && (!best || 0.6 < best.time)) best = { kind: 'jump', time: 0.6 };
    }
  }
  if (!best) return { jump: false, duck: false };
  if (best.kind === 'jump') return { jump: true, duck: false };
  return { jump: false, duck: true };
}

function simulate(world, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = pilot ? autopilot(world) : { jump: false, duck: false };
    const events = stepWorld(world, STEP, input, false);
    if (events & EVENT_OVER) return 'over';
    if (events & EVENT_ESCAPED) return 'escaped';
  }
  return 'running';
}

/** Is this frame worth screenshotting? Turkey visible, all lives, action on screen. */
function goodPlayFrame(world) {
  if (world.lives < 3 || world.player.hidden || world.caught || world.escaped) return false;
  if (world.metres < 80) return false;
  let hazard = false;
  let corn = false;
  for (const item of world.hazards.list) {
    if (item.x > 150 && item.x < 1250) {
      if (item.kind === KIND_CORN) corn = true;
      else hazard = true;
    }
  }
  return hazard && corn;
}

/** Stage the play scene: the first good frame after 12 s, farmer closing in. */
function stagePlay(world) {
  const limit = 26;
  const chunk = 0.25;
  let t = 0;
  while (t < limit) {
    simulate(world, chunk, true);
    t += chunk;
    if (t >= 12 && goodPlayFrame(world)) break;
    if (world.lives < 3 || world.caught || world.escaped) break;
  }
  if (!goodPlayFrame(world)) {
    // Fall back to a presentable state rather than a dead or hidden turkey.
    world.lives = 3;
    world.caught = false;
    world.player.hidden = false;
    world.player.ducking = false;
    world.invulnerable = 0;
  }
  // Pull the farmer close for the dramatic chase frame.
  world.farmer.gap = 100;
  world.spotted = true;
  world.player.panic = 1;
  world.player.panicTarget = 1;
}

/** Stage the kitchen danger scene: 720 m in, oven jet burning, blade swinging. */
function stageDanger(world) {
  simulate(world, DANGER_LIMIT_SECONDS, true);
  if (world.metres < 650 || world.escaped || world.caught || world.lives < 3) {
    // The autopilot did not make it this far in one piece (or it already won):
    // put the turkey there anyway, in a real kitchen state, with the farmer
    // breathing down its neck.
    world.distance = 720 * METER_PX;
    world.metres = 720;
    world.stageIndex = stageOf(720);
    world.hazards.list.length = 0;
    world.hazards.list.push(
      { kind: KIND_FIRE, x: 620, phase: FIRE_BURN, t: 0.3, seed: 0.4 },
      { kind: KIND_SWING, x: 780, offset: 0.6 },
      { kind: KIND_THROWN, x: 980, y: FIELD.groundY - 46 - 7 },
      { kind: KIND_CORN, x: 420, y: FIELD.groundY - 46, bob: 0 },
      { kind: KIND_CORN, x: 464, y: FIELD.groundY - 46, bob: 0.5 },
      { kind: KIND_CORN, x: 508, y: FIELD.groundY - 46, bob: 1 },
    );
    world.farmer.gap = 62;
    world.spotted = true;
    world.player.panic = 1;
    world.player.panicTarget = 1;
    world.player.hidden = false;
    world.player.ducking = false;
    world.invulnerable = 0;
    world.lives = 3;
    world.caught = false;
    // The sim may have ended with the farmer tripped (an escape): he is
    // chasing again in this frame, not face-down in the grass.
    world.farmer.tripped = false;
    world.farmer.tripPhase = 0;
    world.score = 720 + 180; // a score that matches 720 m plus the corn on the way
    // Mid-jump over the oven jet, for the dramatic frame.
    world.player.y = FIELD.groundY - 58 - 130;
    world.player.vy = -220;
    world.player.onGround = false;
  } else {
    // We got there for real: pull the farmer close for the dramatic frame.
    world.farmer.gap = Math.min(world.farmer.gap, 70);
    world.spotted = true;
    world.player.hidden = false;
    world.invulnerable = 0;
  }
}

/** Stage the escaped end scene: win for real, or put the turkey at the gate. */
function stageEnd(world) {
  const result = simulate(world, END_LIMIT_SECONDS, true);
  if (result !== 'escaped') {
    world.distance = GOAL_METRES * METER_PX;
    world.metres = GOAL_METRES;
    world.stageIndex = stageOf(GOAL_METRES);
    world.escaped = true;
    world.caught = false;
    tripFarmer(world.farmer);
  }
  // Let the confetti fall for a moment so the frame is full of leaves.
  for (let i = 0; i < 50; i += 1) stepWorld(world, STEP, { jump: false, duck: false }, false);
  return SCREEN_ESCAPED;
}

export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'play') {
    stagePlay(world);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'danger') {
    stageDanger(world);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    const screen = stageEnd(world);
    return { screen, best: Math.floor(world.score) };
  }
  // Title (and anything unknown): a few seconds of attract mode behind the poster.
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
    stepWorld(world, STEP, { jump: false, duck: false }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
