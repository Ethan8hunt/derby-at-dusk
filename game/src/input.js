// Pointer and keyboard input. Pointer positions are mapped from the page back into the
// game's logical 1280x720 coordinates (the canvas letterboxes to fit the window). Clicks
// are queued as events the loop takes once; movement keys are read as held, so a player
// keeps running while a key is down.
import { VIEW_HEIGHT, VIEW_WIDTH } from './config.js';

export function createInput(canvas) {
  let clicks = [];
  let hovers = { x: -1, y: -1 };
  let keys = [];
  const held = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_WIDTH, rect.height / VIEW_HEIGHT);
    const offsetX = (rect.width - VIEW_WIDTH * scale) / 2;
    const offsetY = (rect.height - VIEW_HEIGHT * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    hovers = toLogical(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event));
  });
  window.addEventListener('keydown', (event) => {
    held.add(event.code);
    if (event.repeat) return;
    keys.push(event.code);
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  return {
    /** The pointer's current logical position, for pass targets. */
    hover() {
      return hovers;
    },
    /** Clicks since the last call, each {x, y} in logical coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    /** Key codes pressed since the last call. */
    takeKeys() {
      const taken = keys;
      keys = [];
      return taken;
    },
    /** True while the key is held down. */
    isHeld(code) {
      return held.has(code);
    },
  };
}
