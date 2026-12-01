// Keyboard and mouse input for STARFORGE.
// Held keys steer; one-shot presses (confirm, pause, mute) are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost or double-counted.
// The mouse steers the ship when it moves; holding the mouse button fires.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const FIRE_KEYS = new Set(['Space']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let fireKey = false;
  let fireMouse = false;
  let mouseX = null;
  let mouseY = null;
  let mouseSeen = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (FIRE_KEYS.has(event.code)) fireKey = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (FIRE_KEYS.has(event.code)) fireKey = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    fireKey = false;
    fireMouse = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    fireMouse = true;
    actions |= ACTION_CONFIRM;
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    mouseSeen = true;
  });
  canvas.addEventListener('pointerup', () => {
    fireMouse = false;
  });

  return {
    /** Horizontal steering: -1 left, 1 right, 0 neither or both. */
    moveX() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** Vertical steering: -1 up, 1 down, 0 neither or both. */
    moveY() {
      return (down ? 1 : 0) - (up ? 1 : 0);
    },
    /** Whether the fire button is held (keyboard or mouse). */
    firing() {
      return fireKey || fireMouse;
    },
    /** Mouse position in logical field coordinates, or null when never moved. */
    mouse() {
      return mouseSeen ? { x: mouseX, y: mouseY } : null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
