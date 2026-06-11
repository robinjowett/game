// Core simulation for Thread & Throne. No DOM access here — the renderer and
// the smoke test both drive this through Game.update(dt, input).

import { createLevel, WORLD_W, KILL_Y } from './level.js';

export const TUNING = {
  gravity: 2100,
  liraSpeed: 270,
  liraJump: 660,
  ouranSpeed: 360,
  ouranDamp: 6.5,
  tetherMax: 720,          // the pact physically binds Ouran to Lira
  powerMax: 100,
  regenNear: 15,           // power/s when Ouran stays close
  regenMid: 5,
  drainFar: 8,             // power/s lost when he drifts
  nearDist: 280,
  midDist: 480,
  prayRate: 38,            // bonus power/s while Lira holds Q in faith
  prayDist: 340,
  eclipseCost: 10,
  eclipseUpkeep: 6,        // power/s while the eclipse holds
  raiseCost: 25,
  slowCost: 20,
  slowDuration: 4,
  slowScale: 0.3,
  invulnTime: 1.5,
};

function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

// Distance from point p to segment (x1,y1)-(x2,y2).
function pointSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  let t = lenSq > 0 ? ((px - x1) * dx + (py - y1) * dy) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export class Game {
  constructor() {
    this.level = createLevel();
    this.time = 0;
    this.state = 'play'; // 'play' | 'end'

    this.lira = {
      x: 80, y: 574, w: 28, h: 46,
      vx: 0, vy: 0,
      grounded: false, facing: 1,
      strands: 3, maxStrands: 3,
      invuln: 0,
      praying: false,
      onSigil: false,
    };

    this.ouran = {
      x: 170, y: 430, r: 16,
      vx: 0, vy: 0,
      power: TUNING.powerMax,
      dim: false,
      onSigil: false,
    };

    this.eclipse = false;
    this.nightT = 0;          // 0 day .. 1 full eclipse, eased for rendering
    this.slowT = 0;           // remaining slow-time seconds
    this.checkpoint = 0;      // index into level.checkpoints
    this.faithBeam = 0;       // render strength of the prayer beam

    this.messages = [];       // queued { who, text }
    this.msgTimer = 0;
    this.endTimer = 0;
    this.flash = 0;           // white flash when fate rewinds

    this.events = [];         // notable events this frame, used by smoke test
  }

  say(lines) {
    for (const l of lines) this.messages.push(l);
  }

  currentMessage() {
    return this.messages.length ? this.messages[0] : null;
  }

  // All rects Lira can stand on right now.
  solidRects() {
    const out = [...this.level.solids];
    for (const g of this.level.sunkenGroups) {
      if (g.raised && g.riseT > 0.95) out.push(...g.pillars);
    }
    if (this.eclipse) out.push(...this.level.starBridge.segments);
    for (const gate of this.level.gates) {
      if (!gate.open) out.push(gate);
    }
    return out;
  }

  fray(reason, { respawn = false } = {}) {
    const L = this.lira;
    if (L.invuln > 0) {
      // No strand loss during grace, but water and the void still spit her out.
      if (respawn) this.respawn();
      return;
    }
    L.strands -= 1;
    L.invuln = TUNING.invulnTime;
    this.events.push({ type: 'fray', reason });

    if (L.strands <= 0) {
      this.say([{ who: 'OURAN', text: 'No — not yet. I still have this much left in me.' }]);
      this.events.push({ type: 'snap' });
      L.strands = L.maxStrands;
      this.ouran.power = Math.max(this.ouran.power, 60);
      this.flash = 1;
      this.respawn();
    } else if (respawn) {
      this.respawn();
    }
  }

  respawn() {
    const cp = this.level.checkpoints[this.checkpoint];
    const L = this.lira;
    L.x = cp.x; L.y = cp.y;
    L.vx = 0; L.vy = 0;
    this.ouran.x = cp.x - 30;
    this.ouran.y = cp.y - 110;
    this.ouran.vx = 0; this.ouran.vy = 0;
  }

  update(dt, input) {
    this.time += dt;
    this.events.length = 0;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2);

    if (this.state === 'end') {
      this.updateMessages(dt);
      this.endTimer += dt;
      return;
    }

    this.updateLira(dt, input);
    this.updateOuran(dt, input);
    this.updateFaith(dt, input);
    this.updatePowers(dt, input);
    this.updateHazards(dt);
    this.updateInteractions(dt, input);
    this.updateTriggers();
    this.updateSigils(dt);
    this.updateMessages(dt);

    // Ease the sky toward day or eclipse.
    const target = this.eclipse ? 1 : 0;
    this.nightT += (target - this.nightT) * Math.min(1, dt * 2.2);
  }

  updateLira(dt, input) {
    const L = this.lira;
    const left = input.isDown('KeyA');
    const right = input.isDown('KeyD');

    L.vx = (right - left) * TUNING.liraSpeed;
    if (left !== right) L.facing = right ? 1 : -1;

    if ((input.wasPressed('KeyW') || input.wasPressed('Space')) && L.grounded) {
      L.vy = -TUNING.liraJump;
      L.grounded = false;
    }

    L.vy += TUNING.gravity * dt;
    L.vy = Math.min(L.vy, 1400);

    const solids = this.solidRects();

    // Horizontal sweep.
    L.x += L.vx * dt;
    for (const s of solids) {
      if (aabb(L, s)) {
        L.x = L.vx > 0 ? s.x - L.w : s.x + s.w;
      }
    }
    L.x = Math.max(0, Math.min(WORLD_W - L.w, L.x));

    // Vertical sweep.
    L.grounded = false;
    L.y += L.vy * dt;
    for (const s of solids) {
      if (aabb(L, s)) {
        if (L.vy > 0) {
          L.y = s.y - L.h;
          L.grounded = true;
        } else {
          L.y = s.y + s.h;
        }
        L.vy = 0;
      }
    }

    if (L.invuln > 0) L.invuln -= dt;

    // Deep water and the void below both pull her thread taut.
    const cx = L.x + L.w / 2, cy = L.y + L.h / 2;
    for (const w of this.level.water) {
      if (cx > w.x && cx < w.x + w.w && cy > w.y + 10) {
        this.fray('drowned', { respawn: true });
        return;
      }
    }
    if (L.y > KILL_Y) this.fray('fell', { respawn: true });
  }

  updateOuran(dt, input) {
    const O = this.ouran;
    const ax = (input.isDown('ArrowRight') - input.isDown('ArrowLeft')) * TUNING.ouranSpeed * 6;
    const ay = (input.isDown('ArrowDown') - input.isDown('ArrowUp')) * TUNING.ouranSpeed * 6;

    O.vx += ax * dt;
    O.vy += ay * dt;
    O.vx -= O.vx * TUNING.ouranDamp * dt;
    O.vy -= O.vy * TUNING.ouranDamp * dt;

    const sp = Math.hypot(O.vx, O.vy);
    if (sp > TUNING.ouranSpeed) {
      O.vx *= TUNING.ouranSpeed / sp;
      O.vy *= TUNING.ouranSpeed / sp;
    }

    O.x += O.vx * dt;
    O.y += O.vy * dt;
    O.x = Math.max(0, Math.min(WORLD_W, O.x));
    O.y = Math.max(-140, Math.min(KILL_Y - 60, O.y));

    // The pact is a leash: he cannot leave her behind.
    const L = this.lira;
    const lx = L.x + L.w / 2, ly = L.y + L.h / 2;
    const d = dist(O.x, O.y, lx, ly);
    if (d > TUNING.tetherMax) {
      const k = TUNING.tetherMax / d;
      O.x = lx + (O.x - lx) * k;
      O.y = ly + (O.y - ly) * k;
    }
  }

  updateFaith(dt, input) {
    const L = this.lira;
    const O = this.ouran;
    const lx = L.x + L.w / 2, ly = L.y + L.h / 2;
    const d = dist(O.x, O.y, lx, ly);

    // Proximity is power: stay close and he burns bright.
    if (d < TUNING.nearDist) O.power += TUNING.regenNear * dt;
    else if (d < TUNING.midDist) O.power += TUNING.regenMid * dt;
    else O.power -= TUNING.drainFar * dt;

    // Lira's prayer: stand still, hold Q, and pour faith into him.
    L.praying = input.isDown('KeyQ') && L.grounded && Math.abs(L.vx) < 1;
    if (L.praying && d < TUNING.prayDist) {
      O.power += TUNING.prayRate * dt;
      this.faithBeam = Math.min(1, this.faithBeam + dt * 4);
    } else {
      this.faithBeam = Math.max(0, this.faithBeam - dt * 3);
    }

    O.power = Math.max(0, Math.min(TUNING.powerMax, O.power));
    O.dim = O.power <= 0.5;
  }

  updatePowers(dt, input) {
    const O = this.ouran;
    const lvl = this.level;

    // Eclipse — toggle night on (costs power, then upkeep) or off (free).
    if (input.wasPressed('KeyI')) {
      if (this.eclipse) {
        this.eclipse = false;
      } else if (O.power >= TUNING.eclipseCost) {
        this.eclipse = true;
        O.power -= TUNING.eclipseCost;
        this.events.push({ type: 'eclipse-on' });
      }
    }
    if (this.eclipse) {
      O.power -= TUNING.eclipseUpkeep * dt;
      if (O.power <= 0) {
        O.power = 0;
        this.eclipse = false; // the night slips from his fingers
        this.events.push({ type: 'eclipse-fail' });
      }
    }

    // Raise the drowned ruins (permanent once paid for).
    if (input.wasPressed('KeyO')) {
      for (const g of lvl.sunkenGroups) {
        const z = g.zone;
        const inZone = O.x > z.x && O.x < z.x + z.w && O.y > z.y && O.y < z.y + z.h;
        if (inZone && !g.raised && O.power >= TUNING.raiseCost) {
          g.raised = true;
          O.power -= TUNING.raiseCost;
          this.events.push({ type: 'raise', id: g.id });
        }
      }
    }
    for (const g of lvl.sunkenGroups) {
      if (g.raised && g.riseT < 1) g.riseT = Math.min(1, g.riseT + dt * 0.9);
    }

    // Slow time.
    if (input.wasPressed('KeyP') && this.slowT <= 0 && O.power >= TUNING.slowCost) {
      this.slowT = TUNING.slowDuration;
      O.power -= TUNING.slowCost;
      this.events.push({ type: 'slow' });
    }
    if (this.slowT > 0) this.slowT -= dt;
  }

  hazardScale() {
    return this.slowT > 0 ? TUNING.slowScale : 1;
  }

  updateHazards(dt) {
    const hz = this.hazardScale();
    const L = this.lira;
    const lvl = this.level;

    // Sentinel's gaze sweeps unless the eclipse blinds it.
    const G = lvl.guardian;
    G.angle += G.dir * G.speed * hz * dt;
    if (G.angle > G.angMax) { G.angle = G.angMax; G.dir = -1; }
    if (G.angle < G.angMin) { G.angle = G.angMin; G.dir = 1; }

    if (!this.eclipse && this.nightT < 0.6) {
      const bx = G.x + Math.cos(G.angle) * G.beamLen;
      const by = G.eyeY + Math.sin(G.angle) * G.beamLen;
      const d = pointSegDist(L.x + L.w / 2, L.y + L.h / 2, G.x, G.eyeY, bx, by);
      if (d < 18 + L.w / 2) this.fray('the sentinel\'s gaze');
    }

    // Pendulum blades.
    for (const b of lvl.blades) {
      b.phase += b.speed * hz * dt;
      b.angle = Math.sin(b.phase) * b.amp;
      const bx = b.ax + Math.sin(b.angle) * b.len;
      const by = b.ay + Math.cos(b.angle) * b.len;
      if (dist(bx, by, L.x + L.w / 2, L.y + L.h / 2) < 26 + L.w / 2) {
        if (L.invuln <= 0) {
          L.vx = L.x + L.w / 2 < bx ? -300 : 300;
          L.vy = -250;
        }
        this.fray('temple blade');
      }
    }
  }

  updateInteractions(dt, input) {
    const L = this.lira;
    this.nearLever = null;

    for (const lever of this.level.levers) {
      if (lever.pulled) continue;
      if (Math.abs(L.x + L.w / 2 - lever.x) < 50 && Math.abs(L.y + L.h - lever.y) < 60) {
        this.nearLever = lever;
        if (input.wasPressed('KeyE')) {
          lever.pulled = true;
          const gate = this.level.gates.find((g) => g.id === lever.gateId);
          if (gate) gate.open = true;
          this.events.push({ type: 'lever', id: lever.gateId });
          this.say([{ who: 'OURAN', text: 'The gate yields. Go — before the light returns.' }]);
        }
      }
    }

    for (const gate of this.level.gates) {
      if (gate.open && gate.openT < 1) gate.openT = Math.min(1, gate.openT + dt * 1.2);
    }

    // Advance checkpoints as she pushes forward.
    const cps = this.level.checkpoints;
    for (let i = cps.length - 1; i > this.checkpoint; i--) {
      if (L.x >= cps[i].x && L.grounded) {
        this.checkpoint = i;
        break;
      }
    }
  }

  updateTriggers() {
    const lx = this.lira.x + this.lira.w / 2;
    for (const t of this.level.triggers) {
      if (!t.fired && lx > t.x) {
        t.fired = true;
        this.say(t.lines);
      }
    }
  }

  updateSigils(dt) {
    const S = this.level.sigils;
    if (S.done) return;
    const L = this.lira;
    const O = this.ouran;

    L.onSigil = L.grounded && Math.abs(L.x + L.w / 2 - S.lira.x) < S.lira.r
      && Math.abs(L.y + L.h - S.lira.y) < 12;
    O.onSigil = dist(O.x, O.y, S.ouran.x, S.ouran.y) < S.ouran.r;

    if (L.onSigil && O.onSigil) {
      S.progress += dt;
      if (S.progress >= S.need) {
        S.done = true;
        this.state = 'end';
        this.say(this.level.endLines);
        this.events.push({ type: 'finale' });
      }
    } else {
      S.progress = Math.max(0, S.progress - dt * 1.5);
    }
  }

  updateMessages(dt) {
    if (!this.messages.length) return;
    if (this.msgTimer <= 0) {
      this.msgTimer = 2.2 + this.messages[0].text.length * 0.045;
    }
    this.msgTimer -= dt;
    if (this.msgTimer <= 0) {
      this.messages.shift();
      this.msgTimer = 0;
    }
  }

  // Contextual button prompt for the HUD, if any.
  prompt() {
    if (this.nearLever) return '[E]  Pull the lever';
    const O = this.ouran;
    for (const g of this.level.sunkenGroups) {
      const z = g.zone;
      if (!g.raised && O.x > z.x && O.x < z.x + z.w && O.y > z.y && O.y < z.y + z.h) {
        return O.power >= TUNING.raiseCost
          ? '[O]  Raise the drowned stones'
          : 'Ouran is too dim to raise the stones — stay close, or pray (hold Q)';
      }
    }
    const S = this.level.sigils;
    if (!S.done && (this.lira.onSigil || O.onSigil) && !(this.lira.onSigil && O.onSigil)) {
      return 'Both must stand their sigils together';
    }
    return null;
  }
}
