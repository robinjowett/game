// The three layers of the ancient world. All geometry is axis-aligned boxes
// (min/max corners) in meters: X runs along the journey, Y is up, Z is the
// corridor's width. Every obstacle needs both players.

import { slab, block } from './util.js';

// ---------------------------------------------------------------------------
// Chapter I — The Drowned City
// ---------------------------------------------------------------------------
function chapter1() {
  return {
    name: 'CHAPTER I',
    subtitle: 'The Drowned City',
    palette: {
      skyDay: 0x74b2e0, skyNight: 0x0a0a26, fogDay: 0xa8c4d8, fogNight: 0x10102e,
      stone: 0x6b6357, water: 0x1e5a8c,
    },
    killY: -12,
    spawn: { x: 2, y: 0.5, z: 0 },

    solids: [
      slab(10, 0, 28, 18, 0),          // the quay
      slab(72, 0, 16, 18, 0),          // first landing
      block(78, 7, 2, 2, 0, 5),        // ruined colonnade
      block(78, -7, 2, 2, 0, 5),
      slab(124, 0, 20, 18, 0),         // plaza beyond the chasm
      block(130, 7, 2, 2, 0, 4),
      slab(176, 0, 20, 18, 0),         // approach to the arena
      slab(216, 0, 64, 22, 0),         // the Sentinel's arena
      block(226, 0, 4, 4, 0, 7),       // the Sentinel itself
    ],

    fluids: [
      { x0: 24, x1: 64, z0: -9, z1: 9, y: -1, kind: 'water' },
      { x0: 134, x1: 166, z0: -9, z1: 9, y: -1, kind: 'water' },
    ],

    raiseGroups: [
      {
        id: 'drowned-pillars', raised: false, riseT: 0, rise: 7,
        zone: { x0: 22, x1: 66, z0: -10, z1: 10 },
        blocks: [
          block(30, 0, 5, 5, -8, 0.3),
          block(38, 2, 5, 5, -8, 0.6),
          block(46, -2, 5, 5, -8, 0.3),
          block(54, 1, 5, 5, -8, 0.6),
          block(61, -1, 5, 5, -8, 0.3),
        ],
      },
      {
        id: 'sunken-barges', raised: false, riseT: 0, rise: 7,
        zone: { x0: 132, x1: 168, z0: -10, z1: 10 },
        blocks: [
          block(140, 0, 6, 6, -8, 0.2),
          block(149, -2, 6, 6, -8, 0.4),
          block(159, 1, 6, 6, -8, 0.2),
        ],
      },
    ],

    starBridges: [
      slab(85, 0, 6, 3, 0.4, 0.6),
      slab(93, 2, 6, 3, 0.4, 0.6),
      slab(101, -1, 6, 3, 0.4, 0.6),
      slab(109, 0, 6, 3, 0.4, 0.6),
    ],

    // The Sentinel's two sweeping gazes — sun-fed, so the eclipse blinds them.
    beamRigs: [
      {
        x: 226, z: 0, y: 1.5, len: 34, mode: 'sweep', blindable: true,
        angMin: Math.PI * 0.78, angMax: Math.PI * 1.06, speed: 0.5,
        angle: Math.PI * 0.9, dir: 1, activeWhile: 'always', index: 0,
      },
      {
        x: 226, z: 0, y: 1.5, len: 34, mode: 'sweep', blindable: true,
        angMin: Math.PI * 0.94, angMax: Math.PI * 1.22, speed: 0.66,
        angle: Math.PI * 1.1, dir: -1, activeWhile: 'always', index: 1,
      },
    ],

    geysers: [],
    scorch: [],
    gusts: null,
    braziers: [],
    plates: [],

    levers: [
      { id: 'tide-l', x: 218, z: 8, pulled: false },
      { id: 'tide-r', x: 218, z: -8, pulled: false },
    ],
    gates: [
      {
        id: 'tide-gate', open: false, openT: 0,
        boxRect: block(236, 0, 2, 22, 0, 6),
        needsLevers: ['tide-l', 'tide-r'],
      },
    ],

    exit: { x: 243, z: 0, r: 4 },
    sigils: null,

    checkpoints: [
      { x: 2, y: 0.5, z: 0 },
      { x: 68, y: 0.5, z: 0 },
      { x: 118, y: 0.5, z: 0 },
      { x: 172, y: 0.5, z: 0 },
    ],

    triggers: [
      { x: 6, fired: false, lines: [
        { who: 'OURAN', text: 'Stay close, little flame. My light is yours — for as long as your faith holds.' },
      ] },
      { x: 16, fired: false, lines: [
        { who: 'LIRA', text: 'The road drowns here. The old city took it.' },
        { who: 'OURAN', text: 'Then I will raise it. Drift over the water and press O above the sunken stones.' },
      ] },
      { x: 66, fired: false, lines: [
        { who: 'OURAN', text: 'When I dim, stand still and believe in me. Hold Q — your faith is my fire.' },
      ] },
      { x: 76, fired: false, lines: [
        { who: 'LIRA', text: 'The bridge fell with the city. There is nothing left to cross on.' },
        { who: 'OURAN', text: 'The stars remember one. Press I — give me the night, and hold it while she walks.' },
      ] },
      { x: 120, fired: false, lines: [
        { who: 'OURAN', text: 'Daylight costs you nothing. The night costs me everything. Spend it wisely.' },
      ] },
      { x: 186, fired: false, lines: [
        { who: 'KAEL, SENTINEL OF TIDES', text: 'Godling. You carry a thread the Loom has already measured. Put her down.' },
        { who: 'OURAN', text: 'His gaze frays mortal thread. Blind him — and Lira, run for the two levers.' },
      ] },
      { x: 238, fired: false, lines: [
        { who: 'KAEL, SENTINEL OF TIDES', text: 'Then climb, oath-breaker. The desert will starve what the sea could not drown.' },
        { who: 'LIRA', text: 'We are really doing this, aren\'t we.' },
      ] },
    ],
  };
}

