# Thread & Throne

A 3D two-player couch co-op myth about a dying mortal and a falling god who
refuse the destiny written for them.

![The eclipse over the drowned city](docs/ch1-eclipse.png)

In an age when the old gods are fading from memory, a mortal named **Lira** is
shown the Loom of Fate and her own thread — already fraying, set to be cut
before the next dawn. **Ouran**, a god losing his power as belief in him dies,
makes a forbidden pact: if she carries him through the mortal world, he'll
help her climb to the Loom itself and cut her own thread free. To do it, both
must defy the higher pantheon who guard fate — and accept that breaking one
thread may unravel others.

## Playing on Windows (or anywhere)

Three ways, take your pick:

```sh
npm install
npm run dev        # browser — open the printed URL
```

```sh
npm run build
npm run app        # native desktop window (Electron)
```

The build is a **single self-contained file**: after `npm run build`, you can
also just double-click `dist/index.html` — no server, no install, works
offline. To package a standalone Windows executable:

```sh
npm run build
npx @electron/packager . ThreadAndThrone --platform=win32 --arch=x64
```

## Controls — both players, one keyboard

| | Player 1 — **Lira**, the mortal | Player 2 — **Ouran**, the god |
|---|---|---|
| Move | `WASD` | Arrow keys (he drifts, untouched by gravity) |
| | `Space` — jump | `I` — eclipse the sun |
| | `E` — pull levers | `O` — raise what the world swallowed |
| | hold `Q` — pray, restoring Ouran | `P` — slow time · `L` — still the storm |

Press `Enter` on the title screen to begin, or `1` / `2` / `3` to start at a
chapter.

## The signature mechanic: proximity and faith

Ouran's **belief meter** powers everything he does. It recharges while he
stays close to Lira, drains when he drifts, and refills fastest when Lira
stops, stands her ground, and *prays* (`Q`). The pact is also a physical
leash — he cannot leave her behind. Hold the eclipse too long while she
lingers, and the night slips from his fingers mid-crossing.

Lira's fate-thread has three strands. The pantheon's gazes, temple blades,
deep water, scalding vents, the open desert sun, and long falls each fray
one. Lose all three and fate snaps her back to the last checkpoint — for now,
the pact holds.

## The climb — three chapters and the Loom

**Chapter I — The Drowned City.** The road is underwater; Ouran raises the
sunken pillars, but only Lira can jump them. A constellation bridge exists
only while he holds the eclipse. At the gate, **Kael, Sentinel of Tides**
sweeps the causeway with a sun-fed gaze: blind him with the night while Lira
runs the gauntlet to the twin levers.

**Chapter II — The Desert of Forgotten Temples.** The open sun itself frays
mortal thread — cross between shade canopies or spend belief on the eclipse.
Scald-vents erupt on a rhythm only slowed time can stretch. A buried temple
stair rises from the quicksand at Ouran's call. At its head waits **Veyra,
Keeper of Mirrors**, who offers Lira her dawn back if she abandons the god;
her light-lances feed on three braziers that only drown in night while Lira
holds their pressure plates.

**Chapter III — The World-Mountain.** The mountain breathes in shoves: wind
gusts on a telegraphed cycle shove Lira toward the void, unless she shelters
inside Ouran's pocket of still air (`L`). A constellation stair climbs through
the storm — eclipse, wind, and nerve all at once. The **Stormfather** guards
the last gate; anchor both of his chains to bring it down.

**The Loom.** Twin sigils, then the real ending: each player privately
chooses — *cut the thread* or *leave it woven* — knowing now that Lira's
thread is tangled with Ouran's ending. Agree, and you get that ending. The
two players may not agree. That disagreement is the point — and it has an
ending of its own.

![The desert of forgotten temples](docs/ch2-desert.png)

## Development

No game engine, no art assets — three.js, plain ES modules, and Vite. The
simulation never touches the DOM or the GPU, so the whole game logic runs
headless in Node:

```
src/sim/chapters.js   the three chapters: geometry, hazards, story beats
src/sim/game.js       physics, powers, faith tether, encounters, the finale
src/sim/util.js       AABB math and level-authoring helpers
src/render3d.js       three.js scene — sky/eclipse, world, characters, wind
src/hud.js            DOM overlay: strands, belief, dialogue, choices, endings
src/audio.js          procedural sound — no audio files
src/input.js          shared-keyboard input for both players
src/main.js           fixed-timestep loop, screens
electron/main.cjs     native desktop wrapper
```

```sh
npm run smoke    # 44 headless checks: every mechanic, all three endings
npm run build    # single-file production build to dist/index.html
npm run shots    # plays each chapter in headless Chromium, writes docs/*.png,
                 # fails on any page error (build first)
```

The simulation runs on a fixed 120 Hz timestep decoupled from render FPS, so
the game behaves identically on a software renderer and a gaming rig.
