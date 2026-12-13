/* Seeded random numbers.
   Everything in this app is driven by a text seed, never by Math.random(), so a
   village can be re-created, shared and replayed. Same seed, same stream.

   Implementation: xmur3 string hash to fold the seed into a 32-bit integer,
   mulberry32 as the generator – small, fast and good enough for storytelling. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});

  /** xmur3 hash: turns any string into a 32-bit unsigned integer. */
  function hash(str) {
    const s = String(str);
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return h >>> 0;
  }

  /** mulberry32: returns a closure producing floats in [0, 1). */
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class Rng {
    constructor(seed) {
      this.seed = String(seed);
      this._next = mulberry32(hash(this.seed));
    }

    /** Next float in [0, 1). */
    float() { return this._next(); }

    /** Uniform integer in the inclusive range [min, max]. */
    int(min, max) { return min + Math.floor(this._next() * (max - min + 1)); }

    /** True with probability p. */
    chance(p) { return this._next() < p; }

    /** Uniform element of a list. */
    pick(list) { return list[Math.floor(this._next() * list.length)]; }

    /** n distinct elements, without replacement (fewer if the list is shorter). */
    sample(list, n) {
      const pool = list.slice(), out = [];
      while (out.length < n && pool.length) {
        out.push(pool.splice(Math.floor(this._next() * pool.length), 1)[0]);
      }
      return out;
    }

    /** New shuffled array (Fisher–Yates); the input is left untouched. */
    shuffle(list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(this._next() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }

    /** Draws from [[value, weight], ...] honouring the weights. */
    weighted(pairs) {
      const total = pairs.reduce((sum, p) => sum + p[1], 0);
      let r = this._next() * total;
      for (const p of pairs) { r -= p[1]; if (r <= 0) return p[0]; }
      return pairs[pairs.length - 1][0];
    }

    /**
     * Draws n distinct items, each draw weighted, without replacement.
     * items: list of objects; weightKey names the field holding the weight
     * (default 'w'). Rare items can still show up – they just take longer –
     * and a list shorter than n simply returns everything.
     */
    weightedSample(items, n, weightKey) {
      const key = weightKey || 'w';
      const pool = items.slice();
      const out = [];
      while (out.length < n && pool.length) {
        const total = pool.reduce((sum, item) => sum + item[key], 0);
        let r = this._next() * total;
        let chosen = pool.length - 1;
        for (let i = 0; i < pool.length; i++) {
          r -= pool[i][key];
          if (r <= 0) { chosen = i; break; }
        }
        out.push(pool.splice(chosen, 1)[0]);
      }
      return out;
    }

    /** Independent stream derived from the same seed, e.g. for map layout. */
    fork(tag) { return new Rng(this.seed + '|' + tag); }
  }

  /**
   * Creates a human-friendly seed for the "roll seed" button, e.g. "kormir-bel-4127".
   * This is the one place where real randomness is allowed: it only picks a new
   * seed, it never decides content directly.
   */
  function randomSeed() {
    const syllables = DD.DATA.names.seedSyllables;
    let s = '';
    for (let i = 0; i < 3; i++) s += syllables[Math.floor(Math.random() * syllables.length)];
    return s + '-' + (1000 + Math.floor(Math.random() * 9000));
  }

  DD.Rng = Rng;
  DD.randomSeed = randomSeed;
})(typeof window !== 'undefined' ? window : globalThis);
