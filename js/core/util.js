/* Small helpers shared by the core and the interface. Loaded first in the core
   block; DD.util.bi is defined earlier, by the data file names.js. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});

  /** Clamps a number into the inclusive range [lo, hi]. */
  function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }

  /** "First Surname" of an inhabitant record. */
  function fullName(person) { return person.first + ' ' + person.surname; }

  /** Inhabitant by id, null when missing. */
  function findPerson(village, id) { return village.npcs.find(n => n.id === id) || null; }

  /** Full name by id, "?" when the id is unknown. */
  function nameOf(village, id) {
    const person = findPerson(village, id);
    return person ? fullName(person) : '?';
  }

  /**
   * Replaces {placeholders} in one string. A value may be a bilingual
   * { de, en } pair; lang picks the side that belongs into this sentence.
   */
  function fill(str, map, lang) {
    return String(str).replace(/\{(\w+)\}/g, (token, key) => {
      const value = map[key];
      if (value == null) return token;
      return typeof value === 'object' ? value[lang] : value;
    });
  }

  /** Fills both sides of a bilingual template. */
  function fillBoth(template, map) {
    return { de: fill(template.de, map, 'de'), en: fill(template.en, map, 'en') };
  }

  /** Draws the same entry from two parallel lists { de: [...], en: [...] }. */
  function pickBoth(rng, lists) {
    const i = rng.int(0, lists.de.length - 1);
    return { de: lists.de[i], en: lists.en[i] };
  }

  DD.util = Object.assign(DD.util || {}, {
    clamp, fullName, findPerson, nameOf, fill, fillBoth, pickBoth
  });
})(typeof window !== 'undefined' ? window : globalThis);
