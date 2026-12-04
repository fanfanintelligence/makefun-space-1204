// Deterministic PRNG (mulberry32) plus convenience draw helpers.

export class Rng {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  // Core mulberry32 step -> float in [0, 1).
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Float in [min, max).
  range(min, max) {
    return min + (max - min) * this.next();
  }

  // Integer in [min, max] inclusive.
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  chance(p) {
    return this.next() < p;
  }

  pick(arr) {
    return arr[Math.floor(this.next() * arr.length)];
  }

  sign() {
    return this.next() < 0.5 ? -1 : 1;
  }

  // Fisher-Yates, in place, returns the array.
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  // Draw-without-repeats: hands out the whole pool in shuffled order,
  // reshuffles when exhausted, and guarantees the item spanning a
  // reshuffle boundary is never the same twice in a row.
  bagger(pool) {
    const items = pool.slice();
    let bag = [];
    let last = null;
    return () => {
      if (bag.length === 0) {
        do {
          this.shuffle(items);
        } while (items.length > 1 && last !== null && items[0] === last);
        bag = items.slice();
      }
      const val = bag.pop();
      last = val;
      return val;
    };
  }
}
