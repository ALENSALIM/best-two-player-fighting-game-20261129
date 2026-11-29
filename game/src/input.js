// Cinder Clash — input.js
// Keyboard (both players on one keyboard) and mouse. Keeps a held-key set plus
// an edge-triggered "pressed this tick" queue the game loop consumes once per
// logic frame, so a tap is never eaten by the frame rate.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  light: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  light: 'Comma',
  heavy: 'Period',
  special: 'Slash',
};

// Keys the game owns: the browser must not scroll or act on them.
const GAME_CODES = new Set([
  ...Object.values(P1_KEYS),
  ...Object.values(P2_KEYS),
  'Enter',
  'KeyP',
  'KeyM',
  'KeyR',
  'Space',
]);

export function createInput() {
  const held = new Set();
  const pressedQueue = [];
  let onTap = null; // (code) => void, for menu keys handled outside the loop
  let onClick = null; // (x, y) => void, canvas clicks in stage coordinates

  function keyDown(event) {
    if (!GAME_CODES.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    pressedQueue.push(event.code);
    if (onTap) onTap(event.code);
  }

  function keyUp(event) {
    held.delete(event.code);
  }

  function blur() {
    held.clear();
    pressedQueue.length = 0;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', blur);

  const input = {
    held,
    // Drain the edge queue: returns every code pressed since the last call.
    drainPressed() {
      if (pressedQueue.length === 0) return [];
      const out = pressedQueue.slice();
      pressedQueue.length = 0;
      return out;
    },
    isHeld(code) {
      return held.has(code);
    },
    // Read one player's intent from the held set. `toward` is +1 when the
    // opponent stands to the right, -1 when to the left.
    readFighter(keys, toward) {
      const left = held.has(keys.left);
      const right = held.has(keys.right);
      let walk = 0;
      if (left && !right) walk = -1;
      if (right && !left) walk = 1;
      // Holding toward the opponent while blocking does nothing: that is the
      // wrong way to block, and the block key alone does not save you.
      const holdingToward = (toward === 1 && right) || (toward === -1 && left);
      return {
        walk,
        jump: held.has(keys.jump),
        block: held.has(keys.block) && !holdingToward,
        light: held.has(keys.light),
        heavy: held.has(keys.heavy),
        special: held.has(keys.special),
      };
    },
    setTapHandler(fn) {
      onTap = fn;
    },
    setClickHandler(fn) {
      onClick = fn;
    },
    attachClicks(canvas) {
      canvas.addEventListener('pointerdown', (event) => {
        if (!onClick) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 1280;
        const y = ((event.clientY - rect.top) / rect.height) * 720;
        onClick(x, y);
      });
    },
    destroy() {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
    },
  };
  return input;
}
