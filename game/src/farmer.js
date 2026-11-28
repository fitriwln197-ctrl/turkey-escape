// The farmer: he never runs on screen, he gains. His gap (pixels behind the turkey)
// grows while Gobbles runs clean, grows fast while Gobbles hides in a haystack, and
// shrinks on every stumble or hit. At the catch gap he grabs the turkey.

import { FARMER } from './config.js';

export function createFarmer() {
  return {
    gap: FARMER.gapStart,
    /** The comic trip: when the turkey escapes, the farmer face-plants. */
    tripped: false,
    tripPhase: 0,
    /** Run-cycle phase for his legs. */
    runPhase: 0,
  };
}

export function resetFarmer(farmer) {
  farmer.gap = FARMER.gapStart;
  farmer.tripped = false;
  farmer.tripPhase = 0;
  farmer.runPhase = 0;
}

export function farmerX(farmer, playerX) {
  return playerX - farmer.gap;
}

/**
 * Advance the gap. `hidden` is true while the turkey ducks inside a haystack:
 * the farmer loses the trail and falls behind fast.
 */
export function stepFarmer(farmer, dt, hidden) {
  if (farmer.tripped) {
    farmer.tripPhase += dt;
    return;
  }
  farmer.gap += (hidden ? FARMER.hideGain : FARMER.cleanGain) * dt;
  if (farmer.gap > FARMER.gapMax) farmer.gap = FARMER.gapMax;
  farmer.runPhase += dt * 12;
}

export function stumbleFarmer(farmer) {
  farmer.gap -= FARMER.stumbleLoss;
}

export function hitFarmer(farmer) {
  farmer.gap -= FARMER.hitLoss;
}

export function cornFarmer(farmer) {
  farmer.gap += FARMER.cornGain;
  if (farmer.gap > FARMER.gapMax) farmer.gap = FARMER.gapMax;
}

/** The turkey escaped: the farmer trips over his own feet, face-first. */
export function tripFarmer(farmer) {
  farmer.tripped = true;
  farmer.tripPhase = 0;
}
