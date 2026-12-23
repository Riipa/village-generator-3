/* Rumours: one-liners about living villagers. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});

  const { pickBoth, fillBoth } = DD.util;

  /**
   * Rolls n fresh rumours, each filled with two living villagers, a place and
   * a time of night. Returns { de, en } pairs, so they follow the interface
   * language; saves from before 0.2.0 still hold plain strings.
   */
  function roll(village, rng, n) {
    const S = DD.DATA.stories;
    const adults = DD.people.livingAdults(village);
    const out = [];
    if (!adults.length) return out;
    for (let i = 0; i < n; i++) {
      const a = rng.pick(adults), b = rng.pick(adults);
      out.push(fillBoth(pickBoth(rng, S.rumors), {
        a: a.first, b: b.first, place: pickBoth(rng, S.places), night: pickBoth(rng, S.nights)
      }));
    }
    return out;
  }

  DD.rumors = { roll };
})(typeof window !== 'undefined' ? window : globalThis);
