import { createInput } from './input.js';
import { Game } from './game.js';
import { render, VIEW_W, VIEW_H } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(window);

let screen = 'title'; // 'title' | 'play' | 'end'
let game = null;
let last = performance.now();

function startGame() {
  game = new Game();
  screen = 'play';
}

function drawTitle(t) {
  ctx.fillStyle = '#0a0a1e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Scattered stars.
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) {
    const x = ((i * 1973 + 911) % 4096) / 4096 * VIEW_W;
    const y = ((i * 3331 + 547) % 4096) / 4096 * VIEW_H * 0.8;
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.5 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // A single red thread across the sky.
  ctx.strokeStyle = 'rgba(232, 90, 80, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-20, 300);
  for (let x = 0; x <= VIEW_W + 20; x += 20) {
    ctx.lineTo(x, 300 + Math.sin(x * 0.01 + t) * 26 + Math.sin(x * 0.027) * 14);
  }
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2ecdc';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('THREAD & THRONE', VIEW_W / 2, 200);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#c8bca8';
  ctx.fillText('A dying mortal. A falling god. One refusal, made together.', VIEW_W / 2, 244);

  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#ff9a8c';
  ctx.fillText('PLAYER 1 — LIRA, the mortal', VIEW_W / 2 - 280, 420);
  ctx.fillStyle = '#e8e0d0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('A / D  move', VIEW_W / 2 - 280, 452);
  ctx.fillText('W or Space  jump', VIEW_W / 2 - 280, 476);
  ctx.fillText('E  pull levers', VIEW_W / 2 - 280, 500);
  ctx.fillText('hold Q  pray (restores Ouran)', VIEW_W / 2 - 280, 524);

  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#ffd98c';
  ctx.fillText('PLAYER 2 — OURAN, the god', VIEW_W / 2 + 280, 420);
  ctx.fillStyle = '#e8e0d0';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Arrow keys  drift', VIEW_W / 2 + 280, 452);
  ctx.fillText('I  eclipse the sun', VIEW_W / 2 + 280, 476);
  ctx.fillText('O  raise sunken ruins', VIEW_W / 2 + 280, 500);
  ctx.fillText('P  slow time', VIEW_W / 2 + 280, 524);

  ctx.fillStyle = '#b8b0c8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('His power fades when he drifts from her — and burns bright when she believes.', VIEW_W / 2, 580);

  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = `rgba(255, 233, 176, ${0.6 + 0.4 * Math.sin(t * 3)})`;
  ctx.fillText('Press ENTER to begin the climb', VIEW_W / 2, 650);
}

function drawEnd(t) {
  // Keep the final scene visible underneath.
  render(ctx, game);
  const fade = Math.min(0.82, game.endTimer * 0.25);
  ctx.fillStyle = `rgba(6, 6, 16, ${fade})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (game.endTimer > 2.5) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2ecdc';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('THE FIRST GATE FALLS', VIEW_W / 2, 270);
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillStyle = '#c8bca8';
    ctx.fillText('Somewhere above, the Loom tightens its weave.', VIEW_W / 2, 320);
    ctx.fillText('Her thread is tangled with his ending — and now they both know it.', VIEW_W / 2, 348);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#9890a8';
    ctx.fillText('End of the prototype slice — the drowned city was only the first layer.', VIEW_W / 2, 410);
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillStyle = `rgba(255, 233, 176, ${0.6 + 0.4 * Math.sin(t * 3)})`;
    ctx.fillText('Press R to climb again', VIEW_W / 2, 480);
  }
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  if (screen === 'title') {
    if (input.wasPressed('Enter')) startGame();
    drawTitle(now / 1000);
  } else {
    game.update(dt, input);
    if (game.state === 'end') {
      drawEnd(now / 1000);
      if (input.wasPressed('KeyR')) startGame();
    } else {
      render(ctx, game);
    }
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
