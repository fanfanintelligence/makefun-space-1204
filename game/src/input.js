// Keyboard/mouse capture. Keys is the held set for continuous controls;
// pressed is a one-shot set (edge trigger) drained once per frame by endFrame().

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: canvas.width / 2, y: canvas.height / 2, down: false };

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if (k === 'tab' || k === ' ' || k.startsWith('arrow')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - r.left;
      this.mouse.y = e.clientY - r.top;
    });
    canvas.addEventListener('mousedown', () => { this.mouse.down = true; });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  /** Frame's control snapshot: held axes plus edge-triggered commands. */
  read() {
    return {
      thrust: this.keys.has('w') || this.keys.has('arrowup'),
      brake: this.keys.has('s') || this.keys.has('arrowdown'),
      turn: (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0)
          - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0),
      boost: this.keys.has('shift'),
      scan: this.keys.has('e'),
      chart: this.pressed.has('tab'),
      pause: this.pressed.has('escape') || this.pressed.has('p'),
      begin: this.pressed.has('enter'),
      restart: this.pressed.has('r'),
      mute: this.pressed.has('m'),
    };
  }

  /** Drain edge-triggered keys; call once at the end of each frame. */
  endFrame() {
    this.pressed.clear();
  }
}
