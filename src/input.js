// Keyboard input shared by both players (one keyboard, couch co-op).
// Player 1 (Lira):  WASD move, Space jump, E interact, hold Q to pray.
// Player 2 (Ouran): Arrows drift, I eclipse, O raise, P slow time, L still air.

const GAME_KEYS = new Set([
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space', 'KeyE', 'KeyQ',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyI', 'KeyO', 'KeyP', 'KeyL',
  'Enter', 'KeyR', 'Digit1', 'Digit2', 'Digit3',
]);

export function createInput(target) {
  const down = new Set();
  const pressed = new Set();

  if (target) {
    target.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) pressed.add(e.code);
      down.add(e.code);
    });
    target.addEventListener('keyup', (e) => {
      down.delete(e.code);
    });
    target.addEventListener('blur', () => {
      down.clear();
    });
  }

  return {
    isDown: (code) => down.has(code),
    wasPressed: (code) => pressed.has(code),
    // Test harnesses can inject input through these.
    press(code) { pressed.add(code); down.add(code); },
    release(code) { down.delete(code); },
    endFrame() { pressed.clear(); },
  };
}
