// Semi-Newtonian survey cutter: eased throttle, drag, speed cap, fuel burn.

import { SHIP, WORLD } from './config.js';

export class Ship {
  constructor(x, y, heading = -Math.PI / 2) {
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.vx = 0;
    this.vy = 0;
    this.throttle = 0;        // eased actual throttle [0..1]
    this.boosting = false;
    this.fuel = SHIP.fuelMax;
    this.hull = SHIP.hullMax;
    this.invuln = 0;          // seconds of damage immunity remaining
    this.hitFlash = 0;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // input: { thrust: bool, boost: bool, turn: -1|0|1 }
  step(dt, input) {
    // Turning.
    const turn = input.turn || 0;
    this.heading += turn * SHIP.turnRate * dt;

    // Throttle eases toward the commanded value (0 or 1); zero fuel grounds it.
    const outOfFuel = this.fuel <= 0;
    const command = input.thrust && !outOfFuel ? 1 : 0;
    this.boosting = Boolean(input.boost && !outOfFuel && input.thrust && this.fuel > 0);
    const ease = SHIP.throttleEase * dt;
    if (this.throttle < command) this.throttle = Math.min(command, this.throttle + ease);
    else if (this.throttle > command) this.throttle = Math.max(command, this.throttle - ease);

    // Acceleration along heading plus drag.
    if (this.throttle > 0.02) {
      const power = SHIP.accel * this.throttle * (this.boosting ? 1.8 : 1);
      this.vx += Math.cos(this.heading) * power * dt;
      this.vy += Math.sin(this.heading) * power * dt;

      const burn = (this.boosting ? SHIP.boostFuelPerSec : SHIP.thrustFuelPerSec) * this.throttle;
      this.fuel = Math.max(0, this.fuel - burn * dt);
    }
    const drag = 1 - Math.min(1, SHIP.drag * dt);
    this.vx *= drag;
    this.vy *= drag;

    // Hard speed cap.
    const sp = this.speed();
    if (sp > SHIP.maxSpeed) {
      const k = SHIP.maxSpeed / sp;
      this.vx *= k;
      this.vy *= k;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Soft world bounds: bounce back inward.
    if (this.x < SHIP.radius) { this.x = SHIP.radius; this.vx = Math.abs(this.vx) * 0.5; }
    if (this.x > WORLD.w - SHIP.radius) { this.x = WORLD.w - SHIP.radius; this.vx = -Math.abs(this.vx) * 0.5; }
    if (this.y < SHIP.radius) { this.y = SHIP.radius; this.vy = Math.abs(this.vy) * 0.5; }
    if (this.y > WORLD.h - SHIP.radius) { this.y = WORLD.h - SHIP.radius; this.vy = -Math.abs(this.vy) * 0.5; }

    if (this.invuln > 0) this.invuln -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
  }

  // Returns true if damage actually landed (not blocked by i-frames).
  damage(amount) {
    if (this.invuln > 0) return false;
    this.hull = Math.max(0, this.hull - amount);
    this.invuln = SHIP.invulnSec;
    this.hitFlash = 0.35;
    return true;
  }

  refuel(amount) {
    const before = this.fuel;
    this.fuel = Math.min(SHIP.fuelMax, this.fuel + amount);
    return this.fuel - before;
  }
}
