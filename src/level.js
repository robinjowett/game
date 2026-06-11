// Level 1 — "The Drowned Road": the climb out of the drowned city toward the
// summit gate. Every obstacle is built so that neither player can pass alone.

export const WORLD_W = 7400;
export const KILL_Y = 950;

export function createLevel() {
  return {
    // Static ground. Rects are { x, y, w, h } with y-down coordinates.
    solids: [
      { x: -60, y: 620, w: 1010, h: 280 },   // starting shore
      { x: 1720, y: 600, w: 520, h: 300 },   // first landing
      { x: 2880, y: 600, w: 2780, h: 300 },  // temple causeway (guardian + blades)
      { x: 5740, y: 540, w: 150, h: 16 },    // ascent steps
      { x: 5950, y: 460, w: 150, h: 16 },
      { x: 6160, y: 380, w: 150, h: 16 },
      { x: 6340, y: 320, w: 1120, h: 420 },  // summit plateau
    ],

    // Deep water. Touching it frays Lira's thread and drags her back.
    water: [
      { x: 890, y: 660, w: 840, h: 240 },    // the drowned crossing
      { x: 5660, y: 700, w: 680, h: 200 },   // pool under the ascent steps
    ],

    // Sunken ruins Ouran can raise (permanently) for 25 power.
    sunkenGroups: [
      {
        id: 'drowned-pillars',
        zone: { x: 900, y: 160, w: 860, h: 520 }, // where Ouran must hover to raise them
        raised: false,
        riseT: 0, // 0 = sunken, 1 = fully risen (animated)
        sinkOffset: 170,
        pillars: [
          { x: 1010, y: 560, w: 120, h: 320 },
          { x: 1265, y: 540, w: 120, h: 340 },
          { x: 1520, y: 560, w: 120, h: 320 },
        ],
      },
    ],

    // The constellation bridge: solid only while Ouran holds the eclipse.
    starBridge: {
      segments: [
        { x: 2280, y: 560, w: 170, h: 14 },
        { x: 2515, y: 560, w: 170, h: 14 },
        { x: 2750, y: 560, w: 170, h: 14 },
      ],
    },

    // The pantheon's sentinel statue. Its gaze sweeps the causeway and frays
    // mortal thread on contact — unless the eclipse blinds it.
    guardian: {
      x: 4380,
      eyeY: 400,
      beamLen: 760,
      // Beam sweeps between these angles (radians, y-down screen space),
      // pointing down-left across Lira's approach.
      angMin: Math.PI * 0.62,
      angMax: Math.PI * 0.95,
      angle: Math.PI * 0.8,
      dir: 1,
      speed: 0.55,
    },

    gates: [
      { id: 'temple-gate', x: 4560, y: 340, w: 34, h: 260, open: false, openT: 0 },
    ],

    levers: [
      { x: 4470, y: 600, gateId: 'temple-gate', pulled: false },
    ],

    // Pendulum blades in the temple corridor. Slow time to slip through.
    blades: [
      { ax: 4760, ay: 240, len: 322, phase: 0.0, speed: 1.7, amp: 0.85, angle: 0 },
      { ax: 5010, ay: 240, len: 322, phase: 2.1, speed: 1.7, amp: 0.85, angle: 0 },
      { ax: 5260, ay: 240, len: 322, phase: 4.2, speed: 1.7, amp: 0.85, angle: 0 },
    ],

    // The summit gate opens only when both stand their ground together.
    sigils: {
      lira: { x: 6840, y: 320, r: 46 },
      ouran: { x: 6990, y: 168, r: 50 },
      need: 2.0,
      progress: 0,
      done: false,
    },

    finaleGate: { x: 7180, y: 110, w: 90, h: 210 },

    checkpoints: [
      { x: 80, y: 574 },
      { x: 1840, y: 554 },
      { x: 2960, y: 554 },
      { x: 4660, y: 554 },
      { x: 5560, y: 554 },
      { x: 6420, y: 274 },
    ],

    // Story and tutorial beats, fired once as Lira passes each x.
    triggers: [
      {
        x: 140, fired: false, lines: [
          { who: 'OURAN', text: 'Stay close, little flame. My light is yours — for as long as your faith holds.' },
        ],
      },
      {
        x: 700, fired: false, lines: [
          { who: 'LIRA', text: 'The road drowns here. The old city took it.' },
          { who: 'OURAN', text: 'Then I will raise it. Carry me over the water — and press O above the sunken stones.' },
        ],
      },
      {
        x: 1840, fired: false, lines: [
          { who: 'OURAN', text: 'When I dim, stand still and believe in me. Hold Q — your faith is my fire.' },
        ],
      },
      {
        x: 2120, fired: false, lines: [
          { who: 'LIRA', text: 'The bridge is gone. There is nothing to cross on.' },
          { who: 'OURAN', text: 'The stars remember one. Press I — give me the night, and do not let it slip while she walks.' },
        ],
      },
      {
        x: 3340, fired: false, lines: [
          { who: 'OURAN', text: 'Ahead — a sentinel of the pantheon. Its gaze frays mortal thread.' },
          { who: 'OURAN', text: 'Blind it with the eclipse, and run for the lever. I cannot hold the dark forever.' },
        ],
      },
      {
        x: 4660, fired: false, lines: [
          { who: 'LIRA', text: 'It looked away. We are really doing this, aren\'t we.' },
          { who: 'OURAN', text: 'We are already past forgiveness. Climb.' },
        ],
      },
      {
        x: 4720, fired: false, lines: [
          { who: 'OURAN', text: 'The temple still defends itself. Press P and I will slow its hand — briefly.' },
        ],
      },
      {
        x: 5700, fired: false, lines: [
          { who: 'OURAN', text: 'The summit gate. Beyond it, the long climb to the Loom begins.' },
        ],
      },
      {
        x: 6480, fired: false, lines: [
          { who: 'THE SENTINEL', text: 'Turn back, godling. Her thread is woven into your ending. Cut hers free, and yours unravels.' },
          { who: 'LIRA', text: 'Ouran... what does it mean, "your ending"?' },
          { who: 'OURAN', text: 'It means we climb. Stand on your sigil. I will take my place beside you.' },
        ],
      },
    ],

    endLines: [
      { who: 'THE GATE', text: 'Two refusals, spoken as one. The way to the Loom stands open.' },
      { who: 'OURAN', text: 'From here, every step costs one of us something. Decide at the top whether it was worth it.' },
    ],
  };
}
