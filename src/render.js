// All drawing for Thread & Throne. Pure functions of (ctx, game) so the
// simulation stays headless-testable.

import { WORLD_W } from './level.js';
import { TUNING } from './game.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

function lerp(a, b, t) { return a + (b - a) * t; }

function lerpColor(c1, c2, t) {
  return `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
}

// Deterministic star field.
function starAt(i) {
  const x = ((i * 1973 + 911) % 4096) / 4096;
  const y = ((i * 3331 + 547) % 4096) / 4096;
  const s = ((i * 257 + 91) % 100) / 100;
  return { x, y, s };
}

export function computeCamera(game) {
  const L = game.lira;
  const O = game.ouran;
  const mx = (L.x + L.w / 2 + O.x) / 2;
  const my = (L.y + L.h / 2 + O.y) / 2;
  return {
    x: Math.max(0, Math.min(WORLD_W - VIEW_W, mx - VIEW_W / 2)),
    y: Math.max(-240, Math.min(170, my - VIEW_H / 2 - 30)),
  };
}

export function render(ctx, game) {
  const cam = computeCamera(game);
  drawSky(ctx, game, cam);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  drawWater(ctx, game, true);
  drawStarBridge(ctx, game);
  drawSolids(ctx, game);
  drawPillars(ctx, game);
  drawGuardian(ctx, game);
  drawGates(ctx, game);
  drawLevers(ctx, game);
  drawBlades(ctx, game);
  drawSigils(ctx, game);
  drawFinaleGate(ctx, game);
  drawTether(ctx, game);
  drawLira(ctx, game);
  drawOuran(ctx, game);
  drawWater(ctx, game, false);

  ctx.restore();

  drawHud(ctx, game);
}

function drawSky(ctx, game, cam) {
  const t = game.nightT;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, lerpColor([116, 178, 224], [10, 10, 38], t));
  grad.addColorStop(0.7, lerpColor([214, 196, 168], [26, 20, 58], t));
  grad.addColorStop(1, lerpColor([232, 214, 178], [34, 26, 66], t));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars come out as Ouran pulls the night across.
  if (t > 0.02) {
    ctx.save();
    ctx.globalAlpha = t;
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 140; i++) {
      const s = starAt(i);
      const sx = ((s.x * VIEW_W * 2 - cam.x * 0.05) % VIEW_W + VIEW_W) % VIEW_W;
      const sy = s.y * VIEW_H * 0.7;
      const tw = 0.5 + 0.5 * Math.sin(game.time * 2 + i);
      ctx.globalAlpha = t * (0.3 + 0.7 * s.s) * (0.6 + 0.4 * tw);
      ctx.fillRect(sx, sy, 1.6 + s.s, 1.6 + s.s);
    }
    ctx.restore();
  }

  // Sun, and the moon Ouran drags over it.
  const sunX = VIEW_W * 0.72 - cam.x * 0.02;
  const sunY = 110 + cam.y * -0.05;
  ctx.save();
  ctx.globalAlpha = 1 - t * 0.25;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 90);
  sunGlow.addColorStop(0, `rgba(255, 244, 200, ${0.95 - t * 0.5})`);
  sunGlow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 90, sunY - 90, 180, 180);
  ctx.fillStyle = lerpColor([255, 238, 170], [255, 240, 200], t);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  // The eclipse disc slides across with nightT.
  if (t > 0.01) {
    ctx.fillStyle = lerpColor([116, 178, 224], [16, 14, 44], t);
    ctx.beginPath();
    ctx.arc(sunX + (1 - t) * 80, sunY - (1 - t) * 30, 35, 0, Math.PI * 2);
    ctx.fill();
    // Corona at totality.
    if (t > 0.7) {
      ctx.strokeStyle = `rgba(255, 250, 220, ${(t - 0.7) * 2})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sunX + (1 - t) * 80, sunY - (1 - t) * 30, 38, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Parallax ridgelines of the world-mountain.
  drawRidge(ctx, cam, 0.12, 430, 90, lerpColor([150, 160, 196], [24, 22, 56], t));
  drawRidge(ctx, cam, 0.25, 500, 120, lerpColor([116, 124, 160], [32, 28, 68], t));
}

