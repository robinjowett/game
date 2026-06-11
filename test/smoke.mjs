// Headless smoke test: drives the real 3D simulation in Node, no browser.
// Covers every mechanic across all three chapters plus the finale endings.
// Run: npm run smoke

import { Game, TUNING } from '../src/sim/game.js';
import { createInput } from '../src/input.js';

let failures = 0;
function check(name, cond) {
  if (cond) {
    console.log(`  ok    ${name}`);
  } else {
    failures++;
    console.error(`  FAIL  ${name}`);
  }
}

function step(game, input, frames, dt = 1 / 60) {
  for (let i = 0; i < frames; i++) {
    game.update(dt, input);
    input.endFrame();
  }
}

function fresh(chapter = 0) {
  return { game: new Game(chapter), input: createInput(null) };
}

function tap(game, input, code) {
  input.press(code);
  step(game, input, 1);
  input.release(code);
}

// Park both players somewhere safe and grounded.
function placeLira(game, x, y, z) {
  Object.assign(game.lira, { x, y, z, vx: 0, vy: 0, vz: 0, invuln: 0 });
}
function placeOuran(game, x, y, z) {
  Object.assign(game.ouran, { x, y, z, vx: 0, vy: 0, vz: 0 });
}

console.log('— chapter I: boot, movement, tether —');
{
  const { game, input } = fresh();
  step(game, input, 60);
  check('Lira settles on the quay', game.lira.grounded);
  check('Ouran hovers above the stone', Math.abs(game.ouran.y - TUNING.hoverHeight) < 1);
  check('belief holds while close', game.ouran.power > 90);

  const x0 = game.lira.x;
  input.press('KeyD');
  step(game, input, 60);
  input.release('KeyD');
  check('Lira runs +X', game.lira.x > x0 + 4);
  const z0 = game.lira.z;
  input.press('KeyW');
  step(game, input, 30);
  input.release('KeyW');
  check('Lira runs -Z', game.lira.z < z0 - 1);
  input.press('Space');
  step(game, input, 4);
  input.release('Space');
  check('Lira jumps', !game.lira.grounded && game.lira.vy > 0);

  placeOuran(game, game.lira.x + 100, 5, 0);
  step(game, input, 1);
  const d = Math.hypot(
    game.ouran.x - game.lira.x,
    game.ouran.y - (game.lira.y + 0.9),
    game.ouran.z - game.lira.z,
  );
  check('the pact leashes Ouran', d <= TUNING.tetherMax + 0.5);

  step(game, input, 60); // let her land from the jump test
  game.ouran.power = 10;
  placeOuran(game, game.lira.x + 2, 4, 0);
  input.press('KeyQ');
  step(game, input, 60);
  input.release('KeyQ');
  check('prayer restores belief', game.ouran.power > 40);
}

console.log('— chapter I: raising the drowned pillars —');
{
  const { game, input } = fresh();
  placeLira(game, 20, 0.1, 0);
  placeOuran(game, 40, 3, 0); // over the water, inside the raise zone
  const p0 = game.ouran.power;
  tap(game, input, 'KeyO');
  const grp = game.chapter.raiseGroups[0];
  check('pillars rise on O in the zone', grp.raised);
  check('raising costs belief', game.ouran.power <= p0 - TUNING.raiseCost + 1);
  step(game, input, 150);
  check('pillars finish rising', grp.riseT >= 1);
  placeLira(game, 30, 2, 0);
  step(game, input, 40);
  check('Lira stands on a raised pillar',
    game.lira.grounded && Math.abs(game.lira.y - 0.3) < 0.05);
}

console.log('— chapter I: water, eclipse, star bridge —');
{
  const { game, input } = fresh();
  placeLira(game, 40, -1.5, 0); // in the drowned crossing
  step(game, input, 2);
  check('deep water frays and respawns', game.lira.strands === 2 && game.lira.x < 10);

  placeLira(game, 70, 0.1, 0);
  placeOuran(game, 72, 4, 0);
  step(game, input, 10);
  tap(game, input, 'KeyI');
  check('eclipse rises on I', game.eclipse);
  placeLira(game, 85, 1.5, 0); // above the first bridge segment
  step(game, input, 40);
  check('the constellation bridge is solid at night',
    game.lira.grounded && Math.abs(game.lira.y - 0.4) < 0.05);
  tap(game, input, 'KeyI');
  step(game, input, 20);
  check('the bridge fades with the night', !game.eclipse && !game.lira.grounded);
}

