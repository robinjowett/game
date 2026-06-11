// Three.js view of the simulation. All game logic lives in src/sim — this
// file only mirrors that state into a scene graph each frame.

import * as THREE from 'three';
import { TUNING } from './sim/game.js';

const DAY_LIGHT = 2.4;

function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

function topAt(chapter, x, z) {
  let top = 0;
  for (const s of chapter.solids) {
    if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.y1 > top) top = s.y1;
  }
  return top;
}

function boxMesh(b, material) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0),
    material,
  );
  m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
  return m;
}

export class Renderer3D {
  constructor(container) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      52, window.innerWidth / window.innerHeight, 0.1, 600,
    );
    this.camTarget = new THREE.Vector3();
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Sun azimuth chosen to light the faces the players actually see:
    // step faces toward -X (the direction of approach) and +Z (the camera).
    this.sun = new THREE.DirectionalLight(0xfff2d8, DAY_LIGHT);
    this.sun.position.set(-35, 60, 30);
    this.scene.add(this.sun);
    this.ambient = new THREE.AmbientLight(0xffffff, 0.35);
    this.scene.add(this.ambient);
    // Sky/ground fill so faces turned from the sun never go pitch black.
    this.hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a7a60, 0.9);
    this.scene.add(this.hemi);

    this.skyDay = new THREE.Color();
    this.skyNight = new THREE.Color();
    this.fogDay = new THREE.Color();
    this.fogNight = new THREE.Color();
    this.scene.fog = new THREE.Fog(0x000000, 35, 180);
    this.scene.background = new THREE.Color(0x74b2e0);

    this.buildSky();
    this.buildCharacters();
    this.chapterGroup = null;
  }

  // ---- persistent scenery ---------------------------------------------------

  buildSky() {
    // Stars on a dome that follows the camera; they only show under eclipse.
    const N = 800;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const e = Math.acos(Math.random() * 0.95); // bias toward the horizon
      const r = 260;
      pos[i * 3] = Math.cos(a) * Math.sin(e) * r;
      pos[i * 3 + 1] = Math.cos(e) * r + 20;
      pos[i * 3 + 2] = Math.sin(a) * Math.sin(e) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xffffff, size: 1.6, sizeAttenuation: false,
      transparent: true, opacity: 0, fog: false, depthWrite: false,
    }));
    this.scene.add(this.stars);

    // Sun disc and the moon Ouran drags across it.
    this.sunGroup = new THREE.Group();
    this.sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(7, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xffeeaa, fog: false }),
    );
    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(7.3, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x16123a, fog: false }),
    );
    this.corona = new THREE.Mesh(
      new THREE.TorusGeometry(8.2, 0.35, 8, 40),
      new THREE.MeshBasicMaterial({
        color: 0xfff8dc, fog: false, transparent: true, opacity: 0,
      }),
    );
    this.sunGroup.add(this.sunMesh, this.moonMesh, this.corona);
    this.scene.add(this.sunGroup);

    // Wind streaks for the mountain chapter.
    const W = 300;
    this.gustPos = new Float32Array(W * 3);
    for (let i = 0; i < W; i++) {
      this.gustPos[i * 3] = (Math.random() - 0.5) * 70;
      this.gustPos[i * 3 + 1] = Math.random() * 16;
      this.gustPos[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    const gustGeo = new THREE.BufferGeometry();
    gustGeo.setAttribute('position', new THREE.BufferAttribute(this.gustPos, 3));
    this.gustPoints = new THREE.Points(gustGeo, new THREE.PointsMaterial({
      color: 0xd8e8f8, size: 2.2, sizeAttenuation: false,
      transparent: true, opacity: 0, depthWrite: false,
    }));
    this.scene.add(this.gustPoints);
  }

  buildCharacters() {
    // Lira — the small, breakable, human-shaped one.
    const L = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.3, 0.8, 4, 10),
      new THREE.MeshLambertMaterial({ color: 0x3a3a4e }),
    );
    body.position.y = 0.85;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshLambertMaterial({ color: 0xe8c9a8 }),
    );
    head.position.y = 1.52;
    this.scarf = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.1, 0.9),
      new THREE.MeshBasicMaterial({ color: 0xd8453e }),
    );
    this.scarf.position.set(0, 1.32, -0.45); // trails behind her heading
    this.prayGlow = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xffe6a0, transparent: true, opacity: 0.18, depthWrite: false,
      }),
    );
    this.prayGlow.position.y = 0.9;
    this.prayGlow.visible = false;
    L.add(body, head, this.scarf, this.prayGlow);
    this.liraGroup = L;
    this.scene.add(L);

    // Ouran — light wearing the memory of a shape.
    const O = new THREE.Group();
    this.ouranCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff6dc }),
    );
    this.ouranHalo = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xffe6a0, transparent: true, opacity: 0.16, depthWrite: false,
      }),
    );
    this.ouranLight = new THREE.PointLight(0xffe0a0, 60, 30);
    this.motes = [];
    for (let i = 0; i < 5; i++) {
      const mote = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffe08c }),
      );
      this.motes.push(mote);
      O.add(mote);
    }
    this.calmBubble = new THREE.Mesh(
      new THREE.SphereGeometry(TUNING.calmRadius, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0xbfe0ff, transparent: true, opacity: 0.08,
        depthWrite: false, side: THREE.DoubleSide,
      }),
    );
    this.calmBubble.visible = false;
    O.add(this.ouranCore, this.ouranHalo, this.ouranLight, this.calmBubble);
    this.ouranGroup = O;
    this.scene.add(O);

    // The fate-thread between them.
    this.tetherPts = Array.from({ length: 24 }, () => new THREE.Vector3());
    const tetherGeo = new THREE.BufferGeometry().setFromPoints(this.tetherPts);
    this.tether = new THREE.Line(tetherGeo, new THREE.LineBasicMaterial({
      color: 0xe85a50, transparent: true, opacity: 0.8,
    }));
    this.faithLine = new THREE.Line(tetherGeo.clone(), new THREE.LineBasicMaterial({
      color: 0xffe6a0, transparent: true, opacity: 0,
    }));
    this.scene.add(this.tether, this.faithLine);
  }

  // ---- per-chapter scenery ---------------------------------------------------

  buildChapter(game) {
    if (this.chapterGroup) {
      this.chapterGroup.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });
      this.scene.remove(this.chapterGroup);
    }
    const ch = game.chapter;
    const G = new THREE.Group();
    this.chapterGroup = G;

    this.skyDay.set(ch.palette.skyDay);
    this.skyNight.set(ch.palette.skyNight);
    this.fogDay.set(ch.palette.fogDay);
    this.fogNight.set(ch.palette.fogNight);

    const stone = new THREE.MeshLambertMaterial({ color: ch.palette.stone });
    for (const s of ch.solids) G.add(boxMesh(s, stone));

    // Distant peaks for depth — unlit, blended away by the fog.
    this.peakMat = new THREE.MeshBasicMaterial({ color: ch.palette.fogDay });
    for (let i = 0; i < 9; i++) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(26 + (i % 3) * 10, 50 + (i % 4) * 16, 6), this.peakMat);
      peak.position.set(i * 38 - 20, -6, -70 - (i % 3) * 24);
      G.add(peak);
    }

    this.waterMeshes = [];
    for (const f of ch.fluids) {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(f.x1 - f.x0, f.z1 - f.z0),
        new THREE.MeshBasicMaterial({
          color: f.kind === 'sand' ? 0xc8a868 : ch.palette.water,
          transparent: true, opacity: 0.8,
        }),
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.set((f.x0 + f.x1) / 2, f.y + 0.02, (f.z0 + f.z1) / 2);
      this.waterMeshes.push(plane);
      G.add(plane);
    }

    this.raiseGroups = [];
    for (const grp of ch.raiseGroups) {
      const g3 = new THREE.Group();
      const mat = new THREE.MeshLambertMaterial({ color: 0x9a9078 });
      for (const b of grp.blocks) g3.add(boxMesh(b, mat));
      g3.position.y = -grp.rise;
      this.raiseGroups.push({ sim: grp, group: g3 });
      G.add(g3);
    }

    this.bridgeMeshes = [];
    for (const seg of ch.starBridges) {
      const m = boxMesh(seg, new THREE.MeshBasicMaterial({
        color: 0xaabbff, transparent: true, opacity: 0.15,
      }));
      this.bridgeMeshes.push(m);
      G.add(m);
    }

    this.beamRigs = [];
    for (const rig of ch.beamRigs) {
      const g3 = new THREE.Group();
      g3.position.set(rig.x, rig.y, rig.z);
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(rig.len, 0.5, 0.5),
        new THREE.MeshBasicMaterial({ color: 0xffd766, transparent: true, opacity: 0.8 }),
      );
      beam.position.x = rig.len / 2;
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.6, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffd766 }),
      );
      g3.add(beam, eye);
      this.beamRigs.push({ sim: rig, group: g3, beam, eye });
      G.add(g3);
    }

    this.gateMeshes = [];
    for (const gate of ch.gates) {
      const m = boxMesh(gate.boxRect, new THREE.MeshLambertMaterial({ color: 0x4c4658 }));
      this.gateMeshes.push({ sim: gate, mesh: m, baseY: m.position.y, h: gate.boxRect.y1 - gate.boxRect.y0 });
      G.add(m);
    }

    this.leverMeshes = [];
    for (const lever of ch.levers) {
      const y = topAt(ch, lever.x, lever.z);
      const g3 = new THREE.Group();
      g3.position.set(lever.x, y, lever.z);
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.4, 0.6),
        new THREE.MeshLambertMaterial({ color: 0x3c3848 }),
      );
      base.position.y = 0.2;
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.1, 0.12),
        new THREE.MeshBasicMaterial({ color: 0xe8d8a8 }),
      );
      arm.position.y = 0.85;
      arm.rotation.z = 0.6;
      g3.add(base, arm);
      this.leverMeshes.push({ sim: lever, arm });
      G.add(g3);
    }

    this.plateMeshes = [];
    for (const plate of ch.plates) {
      const y = topAt(ch, plate.x, plate.z);
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(plate.r, plate.r, 0.12, 20),
        new THREE.MeshBasicMaterial({ color: 0x8c7adb, transparent: true, opacity: 0.55 }),
      );
      m.position.set(plate.x, y + 0.06, plate.z);
      this.plateMeshes.push(m);
      G.add(m);
    }

    this.brazierMeshes = [];
    for (const brazier of ch.braziers) {
      const y = topAt(ch, brazier.x, brazier.z);
      const g3 = new THREE.Group();
      g3.position.set(brazier.x, y, brazier.z);
      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.4, 1.3, 10),
        new THREE.MeshLambertMaterial({ color: 0x55505e }),
      );
      bowl.position.y = 0.65;
      const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffa040 }),
      );
      flame.position.y = 1.6;
      const light = new THREE.PointLight(0xff9040, 50, 22);
      light.position.y = 1.8;
      g3.add(bowl, flame, light);
      this.brazierMeshes.push({ sim: brazier, flame, light });
      G.add(g3);
    }

    this.geyserMeshes = [];
    for (const geyser of ch.geysers) {
      const geo = new THREE.CylinderGeometry(geyser.r * 0.7, geyser.r, 6, 10, 1, true);
      geo.translate(0, 3, 0);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: 0xf0dca8, transparent: true, opacity: 0.7,
        side: THREE.DoubleSide, depthWrite: false,
      }));
      m.position.set(geyser.x, geyser.y, geyser.z);
      m.scale.y = 0.04;
      this.geyserMeshes.push({ sim: geyser, mesh: m });
      G.add(m);
    }

    this.sigilMeshes = null;
    if (ch.sigils) {
      const y = topAt(ch, ch.sigils.lira.x, ch.sigils.lira.z);
      const liraRing = new THREE.Mesh(
        new THREE.TorusGeometry(ch.sigils.lira.r, 0.1, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xff7a6e, transparent: true, opacity: 0.6 }),
      );
      liraRing.rotation.x = -Math.PI / 2;
      liraRing.position.set(ch.sigils.lira.x, y + 0.12, ch.sigils.lira.z);
      const ouranRing = new THREE.Mesh(
        new THREE.TorusGeometry(ch.sigils.ouran.r, 0.1, 8, 36),
        new THREE.MeshBasicMaterial({ color: 0xffdd82, transparent: true, opacity: 0.6 }),
      );
      ouranRing.rotation.x = -Math.PI / 2;
      ouranRing.position.set(ch.sigils.ouran.x, ch.sigils.ouran.y, ch.sigils.ouran.z);
      this.sigilMeshes = { lira: liraRing, ouran: ouranRing };
      G.add(liraRing, ouranRing);
    }

    if (ch.loom) this.buildLoom(G, ch);

    if (ch.exit) {
      const y = topAt(ch, ch.exit.x, ch.exit.z);
      this.exitRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.22, 10, 40),
        new THREE.MeshBasicMaterial({ color: 0xd8c8ff, transparent: true, opacity: 0.7 }),
      );
      this.exitRing.position.set(ch.exit.x, y + 3, ch.exit.z);
      G.add(this.exitRing);
    } else {
      this.exitRing = null;
    }

    this.scene.add(G);
  }

  buildLoom(G, ch) {
    const loom = new THREE.Group();
    loom.position.set(ch.loom.x, ch.loom.y, ch.loom.z);
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x2e2a40 });
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 12, 0.8), frameMat);
    postL.position.set(0, 6, -6);
    const postR = postL.clone();
    postR.position.z = 6;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 13), frameMat);
    beam.position.y = 12;

    // The weave: every fate in the world, hanging in rows.
    const threadPos = [];
    for (let i = 0; i < 26; i++) {
      const z = -5.4 + i * 0.43;
      threadPos.push(0, 11.6, z, 0, 0.2, z);
    }
    const threadGeo = new THREE.BufferGeometry();
    threadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(threadPos), 3));
    const threads = new THREE.LineSegments(threadGeo, new THREE.LineBasicMaterial({
      color: 0xc8c8e0, transparent: true, opacity: 0.5,
    }));

    // Two threads that matter: hers, red and fraying; his, gold and guttering.
    const hers = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 11.4, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xe85a50 }),
    );
    hers.position.set(0.1, 5.9, -0.65);
    const his = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 11.4, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xffd98c }),
    );
    his.position.set(0.1, 5.9, 0.65);
    const glow = new THREE.PointLight(0xc0b0ff, 40, 26);
    glow.position.y = 6;
    loom.add(postL, postR, beam, threads, hers, his, glow);
    G.add(loom);
  }

  // ---- per-frame sync ---------------------------------------------------------

  sync(game, dt) {
    const t = game.nightT;
    const ch = game.chapter;

    this.scene.background.lerpColors(this.skyDay, this.skyNight, t);
    this.scene.fog.color.lerpColors(this.fogDay, this.fogNight, t);
    this.peakMat.color.lerpColors(this.fogDay, this.fogNight, t * 0.85);
    this.sun.intensity = DAY_LIGHT * (1 - 0.85 * t);
    this.ambient.intensity = 0.35 - 0.18 * t;
    this.hemi.intensity = 0.9 - 0.6 * t;
    this.stars.material.opacity = t * 0.9;

    // Lira.
    const L = game.lira;
    this.liraGroup.position.set(L.x, L.y, L.z);
    this.liraGroup.rotation.y = L.heading;
    this.scarf.rotation.x = 0.25 + Math.sin(game.time * 6) * 0.12
      + (L.grounded ? 0 : 0.4);
    this.prayGlow.visible = L.praying;
    this.liraGroup.visible = !(L.invuln > 0 && Math.sin(game.time * 24) > 0);

    // Ouran.
    const O = game.ouran;
    const p = O.power / TUNING.powerMax;
    const bob = Math.sin(game.time * 2.4) * 0.18;
    this.ouranGroup.position.set(O.x, O.y + bob, O.z);
    const coreScale = 0.7 + 0.3 * p;
    this.ouranCore.scale.setScalar(coreScale);
    this.ouranHalo.scale.setScalar(0.5 + p);
    this.ouranLight.intensity = 8 + 70 * p;
    const moteCount = Math.max(1, Math.round(5 * p));
    this.motes.forEach((mote, i) => {
      mote.visible = i < moteCount;
      const a = game.time * 1.8 + (i / 5) * Math.PI * 2;
      mote.position.set(Math.cos(a) * 0.9, Math.sin(a * 1.3) * 0.3, Math.sin(a) * 0.9);
    });
    this.calmBubble.visible = game.calmT > 0;

    // The thread between them.
    const ax = L.x, ay = L.y + 1.3, az = L.z;
    const bx = O.x, by = O.y + bob, bz = O.z;
    const d = Math.hypot(bx - ax, by - ay, bz - az);
    const strain = Math.min(1, d / TUNING.tetherMax);
    const sag = (1 - strain) * 1.6;
    for (let i = 0; i < this.tetherPts.length; i++) {
      const s = i / (this.tetherPts.length - 1);
      const inv = 1 - s;
      this.tetherPts[i].set(
        inv * inv * ax + 2 * inv * s * ((ax + bx) / 2) + s * s * bx,
        inv * inv * ay + 2 * inv * s * ((ay + by) / 2 - sag) + s * s * by,
        inv * inv * az + 2 * inv * s * ((az + bz) / 2) + s * s * bz,
      );
    }
    this.tether.geometry.setFromPoints(this.tetherPts);
    this.tether.material.opacity = 0.85 - strain * 0.55;
    this.faithLine.geometry.setFromPoints(this.tetherPts);
    this.faithLine.material.opacity = game.faithBeam * 0.9;

    // Chapter dynamics.
    for (const { sim, group } of this.raiseGroups) {
      group.position.y = -sim.rise * (1 - easeOut(sim.riseT));
    }
    for (const m of this.bridgeMeshes) {
      m.material.opacity = game.eclipse ? 0.35 + 0.55 * t : 0.15;
    }
    for (const { sim, group, beam, eye } of this.beamRigs) {
      group.rotation.y = -sim.angle;
      const active = game.beamActive(sim);
      beam.visible = active;
      eye.material.color.set(active ? 0xffd766 : 0x2c2840);
      if (game.slowT > 0 && active) beam.material.color.set(0xa8c8e8);
      else beam.material.color.set(0xffd766);
    }
    for (const g of this.gateMeshes) {
      g.mesh.position.y = g.baseY - g.sim.openT * (g.h + 0.4);
      g.mesh.visible = g.sim.openT < 1;
    }
    for (const { sim, arm } of this.leverMeshes) {
      const target = sim.pulled ? -0.6 : 0.6;
      arm.rotation.z += (target - arm.rotation.z) * Math.min(1, dt * 8);
    }
    for (const { sim, flame, light } of this.brazierMeshes) {
      flame.visible = sim.lit;
      flame.scale.setScalar(sim.lit ? 1 - 0.5 * (sim.douseT / TUNING.douseTime)
        + Math.sin(game.time * 9) * 0.08 : 0.001);
      light.intensity = sim.lit ? 45 : 0;
    }
    for (const { sim, mesh } of this.geyserMeshes) {
      const target = game.geyserActive(sim) ? 1 : 0.04;
      mesh.scale.y += (target - mesh.scale.y) * Math.min(1, dt * 10);
    }
    if (this.sigilMeshes && ch.sigils) {
      const pulse = 1 + Math.sin(game.time * 3) * 0.04;
      this.sigilMeshes.lira.scale.setScalar(pulse);
      this.sigilMeshes.ouran.scale.setScalar(pulse);
      const pct = Math.min(1, ch.sigils.progress / ch.sigils.need);
      this.sigilMeshes.lira.material.opacity = L.onSigil ? 0.95 : 0.45 + pct * 0.5;
      this.sigilMeshes.ouran.material.opacity = O.onSigil ? 0.95 : 0.45 + pct * 0.5;
    }
    if (this.exitRing) {
      this.exitRing.rotation.y = game.time * 0.8;
      const open = ch.gates.every((g) => g.open);
      this.exitRing.material.opacity = open ? 0.7 + Math.sin(game.time * 4) * 0.25 : 0.25;
    }

    // Wind streaks.
    const gust = game.gust;
    const gustTarget = gust.phase === 'gust' ? 0.55 : gust.phase === 'warn' ? 0.22 : 0;
    const mat = this.gustPoints.material;
    mat.opacity += (gustTarget - mat.opacity) * Math.min(1, dt * 4);
    if (mat.opacity > 0.02) {
      const speed = gust.phase === 'gust' ? 26 : 7;
      for (let i = 0; i < this.gustPos.length; i += 3) {
        this.gustPos[i + 2] += speed * dt;
        if (this.gustPos[i + 2] > 20) this.gustPos[i + 2] = -20;
      }
      this.gustPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Camera follows the pair; sky bodies follow the camera.
    const mid = new THREE.Vector3(
      (L.x + O.x) / 2, (L.y + 0.9 + O.y) / 2, (L.z + O.z) / 2,
    );
    this.camTarget.lerp(mid, Math.min(1, dt * 4));
    this.camera.position.set(
      this.camTarget.x, this.camTarget.y + 11, this.camTarget.z + 15,
    );
    this.camera.lookAt(this.camTarget.x, this.camTarget.y + 1, this.camTarget.z);

    this.stars.position.copy(this.camera.position);
    this.sunGroup.position.set(
      this.camera.position.x + 60,
      this.camera.position.y + 70,
      this.camera.position.z - 160,
    );
    this.moonMesh.position.set(18 * (1 - t), 7 * (1 - t), 1);
    this.corona.material.opacity = Math.max(0, (t - 0.7) * 2.5);
    this.corona.lookAt(this.camera.position);
    this.gustPoints.position.set(this.camTarget.x, this.camTarget.y, this.camTarget.z);

    this.renderer.render(this.scene, this.camera);
  }
}

if (typeof window !== 'undefined') window.__THREE = THREE;
