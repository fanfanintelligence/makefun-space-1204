// The survey ship: eased throttle, thrust along heading, drag, soft world
// bounds, fuel burn, invulnerability-gated damage, refuelling.

import { SHIP, WORLD } from './config.js';

const BOOST_POWER = 1.8;

export class Ship {
  constructor(x, y, heading = -Math.PI / 2) {
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.vx = 0;
    this.vy = 0;
    this.throttle = 0; // eased 0..1, drives flame, hum, and fuel burn
    this.fuel = SHIP.fuelMax;
    this.hull = SHIP.hullMax;
    this.invuln = 0;   // seconds of hit immunity left
    this.boosting = false;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get alive() {
    return this.hull > 0 && this.fuel > 0;
  }

  /** One physics step. controls: {thrust, brake, turn, boost}. */
  update(dt, controls = {}) {
    const c = controls;
    if (c.turn) this.heading += c.turn * SHIP.turnRate * dt;

    const wantsThrust = Boolean(c.thrust) && this.fuel > 0;
    this.boosting = wantsThrust && Boolean(c.boost) && this.fuel > 0;

    // Throttle eases toward its commanded value so bursts feel weighted.
    const target = wantsThrust ? (this.boosting ? 1 : 0.7) : 0;
    const ease = Math.min(1, dt / SHIP.throttleEase);
    this.throttle += (target - this.throttle) * ease;

    if (wantsThrust) {
      const power = SHIP.accel * this.throttle * (this.boosting ? BOOST_POWER : 1);
      this.vx += Math.cos(this.heading) * power * dt;
      this.vy += Math.sin(this.heading) * power * dt;
      let burn = SHIP.thrustFuelPerSec * this.throttle;
      if (this.boosting) burn += SHIP.boostFuelPerSec * this.throttle;
      this.fuel = Math.max(0, this.fuel - burn * dt);
    }

    if (c.brake) {
      this.vx *= Math.max(0, 1 - 2.5 * dt);
      this.vy *= Math.max(0, 1 - 2.5 * dt);
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    this.vx *= drag;
    this.vy *= drag;

    const sp = this.speed;
    if (sp > SHIP.maxSpeed) {
      const k = SHIP.maxSpeed / sp;
      this.vx *= k;
      this.vy *= k;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.bounce();

    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
  }

  /** Soft walls: clamp to the world and absorb a share of the impact speed. */
  bounce() {
    const r = SHIP.radius;
    const SOFT = 0.45;
    if (this.x < r) { this.x = r; this.vx = Math.abs(this.vx) * SOFT; }
    if (this.x > WORLD.w - r) { this.x = WORLD.w - r; this.vx = -Math.abs(this.vx) * SOFT; }
    if (this.y < r) { this.y = r; this.vy = Math.abs(this.vy) * SOFT; }
    if (this.y > WORLD.h - r) { this.y = WORLD.h - r; this.vy = -Math.abs(this.vy) * SOFT; }
  }

  /** Apply a hit; gated by the invulnerability window. True = lethal. */
  damage(amount) {
    if (this.invuln > 0 || this.hull <= 0) return false;
    this.hull = Math.max(0, this.hull - amount);
    this.invuln = SHIP.invulnSec;
    return this.hull === 0;
  }

  /** Top up fuel at a station, clamped to tank capacity. */
  refuel(amount) {
    this.fuel = Math.min(SHIP.fuelMax, this.fuel + amount);
  }

  /** True when the tanks are dry enough that the next burn is your last. */
  get fuelCritical() {
    return this.fuel > 0 && this.fuel <= SHIP.fuelMax * 0.15;
  }

  /** Respawn-ready state for a new run at the given start point. */
  reset(x, y, heading) {
    this.x = x;
    this.y = y;
    this.heading = heading;
    this.vx = 0;
    this.vy = 0;
    this.throttle = 0;
    this.fuel = SHIP.fuelMax;
    this.hull = SHIP.hullMax;
    this.invuln = 0;
  }
}
