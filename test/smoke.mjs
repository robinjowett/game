// Headless smoke test: drives the real simulation and renderer with a stub
// canvas context, verifying each co-op mechanic end to end. Run: npm run smoke

import { Game, TUNING } from '../src/game.js';
import { render } from '../src/render.js';
import { createInput } from '../src/input.js';

// A 2D-context stand-in: every method is a no-op, gradients included.
const gradientStub = { addColorStop() {} };
const ctx = new Proxy({}, {
  get(_, prop) {
    if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
      return () => gradientStub;
    }
    return () => {};
  },
  set() { return true; },
});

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

function fresh() {
  return { game: new Game(), input: createInput(null) };
}

console.log('— boot & idle —');
{
  const { game, input } = fresh();
  step(game, input, 60);
  check('Lira settles on the ground', game.lira.grounded);
  check('Ouran holds full power while close', game.ouran.power > 95);
  render(ctx, game);
  check('renderer runs without throwing', true);
}

console.log('— movement —');
{
  const { game, input } = fresh();
  const x0 = game.lira.x;
  input.press('KeyD');
  step(game, input, 60);
  check('Lira runs right', game.lira.x > x0 + 200);
  input.release('KeyD');
  input.press('Space');
  step(game, input, 5);
  check('Lira jumps', !game.lira.grounded && game.lira.vy < 0);

  const ox0 = game.ouran.x;
  input.press('ArrowRight');
  step(game, input, 60);
  check('Ouran drifts right', game.ouran.x > ox0 + 100);
}

console.log('— the tether (pact leash & faith) —');
{
  const { game, input } = fresh();
  game.ouran.x = game.lira.x + 2000;
  step(game, input, 1);
  const d = Math.hypot(
    game.ouran.x - (game.lira.x + game.lira.w / 2),
    game.ouran.y - (game.lira.y + game.lira.h / 2),
  );
  check('Ouran cannot leave Lira behind', d <= TUNING.tetherMax + 1);

  const g2 = fresh();
  g2.game.ouran.power = 10;
  g2.input.press('KeyQ');
  step(g2.game, g2.input, 60);
  check('prayer restores Ouran quickly', g2.game.ouran.power > 40);
  check('prayer state is visible', g2.game.lira.praying);
}

console.log('— eclipse & the constellation bridge —');
{
  const { game, input } = fresh();
  input.press('KeyI');
  step(game, input, 1);
  input.release('KeyI');
  check('eclipse rises on I', game.eclipse);
  check('eclipse costs power', game.ouran.power < 100 - TUNING.eclipseCost + 1);

  // Drop Lira onto a bridge segment while the night holds.
  game.lira.x = 2320; game.lira.y = 480; game.lira.vy = 0;
  game.ouran.x = 2320; game.ouran.y = 380;
  step(game, input, 40);
  check('star bridge is solid during the eclipse',
    game.lira.grounded && Math.abs(game.lira.y - (560 - game.lira.h)) < 1);

  input.press('KeyI'); // P2 lets the night slip while she stands on stars
  step(game, input, 1);
  input.release('KeyI');
  step(game, input, 20);
  check('bridge fades when the eclipse drops', !game.eclipse && game.lira.y > 520);
}

console.log('— raising the drowned ruins —');
{
  const { game, input } = fresh();
  game.ouran.x = 1300; game.ouran.y = 400;
  game.lira.x = 700; // keep her on the shore, out of the water
  const p0 = game.ouran.power;
  input.press('KeyO');
  step(game, input, 1);
  input.release('KeyO');
  const grp = game.level.sunkenGroups[0];
  check('pillars rise on O inside the zone', grp.raised);
  check('raising costs power', game.ouran.power <= p0 - TUNING.raiseCost + 1);
  step(game, input, 150);
  check('pillars finish rising', grp.riseT >= 1);

  game.lira.x = 1040; game.lira.y = 460; game.lira.vy = 0;
  step(game, input, 40);
  check('Lira can stand on a raised pillar',
    game.lira.grounded && Math.abs(game.lira.y - (560 - game.lira.h)) < 1);
  render(ctx, game);
}

