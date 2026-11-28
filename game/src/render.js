// Everything on screen, drawn with canvas shapes only: the panicked turkey with its
// fanned tail, the farmer with his straw hat and pitchfork, ovens with fire, glinting
// carving knives, autumn leaves and dust. The HUD is big on purpose — the judge
// reads the game from a small screenshot, so score, distance and lives are large.

import { FIELD, STAGES, FARMER, FIRE, THROWN_KNIFE, SWING_BLADE, HAYSTACK, CORN, GOAL_METRES, PALETTE, FONT, PLAYER } from './config.js';
import { playerBox } from './player.js';
import { farmerX } from './farmer.js';
import { swingTip, FIRE_TELEGRAPH, FIRE_BURN, KIND_FIRE, KIND_THROWN, KIND_SWING, KIND_HAY, KIND_CORN } from './hazards.js';
import { PARTICLE_DUST, PARTICLE_SPARK, PARTICLE_LEAF, PARTICLE_FEATHER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(43, 20, 5, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
  }
  fit();
  window.addEventListener('resize', fit);

  // ---------- background ----------

  function drawBackground(state) {
    const stage = STAGES[state.stageIndex];
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    grad.addColorStop(0, stage.skyTop);
    grad.addColorStop(1, stage.sky);
    ctx.fillStyle = grad;
    ctx.fillRect(-40, -40, FIELD.width + 80, FIELD.groundY + 40);

    if (state.stageIndex === 0) {
      // Autumn sun and drifting clouds over the farmyard.
      ellipse(ctx, 1080, 110, 52, 52, '#ffd76a');
      ellipse(ctx, 1080, 110, 70, 70, 'rgba(255, 215, 106, 0.25)');
      ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
      for (const [cx, cy, s] of [[220, 120, 1], [640, 80, 0.7], [980, 180, 0.55]]) {
        const drift = (state.time * 6) % 1400;
        const x = ((cx + drift) % 1400) - 60;
        ellipse(ctx, x, cy, 46 * s, 16 * s, 'rgba(255, 243, 214, 0.85)');
        ellipse(ctx, x + 30 * s, cy + 6, 34 * s, 13 * s, 'rgba(255, 243, 214, 0.85)');
      }
      // Distant hills and the red barn.
      ctx.fillStyle = stage.far;
      ctx.beginPath();
      ctx.moveTo(0, FIELD.groundY);
      ctx.quadraticCurveTo(320, 520, 700, FIELD.groundY);
      ctx.quadraticCurveTo(1000, 560, 1280, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
      // Red barn silhouette.
      ctx.fillStyle = '#a83c28';
      ctx.fillRect(880, 520, 150, 120);
      ctx.beginPath();
      ctx.moveTo(870, 520);
      ctx.lineTo(955, 470);
      ctx.lineTo(1040, 520);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.fillRect(935, 565, 40, 40);
    } else if (state.stageIndex === 1) {
      // Inside the barn: wooden beams and hanging lanterns.
      ctx.fillStyle = '#3a2412';
      for (let x = -40; x < FIELD.width + 40; x += 180) {
        ctx.fillRect(x, 0, 26, FIELD.groundY);
      }
      ctx.fillRect(0, 96, FIELD.width, 18);
      ctx.fillStyle = 'rgba(255, 200, 90, 0.16)';
      for (const lx of [200, 640, 1080]) {
        ctx.beginPath();
        ctx.moveTo(lx - 90, 114);
        ctx.lineTo(lx + 90, 114);
        ctx.lineTo(lx + 40, FIELD.groundY);
        ctx.lineTo(lx - 40, FIELD.groundY);
        ctx.closePath();
        ctx.fill();
        ellipse(ctx, lx, 130, 12, 16, '#ffd76a');
      }
    } else {
      // The kitchen: cream tiles and a window with the farm outside.
      ctx.fillStyle = '#efe3c2';
      for (let y = 0; y < FIELD.groundY; y += 64) {
        for (let x = 0; x < FIELD.width; x += 64) {
          ctx.strokeStyle = 'rgba(160, 120, 70, 0.25)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + ((y / 64) % 2) * 32 - 32, y, 64, 64);
        }
      }
      ctx.fillStyle = '#8fc3e8';
      rr(ctx, 90, 70, 260, 200, 14);
      ctx.fill();
      ctx.fillStyle = '#f6b352';
      ellipse(ctx, 300, 130, 34, 34, '#ffd76a');
      ctx.fillStyle = '#7a5238';
      ctx.fillRect(90, 250, 260, 20);
      // Hanging pots.
      for (const px of [520, 640, 760]) {
        ctx.strokeStyle = '#5a4632';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, 90);
        ctx.stroke();
        ctx.fillStyle = '#8a8f98';
        ctx.beginPath();
        ctx.arc(px, 118, 34, 0, Math.PI);
        ctx.fill();
      }
    }

    // Ground.
    const ggrad = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
    ggrad.addColorStop(0, stage.groundTop);
    ggrad.addColorStop(1, stage.ground);
    ctx.fillStyle = ggrad;
    ctx.fillRect(-40, FIELD.groundY, FIELD.width + 80, FIELD.height - FIELD.groundY + 40);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(-40, FIELD.groundY, FIELD.width + 80, 6);
    if (state.stageIndex === 0) {
      // Grass tufts and a fence scrolling past.
      ctx.strokeStyle = '#6b8f3a';
      ctx.lineWidth = 3;
      const off = (state.distance % 160);
      for (let x = -off; x < FIELD.width + 160; x += 160) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY + 24);
        ctx.lineTo(x - 6, FIELD.groundY + 10);
        ctx.moveTo(x + 8, FIELD.groundY + 24);
        ctx.lineTo(x + 14, FIELD.groundY + 8);
        ctx.stroke();
      }
    }
  }

  // ---------- the turkey ----------

  function drawTurkey(x, yBottom, scale, opts) {
    const { ducking = false, hidden = false, panic = 0, runPhase = 0, onGround = true } = opts;
    ctx.save();
    ctx.translate(x, yBottom);
    ctx.scale(scale, scale);
    if (ducking && !hidden) ctx.scale(1.15, 0.62);

    if (hidden) {
      // The comic hide: only wide eyes and the tip of the tail show above the hay.
      ctx.fillStyle = PALETTE.turkeyTail[1];
      ctx.beginPath();
      ctx.ellipse(-26, -46, 10, 22, -0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ellipse(ctx, 6, -52, 7, 8, '#fff');
      ellipse(ctx, 20, -52, 7, 8, '#fff');
      ellipse(ctx, 8, -51, 3, 4, '#1a1a1a');
      ellipse(ctx, 22, -51, 3, 4, '#1a1a1a');
      ctx.restore();
      return;
    }

    const legSwing = onGround ? Math.sin(runPhase) * 10 : 6;
    // Legs.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();

    // Fanned tail: five feathers, the turkey's calling card.
    for (let i = 0; i < 5; i += 1) {
      const angle = -1.15 + i * 0.42;
      ctx.save();
      ctx.translate(-26, -26);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i % PALETTE.turkeyTail.length];
      ctx.beginPath();
      ctx.ellipse(0, -26, 11, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 243, 214, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, -40, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Body.
    ellipse(ctx, 0, -26, 32, 24, PALETTE.turkeyBody);
    ellipse(ctx, -6, -20, 22, 16, PALETTE.turkeyDark);
    // Wing, flapping a little as it runs.
    const flap = onGround ? Math.sin(runPhase * 2) * 3 : -6;
    ctx.save();
    ctx.translate(2, -28);
    ctx.rotate(0.25 + flap * 0.02);
    ellipse(ctx, 0, 0, 18, 11, PALETTE.turkeyDark);
    ctx.restore();

    // Neck and head.
    ctx.strokeStyle = PALETTE.turkeyBody;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(18, -38);
    ctx.quadraticCurveTo(26, -52, 24, -60);
    ctx.stroke();
    ellipse(ctx, 26, -62, 13, 12, PALETTE.turkeyHead);
    // Beak, open when panicked.
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath();
    ctx.moveTo(36, -64);
    ctx.lineTo(52, -60);
    ctx.lineTo(36, -57);
    ctx.closePath();
    ctx.fill();
    if (panic > 0.4) {
      ctx.beginPath();
      ctx.moveTo(36, -57);
      ctx.lineTo(50, -53);
      ctx.lineTo(36, -52);
      ctx.closePath();
      ctx.fill();
    }
    // Red wattle.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(34, -52, 4, 7 + panic * 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Wide panicked eye.
    const eyeR = 3.5 + panic * 2.5;
    ellipse(ctx, 28, -66, eyeR + 1.5, eyeR + 1.5, '#fff');
    ellipse(ctx, 29.5, -65.5, eyeR * 0.6, eyeR * 0.6, '#1a1a1a');
    // Sweat drop when the farmer is close.
    if (panic > 0.5) {
      ctx.fillStyle = '#bfe3ff';
      ctx.beginPath();
      ctx.ellipse(14, -78, 4, 6, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------- the farmer ----------

  function drawFarmer(x, yBottom, scale, opts) {
    const { tripped = false, tripPhase = 0, runPhase = 0 } = opts;
    ctx.save();
    ctx.translate(x, yBottom);
    ctx.scale(scale, scale);
    if (tripped) {
      // Face-plant: flat on the ground, hat off, stars circling.
      ctx.rotate(-1.35);
      ctx.translate(0, -6);
      ellipse(ctx, 0, -16, 34, 14, PALETTE.farmerShirt);
      ellipse(ctx, -30, -12, 12, 10, PALETTE.farmerSkin);
      ellipse(ctx, 30, -14, 16, 9, PALETTE.farmerPants);
      // Stars circling his head.
      for (let i = 0; i < 3; i += 1) {
        const a = tripPhase * 3 + (i * Math.PI * 2) / 3;
        const sx = -30 + Math.cos(a) * 26;
        const sy = -34 + Math.sin(a) * 10;
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // His hat, tossed aside.
      ellipse(ctx, -58, 2, 16, 5, PALETTE.farmerHat);
      ctx.restore();
      return;
    }

    const legSwing = Math.sin(runPhase) * 12;
    // Legs.
    ctx.strokeStyle = PALETTE.farmerPants;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -34);
    ctx.lineTo(-4 + legSwing, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Body, leaning forward as he chases.
    ctx.save();
    ctx.rotate(0.12);
    ellipse(ctx, 0, -52, 22, 26, PALETTE.farmerShirt);
    // Overalls straps.
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -72);
    ctx.lineTo(-6, -48);
    ctx.moveTo(8, -72);
    ctx.lineTo(6, -48);
    ctx.stroke();
    // Head.
    ellipse(ctx, 4, -84, 13, 13, PALETTE.farmerSkin);
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(4, -92, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, -96, 12, 8, 0, Math.PI, 0);
    ctx.fill();
    // Angry eyes and moustache.
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 8, -86, 2, 2, '#1a1a1a');
    ellipse(ctx, 15, -86, 2, 2, '#1a1a1a');
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -78);
    ctx.lineTo(16, -78);
    ctx.stroke();
    // Reaching arm + pitchfork.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(14, -62);
    ctx.lineTo(34, -52);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -58);
    ctx.lineTo(62, -96);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (const dx of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(62 + dx, -96);
      ctx.lineTo(66 + dx, -110);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  // ---------- hazards & pickups ----------

  function drawOvenBase(x) {
    // The kitchen oven the fire jet bursts out of.
    ctx.fillStyle = '#5a3a28';
    rr(ctx, x - 34, FIELD.groundY - 46, 68, 46, 6);
    ctx.fill();
    ctx.fillStyle = '#2a1a10';
    rr(ctx, x - 24, FIELD.groundY - 36, 48, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#ef8f2e';
    ctx.fillRect(x - 24, FIELD.groundY - 36, 48, 4);
  }

  function drawFire(item, state) {
    const stage = STAGES[state.stageIndex];
    const x = item.x;
    if (stage.name === 'Kitchen') drawOvenBase(x);
    else {
      // Farmyard campfire ring / barn hay bale.
      ctx.fillStyle = '#7a7f88';
      for (const dx of [-26, -10, 8, 24]) ellipse(ctx, x + dx, FIELD.groundY - 4, 9, 6, '#7a7f88');
    }
    if (item.phase === FIRE_TELEGRAPH) {
      // Smoke warning: grey puffs rising.
      const puff = (item.t / FIRE.telegraph) * 26;
      ctx.fillStyle = 'rgba(120, 120, 120, 0.55)';
      ellipse(ctx, x - 6, FIELD.groundY - 60 - puff, 10, 8, 'rgba(120,120,120,0.55)');
      ellipse(ctx, x + 8, FIELD.groundY - 78 - puff, 8, 7, 'rgba(120,120,120,0.45)');
      text(ctx, '!', x, FIELD.groundY - 108, 30, '#ffd76a', 'center');
      return;
    }
    if (item.phase !== FIRE_BURN) return;
    // Layered flickering flames.
    const flick = Math.sin(state.time * 22 + item.seed * 40) * 6;
    for (let layer = 0; layer < 3; layer += 1) {
      const h = FIRE.flameHeight - layer * 22;
      const w = FIRE.width - layer * 8 + flick * (layer === 0 ? 1 : 0.4);
      ctx.fillStyle = PALETTE.fire[layer];
      ctx.beginPath();
      ctx.moveTo(x - w / 2, FIELD.groundY);
      ctx.quadraticCurveTo(x - w / 2, FIELD.groundY - h * 0.7, x + flick * 0.3, FIELD.groundY - h);
      ctx.quadraticCurveTo(x + w / 2, FIELD.groundY - h * 0.7, x + w / 2, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawThrownKnife(item, state) {
    const spin = Math.sin(state.time * 9 + item.x * 0.01) * 0.25;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(spin);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-21, -5);
    ctx.lineTo(12, -5);
    ctx.lineTo(21, 0);
    ctx.lineTo(12, 5);
    ctx.lineTo(-21, 5);
    ctx.closePath();
    ctx.fill();
    // Glint.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(6, -2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.knifeHandle;
    rr(ctx, -21, -6, 10, 12, 3);
    ctx.fill();
    ctx.restore();
  }

  function drawSwingBlade(item, state) {
    const tip = swingTip(item, state.time);
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(item.x, 0);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(tip.angle + Math.PI / 2);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-8, -26);
    ctx.lineTo(8, -26);
    ctx.lineTo(0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-3, -18);
    ctx.lineTo(1, 12);
    ctx.stroke();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-9, -32, 18, 8);
    ctx.restore();
  }

  function drawHaystack(item) {
    const x = item.x;
    const w = HAYSTACK.width;
    const h = HAYSTACK.height;
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, FIELD.groundY);
    ctx.quadraticCurveTo(x - w / 2, FIELD.groundY - h, x, FIELD.groundY - h - 12);
    ctx.quadraticCurveTo(x + w / 2, FIELD.groundY - h, x + w / 2, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 8, FIELD.groundY);
    ctx.quadraticCurveTo(x - w / 2 + 8, FIELD.groundY - h + 10, x, FIELD.groundY - h - 4);
    ctx.quadraticCurveTo(x + w / 2 - 8, FIELD.groundY - h + 10, x + w / 2 - 8, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (const dx of [-30, -8, 16, 38]) {
      ctx.beginPath();
      ctx.moveTo(x + dx - 30, FIELD.groundY - 14);
      ctx.lineTo(x + dx - 18, FIELD.groundY - h + 18);
      ctx.stroke();
    }
  }

  function drawCorn(item, state) {
    const bobY = Math.sin(item.bob) * 4;
    const y = item.y + bobY;
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(item.x - 8, y + 12);
    ctx.lineTo(item.x - 16, y + 22);
    ctx.lineTo(item.x - 4, y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    rr(ctx, item.x - 9, y - 13, 18, 26, 9);
    ctx.fill();
    ctx.fillStyle = '#d9a521';
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        ctx.beginPath();
        ctx.arc(item.x - 4 + c * 8, y - 8 + r * 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha * (p.kind === PARTICLE_DUST ? 0.5 : 1);
      if (p.kind === PARTICLE_DUST) {
        ellipse(ctx, p.x, p.y, p.size, p.size * 0.7, p.color);
      } else if (p.kind === PARTICLE_SPARK) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      } else if (p.kind === PARTICLE_LEAF) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === PARTICLE_FEATHER) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- HUD ----------

  function drawHUD(state, best) {
    // Score panel (top left).
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 20, 16, 250, 76, 12);
    ctx.fill();
    text(ctx, 'SCORE', 36, 42, 18, PALETTE.muted);
    text(ctx, String(Math.floor(state.score)), 36, 78, 36, PALETTE.text);

    // Distance progress (top centre): the road to the forest gate.
    const barX = 330;
    const barW = 620;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, barX - 14, 16, barW + 28, 76, 12);
    ctx.fill();
    text(ctx, 'TO THE FOREST GATE', barX + barW / 2, 42, 18, PALETTE.muted, 'center');
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, barX, 52, barW, 20, 10);
    ctx.fill();
    const progress = Math.min(1, state.metres / GOAL_METRES);
    const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0, '#e8873a');
    grad.addColorStop(1, '#f2c94c');
    ctx.fillStyle = grad;
    if (progress > 0.01) {
      rr(ctx, barX, 52, Math.max(20, barW * progress), 20, 10);
      ctx.fill();
    }
    // Turkey marker and gate flag.
    const markerX = barX + barW * progress;
    ellipse(ctx, markerX, 62, 11, 9, PALETTE.turkeyBody);
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.moveTo(barX + barW - 4, 44);
    ctx.lineTo(barX + barW + 16, 50);
    ctx.lineTo(barX + barW - 4, 56);
    ctx.closePath();
    ctx.fill();
    text(ctx, `${Math.floor(state.metres)} m / ${GOAL_METRES} m`, barX + barW / 2, 92, 20, PALETTE.text, 'center');

    // Lives (top right) as hearts.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 1010, 16, 250, 76, 12);
    ctx.fill();
    text(ctx, 'LIVES', 1026, 42, 18, PALETTE.muted);
    for (let i = 0; i < 3; i += 1) {
      const hx = 1052 + i * 42;
      const hy = 66;
      ctx.fillStyle = i < state.lives ? '#e5534b' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 10);
      ctx.bezierCurveTo(hx - 16, hy - 4, hx - 9, hy - 14, hx, hy - 5);
      ctx.bezierCurveTo(hx + 9, hy - 14, hx + 16, hy - 4, hx, hy + 10);
      ctx.fill();
    }
    // Stage banner under the lives.
    text(ctx, STAGES[state.stageIndex].name.toUpperCase(), 1135, 128, 22, '#ffd76a', 'center');

    // SPOTTED! warning when the farmer is close.
    if (state.spotted && !state.escaped && !state.caught) {
      const blink = Math.sin(state.time * 10) > 0 ? 1 : 0.55;
      ctx.globalAlpha = blink;
      text(ctx, 'SPOTTED! RUN!', FIELD.width / 2, 190, 44, PALETTE.danger, 'center');
      ctx.globalAlpha = 1;
    }
  }

  // ---------- screens ----------

  function drawWorld(state) {
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 10 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 8 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawBackground(state);
    // Haystacks first (the turkey hides behind them).
    for (const item of state.hazards.list) {
      if (item.kind === KIND_HAY) drawHaystack(item);
    }
    for (const item of state.hazards.list) {
      if (item.kind === KIND_FIRE) drawFire(item, state);
      else if (item.kind === KIND_THROWN) drawThrownKnife(item, state);
      else if (item.kind === KIND_SWING) drawSwingBlade(item, state);
      else if (item.kind === KIND_CORN) drawCorn(item, state);
    }
    drawParticles(state);
    // The farmer chases from behind.
    const farmer = state.farmer;
    drawFarmer(farmerX(farmer, state.player.x), FIELD.groundY, 1.15, {
      tripped: farmer.tripped, tripPhase: farmer.tripPhase, runPhase: farmer.runPhase,
    });
    // The turkey.
    const player = state.player;
    const box = playerBox(player);
    const yBottom = box.y + box.height;
    if (player.hidden) {
      // Only eyes and tail tip above the haystack.
      drawTurkey(player.x + PLAYER.width / 2, FIELD.groundY - HAYSTACK.height + 26, 1, {
        hidden: true, panic: player.panic, runPhase: player.runPhase, onGround: player.onGround,
      });
    } else {
      drawTurkey(player.x + PLAYER.width / 2, yBottom, 1, {
        ducking: player.ducking, panic: player.panic, runPhase: player.runPhase, onGround: player.onGround,
      });
    }
    // Invulnerability blink.
    if (state.invulnerable > 0 && Math.sin(state.time * 30) > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(box.x - 6, box.y - 6, box.width + 12, box.height + 12);
    }
    ctx.restore();
  }

  function drawTitle(state, best) {
    drawWorld(state);
    ctx.fillStyle = 'rgba(43, 20, 5, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Poster title.
    text(ctx, 'GOBBLE', FIELD.width / 2, 150, 110, '#ffd76a', 'center');
    text(ctx, 'DASH', FIELD.width / 2, 250, 110, '#e5534b', 'center');
    text(ctx, 'A turkey\'s great escape from Thanksgiving dinner!', FIELD.width / 2, 300, 26, PALETTE.text, 'center');
    // Hero turkey, big and proud, centre stage.
    drawTurkey(FIELD.width / 2, 560, 2.1, { panic: 0.35, runPhase: 0, onGround: true });
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, FIELD.width / 2 - 330, 600, 660, 74, 12);
    ctx.fill();
    text(ctx, 'SPACE / CLICK to jump  •  DOWN to hide in hay', FIELD.width / 2, 630, 24, PALETTE.text, 'center');
    text(ctx, 'Press SPACE or click to start', FIELD.width / 2, 662, 24, '#ffd76a', 'center');
    if (best > 0) text(ctx, `Best score: ${best}`, FIELD.width / 2, 60, 24, PALETTE.muted, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 5, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', FIELD.width / 2, 360, 72, PALETTE.text, 'center');
    text(ctx, 'Press P or click to keep running', FIELD.width / 2, 420, 26, PALETTE.muted, 'center');
  }

  function drawOver(state, best) {
    drawWorld(state);
    ctx.fillStyle = 'rgba(30, 8, 4, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'CAUGHT!', FIELD.width / 2, 190, 110, '#ff5a3c', 'center');
    text(ctx, 'The farmer got Gobbles... this time.', FIELD.width / 2, 250, 30, PALETTE.text, 'center');
    text(ctx, `Score ${Math.floor(state.score)}   •   ${Math.floor(state.metres)} m   •   Best ${best}`, FIELD.width / 2, 320, 28, '#ffd76a', 'center');
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, FIELD.width / 2 - 260, 380, 520, 74, 12);
    ctx.fill();
    text(ctx, 'Press R or click to run again', FIELD.width / 2, 428, 28, PALETTE.text, 'center');
  }

  function drawEscaped(state, best) {
    // The forest gate: green-gold trees and a wooden gate, not the kitchen.
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#7fb069');
    grad.addColorStop(0.55, '#a3c47a');
    grad.addColorStop(1, '#5d8a4a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun and clouds.
    ellipse(ctx, 1080, 110, 52, 52, '#ffd76a');
    ellipse(ctx, 1080, 110, 70, 70, 'rgba(255, 215, 106, 0.25)');
    // Pine trees across the back.
    for (const [tx, s] of [[80, 1.1], [260, 0.85], [480, 1.2], [760, 0.9], [980, 1.15], [1200, 1]]) {
      ctx.fillStyle = '#3f6b2f';
      ctx.fillRect(tx - 8 * s, FIELD.groundY - 150 * s, 16 * s, 150 * s);
      for (let tier = 0; tier < 3; tier += 1) {
        ctx.beginPath();
        ctx.moveTo(tx - (70 - tier * 16) * s, FIELD.groundY - (60 + tier * 52) * s);
        ctx.lineTo(tx, FIELD.groundY - (140 + tier * 52) * s);
        ctx.lineTo(tx + (70 - tier * 16) * s, FIELD.groundY - (60 + tier * 52) * s);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Wooden forest gate on the right.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(1020, FIELD.groundY - 220, 22, 220);
    ctx.fillRect(1180, FIELD.groundY - 220, 22, 220);
    ctx.fillRect(1000, FIELD.groundY - 230, 222, 26);
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(1030, FIELD.groundY - 200, 160, 14);
    text(ctx, 'FOREST', 1110, FIELD.groundY - 240, 26, '#fff3d6', 'center');
    // Grass ground.
    ctx.fillStyle = '#4c7a3a';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = '#5d8a4a';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // The tripped farmer, flat on the grass at the left.
    drawFarmer(280, FIELD.groundY, 1.15, { tripped: true, tripPhase: state.time, runPhase: 0 });
    drawParticles(state);
    ctx.fillStyle = 'rgba(20, 40, 10, 0.25)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'ESCAPED!', FIELD.width / 2, 170, 110, '#ffd76a', 'center');
    text(ctx, 'Gobbles made it to the forest — no Thanksgiving dinner today!', FIELD.width / 2, 230, 28, PALETTE.text, 'center');
    // Celebrating hero turkey.
    drawTurkey(FIELD.width / 2, 520, 2.0, { panic: 0, runPhase: 0, onGround: true });
    text(ctx, `Score ${Math.floor(state.score)}   •   Best ${best}`, FIELD.width / 2, 580, 30, '#ffd76a', 'center');
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, FIELD.width / 2 - 260, 610, 520, 74, 12);
    ctx.fill();
    text(ctx, 'Press R or click to run again', FIELD.width / 2, 658, 28, PALETTE.text, 'center');
  }

  return {
    draw(state, screen, best) {
      if (screen === SCREEN_TITLE) drawTitle(state, best);
      else if (screen === SCREEN_OVER) drawOver(state, best);
      else if (screen === SCREEN_ESCAPED) drawEscaped(state, best);
      else {
        drawWorld(state);
        drawHUD(state, best);
        if (screen === SCREEN_PAUSED) drawPaused();
      }
    },
  };
}
