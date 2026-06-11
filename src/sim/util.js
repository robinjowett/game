// Shared math and level-authoring helpers. No three.js here — the simulation
// must run headless in Node for the smoke tests.

// Axis-aligned box, stored as min/max corners.
export function box(x0, y0, z0, x1, y1, z1) {
  return { x0, y0, z0, x1, y1, z1 };
}

// A floor piece: centered at (cx, cz), `w` along X, `d` along Z, surface at
// `top`, extending `thick` down.
export function slab(cx, cz, w, d, top, thick = 6) {
  return box(cx - w / 2, top - thick, cz - d / 2, cx + w / 2, top, cz + d / 2);
}

// A wall/pillar piece: centered at (cx, cz), from y0 up to y1.
export function block(cx, cz, w, d, y0, y1) {
  return box(cx - w / 2, y0, cz - d / 2, cx + w / 2, y1, cz + d / 2);
}

export function aabbOverlap(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0
    && a.y0 < b.y1 && a.y1 > b.y0
    && a.z0 < b.z1 && a.z1 > b.z0;
}

export function inRectXZ(r, x, z) {
  return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
}

export function dist2(x1, z1, x2, z2) {
  return Math.hypot(x2 - x1, z2 - z1);
}

export function dist3(x1, y1, z1, x2, y2, z2) {
  return Math.hypot(x2 - x1, y2 - y1, z2 - z1);
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Distance in the XZ plane from point (px,pz) to the segment from (x1,z1)
// to (x2,z2). Used for sweeping gaze/lance beams.
export function pointSegDistXZ(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  let t = lenSq > 0 ? ((px - x1) * dx + (pz - z1) * dz) / lenSq : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}
