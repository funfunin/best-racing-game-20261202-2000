// Verge Racers: keyboard (and on-screen buttons) input.
// Arrows/WASD drive, Space handbrakes, R resets to the road, P/Esc pauses.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_BACK = 4;
export const ACTION_RESET = 8;

/** Keys the game listens to. */
const DRIVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'];

export function createInput() {
  const held = new Set();
  let actions = 0;
  const onKeyDown = (e) => {
    if (DRIVE_KEYS.includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === 'Enter' || e.code === 'Space') actions |= ACTION_CONFIRM;
    if (e.code === 'KeyP' || e.code === 'Escape') actions |= ACTION_PAUSE;
    if (e.code === 'KeyM') actions |= ACTION_BACK;
    if (e.code === 'KeyR') actions |= ACTION_RESET;
  };
  const onKeyUp = (e) => { held.delete(e.code); };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => held.clear());

  return {
    /** Driving input for this frame, -1..1 each. */
    drive() {
      const up = held.has('ArrowUp') || held.has('KeyW');
      const down = held.has('ArrowDown') || held.has('KeyS');
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      return {
        throttle: up ? 1 : 0,
        brake: down ? 1 : 0,
        steer: (left ? -1 : 0) + (right ? 1 : 0),
        handbrake: held.has('Space'),
      };
    },
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    isDown(code) { return held.has(code); },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
