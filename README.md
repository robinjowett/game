# Thread & Throne

A two-player couch co-op myth about a dying mortal and a falling god who refuse
the destiny written for them — playable prototype.

![Eclipse over the drowned city](docs/eclipse.png)

In an age when the old gods are fading from memory, a mortal named **Lira** is
shown the Loom of Fate and her own thread — already fraying, set to be cut
before the next dawn. **Ouran**, a god losing his power as belief in him dies,
makes a forbidden pact: if she carries him through the mortal world, he'll help
her climb to the Loom itself and cut her own thread free.

## Playing

```sh
npm install
npm run dev      # then open the printed URL
```

Both players share one keyboard. Press **Enter** on the title screen.

| | Player 1 — **Lira**, the mortal | Player 2 — **Ouran**, the god |
|---|---|---|
| Move | `A` / `D` | Arrow keys (he drifts, untouched by gravity) |
| | `W` / `Space` — jump | `I` — eclipse the sun |
| | `E` — pull levers | `O` — raise sunken ruins |
| | hold `Q` — pray, restoring Ouran | `P` — slow time |

## The signature mechanic: proximity and faith

Ouran's **belief meter** is the second player's resource for everything he
does. It recharges while he stays close to Lira, drains when he drifts away,
and refills fastest when Lira stops, stands her ground, and *prays* (`Q`).
The pact also acts as a physical leash — he cannot leave her behind. The game
literally rewards two players staying in sync: hold the eclipse too long while
she lingers, and the night slips from his fingers mid-crossing.

Lira is fragile. Her fate-thread has three strands; the sentinel's gaze, temple
blades, deep water, and long falls each fray one. Lose all three and fate
snaps her back to the last checkpoint — for now, the pact holds.

## The prototype slice: "The Drowned Road"

The first leg of the climb, built so that neither player can pass anything
alone:

1. **The drowned crossing** — the road is underwater. Ouran raises the sunken
   pillars; only Lira can jump them.
2. **The constellation bridge** — solid only while Ouran holds the eclipse.
   If Player 2 drops the night while Player 1 is mid-span, she falls. Trust.
3. **The sentinel** — a pantheon guardian whose sweeping gaze frays mortal
   thread. Blind it with the eclipse while Lira runs the gauntlet to the gate
   lever — but the eclipse drains belief, so she'd better be quick.
4. **The temple blades** — pendulums Lira can only slip past while Ouran slows
   time.
5. **The twin sigils** — the summit gate opens only when both stand their
   marks at once, right after a pantheon voice tells them exactly what cutting
   her thread will cost *him*. The two players hold their ground together
   anyway. That's the game.

![Raising the drowned pillars](docs/pillars.png)

## Development

No game engine, no assets — plain HTML5 canvas and ES modules, with Vite as
the dev server.

```
src/level.js    level geometry, hazards, story triggers ("The Drowned Road")
src/game.js     headless simulation: physics, powers, faith tether, fate
src/render.js   all drawing — sky/eclipse, parallax, characters, HUD
src/input.js    shared-keyboard input for both players
src/main.js     boot, game loop, title and end screens
```

The simulation never touches the DOM, so it can be tested without a browser:

```sh
npm run smoke    # headless test of every mechanic (no browser needed)
npm run build    # production build to dist/
npm run shots    # build first; plays the opening in headless Chromium,
                 # writes docs/*.png, fails on any page error
```

## Where it goes from here

This slice is the proof of the core loop. The full structure climbs through
the layers of the ancient world — drowned cities, a desert of forgotten
temples, the slopes of the world-mountain — each capped by a member of the
pantheon who tries to talk, tempt, or force the pair back onto their fated
path. The finale is a genuine two-player choice about what defying fate is
worth, because her thread is tangled with his ending — and the two players may
not agree. That disagreement is the point.
