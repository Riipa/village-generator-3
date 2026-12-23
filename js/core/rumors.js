/* Rumours: one-liners about living villagers. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});

  /**
   * Rolls n fresh rumours, each filled with two living villagers, a place and
   * a time of night. Returns plain strings in the current language.
   */
  function roll(village, rng, n) {
    const lang = DD.locale.getLang();
    const S = DD.DATA.stories;
    const adults = DD.people.livingAdults(village);
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = rng.pick(adults), b = rng.pick(adults);
      out.push(DD.quests.fill(rng.pick(S.rumors[lang]), {
        a: a.first, b: b.first,
        place: rng.pick(S.places[lang]),
        night: rng.pick(S.nights[lang])
      }));
    }
    return out;
  }

  DD.rumors = { roll };
})(typeof window !== 'undefined' ? window : globalThis);
