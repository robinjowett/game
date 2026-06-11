// DOM overlay: health, belief, dialogue, prompts, title/finale/ending screens.
// Reads game state every frame; writes to the DOM only when something changed.

const ENDINGS = {
  severance: {
    title: 'THE THREAD CUT',
    lines: [
      'The shears are older than the gods, and they do not hesitate.',
      'Lira walks down the mountain unwritten — no measure, no appointed dawn.',
      'Ouran unravels slowly, smiling, into the morning she gets to keep.',
      '"Believe in me once more, little flame — when you tell this story."',
    ],
  },
  acceptance: {
    title: 'THE WOVEN PATH',
    lines: [
      'They leave the shears where they hang, and walk down together.',
      'Lira meets her dawn the way she met everything: on her feet.',
      'The pantheon restores Ouran — and he refuses every prayer ever after,',
      'keeping one small faith for a mortal the Loom finished too soon.',
    ],
  },
  knot: {
    title: 'THE KNOT',
    lines: [
      'They could not agree. So they refused the question.',
      'Two threads, tied into one — not cut, not woven, simply theirs.',
      'The Loom cannot finish a knot. The pantheon calls it vandalism.',
      'Half-mortal, half-forgotten, wholly unwritten: they climb down laughing.',
    ],
  },
};

export class Hud {
  constructor(root) {
    this.root = root;
    this.cache = {};
    this.el = {};
    for (const id of [
      'strands', 'belief-fill', 'belief-warning', 'status', 'dialogue', 'speaker',
      'line', 'prompt', 'chapter-card', 'card-name', 'card-sub', 'fade',
      'title-screen', 'finale', 'finale-lira', 'finale-ouran', 'end-screen',
      'end-title', 'end-lines', 'flash', 'vignette',
    ]) {
      this.el[id] = document.getElementById(id);
    }
  }

  set(id, key, value, apply) {
    const k = `${id}:${key}`;
    if (this.cache[k] === value) return;
    this.cache[k] = value;
    apply(this.el[id], value);
  }

  text(id, value) { this.set(id, 'text', value, (el, v) => { el.textContent = v; }); }
  shown(id, value) { this.set(id, 'shown', value, (el, v) => { el.classList.toggle('hidden', !v); }); }

  showTitle(show) { this.shown('title-screen', show); }

  sync(game) {
    // Lira's strands.
    this.set('strands', 'n', game.lira.strands, (el, n) => {
      el.innerHTML = '';
      for (let i = 0; i < game.lira.maxStrands; i++) {
        const s = document.createElement('span');
        s.className = i < n ? 'strand' : 'strand lost';
        el.appendChild(s);
      }
    });

    // Ouran's belief.
    this.set('belief-fill', 'w', Math.round(game.ouran.power), (el, v) => {
      el.style.width = `${v}%`;
    });
    this.shown('belief-warning', game.ouran.power < 18 && game.state === 'play');

    // Status flags.
    const status = [];
    if (game.eclipse) status.push('ECLIPSE HELD — draining');
    if (game.slowT > 0) status.push(`TIME SLOWED — ${game.slowT.toFixed(1)}s`);
    if (game.calmT > 0) status.push(`STILL AIR — ${game.calmT.toFixed(1)}s`);
    if (game.gust.phase === 'warn') status.push('THE AIR SHIVERS…');
    this.text('status', status.join('   ·   '));

    // Dialogue.
    const msg = game.currentMessage();
    this.shown('dialogue', !!msg);
    if (msg) {
      this.text('speaker', msg.who);
      this.text('line', msg.text);
      this.set('speaker', 'who', msg.who, (el, who) => {
        el.dataset.who = who.startsWith('LIRA') ? 'lira'
          : who.startsWith('OURAN') ? 'ouran' : 'other';
      });
    }

    // Contextual prompt.
    const prompt = game.prompt();
    this.shown('prompt', !!prompt);
    if (prompt) this.text('prompt', prompt);

    // Chapter card.
    this.shown('chapter-card', game.cardTimer > 0 && game.state === 'play');
    this.text('card-name', game.chapter.name);
    this.text('card-sub', game.chapter.subtitle);

    // Overlays.
    this.set('fade', 'a', Math.round(game.fade * 40) / 40, (el, v) => {
      el.style.opacity = v;
    });
    this.set('flash', 'a', Math.round(game.flash * 40) / 40, (el, v) => {
      el.style.opacity = v * 0.8;
    });
    const burn = Math.min(1, game.lira.scorch / 3);
    const dim = game.ouran.dim ? 0.45 : 0;
    this.set('vignette', 'v', `${Math.round(burn * 20)}:${dim}`, (el) => {
      el.style.boxShadow = [
        burn > 0.05 ? `inset 0 0 ${120 * burn}px rgba(255,80,30,${0.55 * burn})` : null,
        dim > 0 ? `inset 0 0 180px rgba(0,0,0,${dim})` : null,
      ].filter(Boolean).join(', ') || 'none';
    });

    // The finale choice panels.
    const inFinale = game.state === 'finale' && game.messages.length === 0;
    this.shown('finale', inFinale);
    if (inFinale) {
      const F = game.finale;
      this.set('finale-lira', 'pick', F.lira, (el, pick) => {
        el.dataset.locked = pick ? '1' : '';
        el.querySelector('.pick').textContent = pick === 'cut' ? 'SHE CHOOSES THE SHEARS'
          : pick === 'weave' ? 'SHE LEAVES IT WOVEN' : 'E — cut the thread     Q — leave it woven';
      });
      this.set('finale-ouran', 'pick', F.ouran, (el, pick) => {
        el.dataset.locked = pick ? '1' : '';
        el.querySelector('.pick').textContent = pick === 'cut' ? 'HE STEADIES HER HAND'
          : pick === 'weave' ? 'HE HOLDS THE WEAVE' : 'I — cut the thread     P — leave it woven';
      });
    }

    // The ending.
    this.shown('end-screen', game.state === 'ended');
    if (game.state === 'ended' && game.ending) {
      const e = ENDINGS[game.ending];
      this.text('end-title', e.title);
      this.set('end-lines', 'e', game.ending, (el) => {
        el.innerHTML = '';
        for (const line of e.lines) {
          const p = document.createElement('p');
          p.textContent = line;
          el.appendChild(p);
        }
      });
    }
  }
}