console.log("— chapter I: the Sentinel's gaze, levers, gate —");
{
  const { game, input } = fresh();
  placeLira(game, 206, 0.1, 0);
  placeOuran(game, 206, 4, 0);
  step(game, input, 60 * 4);
  check('the gaze frays in daylight', game.lira.strands < 3);

  const g2 = fresh();
  placeLira(g2.game, 206, 0.1, 0);
  placeOuran(g2.game, 206, 4, 0);
  g2.game.eclipse = true;
  g2.game.nightT = 1;
  step(g2.game, g2.input, 60 * 3);
  check('the eclipse blinds the Sentinel', g2.game.lira.strands === 3);

  placeLira(g2.game, 218, 0.1, 8);
  step(g2.game, g2.input, 2);
  check('lever prompt appears', g2.game.prompt() === '[E]  Pull the lever');
  tap(g2.game, g2.input, 'KeyE');
  check('first lever pulls', g2.game.chapter.levers[0].pulled);
  check('gate waits for both levers', !g2.game.chapter.gates[0].open);
  placeLira(g2.game, 218, 0.1, -8);
  step(g2.game, g2.input, 2);
  tap(g2.game, g2.input, 'KeyE');
  check('both levers open the tide-gate', g2.game.chapter.gates[0].open);

  placeLira(g2.game, 242, 0.1, 0);
  step(g2.game, g2.input, 5);
  check('the exit begins the crossing to chapter II', g2.game.transition !== null);
  step(g2.game, g2.input, 240);
  check('chapter II loads', g2.game.chapterIndex === 1 && g2.game.transition === null);
}

console.log('— chapter II: the open sun —');
{
  const { game, input } = fresh(1);
  placeLira(game, 30, 1.3, 0); // open dunes, inside the scorch zone
  placeOuran(game, 30, 5, 0);
  step(game, input, 60 * 4);
  check('the open sun frays her thread', game.lira.strands < 3);

  const g2 = fresh(1);
  placeLira(g2.game, 40, 4.6, 3); // on top of... no — under the canopy
  placeLira(g2.game, 40, 1.3, 3);
  step(g2.game, g2.input, 60 * 4);
  check('canopy shade protects her', g2.game.lira.strands === 3);

  const g3 = fresh(1);
  placeLira(g3.game, 30, 1.3, 0);
  placeOuran(g3.game, 30, 5, 0);
  g3.game.eclipse = true;
  g3.game.nightT = 1;
  step(g3.game, g3.input, 60 * 4);
  check('the eclipse shelters the crossing', g3.game.lira.strands === 3);
}

console.log('— chapter II: geysers and slow time —');
{
  const { game, input } = fresh(1);
  const geyser = game.chapter.geysers[0];
  // Advance until the first vent is active, with Lira standing on it.
  placeLira(game, geyser.x, 0.6, geyser.z);
  placeOuran(game, geyser.x, 4, geyser.z);
  step(game, input, 60 * 4);
  check('a live vent launches and frays', game.lira.strands < 3 && game.lira.y > 0.6);

  const g2 = fresh(1);
  tap(g2.game, g2.input, 'KeyP');
  check('slow time engages', g2.game.slowT > 0);
  const rig = g2.game.chapter.beamRigs[0];
  const a0 = rig.angle;
  step(g2.game, g2.input, 60);
  check('hazards crawl while slowed', Math.abs(rig.angle - a0) < rig.speed * 0.6);
}

