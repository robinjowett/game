// Headless simulation for Thread & Throne. No DOM, no three.js — the renderer
// mirrors this state, and the smoke tests drive it directly in Node.

import { CHAPTERS } from './chapters.js';
import {
  aabbOverlap, box, clamp, dist2, dist3, inRectXZ, pointSegDistXZ,
} from './util.js';

export const TUNING = {
  gravity: 22,
  liraSpeed: 6,
  liraJump: 9,
  liraW: 0.6,
  liraH: 1.7,
  ouranSpeed: 8,
  ouranDamp: 5.5,
  hoverHeight: 3.1,
  tetherMax: 24,           // the pact physically binds Ouran to Lira
  powerMax: 100,
  regenNear: 15,           // power/s when Ouran stays close
  regenMid: 5,
  drainFar: 8,
  nearDist: 9,
  midDist: 16,
  prayRate: 38,            // bonus power/s while Lira prays
  prayDist: 12,
  eclipseCost: 10,
  eclipseUpkeep: 5.5,      // power/s while the eclipse holds
  raiseCost: 25,
  slowCost: 20,
  slowDuration: 4,
  slowScale: 0.3,
  calmCost: 15,
  calmDuration: 5,
  calmRadius: 7,
  scorchLimit: 3,          // seconds in the open desert sun before a fray
  douseTime: 1.2,          // seconds of eclipse-on-plate per brazier
  invulnTime: 1.5,
  beamRadius: 1.3,
  beamVertical: 3,
};

export class Game {
  constructor(startChapter = 0) {
    this.time = 0;
    this.hazardClock = 0;    // advances slower while time is slowed
    this.state = 'play';     // 'play' | 'finale' | 'ended'
    this.ending = null;      // 'severance' | 'acceptance' | 'knot'

    this.lira = {
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      w: TUNING.liraW, h: TUNING.liraH,
      grounded: false, heading: 0,
      strands: 3, maxStrands: 3, invuln: 0,
      praying: false, onSigil: false,
      scorch: 0,
    };
    this.ouran = {
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
      power: TUNING.powerMax, dim: false, onSigil: false,
    };

    this.eclipse = false;
    this.nightT = 0;
    this.slowT = 0;
    this.calmT = 0;
    this.faithBeam = 0;
    this.flash = 0;
    this.fade = 0;           // black overlay 0..1
    this.transition = null;  // { phase: 'out'|'in', next }
    this.cardTimer = 0;      // chapter title card

    this.gust = { phase: 'calm', t: 0, force: 0 }; // current wind state

    this.finale = null;      // { round, lira, ouran, awaiting }
    this.messages = [];
    this.msgTimer = 0;
    this.events = [];

    this.loadChapter(startChapter);
  }

  // ---- chapter management --------------------------------------------------

