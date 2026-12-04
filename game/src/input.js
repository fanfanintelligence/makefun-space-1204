// Keyboard + optional mouse-aim input.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();     // one-shot presses consumed per frame
    this.mouse = { x: 640, y: 400, down: false, active: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'Tab'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.active = true;
    });
    canvas.addEventListener('mousedown', () => { this.mouse.down = true; });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  // Consolidated control state for one simulation step.
  read() {
    const k = this.keys;
    return {
      thrust: k.has('KeyW') || k.has('ArrowUp'),
      brake: k.has('KeyS') || k.has('ArrowDown'),
      turn: (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0),
      boost: k.has('ShiftLeft') || k.has('ShiftRight'),
      scan: k.has('Space'),
      restart: this.pressed.has('KeyR'),
      mute: this.pressed.has('KeyM'),
      begin: this.pressed.has('Enter'),
    };
  }

  endFrame() {
    this.pressed.clear();
  }
}
