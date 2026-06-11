import { createInput } from './input.js';
import { Game } from './sim/game.js';
import { Renderer3D } from './render3d.js';
import { Hud } from './hud.js';
import { Audio } from './audio.js';

const input = createInput(window);
const renderer = new Renderer3D(document.getElementById('scene'));
window.__debug = { scene: renderer.scene, camera: renderer.camera };
const hud = new Hud(document.body);
const audio = new Audio();

let screen = 'title'; // 'title' | 'play'
let game = null;
let last = performance.now();
let acc = 0;

// Fixed-step simulation so game speed is independent of render FPS.
const STEP = 1 / 120;

function startGame(chapter = 0) {
  audio.ensure();
  game = new Game(chapter);
  renderer.buildChapter(game);
  hud.showTitle(false);
  screen = 'play';
}

function frame(now) {
  const dt = (now - last) / 1000;
  last = now;

  if (screen === 'title') {
    if (input.wasPressed('Enter')) startGame(0);
    if (input.wasPressed('Digit1')) startGame(0);
    if (input.wasPressed('Digit2')) startGame(1);
    if (input.wasPressed('Digit3')) startGame(2);
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  acc = Math.min(acc + dt, 0.25);
  while (acc >= STEP) {
    if (game.state === 'ended' && input.wasPressed('KeyR')) startGame(0);
    game.update(STEP, input);
    for (const e of game.events) {
      audio.onEvent(e.type);
      if (e.type === 'chapter') renderer.buildChapter(game);
    }
    input.endFrame();
    acc -= STEP;
  }

  renderer.sync(game, dt);
  hud.sync(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
