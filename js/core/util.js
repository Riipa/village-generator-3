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

  DD.util = Object.assign(DD.util || {}, { clamp, fullName, findPerson, nameOf });
})(typeof window !== 'undefined' ? window : globalThis);