console.log('— chapter II: the buried temple and Veyra —');
{
  const { game, input } = fresh(1);
  placeLira(game, 130, 0.6, 0);
  placeOuran(game, 150, 5, 0);
  tap(game, input, 'KeyO');
  check('the temple stair rises from the sand', game.chapter.raiseGroups[0].raised);

  // Veyra: douse all three braziers under the eclipse.
  placeLira(game, 240, 1.1, 6);
  placeOuran(game, 240, 5, 6);
  game.eclipse = true; game.nightT = 1;
  game.ouran.power = 100;
  step(game, input, 120);
  check('a brazier drowns in night on its plate', !game.chapter.braziers[0].lit);
  check('a lance dies with it',
    !game.beamActive(game.chapter.beamRigs.find((r) => r.activeWhile === 'braziers' && r.index === 2)));

  placeLira(game, 250, 1.1, -6);
  step(game, input, 120);
  placeLira(game, 260, 1.1, 5);
  game.ouran.power = 100; // the long eclipse drains him; the test refuels
  step(game, input, 120);
  check('all braziers doused', game.litBraziers() === 0);
  check("Veyra's gate opens", game.chapter.gates[0].open);
}

console.log('— chapter III: wind and still air —');
{
  const { game, input } = fresh(2);
  placeLira(game, 34, 1.5, -3);
  placeOuran(game, 34, 5, -3);
  // Find a gust and measure the push.
  let pushed = false;
  for (let i = 0; i < 60 * 12; i++) {
    const z0 = game.lira.z;
    game.update(1 / 60, input);
    input.endFrame();
    if (game.gust.phase === 'gust' && game.lira.z - z0 > 0.05) { pushed = true; break; }
  }
  check('the gust shoves Lira toward the void', pushed);

  const g2 = fresh(2);
  placeLira(g2.game, 34, 1.5, -3);
  placeOuran(g2.game, 34, 4, -3);
  tap(g2.game, g2.input, 'KeyL');
  check('still air engages', g2.game.calmT > 0);
  g2.game.gust.phase = 'gust';
  g2.game.gust.force = 7.5;
  const z1 = g2.game.lira.z;
  step(g2.game, g2.input, 30);
  check("Ouran's quiet holds the wind off her", Math.abs(g2.game.lira.z - z1) < 0.3);
}

console.log('— chapter III: the Loom finale, all three endings —');
// The choice UI waits for the dialogue to finish; so must the test.
function drainMessages(game, input) {
  for (let i = 0; i < 60 * 120 && game.messages.length > 0; i++) {
    game.update(1 / 60, input);
    input.endFrame();
  }
}
function reachLoom() {
  const { game, input } = fresh(2);
  for (const lever of game.chapter.levers) lever.pulled = true;
  placeOuran(game, 250, 24, 0);
  placeLira(game, 252, 20.1, 0);
  step(game, input, 30); // gate opens, she grounds on the plateau
  placeOuran(game, 255, 23.2, 0);
  step(game, input, 60 * 3);
  return { game, input };
}
{
  const { game, input } = reachLoom();
  check('twin sigils begin the finale', game.state === 'finale');

  // Drain the dialogue, then both choose CUT.
  drainMessages(game, input);
  tap(game, input, 'KeyE');
  tap(game, input, 'KeyI');
  check('both cut → severance', game.state === 'ended' && game.ending === 'severance');
}
{
  const { game, input } = reachLoom();
  drainMessages(game, input);
  tap(game, input, 'KeyQ');
  tap(game, input, 'KeyP');
  check('both weave → acceptance', game.ending === 'acceptance');
}
{
  const { game, input } = reachLoom();
  drainMessages(game, input);
  tap(game, input, 'KeyE'); // she cuts
  tap(game, input, 'KeyP'); // he refuses
  check('disagreement forces a second round', game.state === 'finale' && game.finale.round === 2);
  drainMessages(game, input); // let them plead
  tap(game, input, 'KeyE');
  tap(game, input, 'KeyP'); // they still cannot agree
  check('a second disagreement ties the knot', game.ending === 'knot');
}

console.log('— fate snaps and rewinds —');
{
  const { game, input } = fresh();
  game.lira.strands = 1;
  placeLira(game, 40, -1.5, 0);
  step(game, input, 2);
  check('losing the last strand rewinds fate', game.lira.strands === 3 && game.flash > 0);
}

console.log('');
if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('All smoke checks passed.');
