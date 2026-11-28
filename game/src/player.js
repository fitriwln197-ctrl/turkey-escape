// The turkey: Gobbles. Fixed screen x, runs in place while the world scrolls.
// Physics: gravity, a snappy jump, ducking to hide or dodge thrown knives.

import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  return {
    /** Screen x (fixed); the world scrolls past instead. */
    x: 300,
    /** Top of the turkey's body box. */
    y: FIELD.groundY - PLAYER.height,
    vy: 0,
    onGround: true,
    ducking: false,
    /** Hidden inside a haystack (ducking while overlapping one). */
    hidden: false,
    /** Run-cycle phase for the legs and bob. */
    runPhase: 0,
    /** 0..1 panic: wide eyes and open beak when the farmer is close. */
    panic: 0,
    panicTarget: 0,
  };
}

export function resetPlayer(player) {
  player.y = FIELD.groundY - PLAYER.height;
  player.vy = 0;
  player.onGround = true;
  player.ducking = false;
  player.hidden = false;
  player.runPhase = 0;
  player.panic = 0;
  player.panicTarget = 0;
}

export function playerHeight(player) {
  return player.ducking ? PLAYER.duckHeight : PLAYER.height;
}

/** The turkey's body box, used for collisions. */
export function playerBox(player) {
  const height = playerHeight(player);
  return { x: player.x, y: player.y + (PLAYER.height - height), width: PLAYER.width, height };
}

export function stepPlayer(player, dt, jumpPressed, duckHeld) {
  player.ducking = duckHeld && player.onGround;
  if (jumpPressed && player.onGround) {
    player.vy = -PLAYER.jumpVel;
    player.onGround = false;
    player.ducking = false;
  }
  if (!player.onGround) {
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= FIELD.groundY - PLAYER.height) {
      player.y = FIELD.groundY - PLAYER.height;
      player.vy = 0;
      player.onGround = true;
    }
  }
  if (player.onGround) player.runPhase += dt * 11;
  // Panic eases toward the farmer's closeness, set by the world each step.
  player.panic += (player.panicTarget - player.panic) * Math.min(1, dt * 4);
}

export function landPlayer(player) {
  player.y = FIELD.groundY - PLAYER.height;
  player.vy = 0;
  player.onGround = true;
}