// ---------------------------------------------------------------------------
// Chapter II — The Desert of Forgotten Temples
// ---------------------------------------------------------------------------
function chapter2() {
  return {
    name: 'CHAPTER II',
    subtitle: 'The Desert of Forgotten Temples',
    palette: {
      skyDay: 0xe8c890, skyNight: 0x14102e, fogDay: 0xe0c098, fogNight: 0x181232,
      stone: 0xb89868, water: 0xc8a868,
    },
    killY: -12,
    spawn: { x: 2, y: 1, z: 0 },

    solids: [
      slab(12, 0, 28, 20, 0.5),        // dunes
      slab(34, 1, 20, 20, 1.2),
      slab(53, -1, 20, 20, 0.6),
      slab(72, 1, 20, 20, 1.0),
      slab(92, 0, 22, 20, 0.5),
      // Shade canopies — the only mercy from the sun out here.
      slab(40, 3, 7, 6, 4.0, 0.5),
      block(37.5, 1, 0.5, 0.5, 1.2, 3.5),
      block(42.5, 5, 0.5, 0.5, 1.2, 3.5),
      slab(62, -3, 7, 6, 4.0, 0.5),
      block(59.5, -5, 0.5, 0.5, 1.0, 3.5),
      block(64.5, -1, 0.5, 0.5, 1.0, 3.5),
      slab(86, 2, 7, 6, 3.8, 0.5),
      block(83.5, 0, 0.5, 0.5, 0.5, 3.3),
      block(88.5, 4, 0.5, 0.5, 0.5, 3.3),
      slab(118, 0, 36, 20, 0.5),       // the geyser field
      slab(186, 0, 20, 22, 0.5),       // landing past the buried temple
      slab(210, 0, 32, 20, 0.5),       // the mirror corridor
      block(210, 9, 32, 1.5, 0.5, 5),
      block(210, -9, 32, 1.5, 0.5, 5),
      slab(252, 0, 56, 26, 1),         // Veyra's arena
      block(262, 0, 4, 4, 1, 8),       // Veyra, Keeper of Mirrors
    ],

    fluids: [
      { x0: 136, x1: 176, z0: -10, z1: 10, y: -0.3, kind: 'sand' },
    ],

    raiseGroups: [
      {
        id: 'buried-temple', raised: false, riseT: 0, rise: 7.5,
        zone: { x0: 134, x1: 178, z0: -10, z1: 10 },
        blocks: [
          block(142, 0, 8, 12, -7, 0.4),
          block(150, 0, 8, 11, -7, 1.6),
          block(158, 0, 8, 10, -7, 2.8),
          block(166, 0, 8, 11, -7, 1.6),
          block(173, 0, 6, 12, -7, 0.4),
        ],
      },
    ],

    starBridges: [],

    beamRigs: [
      // Mirror-fed lances in the corridor: stored light, immune to the
      // eclipse — only slowed time gets her through.
      { x: 202, z: 5, y: 1.6, len: 12, mode: 'spin', blindable: false,
        speed: 1.1, angle: 0, dir: 1, activeWhile: 'always', index: 0 },
      { x: 210, z: -5, y: 1.6, len: 12, mode: 'spin', blindable: false,
        speed: 1.3, angle: 2, dir: 1, activeWhile: 'always', index: 1 },
      { x: 218, z: 5, y: 1.6, len: 12, mode: 'spin', blindable: false,
        speed: 1.1, angle: 4, dir: 1, activeWhile: 'always', index: 2 },
      // Veyra's light-lances: one dies with each doused brazier.
      { x: 262, z: 0, y: 2.5, len: 36, mode: 'sweep', blindable: false,
        angMin: Math.PI * 0.75, angMax: Math.PI * 1.1, speed: 0.5,
        angle: Math.PI * 0.9, dir: 1, activeWhile: 'braziers', index: 0 },
      { x: 262, z: 0, y: 2.5, len: 36, mode: 'sweep', blindable: false,
        angMin: Math.PI * 0.9, angMax: Math.PI * 1.25, speed: 0.68,
        angle: Math.PI * 1.05, dir: -1, activeWhile: 'braziers', index: 1 },
      { x: 262, z: 0, y: 2.5, len: 36, mode: 'sweep', blindable: false,
        angMin: Math.PI * 0.82, angMax: Math.PI * 1.18, speed: 0.85,
        angle: Math.PI, dir: 1, activeWhile: 'braziers', index: 2 },
    ],

    geysers: [
      { x: 106, z: 2, r: 1.7, y: 0.5, period: 3.6, duty: 0.42, phase: 0.0 },
      { x: 113, z: -3, r: 1.7, y: 0.5, period: 3.6, duty: 0.42, phase: 0.25 },
      { x: 120, z: 3, r: 1.7, y: 0.5, period: 3.6, duty: 0.42, phase: 0.5 },
      { x: 127, z: -1, r: 1.7, y: 0.5, period: 3.6, duty: 0.42, phase: 0.7 },
      { x: 133, z: 2, r: 1.7, y: 0.5, period: 3.6, duty: 0.42, phase: 0.1 },
    ],

    // The open sun itself is the hazard here: linger and her thread chars.
    scorch: [
      { x0: 26, x1: 100, z0: -10, z1: 10 },
    ],

    gusts: null,

    braziers: [
      { id: 'b1', x: 240, z: 9, y: 1, lit: true, douseT: 0 },
      { id: 'b2', x: 250, z: -9, y: 1, lit: true, douseT: 0 },
      { id: 'b3', x: 260, z: 8, y: 1, lit: true, douseT: 0 },
    ],
    plates: [
      { id: 'b1', x: 240, z: 6, r: 1.7 },
      { id: 'b2', x: 250, z: -6, r: 1.7 },
      { id: 'b3', x: 260, z: 5, r: 1.7 },
    ],

    levers: [],
    gates: [
      {
        id: 'mirror-gate', open: false, openT: 0,
        boxRect: block(272, 0, 2, 26, 1, 7),
        needsBraziers: true,
      },
    ],

    exit: { x: 277, z: 0, r: 4 },
    sigils: null,

    checkpoints: [
      { x: 2, y: 1, z: 0 },
      { x: 102, y: 1, z: 0 },
      { x: 180, y: 1, z: 0 },
      { x: 196, y: 1, z: 0 },
      { x: 228, y: 1.5, z: 0 },
    ],

    triggers: [
      { x: 8, fired: false, lines: [
        { who: 'OURAN', text: 'The sun out here is not mine. It answers to older things. Do not linger in the open.' },
        { who: 'OURAN', text: 'Cross between the shade-cloths — or I can eclipse it, while my belief lasts.' },
      ] },
      { x: 100, fired: false, lines: [
        { who: 'LIRA', text: 'The ground is breathing.' },
        { who: 'OURAN', text: 'Scald-vents. Press P and I will slow their tempo — move on the exhale.' },
      ] },
      { x: 138, fired: false, lines: [
        { who: 'OURAN', text: 'A whole temple, swallowed. Hold on — I remember how its stairs were laid. Press O.' },
      ] },
      { x: 194, fired: false, lines: [
        { who: 'OURAN', text: 'Mirror-light, stored for a thousand years. My night cannot touch it — but slowed time can.' },
      ] },
      { x: 226, fired: false, lines: [
        { who: 'VEYRA, KEEPER OF MIRRORS', text: 'Little thread. He spends your faith like coin and calls it a pact. I can give you back your dawn.' },
        { who: 'VEYRA, KEEPER OF MIRRORS', text: 'Walk away from him, and the Loom will re-measure you. That is my offer.' },
        { who: 'LIRA', text: 'You talk too much for a lamp.' },
        { who: 'OURAN', text: 'Her lances feed on those three braziers. Stand the plates, and I will drown each one in night.' },
      ] },
      { x: 270, fired: false, lines: [
        { who: 'VEYRA, KEEPER OF MIRRORS', text: 'So the mortal chooses the dying god. The mountain will not flatter you with offers.' },
      ] },
    ],
  };
}