  loadChapter(i) {
    this.chapterIndex = i;
    this.chapter = CHAPTERS[i]();
    this.checkpoint = 0;
    this.eclipse = false;
    this.slowT = 0;
    this.calmT = 0;
    this.cardTimer = 4.5;
    this.gust = { phase: 'calm', t: 0, force: 0 };

    const s = this.chapter.spawn;
    Object.assign(this.lira, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, scorch: 0 });
    Object.assign(this.ouran, { x: s.x + 2, y: s.y + TUNING.hoverHeight, z: s.z, vx: 0, vy: 0, vz: 0 });
    this.ouran.power = Math.max(this.ouran.power, 70);
    this.events.push({ type: 'chapter', index: i });
  }

  say(lines) {
    for (const l of lines) this.messages.push(l);
  }

  currentMessage() {
    return this.messages.length ? this.messages[0] : null;
  }

  // Everything Lira can stand on or be blocked by, right now.
  solidBoxes() {
    const ch = this.chapter;
    const out = [...ch.solids];
    for (const g of ch.raiseGroups) {
      if (g.raised && g.riseT > 0.95) out.push(...g.blocks);
    }
    if (this.eclipse) out.push(...ch.starBridges);
    for (const gate of ch.gates) {
      if (!gate.open) out.push(gate.boxRect);
    }
    return out;
  }

  litBraziers() {
    return this.chapter.braziers.filter((b) => b.lit).length;
  }

  beamActive(rig) {
    if (rig.activeWhile === 'braziers' && this.litBraziers() <= rig.index) return false;
    if (rig.blindable && this.nightT >= 0.6) return false;
    return true;
  }

  // ---- damage & respawn ----------------------------------------------------

  fray(reason, { respawn = false } = {}) {
    const L = this.lira;
    if (L.invuln > 0) {
      if (respawn) this.respawn();
      return;
    }
    L.strands -= 1;
    L.invuln = TUNING.invulnTime;
    L.scorch = 0;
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
    const cp = this.chapter.checkpoints[this.checkpoint];
    Object.assign(this.lira, { x: cp.x, y: cp.y, z: cp.z, vx: 0, vy: 0, vz: 0, scorch: 0 });
    Object.assign(this.ouran, {
      x: cp.x - 1.5, y: cp.y + TUNING.hoverHeight, z: cp.z, vx: 0, vy: 0, vz: 0,
    });
  }

  // ---- main update ---------------------------------------------------------

  update(dt, input) {
    this.time += dt;
    this.hazardClock += dt * this.hazardScale();
    this.events.length = 0;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2);
    if (this.cardTimer > 0) this.cardTimer -= dt;

    this.updateMessages(dt);
    this.updateTransition(dt);

    if (this.state === 'ended' || this.transition) return;

    if (this.state === 'finale') {
      this.updateFinale(input);
      this.updateFaith(dt, input);
      this.easeNight(dt);
      return;
    }

    this.updateGusts(dt);
    this.updateLira(dt, input);
    this.updateOuran(dt, input);
    this.updateFaith(dt, input);
    this.updatePowers(dt, input);
    this.updateBeams(dt);
    this.updateGeysers();
    this.updateScorch(dt);
    this.updateInteractions(dt, input);
    this.updateTriggers();
    this.updateSigils(dt);
    this.updateExit();
    this.easeNight(dt);
  }

  easeNight(dt) {
    const target = this.eclipse ? 1 : 0;
    this.nightT += (target - this.nightT) * Math.min(1, dt * 2.2);
  }

  hazardScale() {
    return this.slowT > 0 ? TUNING.slowScale : 1;
  }

  updateTransition(dt) {
    if (!this.transition) return;
    const tr = this.transition;
    if (tr.phase === 'out') {
      this.fade = Math.min(1, this.fade + dt * 1.4);
      if (this.fade >= 1) {
        this.loadChapter(tr.next);
        tr.phase = 'in';
      }
    } else {
      this.fade = Math.max(0, this.fade - dt * 1.4);
      if (this.fade <= 0) this.transition = null;
    }
  }

  // ---- wind ------------------------------------------------------------

  updateGusts(dt) {
    const cfg = this.chapter.gusts;
    if (!cfg) { this.gust.force = 0; return; }
    const g = this.gust;
    g.t += dt * this.hazardScale();
    const lens = { calm: cfg.calm, warn: cfg.warn, gust: cfg.gust };
    if (g.t >= lens[g.phase]) {
      g.t = 0;
      g.phase = g.phase === 'calm' ? 'warn' : g.phase === 'warn' ? 'gust' : 'calm';
      if (g.phase === 'warn') this.events.push({ type: 'gust-warn' });
      if (g.phase === 'gust') this.events.push({ type: 'gust' });
    }
    g.force = g.phase === 'gust' ? cfg.force * this.hazardScale() : 0;
  }

  // Is Lira inside Ouran's pocket of still air?
  inCalm() {
    if (this.calmT <= 0) return false;
    const L = this.lira, O = this.ouran;
    return dist3(L.x, L.y + 0.9, L.z, O.x, O.y, O.z) < TUNING.calmRadius;
  }

  // ---- Lira ------------------------------------------------------------

  liraBox(L = this.lira) {
    const hw = L.w / 2;
    return box(L.x - hw, L.y, L.z - hw, L.x + hw, L.y + L.h, L.z + hw);
  }

  updateLira(dt, input) {
    const L = this.lira;
    // Camera looks down -Z, so W is away from the player (-Z), D is +X.
    const mx = (input.isDown('KeyD') - input.isDown('KeyA')) * TUNING.liraSpeed;
    let mz = (input.isDown('KeyS') - input.isDown('KeyW')) * TUNING.liraSpeed;

    if (this.gust.force > 0 && !this.inCalm()) {
      mz += this.gust.force * (this.chapter.gusts?.dirZ ?? 1);
    }
    L.vx = mx;
    L.vz = mz;
    if (Math.abs(mx) > 0.1 || Math.abs(mz) > 0.1) L.heading = Math.atan2(mx, mz);

    if (input.wasPressed('Space') && L.grounded) {
      L.vy = TUNING.liraJump;
      L.grounded = false;
      this.events.push({ type: 'jump' });
    }
    L.vy -= TUNING.gravity * dt;
    L.vy = Math.max(L.vy, -30);

    const solids = this.solidBoxes();

    // Axis-separated sweeps: X, then Z, then Y.
    L.x += L.vx * dt;
    for (const s of solids) {
      if (aabbOverlap(this.liraBox(), s)) {
        L.x = L.vx > 0 ? s.x0 - L.w / 2 : s.x1 + L.w / 2;
      }
    }
    L.z += L.vz * dt;
    for (const s of solids) {
      if (aabbOverlap(this.liraBox(), s)) {
        L.z = L.vz > 0 ? s.z0 - L.w / 2 : s.z1 + L.w / 2;
      }
    }
    L.grounded = false;
    L.y += L.vy * dt;
    for (const s of solids) {
      if (aabbOverlap(this.liraBox(), s)) {
        if (L.vy <= 0) {
          L.y = s.y1;
          L.grounded = true;
        } else {
          L.y = s.y0 - L.h;
        }
        L.vy = 0;
      }
    }

    if (L.invuln > 0) L.invuln -= dt;

    // Water and quicksand swallow her; the void below ends the argument.
    for (const f of this.chapter.fluids) {
      if (inRectXZ(f, L.x, L.z) && L.y < f.y - 0.5) {
        this.fray(f.kind === 'sand' ? 'the sand swallows her' : 'the sea drags her under', { respawn: true });
        return;
      }
    }
    if (L.y < this.chapter.killY) this.fray('the fall', { respawn: true });
  }

  // ---- Ouran -----------------------------------------------------------

  updateOuran(dt, input) {
    const O = this.ouran;
    const ax = (input.isDown('ArrowRight') - input.isDown('ArrowLeft')) * TUNING.ouranSpeed * 6;
    const az = (input.isDown('ArrowDown') - input.isDown('ArrowUp')) * TUNING.ouranSpeed * 6;

    O.vx += ax * dt;
    O.vz += az * dt;
    O.vx -= O.vx * TUNING.ouranDamp * dt;
    O.vz -= O.vz * TUNING.ouranDamp * dt;
    const sp = Math.hypot(O.vx, O.vz);
    if (sp > TUNING.ouranSpeed) {
      O.vx *= TUNING.ouranSpeed / sp;
      O.vz *= TUNING.ouranSpeed / sp;
    }
    O.x += O.vx * dt;
    O.z += O.vz * dt;

    // He hovers a few meters above whatever stands beneath him.
    let top = null;
    for (const s of this.solidBoxes()) {
      if (O.x > s.x0 && O.x < s.x1 && O.z > s.z0 && O.z < s.z1) {
        if (top === null || s.y1 > top) top = s.y1;
      }
    }
    if (top !== null) {
      const targetY = top + TUNING.hoverHeight;
      O.y += (targetY - O.y) * Math.min(1, dt * 3);
    }

    // The pact is a leash: he cannot leave her behind.
    const L = this.lira;
    const d = dist3(O.x, O.y, O.z, L.x, L.y + 0.9, L.z);
    if (d > TUNING.tetherMax) {
      const k = TUNING.tetherMax / d;
      O.x = L.x + (O.x - L.x) * k;
      O.y = L.y + 0.9 + (O.y - (L.y + 0.9)) * k;
      O.z = L.z + (O.z - L.z) * k;
    }
  }

  // ---- faith ------------------------------------------------------------

  updateFaith(dt, input) {
    const L = this.lira, O = this.ouran;
    const d = dist3(O.x, O.y, O.z, L.x, L.y + 0.9, L.z);

    if (d < TUNING.nearDist) O.power += TUNING.regenNear * dt;
    else if (d < TUNING.midDist) O.power += TUNING.regenMid * dt;
    else O.power -= TUNING.drainFar * dt;

    L.praying = input.isDown('KeyQ') && L.grounded
      && Math.hypot(L.vx, L.vz) < 0.5;
    if (L.praying && d < TUNING.prayDist) {
      O.power += TUNING.prayRate * dt;
      this.faithBeam = Math.min(1, this.faithBeam + dt * 4);
    } else {
      this.faithBeam = Math.max(0, this.faithBeam - dt * 3);
    }

    O.power = clamp(O.power, 0, TUNING.powerMax);
    O.dim = O.power <= 0.5;
  }

  // ---- powers ------------------------------------------------------------

  updatePowers(dt, input) {
    const O = this.ouran;

    if (input.wasPressed('KeyI')) {
      if (this.eclipse) {
        this.eclipse = false;
        this.events.push({ type: 'eclipse-off' });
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

    if (input.wasPressed('KeyO')) {
      for (const g of this.chapter.raiseGroups) {
        if (!g.raised && inRectXZ(g.zone, O.x, O.z) && O.power >= TUNING.raiseCost) {
          g.raised = true;
          O.power -= TUNING.raiseCost;
          this.events.push({ type: 'raise', id: g.id });
        }
      }
    }
    for (const g of this.chapter.raiseGroups) {
      if (g.raised && g.riseT < 1) g.riseT = Math.min(1, g.riseT + dt * 0.7);
    }

    if (input.wasPressed('KeyP') && this.slowT <= 0 && O.power >= TUNING.slowCost) {
      this.slowT = TUNING.slowDuration;
      O.power -= TUNING.slowCost;
      this.events.push({ type: 'slow' });
    }
    if (this.slowT > 0) this.slowT -= dt;

    if (input.wasPressed('KeyL') && this.calmT <= 0 && O.power >= TUNING.calmCost) {
      this.calmT = TUNING.calmDuration;
      O.power -= TUNING.calmCost;
      this.events.push({ type: 'calm' });
    }
    if (this.calmT > 0) this.calmT -= dt;
  }

  // ---- hazards -----------------------------------------------------------

  updateBeams(dt) {
    const hz = this.hazardScale();
    const L = this.lira;
    for (const rig of this.chapter.beamRigs) {
      if (rig.mode === 'spin') {
        rig.angle += rig.speed * hz * dt;
      } else {
        rig.angle += rig.dir * rig.speed * hz * dt;
        if (rig.angle > rig.angMax) { rig.angle = rig.angMax; rig.dir = -1; }
        if (rig.angle < rig.angMin) { rig.angle = rig.angMin; rig.dir = 1; }
      }
      if (!this.beamActive(rig)) continue;
      if (Math.abs(L.y + L.h / 2 - rig.y) > TUNING.beamVertical) continue;
      const ex = rig.x + Math.cos(rig.angle) * rig.len;
      const ez = rig.z + Math.sin(rig.angle) * rig.len;
      const d = pointSegDistXZ(L.x, L.z, rig.x, rig.z, ex, ez);
      if (d < TUNING.beamRadius + L.w / 2) this.fray('the burning gaze');
    }
  }

  geyserActive(g) {
    return ((this.hazardClock / g.period + g.phase) % 1) < g.duty;
  }

  updateGeysers() {
    const L = this.lira;
    for (const g of this.chapter.geysers) {
      if (!this.geyserActive(g)) continue;
      if (dist2(L.x, L.z, g.x, g.z) < g.r && L.y < g.y + 2.5) {
        L.vy = 13;
        L.grounded = false;
        this.fray('a vent of scalding sand');
      }
    }
  }

  // Is there a roof over her head (or Ouran's night over the sun)?
  shaded() {
    if (this.nightT >= 0.6) return true;
    const L = this.lira;
    for (const s of this.chapter.solids) {
      if (L.x > s.x0 && L.x < s.x1 && L.z > s.z0 && L.z < s.z1
        && s.y0 > L.y + 1.2 && s.y0 < L.y + 9) return true;
    }
    return false;
  }

  updateScorch(dt) {
    const L = this.lira;
    let exposed = false;
    for (const r of this.chapter.scorch) {
      if (inRectXZ(r, L.x, L.z)) { exposed = true; break; }
    }
    if (exposed && !this.shaded()) {
      L.scorch += dt;
      if (L.scorch >= TUNING.scorchLimit) {
        L.scorch = 0;
        this.fray('the open sun');
      }
    } else {
      L.scorch = Math.max(0, L.scorch - dt * 2);
    }
  }

  // ---- interactions --------------------------------------------------------

  updateInteractions(dt, input) {
    const L = this.lira;
    const ch = this.chapter;
    this.nearLever = null;

    for (const lever of ch.levers) {
      if (lever.pulled) continue;
      const ly = this.groundAt(lever.x, lever.z);
      if (dist2(L.x, L.z, lever.x, lever.z) < 2.2 && Math.abs(L.y - ly) < 2.5) {
        this.nearLever = lever;
        if (input.wasPressed('KeyE')) {
          lever.pulled = true;
          this.events.push({ type: 'lever', id: lever.id });
        }
      }
    }

    // Braziers go out under the eclipse — but only while Lira holds the plate.
    for (const brazier of ch.braziers) {
      if (!brazier.lit) continue;
      const plate = ch.plates.find((p) => p.id === brazier.id);
      const onPlate = plate && L.grounded && dist2(L.x, L.z, plate.x, plate.z) < plate.r;
      if (onPlate && this.nightT >= 0.6) {
        brazier.douseT += dt;
        if (brazier.douseT >= TUNING.douseTime) {
          brazier.lit = false;
          this.events.push({ type: 'douse', id: brazier.id });
          if (this.litBraziers() === 0) {
            this.say([{ who: 'OURAN', text: 'Her light is out. The way is ours.' }]);
          }
        }
      } else {
        brazier.douseT = Math.max(0, brazier.douseT - dt * 2);
      }
    }

    for (const gate of ch.gates) {
      if (!gate.open) {
        const byLevers = gate.needsLevers
          && gate.needsLevers.every((id) => ch.levers.find((l) => l.id === id)?.pulled);
        const byBraziers = gate.needsBraziers && this.litBraziers() === 0;
        if (byLevers || byBraziers) {
          gate.open = true;
          this.events.push({ type: 'gate', id: gate.id });
        }
      }
      if (gate.open && gate.openT < 1) gate.openT = Math.min(1, gate.openT + dt * 0.8);
    }

    const cps = ch.checkpoints;
    for (let i = cps.length - 1; i > this.checkpoint; i--) {
      if (L.x >= cps[i].x && L.grounded) {
        this.checkpoint = i;
        break;
      }
    }
  }

  groundAt(x, z) {
    let top = 0;
    for (const s of this.chapter.solids) {
      if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.y1 > top
        && s.y1 < this.lira.y + 3) top = s.y1;
    }
    return top;
  }

  updateTriggers() {
    for (const t of this.chapter.triggers) {
      if (!t.fired && this.lira.x > t.x) {
        t.fired = true;
        this.say(t.lines);
      }
    }
  }

  updateSigils(dt) {
    const S = this.chapter.sigils;
    if (!S || S.done) return;
    const L = this.lira, O = this.ouran;

    L.onSigil = L.grounded && dist2(L.x, L.z, S.lira.x, S.lira.z) < S.lira.r;
    O.onSigil = dist3(O.x, O.y, O.z, S.ouran.x, S.ouran.y, S.ouran.z) < S.ouran.r;

    if (L.onSigil && O.onSigil) {
      S.progress += dt;
      if (S.progress >= S.need) {
        S.done = true;
        this.beginFinale();
      }
    } else {
      S.progress = Math.max(0, S.progress - dt * 1.5);
    }
  }

  updateExit() {
    const e = this.chapter.exit;
    if (!e || this.transition) return;
    if (dist2(this.lira.x, this.lira.z, e.x, e.z) < e.r) {
      this.transition = { phase: 'out', next: this.chapterIndex + 1 };
      this.events.push({ type: 'chapter-complete', index: this.chapterIndex });
    }
  }

  // ---- the finale at the Loom -----------------------------------------------

  beginFinale() {
    this.state = 'finale';
    this.finale = { round: 1, lira: null, ouran: null };
    this.events.push({ type: 'finale' });
    this.say([
      { who: 'THE LOOM', text: 'Two threads stand before the weave. One is measured. One is ending. Choose.' },
      { who: 'OURAN', text: 'Whatever you choose, little flame — choose it for yourself. Not for me.' },
    ]);
  }

  updateFinale(input) {
    const F = this.finale;
    // Let the pleading finish before the next round of choices.
    if (this.messages.length > 0) return;

    if (F.lira === null) {
      if (input.wasPressed('KeyE')) { F.lira = 'cut'; this.events.push({ type: 'choice', who: 'lira', pick: 'cut' }); }
      if (input.wasPressed('KeyQ')) { F.lira = 'weave'; this.events.push({ type: 'choice', who: 'lira', pick: 'weave' }); }
    }
    if (F.ouran === null) {
      if (input.wasPressed('KeyI')) { F.ouran = 'cut'; this.events.push({ type: 'choice', who: 'ouran', pick: 'cut' }); }
      if (input.wasPressed('KeyP')) { F.ouran = 'weave'; this.events.push({ type: 'choice', who: 'ouran', pick: 'weave' }); }
    }
    if (F.lira === null || F.ouran === null) return;

    if (F.lira === F.ouran) {
      this.endGame(F.lira === 'cut' ? 'severance' : 'acceptance');
    } else if (F.round === 1) {
      F.round = 2;
      const liraCut = F.lira === 'cut';
      this.say(liraCut ? [
        { who: 'LIRA', text: 'I did not climb a world to die polite. Cut it. I am not losing you to a courtesy.' },
        { who: 'OURAN', text: 'And I did not carry you here to trade your dawn for mine. Think, Lira. Choose again.' },
      ] : [
        { who: 'OURAN', text: 'Cut it. I am one forgotten god — you are the first person to believe in me in a century.' },
        { who: 'LIRA', text: 'That is exactly why I will not buy my morning with your ending. Choose again.' },
      ]);
      F.lira = null;
      F.ouran = null;
    } else {
      // They cannot agree. So they refuse the question itself.
      this.endGame('knot');
    }
  }

  endGame(ending) {
    this.state = 'ended';
    this.ending = ending;
    this.events.push({ type: 'ending', ending });
  }

  // ---- messages & prompts ----------------------------------------------------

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

  prompt() {
    if (this.state !== 'play') return null;
    if (this.nearLever) return '[E]  Pull the lever';
    const O = this.ouran;
    for (const g of this.chapter.raiseGroups) {
      if (!g.raised && inRectXZ(g.zone, O.x, O.z)) {
        return O.power >= TUNING.raiseCost
          ? '[O]  Raise what the world swallowed'
          : 'Ouran is too dim to raise the stones — stay close, or pray (hold Q)';
      }
    }
    for (const brazier of this.chapter.braziers) {
      if (!brazier.lit) continue;
      const plate = this.chapter.plates.find((p) => p.id === brazier.id);
      if (plate && dist2(this.lira.x, this.lira.z, plate.x, plate.z) < plate.r + 1.5) {
        return this.nightT >= 0.6
          ? 'Hold the plate — the brazier is drowning in night'
          : 'Stand the plate and bring the eclipse [I] to douse the brazier';
      }
    }
    if (this.lira.scorch > 1) return 'SHE BURNS — find shade, or bring the night';
    const S = this.chapter.sigils;
    if (S && !S.done && (this.lira.onSigil || O.onSigil) && !(this.lira.onSigil && O.onSigil)) {
      return 'Both must stand their sigils together';
    }
    return null;
  }
}
