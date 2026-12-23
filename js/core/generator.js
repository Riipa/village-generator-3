/* Village generator: turns a seed plus a few options into a full village object.
   Pure logic – no DOM, no React – so it also runs under Node for testing.

   generateVillage() reads top to bottom as a list of steps. All steps draw from
   one random stream, so their order is part of the result: moving a step or
   adding a draw changes what every existing seed produces. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { clamp, fullName } = DD.util;
  const P = DD.people;
  const cfg = () => DD.DATA.config;
  const names = () => DD.DATA.names;
  const soc = () => DD.DATA.society;
  const speciesData = () => DD.DATA.species;

  /**
   * Builds a village name: either one of the ready-made names (55 % chance)
   * or a composition of prefix + root + suffix from the data files.
   */
  function composeVillageName(rng) {
    const lang = DD.locale.getLang();
    const N = names();
    if (rng.chance(0.55)) return rng.pick(N.villageNames[lang]);
    const prefix = rng.pick(N.namePrefixes[lang]);
    const stem = rng.pick(N.nameStems[lang]);
    const suffix = rng.weighted(N.nameSuffixes[lang]);
    /* English prefixes bring their own space, hyphenated German ones attach
       directly ("Alt-" + "Rehdorf"). */
    const joiner = prefix ? (/[-\u2013]$/.test(prefix) ? '' : ' ') : '';
    return prefix + joiner + stem + suffix;
  }

  /**
   * Scatter plot for a street village: two rows of buildings along a road,
   * each point jittered so the map does not look like a grid.
   */
  function layout(rng, count) {
    const M = cfg().map;
    const span = M.width - 2 * M.marginX;
    const step = Math.floor(span / Math.ceil(count / 2));
    const points = [];
    for (let i = 0; i < count; i++) {
      const along = M.marginX + 24 + Math.floor(i / 2) * step;
      points.push({
        x: clamp(along + rng.int(-M.jitterX, M.jitterX), M.marginX, M.width - M.marginX),
        y: (i % 2 ? M.rowBottom : M.rowTop) + rng.int(-M.jitterY, M.jitterY)
      });
    }
    return points;
  }

  /** Fills in defaults and clamps everything the caller may have set. */
  function resolveOptions(opts) {
    const o = Object.assign({
      seed: 'beispiel', size: 'dorf', region: 'wald', tone: 'angekratzt',
      houses: null, pop: null, species: null, outsider: null, name: ''
    }, opts || {});
    const C = cfg(), S = speciesData();
    const profile = C.sizeProfiles[o.size] || C.sizeProfiles.dorf;
    /* The size class sets the baseline, the form may still override it. */
    const houses = Math.round(clamp(o.houses == null ? profile.houses : o.houses, 3, 60));
    return {
      seed: String(o.seed), name: o.name, size: o.size, region: o.region, tone: o.tone,
      profile,
      toneProfile: C.toneModifiers[o.tone] || C.toneModifiers.angekratzt,
      species: P.speciesById(o.species),
      /* Contract: a village never has more than 10 % inhabitants of other species. */
      outsiderShare: clamp(o.outsider == null ? S.defaultOutsider : Number(o.outsider), 0, S.maxOutsider),
      houses,
      pop: Math.round(clamp(o.pop == null ? profile.pop : o.pop, houses, 400))
    };
  }

  /** Starting values for morale, supply and the other meters, near the baseline. */
  function rollMeters(rng, base) {
    const spread = { morale: 5, supply: 5, security: 5, faith: 8, noble: 8 };
    const meters = {};
    Object.keys(spread).forEach(key => {
      meters[key] = clamp(base[key] + rng.int(-spread[key], spread[key]), 5, 95);
    });
    return meters;
  }

  /**
   * Which households belong to another species?
   * The budget counts inhabitants: the requested share of the population,
   * rounded down, so the cap from the species data can never be exceeded.
   * Households are visited in a shuffled order and marked foreign only while
   * the whole family still fits into the budget – families keep one species, the
   * total stays at or below the request, and which species shows up follows how
   * common it is.
   * Returns { plan, room }: one species record or null per household, and the
   * places left over for single newcomers.
   */
  function planForeigners(rng, sizes, budget, mainSpecies) {
    const plan = new Array(sizes.length).fill(null);
    let room = budget;
    if (room > 0 && speciesData().list.length > 1) {
      rng.sample(sizes.map((_, i) => i), sizes.length).forEach(i => {
        if (sizes[i] > room) return;
        plan[i] = P.rollOtherSpecies(rng, mainSpecies.id);
        room -= sizes[i];
      });
    }
    return { plan, room };
  }

  /** Rolls all houses together with the people living in them. */
  function populate(rng, o, trades) {
    const C = cfg(), odds = C.householdOdds;
    const lang = DD.locale.getLang();
    const plots = layout(rng, o.houses);
    const takenSurnames = new Set();
    const houses = [], npcs = [];

    const moveIn = (house, person) => {
      const npc = P.rollPerson(rng, Object.assign({
        id: 'p' + (npcs.length + 1), surname: house.surname, houseId: house.id,
        secretChance: o.toneProfile.secretChance
      }, person));
      npcs.push(npc);
      house.members.push(npc.id);
      return npc;
    };

    /* Household sizes are drawn up front so the foreign budget can be planned
       around them: a family only starts under another species when the whole
       family still fits into the share that was asked for. */
    const sizes = [];
    for (let h = 0; h < o.houses; h++) sizes.push(rng.weighted(C.householdSizes));
    const foreigners = planForeigners(rng, sizes, Math.floor(o.pop * o.outsiderShare), o.species);

    for (let h = 0; h < o.houses; h++) {
      const surname = (rng.chance(odds.sameSurnameChance) && houses.length)
        ? rng.pick(houses).surname
        : P.rollSurname(rng, takenSurnames);
      const house = {
        id: 'h' + (h + 1),
        addr: (o.size === 'weiler' ? 'Am Saumpfad ' : 'HausNr. ') + (h + 1),
        type: rng.pick(soc().houseTypes[lang]),
        condition: rng.pick(soc().houseConditions[lang]),
        note: rng.chance(0.5) ? rng.pick(soc().houseNotes[lang]) : '',
        members: [], plot: plots[h], surname
      };
      houses.push(house);

      /* Every later house still needs its head, so those places stay reserved. */
      const reserved = o.houses - h - 1;
      const hasRoom = () => npcs.length + reserved < o.pop;

      /* The head of the household sets the species for everyone living there. */
      const species = foreigners.plan[h] || o.species;
      const head = moveIn(house, { role: 'haupt', trade: P.rollTrade(rng, species, trades), species });

      if (sizes[h] >= 2 && hasRoom() && rng.chance(odds.partnerChance)) {
        const trade = rng.chance(odds.partnerOwnTradeChance)
          ? P.rollTrade(rng, species, trades)
          : P.tradeById('hauswart');
        moveIn(house, { role: 'partner', trade, species, age: P.rollPartnerAge(rng, head.age, species) });
      }

      for (let k = 3; k <= sizes[h] && hasRoom(); k++) {
        const isChild = rng.chance(odds.childChance);
        const trade = isChild ? P.tradeById('kinder') : P.rollTrade(rng, species, trades);
        moveIn(house, { role: isChild ? 'kind' : 'ledig', trade, species });
      }
    }

    /* Population beyond the households: lodgers in existing houses. The first
       few use up what is left of the foreign budget. */
    let foreignRoom = foreigners.room;
    while (npcs.length < o.pop) {
      const house = rng.pick(houses);
      const species = (foreignRoom-- > 0 && P.rollOtherSpecies(rng, o.species.id)) || o.species;
      moveIn(house, { role: 'ledig', trade: P.rollTrade(rng, species, trades), species });
    }
    return { houses, npcs };
  }

  /**
   * A village without a smith or a priest is not playable, so if none of the
   * rolled villagers holds an essential trade, an influential adult takes it
   * over. Villagers who already carry an essential trade are not candidates:
   * handing the herbwife role to the trader would simply remove the trader.
   */
  function fillEssentialTrades(rng, village, trades) {
    const essential = trades.filter(p => p.essential);
    const essentialIds = essential.map(p => p.id);
    essential.forEach(trade => {
      if (village.npcs.some(n => n.job === trade.id && n.householdRole !== 'kind')) return;
      const free = village.npcs.filter(n => P.isAdult(village, n) && essentialIds.indexOf(n.job) < 0);
      const candidate = rng.sample(free, 3).sort((a, b) => b.influence - a.influence)[0];
      if (!candidate) return;
      candidate.job = trade.id;
      candidate.jobName = trade.name;
      if (trade.faction) candidate.faction = trade.faction;
    });
  }

  /** Public buildings with their place on the map and the villager who runs them. */
  function rollBuildings(rng, village, profile) {
    const M = cfg().map;
    const pool = soc().buildings.filter(b => P.isAvailable(b, village.region, village.tone));
    const chosen = pool.filter(b => b.essential).concat(
      rng.sample(pool.filter(b => !b.essential), profile.extra + profile.essential));
    const plots = layout(rng.fork('b'), chosen.length);
    const buildings = chosen.map((b, i) => {
      const name = b.id === 'kneipe' ? rng.pick(DD.DATA.tavern.innNames[DD.locale.getLang()]) : b.name;
      return {
        id: 'b' + (i + 1), type: b.id, name,
        ownerId: null,
        note: '',
        plot: {
          x: clamp(plots[i].x, 20, M.width - 20),
          y: M.buildingBandY + (i % 3) * M.buildingBandStep + rng.int(-8, 8)
        }
      };
    });
    buildings.forEach(b => {
      const trade = soc().buildingTrades[b.type];
      const owner = trade && village.npcs.find(n => n.job === trade);
      if (owner) { b.ownerId = owner.id; b.ownerName = fullName(owner); }
    });
    return buildings;
  }

  /** Relations between villagers; every pair holds at most one. */
  function rollRelations(rng, village, toneProfile) {
    const C = cfg();
    const relations = [];
    const pairs = new Set();
    const relate = (a, b, type, strength) => {
      const key = a < b ? a + '|' + b : b + '|' + a;
      if (a === b || pairs.has(key)) return;
      pairs.add(key);
      relations.push({ a, b, type, strength, note: '', since: 0 });
    };

    /* Kinship inside a household comes for free. */
    village.houses.forEach(house => house.members.forEach((a, i) =>
      house.members.slice(i + 1).forEach(b => relate(a, b, 'kin', rng.int(2, 5)))));

    /* Neighbours: households next to each other on the street. */
    village.houses.slice(1).forEach((house, i) => {
      if (!rng.chance(0.5)) return;
      relate(rng.pick(village.houses[i].members), rng.pick(house.members), 'neighbor', rng.int(1, 4));
    });

    /* Everything else is rolled over the adult population. */
    const adults = village.npcs.filter(n => n.householdRole !== 'kind');
    Object.keys(C.relationMix).forEach(type => {
      const factor = C.conflictTypes.indexOf(type) >= 0 ? toneProfile.feudChance : 1;
      const wanted = Math.min(C.relationAttempts, Math.round(adults.length * C.relationMix[type] * factor));
      for (let i = 0; i < wanted; i++) relate(rng.pick(adults).id, rng.pick(adults).id, type, rng.int(1, 5));
    });
    return relations;
  }

  /** First chronicle line, stored in both languages like every other entry. */
  function foundingEntry(village) {
    const species = P.speciesById(village.species);
    const foreign = village.npcs.filter(n => n.species !== species.id).length;
    return {
      day: 0, kind: 'note',
      de: 'Das Dorf wurde angelegt: ' + village.name + ' mit ' + village.houses.length + ' Häusern und ' +
          village.npcs.length + ' Seelen, ' + species.name.de + ' unter sich' +
          (foreign ? ' – dazu ' + foreign + ' vom anderen Volke.' : '.'),
      en: 'Village recorded: ' + village.name + ', ' + village.houses.length + ' houses, ' +
          village.npcs.length + ' souls, mostly ' + species.name.en +
          (foreign ? ' – plus ' + foreign + ' of another species.' : '.')
    };
  }

  /**
   * Creates a village.
   * opts: { seed, size, region, tone, houses, pop, species, outsider, name, lang }
   * species     id of the population that makes up the village
   * outsider    share of the population belonging to other species, 0..0.10
   * houses/pop  null takes the baseline of the chosen size profile
   * Returns the village object that storage and simulation work on.
   * Same seed and options always produce the same village (apart from its id).
   */
  function generateVillage(opts) {
    return DD.locale.withLang((opts && opts.lang) || DD.locale.getLang(), () => rollVillage(resolveOptions(opts)));
  }

  function rollVillage(o) {
    const rng = new DD.Rng([o.seed, o.region, o.size, o.species.id, o.outsiderShare].join('|'));
    const trades = P.tradePool(o.region, o.tone);
    /* Always rolled, even when a name was given: otherwise the same seed would
       hold different people with and without a typed name, and a reset (which
       passes the current name) would replace the population. */
    const rolledName = composeVillageName(rng);

    const village = {
      id: 'v' + Date.now().toString(36) + rng.int(100, 999),
      seed: o.seed, lang: DD.locale.getLang(),
      name: o.name || rolledName,
      size: o.size, region: o.region, tone: o.tone,
      species: o.species.id, outsiderShare: o.outsiderShare,
      day: 0, intensity: 1, questSeq: 0,
      params: { houses: o.houses, pop: o.pop, species: o.species.id, outsiderShare: o.outsiderShare },
      meters: rollMeters(rng, DD.simulation.meterBaseline(o)),
      npcs: [], houses: [], buildings: [], relations: [],
      tavern: null, quests: [], chronicle: [], rumors: [], eventsSeen: 0
    };

    Object.assign(village, populate(rng, o, trades));
    fillEssentialTrades(rng, village, trades);
    village.buildings = rollBuildings(rng, village, o.profile);
    village.tavern = DD.tavern.createTavern(village, rng);
    village.relations = rollRelations(rng, village, o.toneProfile);
    DD.quests.seedQuests(village, rng);
    village.rumors = DD.rumors.roll(village, rng, o.profile.rumors);
    village.chronicle.push(foundingEntry(village));
    return village;
  }

  /** A village name for a seed on its own, without rolling the village. */
  function villageNameForSeed(seed, region, size) {
    return composeVillageName(new DD.Rng(seed + '|' + region + '|' + size));
  }

  DD.generateVillage = generateVillage;
  DD.villageNameForSeed = villageNameForSeed;
})(typeof window !== 'undefined' ? window : globalThis);