// ---------------------------------------------------------------------------
// Chapter III — The World-Mountain
// ---------------------------------------------------------------------------
function chapter3() {
  return {
    name: 'CHAPTER III',
    subtitle: 'The World-Mountain',
    palette: {
      skyDay: 0x8898b8, skyNight: 0x0c0c28, fogDay: 0x90a0b8, fogNight: 0x121230,
      stone: 0x5c6470, water: 0x3c5a78,
    },
    killY: -14,
    spawn: { x: 2, y: 0.5, z: -2 },

    solids: [
      slab(12, -2, 28, 12, 0),         // the trailhead
      slab(34, -2, 14, 8, 1.4),        // switchback ledges over the void
      slab(49, -3, 14, 8, 2.8),
      slab(63, -2, 12, 8, 4.2),
      slab(118, 0, 18, 10, 12),        // landing above the constellation stair
      slab(136, -1, 14, 8, 13.4),      // the high traverse
      slab(151, -3, 14, 8, 14.8),
      slab(166, -1, 14, 8, 16.2),
      slab(181, -2, 14, 8, 17.6),
      slab(225, 0, 80, 24, 20),        // the Stormfather's arena and the Loom plateau
      block(238, 0, 4, 4, 20, 28),     // the Stormfather
    ],

    fluids: [],

    raiseGroups: [],

    // The constellation stair: a climb that exists only in Ouran's night.
    starBridges: [
      slab(74, -2, 6, 3, 5.6, 0.6),
      slab(82, 0, 6, 3, 7.0, 0.6),
      slab(90, -2, 6, 3, 8.4, 0.6),
      slab(98, 0, 6, 3, 9.8, 0.6),
      slab(106, -2, 6, 3, 11.2, 0.6),
    ],

    beamRigs: [
      // Storm-eyes: lightning, not sunlight. The eclipse means nothing to them.
      { x: 160, z: 4, y: 15.5, len: 22, mode: 'sweep', blindable: false,
        angMin: Math.PI * 0.7, angMax: Math.PI * 1.3, speed: 0.7,
        angle: Math.PI, dir: 1, activeWhile: 'always', index: 0 },
      { x: 238, z: 0, y: 21.5, len: 30, mode: 'sweep', blindable: false,
        angMin: Math.PI * 0.78, angMax: Math.PI * 1.22, speed: 0.6,
        angle: Math.PI * 0.9, dir: 1, activeWhile: 'always', index: 1 },
      { x: 238, z: 0, y: 21.5, len: 30, mode: 'sweep', blindable: false,
        angMin: Math.PI * 0.85, angMax: Math.PI * 1.15, speed: 0.85,
        angle: Math.PI * 1.1, dir: -1, activeWhile: 'always', index: 2 },
    ],

    geysers: [],
    scorch: [],

    // The mountain's wind: calm, a warning shiver, then a shove toward the
    // void. Ouran's Still Air (L) is the answer.
    gusts: { calm: 4, warn: 1.5, gust: 2.6, force: 7.5, dirZ: 1 },

    braziers: [],
    plates: [],

    levers: [
      { id: 'chain-l', x: 232, z: 9, pulled: false },
      { id: 'chain-r', x: 232, z: -9, pulled: false },
    ],
    gates: [
      {
        id: 'storm-gate', open: false, openT: 0,
        boxRect: block(244, 0, 2, 24, 20, 27),
        needsLevers: ['chain-l', 'chain-r'],
      },
    ],

    exit: null,
    sigils: {
      lira: { x: 252, z: 0, r: 2 },
      ouran: { x: 255, z: 0, y: 23.2, r: 2.2 },
      need: 2.0, progress: 0, done: false,
    },
    loom: { x: 262, z: 0, y: 20 },

    checkpoints: [
      { x: 2, y: 0.5, z: -2 },
      { x: 63, y: 4.7, z: -2 },
      { x: 114, y: 12.5, z: 0 },
      { x: 181, y: 18.1, z: -2 },
      { x: 188, y: 20.5, z: 0 },
    ],

    triggers: [
      { x: 8, fired: false, lines: [
        { who: 'OURAN', text: 'The mountain breathes in shoves. When the air shivers, brace — or I can hold it still.' },
        { who: 'OURAN', text: 'Press L and I will calm the storm around me. Stay inside my quiet.' },
      ] },
      { x: 70, fired: false, lines: [
        { who: 'OURAN', text: 'The stair to the high path is written in stars. Night, wind, and your nerve — all at once now.' },
      ] },
      { x: 130, fired: false, lines: [
        { who: 'LIRA', text: 'Ouran. When the Sentinel said your ending — what did he mean?' },
        { who: 'OURAN', text: 'Climb now. Ask me at the top, where lies are thinner.' },
      ] },
      { x: 186, fired: false, lines: [
        { who: 'THE STORMFATHER', text: 'I WOVE THE WIND BEFORE YOUR FIRST WORSHIPPER DREW BREATH, OURAN. YOU CANNOT HOLD IT STILL.' },
        { who: 'OURAN', text: 'The chains. Anchor both and his gate falls. I will quiet what I can — do not let go of me.' },
      ] },
      { x: 246, fired: false, lines: [
        { who: 'THE STORMFATHER', text: 'SO BE IT. SEE THE LOOM, LITTLE THREAD. SEE WHAT YOUR FREEDOM COSTS.' },
        { who: 'LIRA', text: 'Ouran. The top. You promised me the truth.' },
        { who: 'OURAN', text: 'Your thread is tangled with my ending, Lira. Cut yourself free, and I unravel with the knot.' },
        { who: 'OURAN', text: 'I knew when I made the pact. Stand your sigil. The choice is ours — both of ours.' },
      ] },
    ],
  };
}

export const CHAPTERS = [chapter1, chapter2, chapter3];