function drawRidge(ctx, cam, parallax, baseY, amp, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const wx = (x + cam.x * parallax) * 0.004;
    const y = baseY + cam.y * -0.1
      + Math.sin(wx) * amp * 0.6 + Math.sin(wx * 2.7 + 1.3) * amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

function drawSolids(ctx, game) {
  const t = game.nightT;
  for (const s of game.level.solids) {
    ctx.fillStyle = lerpColor([107, 99, 87], [52, 48, 74], t);
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = lerpColor([146, 136, 115], [78, 72, 108], t);
    ctx.fillRect(s.x, s.y, s.w, 6);
  }
}

function drawWater(ctx, game, behind) {
  const t = game.nightT;
  for (const w of game.level.water) {
    if (behind) {
      ctx.fillStyle = lerpColor([24, 62, 96], [10, 18, 48], t);
      ctx.fillRect(w.x, w.y, w.w, w.h);
    } else {
      ctx.fillStyle = `rgba(40, 110, 160, 0.45)`;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      // Shifting surface line.
      ctx.strokeStyle = `rgba(190, 230, 255, ${0.5 - t * 0.2})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = w.x; x <= w.x + w.w; x += 12) {
        const y = w.y + Math.sin(x * 0.04 + game.time * 2) * 3;
        if (x === w.x) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
}

function drawPillars(ctx, game) {
  const t = game.nightT;
  for (const g of game.level.sunkenGroups) {
    const ease = 1 - Math.pow(1 - g.riseT, 3);
    const off = g.sinkOffset * (1 - ease);
    for (const p of g.pillars) {
      const y = p.y + off;
      ctx.fillStyle = lerpColor([122, 116, 104], [60, 56, 88], t);
      ctx.fillRect(p.x, y, p.w, p.h);
      ctx.fillStyle = lerpColor([160, 152, 132], [86, 80, 118], t);
      ctx.fillRect(p.x - 6, y, p.w + 12, 10);
      // Old carvings glow faintly when Ouran has touched them.
      if (g.raised) {
        ctx.fillStyle = `rgba(255, 220, 140, ${0.35 * ease})`;
        ctx.fillRect(p.x + p.w / 2 - 3, y + 18, 6, p.h - 30);
      }
    }
  }
}

function drawStarBridge(ctx, game) {
  const solid = game.eclipse;
  const t = game.nightT;
  for (const seg of game.level.starBridge.segments) {
    // A faint shimmer hints at the bridge even in daylight.
    const a = solid ? 0.25 + 0.75 * t : 0.12;
    ctx.fillStyle = `rgba(170, 190, 255, ${a * 0.55})`;
    ctx.fillRect(seg.x, seg.y, seg.w, seg.h);
    ctx.strokeStyle = `rgba(220, 230, 255, ${a})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(seg.x, seg.y, seg.w, seg.h);
    // Constellation nodes at the corners.
    ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
    for (const [nx, ny] of [[seg.x, seg.y], [seg.x + seg.w, seg.y]]) {
      ctx.beginPath();
      ctx.arc(nx, ny + seg.h / 2, solid ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGuardian(ctx, game) {
  const G = game.level.guardian;
  const t = game.nightT;
  const blinded = game.eclipse || t >= 0.6;

  // Pedestal and figure, carved into the cliff behind the causeway.
  ctx.fillStyle = lerpColor([88, 82, 92], [42, 38, 66], t);
  ctx.fillRect(G.x - 55, 470, 110, 130);
  ctx.beginPath();
  ctx.moveTo(G.x - 70, 470);
  ctx.lineTo(G.x, G.eyeY - 80);
  ctx.lineTo(G.x + 70, 470);
  ctx.closePath();
  ctx.fill();

  // The eye.
  ctx.beginPath();
  ctx.arc(G.x, G.eyeY, 16, 0, Math.PI * 2);
  ctx.fillStyle = blinded ? '#2c2840' : '#ffd766';
  ctx.fill();
  ctx.strokeStyle = blinded ? '#494366' : '#fff2c0';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (!blinded) {
    const bx = G.x + Math.cos(G.angle) * G.beamLen;
    const by = G.eyeY + Math.sin(G.angle) * G.beamLen;
    const grad = ctx.createLinearGradient(G.x, G.eyeY, bx, by);
    grad.addColorStop(0, 'rgba(255, 215, 102, 0.85)');
    grad.addColorStop(1, 'rgba(255, 215, 102, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(G.x, G.eyeY);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.9)';
    ctx.beginPath();
    ctx.moveTo(G.x, G.eyeY);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
}

function drawGates(ctx, game) {
  for (const g of game.level.gates) {
    const drop = g.openT * (g.h + 10);
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.x - 10, g.y - 14, g.w + 20, g.h + 14);
    ctx.clip();
    ctx.fillStyle = '#4c4658';
    ctx.fillRect(g.x, g.y + drop, g.w, g.h);
    ctx.fillStyle = '#6e6680';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(g.x + 4 + i * 8, g.y + drop, 3, g.h);
    }
    ctx.restore();
    // Lintel.
    ctx.fillStyle = '#5d566e';
    ctx.fillRect(g.x - 14, g.y - 16, g.w + 28, 16);
  }
}

function drawLevers(ctx, game) {
  for (const l of game.level.levers) {
    ctx.fillStyle = '#3c3848';
    ctx.fillRect(l.x - 10, l.y - 12, 20, 12);
    const ang = l.pulled ? 0.7 : -0.7;
    ctx.strokeStyle = '#c8b890';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(l.x, l.y - 10);
    ctx.lineTo(l.x + Math.sin(ang) * 26, l.y - 10 - Math.cos(ang) * 26);
    ctx.stroke();
    ctx.fillStyle = '#e8d8a8';
    ctx.beginPath();
    ctx.arc(l.x + Math.sin(ang) * 26, l.y - 10 - Math.cos(ang) * 26, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBlades(ctx, game) {
  const slow = game.slowT > 0;
  for (const b of game.level.blades) {
    const bx = b.ax + Math.sin(b.angle) * b.len;
    const by = b.ay + Math.cos(b.angle) * b.len;
    ctx.strokeStyle = slow ? 'rgba(150, 200, 255, 0.9)' : '#8a8496';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.ax, b.ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.fillStyle = '#3c3848';
    ctx.fillRect(b.ax - 12, b.ay - 12, 24, 12);
    ctx.beginPath();
    ctx.arc(bx, by, 26, 0, Math.PI * 2);
    ctx.fillStyle = slow ? '#a8c8e8' : '#c8c4d0';
    ctx.fill();
    ctx.strokeStyle = '#56506a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawSigils(ctx, game) {
  const S = game.level.sigils;
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 3);
  const pct = Math.min(1, S.progress / S.need);

  // Lira's sigil: a ring on the stone.
  ctx.save();
  ctx.translate(S.lira.x, S.lira.y);
  ctx.scale(1, 0.35);
  ctx.strokeStyle = `rgba(255, 120, 110, ${game.lira.onSigil ? 0.95 : 0.5 * pulse})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, S.lira.r, 0, Math.PI * 2);
  ctx.stroke();
  if (pct > 0) {
    ctx.strokeStyle = 'rgba(255, 200, 180, 0.95)';
    ctx.beginPath();
    ctx.arc(0, 0, S.lira.r - 8, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Ouran's sigil: a ring hanging in the air.
  ctx.strokeStyle = `rgba(255, 220, 130, ${game.ouran.onSigil ? 0.95 : 0.5 * pulse})`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(S.ouran.x, S.ouran.y, S.ouran.r, 0, Math.PI * 2);
  ctx.stroke();
  if (pct > 0) {
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.95)';
    ctx.beginPath();
    ctx.arc(S.ouran.x, S.ouran.y, S.ouran.r - 8, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
    ctx.stroke();
  }
}

function drawFinaleGate(ctx, game) {
  const g = game.level.finaleGate;
  const open = game.level.sigils.done;
  const glow = open ? 1 : 0.25 + 0.1 * Math.sin(game.time * 2);
  const grad = ctx.createLinearGradient(g.x, g.y, g.x, g.y + g.h);
  grad.addColorStop(0, `rgba(255, 240, 200, ${glow})`);
  grad.addColorStop(1, `rgba(180, 150, 255, ${glow * 0.6})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(g.x, g.y + g.h);
  ctx.lineTo(g.x, g.y + 40);
  ctx.arc(g.x + g.w / 2, g.y + 40, g.w / 2, Math.PI, 0);
  ctx.lineTo(g.x + g.w, g.y + g.h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d566e';
  ctx.lineWidth = 6;
  ctx.stroke();
}

function drawTether(ctx, game) {
  const L = game.lira;
  const O = game.ouran;
  const lx = L.x + L.w / 2, ly = L.y + 8;
  const d = Math.hypot(O.x - lx, O.y - ly);
  const strain = Math.min(1, d / TUNING.tetherMax);

  // The fate-thread between them: bright when close, thin when strained.
  ctx.strokeStyle = `rgba(232, 90, 80, ${0.75 - strain * 0.5})`;
  ctx.lineWidth = 2.5 - strain;
  const sag = (1 - strain) * 30;
  ctx.beginPath();
  ctx.moveTo(lx, ly);
  ctx.quadraticCurveTo((lx + O.x) / 2, (ly + O.y) / 2 + sag, O.x, O.y);
  ctx.stroke();

  // Lira's prayer pours visible faith along the thread.
  if (game.faithBeam > 0.05) {
    ctx.strokeStyle = `rgba(255, 230, 160, ${game.faithBeam * 0.8})`;
    ctx.lineWidth = 6 * game.faithBeam;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo((lx + O.x) / 2, (ly + O.y) / 2 + sag, O.x, O.y);
    ctx.stroke();
  }
}

function drawLira(ctx, game) {
  const L = game.lira;
  ctx.save();
  if (L.invuln > 0 && Math.sin(game.time * 24) > 0) ctx.globalAlpha = 0.35;

  const x = L.x, y = L.y;
  // Body.
  ctx.fillStyle = '#3a3a4e';
  ctx.fillRect(x + 5, y + 14, L.w - 10, L.h - 14);
  // Head.
  ctx.fillStyle = '#e8c9a8';
  ctx.beginPath();
  ctx.arc(x + L.w / 2, y + 9, 8, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = '#46303a';
  ctx.beginPath();
  ctx.arc(x + L.w / 2 - L.facing * 2, y + 6, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  // Her thread-red scarf, trailing as she moves.
  const wind = Math.sin(game.time * 6) * 4 + (L.grounded ? 0 : 6);
  ctx.strokeStyle = '#d8453e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + L.w / 2, y + 16);
  ctx.quadraticCurveTo(
    x + L.w / 2 - L.facing * 14, y + 18 + wind * 0.4,
    x + L.w / 2 - L.facing * (20 + Math.abs(L.vx) * 0.04), y + 22 + wind,
  );
  ctx.stroke();
  // Legs (simple stride).
  ctx.strokeStyle = '#2c2c3c';
  ctx.lineWidth = 5;
  const stride = Math.abs(L.vx) > 1 ? Math.sin(game.time * 12) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(x + 9, y + L.h - 12);
  ctx.lineTo(x + 9 + stride, y + L.h);
  ctx.moveTo(x + L.w - 9, y + L.h - 12);
  ctx.lineTo(x + L.w - 9 - stride, y + L.h);
  ctx.stroke();

  // Praying glow.
  if (L.praying) {
    ctx.fillStyle = 'rgba(255, 230, 160, 0.25)';
    ctx.beginPath();
    ctx.arc(x + L.w / 2, y + L.h / 2, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOuran(ctx, game) {
  const O = game.ouran;
  const p = O.power / TUNING.powerMax;
  const bright = 0.25 + 0.75 * p;
  const bob = Math.sin(game.time * 2.4) * 4;
  const y = O.y + bob;

  // Halo, scaled by remaining belief.
  const halo = ctx.createRadialGradient(O.x, y, 4, O.x, y, 60 * bright + 18);
  halo.addColorStop(0, `rgba(255, 236, 170, ${0.55 * bright + 0.1})`);
  halo.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(O.x - 80, y - 80, 160, 160);

  // Core.
  ctx.fillStyle = O.dim ? '#8d87a0' : '#fff6dc';
  ctx.beginPath();
  ctx.arc(O.x, y, O.r * (0.7 + 0.3 * bright), 0, Math.PI * 2);
  ctx.fill();

  // Orbiting motes — fewer as he fades.
  const motes = Math.max(1, Math.round(5 * p));
  ctx.fillStyle = `rgba(255, 224, 140, ${0.4 + 0.5 * bright})`;
  for (let i = 0; i < motes; i++) {
    const a = game.time * 1.8 + (i / motes) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(O.x + Math.cos(a) * 28, y + Math.sin(a) * 16, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, game) {
  // --- Lira's thread strands (top-left) ---
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 235, 225, 0.9)';
  ctx.fillText('LIRA — thread', 24, 32);
  for (let i = 0; i < game.lira.maxStrands; i++) {
    const x = 24 + i * 34, y = 48;
    const alive = i < game.lira.strands;
    ctx.strokeStyle = alive ? '#e85a50' : 'rgba(130, 110, 110, 0.5)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    if (alive) {
      ctx.moveTo(x, y + 6);
      ctx.bezierCurveTo(x + 8, y - 4, x + 16, y + 14, x + 24, y + 4);
    } else {
      // A snapped strand.
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x + 9, y + 2);
      ctx.moveTo(x + 15, y + 9);
      ctx.lineTo(x + 24, y + 4);
    }
    ctx.stroke();
  }

  // --- Ouran's power (top-right) ---
  const bw = 220, bx = VIEW_W - bw - 24, by = 40;
  ctx.fillStyle = 'rgba(255, 245, 220, 0.9)';
  ctx.textAlign = 'right';
  ctx.fillText('OURAN — belief', VIEW_W - 24, 32);
  ctx.fillStyle = 'rgba(20, 18, 36, 0.7)';
  ctx.fillRect(bx, by, bw, 14);
  const p = game.ouran.power / TUNING.powerMax;
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#b08830');
  grad.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = grad;
  ctx.fillRect(bx, by, bw * p, 14);
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(bx, by, bw, 14);
  if (game.ouran.power < 18 && Math.sin(game.time * 6) > 0) {
    ctx.fillStyle = '#ffb0a0';
    ctx.fillText('HE IS FADING — STAY CLOSE, OR PRAY (Q)', VIEW_W - 24, 76);
  }
  if (game.eclipse) {
    ctx.fillStyle = 'rgba(200, 200, 255, 0.85)';
    ctx.fillText('ECLIPSE HELD — draining', VIEW_W - 24, 96);
  }
  if (game.slowT > 0) {
    ctx.fillStyle = 'rgba(170, 215, 255, 0.85)';
    ctx.fillText(`TIME SLOWED — ${game.slowT.toFixed(1)}s`, VIEW_W - 24, 116);
  }

  // --- Dialogue (top-center) ---
  const msg = game.currentMessage();
  if (msg) {
    ctx.textAlign = 'center';
    const cx = VIEW_W / 2;
    ctx.fillStyle = 'rgba(10, 8, 22, 0.72)';
    const w = Math.min(900, 80 + msg.text.length * 9);
    ctx.fillRect(cx - w / 2, 30, w, 64);
    const speakerColors = {
      LIRA: '#ff9a8c', OURAN: '#ffd98c', 'THE SENTINEL': '#b8c4e8', 'THE GATE': '#d8c8ff',
    };
    ctx.fillStyle = speakerColors[msg.who] || '#e8e8f0';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(msg.who, cx, 52);
    ctx.fillStyle = '#f2ecdc';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(msg.text, cx, 78);
  }

  // --- Contextual prompt (bottom-center) ---
  const prompt = game.prompt();
  if (prompt && game.state === 'play') {
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = 'rgba(10, 8, 22, 0.65)';
    ctx.fillRect(VIEW_W / 2 - 260, VIEW_H - 92, 520, 32);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(prompt, VIEW_W / 2, VIEW_H - 70);
  }

  // --- Control reminders (bottom corners) ---
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(235, 225, 215, 0.45)';
  ctx.textAlign = 'left';
  ctx.fillText('P1 LIRA   A/D move · W jump · E use · hold Q pray', 24, VIEW_H - 18);
  ctx.textAlign = 'right';
  ctx.fillText('P2 OURAN   arrows drift · I eclipse · O raise · P slow time', VIEW_W - 24, VIEW_H - 18);

  // --- Overlays ---
  if (game.slowT > 0) {
    ctx.fillStyle = `rgba(80, 140, 220, ${0.08 + 0.04 * Math.sin(game.time * 8)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.ouran.dim) {
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75);
    vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vg.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 250, 240, ${game.flash * 0.8})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
