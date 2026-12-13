/* Playable D&D species.
   One record per species: how the species is called, what the game master should
   know about it, and its life stages in years. Life stages drive the age
   rolls in the generator and the "elder" threshold in the simulation, so an
   elf headman can be 300 while a half-orc is old at 45.
   Species names stay in the data file, not in locale.js, because they are
   content, not interface chrome. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  DD.DATA = DD.DATA || {};
  const bi = DD.util.bi;

  DD.DATA.species = {

    /**
     * Species offered in the "new village" form and used for the minority share.
     * Fields:
     *  name    plural label, used for the village ("Hauptvolk: Elfen")
     *  single  label for one inhabitant ("Elf", "human")
     *  note    one line for the game master, why this species changes the feel
     *  adult   childhood ends here, an adult trade becomes possible
     *  elder   the simulation starts rolling deaths around this age
     *  max     oldest believable age
     *  weight  how often this species appears when a foreign inhabitant is rolled
     *          (humans are skipped unless they are the minority themselves)
     *  trades  trades this species is drawn to; only used when the village
     *          region also allows that trade
     */
    list: [
      {
        id: 'menschen', name: bi('Menschen', 'humans'), single: bi('Mensch', 'human'),
        note: bi('Leben kurz, bauen schnell: ein Dorf aus Menschen verändert sich noch während der Kampagne.',
                 'Short lives, fast building: a human village changes within the campaign.'),
        adult: 16, elder: 55, max: 78, weight: 6, trades: []
      },
      {
        id: 'zwergen', name: bi('Zwergen', 'dwarves'), single: bi('Zwerg', 'dwarf'),
        note: bi('Zwei Jahrhunderte im selben Tal – jede Mine, jeder Gang und jeder Groll ist benannt.',
                 'Two centuries in the same valley: every mine, shaft and grudge has a name.'),
        adult: 40, elder: 140, max: 340, weight: 3, trades: ['schmied', 'bergmann', 'maurer', 'seiler']
      },
      {
        id: 'elfen', name: bi('Elfen', 'elves'), single: bi('Elf', 'elf'),
        note: bi('Erinnern sich an die Gründung des Dorfes aus eigener Anschauung und nennen Zahlen falsch.',
                 'Remember the founding of the village first-hand and get the numbers wrong on purpose.'),
        adult: 110, elder: 520, max: 750, weight: 2, trades: ['jaeger', 'krauterfrau', 'musikant']
      },
      {
        id: 'halblinge', name: bi('Halblinge', 'halflings'), single: bi('Halbling', 'halfling'),
        note: bi('Zählen in Generationen statt Jahren; Gastfreundschaft gilt hier als Gesetz.',
                 'Counts in generations, not years; hospitality counts as law.'),
        adult: 21, elder: 70, max: 150, weight: 3, trades: ['baecker', 'brauer', 'koch', 'kaufmann']
      },
      {
        id: 'gnome', name: bi('Gnome', 'gnomes'), single: bi('Gnom', 'gnome'),
        note: bi('Basteln an Dingen, die niemand bestellt hat, und erklären sie später.',
                 'Tinker with things nobody ordered, then explain them later.'),
        adult: 40, elder: 320, max: 500, weight: 1, trades: ['gelehrter', 'schreiber', 'musikant']
      },
      {
        id: 'halbelfen', name: bi('Halbelfen', 'half-elves'), single: bi('Halbelf/-essin', 'half-elf'),
        note: bi('Weder hier noch dort zu Hause: passen in zwei Dörfer und in keines ganz.',
                 'At home nowhere: fits into two villages and neither one fully.'),
        adult: 25, elder: 130, max: 190, weight: 2, trades: ['musikant', 'kaufmann', 'jaeger']
      },
      {
        id: 'halborcs', name: bi('Halborks', 'half-orcs'), single: bi('Halbork', 'half-orc'),
        note: bi('Kurzes, hartes Leben – wer hier alt wird, hat den Respekt sich erarbeitet.',
                 'Short, hard life: anyone who grows old here earned the respect.'),
        adult: 15, elder: 45, max: 75, weight: 1, trades: ['ritter', 'loehner', 'schmied', 'hirte']
      }
    ],

    /* Species used when a village was created before species existed. */
    defaultSpecies: 'menschen',

    /* Share of the population that belongs to another species.
       The form offers these steps; 10 % is the agreed upper bound. */
    outsiderShares: [
      { value: 0, label: bi('keine', 'none') },
      { value: 0.02, label: bi('Einzelne (2 %)', 'handful (2 %)') },
      { value: 0.05, label: bi('Einige (5 %)', 'a few (5 %)') },
      { value: 0.1, label: bi('Mehrere (10 %)', 'several (10 %)') }
    ],
    defaultOutsider: 0.05,

    /* Hard limit: a village never has a bigger minority than this. */
    maxOutsider: 0.1,

    /* Chance that a villager takes a trade from their species instead of the
       plain regional pool. Keeps the mix believable instead of uniform. */
    tradeBoostChance: 0.35
  };

  /* id -> record, built once so the interface can label stored species ids. */
  DD.DATA.species.byId = {};
  DD.DATA.species.list.forEach(r => { DD.DATA.species.byId[r.id] = r; });
})(typeof window !== 'undefined' ? window : globalThis);