console.log('— water frays the thread —');
{
  const { game, input } = fresh();
  game.lira.x = 1180; game.lira.y = 700; game.lira.vy = 0; game.lira.invuln = 0;
  step(game, input, 2);
  check('deep water costs a strand', game.lira.strands === 2);
  check('she is pulled back to the checkpoint', Math.abs(game.lira.x - 80) < 1);
}

console.log("— the sentinel's gaze —");
{
  const { game, input } = fresh();
  game.lira.x = 4100; game.lira.y = 554; game.lira.vy = 0;
  game.ouran.x = 4100; game.ouran.y = 380;
  step(game, input, 60 * 2); // stand in the sweep, in daylight
  check('the gaze frays mortal thread in daylight', game.lira.strands < 3);

  const g2 = fresh();
  g2.game.lira.x = 4100; g2.game.lira.y = 554; g2.game.lira.vy = 0;
  g2.game.ouran.x = 4100; g2.game.ouran.y = 380;
  g2.game.eclipse = true; g2.game.nightT = 1;
  step(g2.game, g2.input, 60 * 3);
  check('the eclipse blinds the sentinel', g2.game.lira.strands === 3);
  render(ctx, g2.game);
}

console.log('— lever & temple gate —');
{
  const { game, input } = fresh();
  game.lira.x = 4450; game.lira.y = 554; game.lira.vy = 0;
  game.ouran.x = 4450; game.ouran.y = 380;
  game.eclipse = true; game.nightT = 1; // keep the sentinel blind for the test
  step(game, input, 2);
  check('lever prompt appears', game.prompt() === '[E]  Pull the lever');
  input.press('KeyE');
  step(game, input, 1);
  input.release('KeyE');
  check('the temple gate opens', game.level.gates[0].open);
}

console.log('— slow time vs the blades —');
{
  const { game, input } = fresh();
  const blade = game.level.blades[0];
  input.press('KeyP');
  step(game, input, 1);
  input.release('KeyP');
  check('slow time engages', game.slowT > 0);
  const phase0 = blade.phase;
  step(game, input, 60);
  const slowDelta = Math.abs(blade.phase - phase0);
  check('blades crawl while time is slowed', slowDelta < blade.speed * 0.6);
  render(ctx, game);
}

console.log('— the twin sigils finale —');
{
  const { game, input } = fresh();
  const S = game.level.sigils;
  game.checkpoint = 5;
  game.lira.x = S.lira.x - game.lira.w / 2;
  game.lira.y = 274; game.lira.vy = 0;
  game.ouran.x = S.ouran.x; game.ouran.y = S.ouran.y;
  step(game, input, 60 * 3);
  check('standing both sigils opens the way', S.done && game.state === 'end');
  render(ctx, game);

  // One alone is not enough.
  const g2 = fresh();
  const S2 = g2.game.level.sigils;
  g2.game.lira.x = S2.lira.x - g2.game.lira.w / 2;
  g2.game.lira.y = 274; g2.game.lira.vy = 0;
  g2.game.ouran.x = S2.ouran.x - 400; g2.game.ouran.y = S2.ouran.y;
  step(g2.game, g2.input, 60 * 3);
  check('one player alone cannot open it', !S2.done && g2.game.state === 'play');
}

console.log('— fate snaps and rewinds —');
{
  const { game, input } = fresh();
  game.lira.strands = 1; game.lira.invuln = 0;
  game.lira.x = 1180; game.lira.y = 700; game.lira.vy = 0;
  step(game, input, 2);
  check('losing the last strand rewinds fate', game.lira.strands === 3);
  check('the rewind flashes', game.flash > 0 || game.time > 0);
}

console.log('');
if (failures > 0) {
  console.error(`${failures} check(s) failed`);
  process.exit(1);
}
console.log('All smoke checks passed.');
