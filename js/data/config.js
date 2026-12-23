/* Balance data: numbers that shape how a village is rolled and how the
   simulation behaves. No logic here, only tunable values. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  DD.DATA = DD.DATA || {};

  DD.DATA.config = {

    /* Village size classes.
       houses/pop: baseline for the form – picking a size fills both numbers in,
                   the user may still override them
       essential/extra: how many public buildings are rolled
       feuds/quests/rumors: starting counts
       meters: base values for morale, supply, security, faith, noble favour */
    sizeProfiles: {
      weiler:       { houses: 6,  pop: 24,  essential: 4,  extra: 2, quests: 3, rumors: 3, meters: [45, 55, 35, 55, 30], label: { de: 'Weiler', en: 'hamlet' } },
      dorf:         { houses: 14, pop: 58,  essential: 6,  extra: 4, quests: 4, rumors: 4, meters: [55, 60, 45, 55, 40], label: { de: 'Dorf', en: 'village' } },
      groesserdorf: { houses: 24, pop: 105, essential: 8,  extra: 6, quests: 5, rumors: 5, meters: [55, 65, 50, 50, 45], label: { de: 'Größeres Dorf', en: 'large village' } },
      flecken:      { houses: 34, pop: 160, essential: 10, extra: 9, quests: 6, rumors: 6, meters: [60, 70, 60, 45, 55], label: { de: 'Flecken', en: 'small town' } }
    },

    /* Tone modifiers: meter shifts plus chances for conflict and secrets. */
    toneModifiers: {
      gemuetlich: { morale: 10, supply: 5, security: 5, feudChance: 0.5, secretChance: 0.35, label: { de: 'Gemütlich', en: 'cosy' } },
      angekratzt: { morale: 0, supply: 0, security: -5, feudChance: 1.0, secretChance: 0.6, label: { de: 'Angekratzt', en: 'strained' } },
      duester: { morale: -15, supply: -10, security: -15, feudChance: 1.6, secretChance: 0.85, label: { de: 'Düster', en: 'grim' } }
    },

    /* Regions offered in the form, with the labels used in prose. */
    regions: {
      wald: { label: { de: 'Wald', en: 'woodland' } },
      fluss: { label: { de: 'Flussland', en: 'riverland' } },
      huegel: { label: { de: 'Hügelland', en: 'foothills' } },
      gebirge: { label: { de: 'Gebirge', en: 'mountains' } },
      kueste: { label: { de: 'Küste', en: 'coast' } },
      moor: { label: { de: 'Moor', en: 'moor' } }
    },

    /* Household size [members, weight]; the head plus partner plus children. */
    householdSizes: [[1, 3], [2, 5], [3, 6], [4, 4], [5, 2], [6, 1]],

    /* Chances used while populating one household. */
    householdOdds: {
      sameSurnameChance: 0.15,   /* household shares the name of an earlier one */
      partnerChance: 0.6,        /* a second adult lives here */
      partnerOwnTradeChance: 0.5,/* partner has a trade instead of being homemaker */
      childChance: 0.7           /* extra members are children, else single adults */
    },

    /* Personal statistics. */
    statWeights: {
      influence: [[0, 5], [1, 4], [2, 2], [3, 1]],
      wealth: [[0, 5], [1, 3], [2, 1]]
    },

    /* Where people spend their evenings; drives tavern regulars. */
    favouritePlaces: [['tavern', 6], ['well', 2], ['chapel', 2], ['square', 2], ['field', 1]],

    /* Relation counts as a share of the adult population. */
    relationMix: {
      friend: 0.5, feud: 0.18, debt: 0.2, patron: 0.1, mentor: 0.08, romance: 0.1, suspicion: 0.12
    },
    /* Relation types that become harsher the more the tone is grim. */
    conflictTypes: ['feud', 'suspicion'],

    /* Upper bound for the relations of one type. */
    relationAttempts: 300,

    /* Tavern: tables scale with the number of houses. */
    tavernTables: { min: 3, max: 6, housesPerTable: 3 },
    /* Regulars at the tables: clamp(pop / 9, 3, 7) */
    regulars: { min: 3, max: 7, perPopulation: 9 },

    /* Menu rolls per category [min, max]; mains are the generous category. */
    menuCounts: { main: [4, 6], other: [2, 3] },
    drinkCount: 5,
    roomCount: [2, 4],
    houseRuleCount: 3,
    /* Price surcharge per tone, in copper pieces. */
    priceModifier: { gemuetlich: 0, angekratzt: 0, duester: 1 },

    /* Daily simulation chances. Lists hold one value per level of
       intervention (0 = off, 1 = flavour, 2 = living world). */
    simTuning: {
      meterDrift: [0, 1, 2],       /* pull back towards the village's normal state per day */
      secondRelationChance: 0.5,   /* one relation beat a day, sometimes two */
      weatherChance: 0.45,
      questChance: [0, 0.06, 0.12],
      rumorChance: [0, 0.25, 0.4], /* the rumours of the village are replaced */
      lifeEventChance: 0.16,       /* living world only */
      festivalChance: 0.08         /* living world only */
    },

    /* What each life event does to the village meters. */
    lifeEventMeters: {
      death: { morale: -8, faith: -2 },
      birth: { morale: 5 },
      arrival: { morale: 3 },
      departure: { supply: -2 },
      build: { morale: 4 },
      fire: { supply: -8, morale: -6, security: -3 },
      fair: { supply: 6, morale: 5 },
      noble: { noble: -6, morale: -4 },
      blight: { supply: -12, morale: -6 }
    },

    /* Map layout: village street runs horizontally between these x values. */
    map: {
      width: 600, height: 380,
      roadY: 225, rowTop: 150, rowBottom: 300,
      marginX: 16, jitterY: 14, jitterX: 6,
      buildingBandY: 210, buildingBandStep: 26
    },

    /* Chronicle keeps at most this many entries per village. */
    chronicleLimit: 600
  };
})(typeof window !== 'undefined' ? window : globalThis);
