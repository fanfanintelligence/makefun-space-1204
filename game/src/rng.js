// rng.js — tiny deterministic pseudo-random generator and helpers.
// Every procedural layout in Cartograph flows from an Rng so screenshots and
// demo replays are byte-stable for a given seed.

export class Rng {
  constructor(seed) {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  // mulberry32: fast, good enough for level layout.
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + this.next() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  chance(p) {
    return this.next() < p;
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length) % list.length];
  }

  sign() {
    return this.chance(0.5) ? -1 : 1;
  }

  // bagger draws without repeats until the pool is exhausted, then reshuffles
  // (never handing back the same entry twice across a reshuffle boundary).
  bagger(pool) {
    let bag = [];
    let last = -1;
    return () => {
      if (!bag.length) {
        bag = this.shuffle(pool.map((_, i) => i));
        if (bag[0] === last && bag.length > 1) {
          [bag[0], bag[1]] = [bag[1], bag[0]];
        }
      }
      last = bag.shift();
      return pool[last];
    };
  }

  shuffle(list) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

// String seeds hash to a 32-bit int so sector labels can seed their own worlds.
export function seedFromString(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
