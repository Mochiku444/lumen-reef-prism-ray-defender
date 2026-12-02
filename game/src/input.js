// Keyboard, mouse and touch input for the Prism Ray.
// One job: turn raw events into one plain input state the game reads.

export function createInput(canvas) {
  const state = {
    left: false, right: false, up: false, down: false,
    firing: false,
    pointerActive: false, pointerX: 0, pointerY: 0,
    pausePressed: false, confirmPressed: false,
  };

  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function onKeyDown(event) {
    const mapped = keyMap[event.code];
    if (mapped) { state[mapped] = true; event.preventDefault(); }
    if (event.code === 'Space') { state.firing = true; state.confirmPressed = true; event.preventDefault(); }
    if (event.code === 'Enter') state.confirmPressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') state.pausePressed = true;
  }

  function onKeyUp(event) {
    const mapped = keyMap[event.code];
    if (mapped) state[mapped] = false;
    if (event.code === 'Space') state.firing = false;
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    state.pointerX = (event.clientX - rect.left) / rect.width;
    state.pointerY = (event.clientY - rect.top) / rect.height;
  }

  function onPointerDown(event) {
    state.pointerActive = true;
    state.firing = true;
    state.confirmPressed = true;
    pointerPosition(event);
    canvas.setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event) {
    if (state.pointerActive || event.pointerType === 'mouse') pointerPosition(event);
    if (event.pointerType === 'mouse' && event.buttons > 0) state.firing = true;
  }

  function onPointerUp() {
    state.pointerActive = false;
    state.firing = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // Edge-triggered flags are consumed once per frame by the game loop.
  function consumePause() { const v = state.pausePressed; state.pausePressed = false; return v; }
  function consumeConfirm() { const v = state.confirmPressed; state.confirmPressed = false; return v; }

  return { state, consumePause, consumeConfirm };
}
