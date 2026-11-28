// Keyboard and mouse input: jump on Space / ArrowUp / click, duck while ArrowDown
// is held, confirm on Enter / Space / click, pause on P or Escape, restart on R.

export const ACTION_JUMP = 1;
export const ACTION_DUCK = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_RESTART = 16;

export function createInput(canvas) {
  const held = new Set();
  let pressed = 0;

  function press(code) {
    if (!held.has(code)) pressed |= code;
    held.add(code);
  }

  function keyName(event) {
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') return ACTION_JUMP;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') return ACTION_DUCK;
    if (event.code === 'Enter') return ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') return ACTION_PAUSE;
    if (event.code === 'KeyR') return ACTION_RESTART;
    return 0;
  }

  window.addEventListener('keydown', (event) => {
    const code = keyName(event);
    if (code) {
      event.preventDefault();
      press(code);
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(keyName(event));
  });
  // A click is a jump while playing and a confirm on the title / end screens.
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    press(ACTION_JUMP | ACTION_CONFIRM);
  });
  // Losing the window clears held keys so the turkey never ducks forever.
  window.addEventListener('blur', () => held.clear());

  return {
    /** Jump held this frame (edge-triggered: true once per press). */
    jumpPressed() {
      return (pressed & ACTION_JUMP) !== 0;
    },
    duckHeld() {
      return held.has(ACTION_DUCK);
    },
    /** All edge-triggered actions since the last call, then cleared. */
    takeActions() {
      const out = pressed;
      pressed = 0;
      return out;
    },
  };
}
