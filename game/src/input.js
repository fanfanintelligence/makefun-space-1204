// input.js — keyboard and mouse state, normalised once per frame for the
// ship, scanner and UI screens. Keys: WASD/arrows thrust+turn, Space scan,
// Shift boost; the mouse aims the cutter and sets waypoints.

export function createInput(canvas) {
  const state = {
    thrust: false,
    boost: false,
    turnLeft: false,
    turnRight: false,
    scan: false,
    aim: null,            // world point the mouse aims at (filled by main.js)
    aimScreen: null,      // raw canvas pixels
    clicked: false,
    enterPressed: false,
    restartPressed: false,
    mutePressed: false,
  };

  const keyMap = new Map([
    ['KeyW', 'thrust'], ['ArrowUp', 'thrust'],
    ['ShiftLeft', 'boost'], ['ShiftRight', 'boost'],
    ['KeyA', 'turnLeft'], ['ArrowLeft', 'turnLeft'],
    ['KeyD', 'turnRight'], ['ArrowRight', 'turnRight'],
    ['KeyQ', 'turnLeft'], ['KeyE', 'turnRight'],
    ['Space', 'scan'],
  ]);

  window.addEventListener('keydown', (event) => {
    const mapped = keyMap.get(event.code);
    if (mapped) {
      state[mapped] = true;
      if (event.code === 'Space') event.preventDefault();
    }
    if (event.code === 'Enter' || event.code === 'NumpadEnter') state.enterPressed = true;
    if (event.code === 'KeyR') state.restartPressed = true;
    if (event.code === 'KeyM') state.mutePressed = true;
  });

  window.addEventListener('keyup', (event) => {
    const mapped = keyMap.get(event.code);
    if (mapped) state[mapped] = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.aimScreen = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });

  canvas.addEventListener('mousedown', () => {
    state.clicked = true;
    canvas.focus();
  });

  window.addEventListener('blur', () => {
    state.thrust = false;
    state.boost = false;
    state.turnLeft = false;
    state.turnRight = false;
    state.scan = false;
  });

  return state;
}

// consumeClicks clears the one-shot flags after main.js has read them.
export function consumeClicks(state) {
  const out = { clicked: state.clicked, enter: state.enterPressed, restart: state.restartPressed, mute: state.mutePressed };
  state.clicked = false;
  state.enterPressed = false;
  state.restartPressed = false;
  state.mutePressed = false;
  return out;
}
