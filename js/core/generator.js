/* Village generator: turns a seed plus a few options into a full village object.
   Pure logic – no DOM, no React – so it also runs under Node for testing. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const cfg = () => DD.DATA.config;
  const names = () => DD.DATA.names;
  const soc = () => DD.DATA.society;
  const tav = () => DD.DATA.tavern;
  const speciesData = () => DD.DATA.species;

  /** Clamps a number into the inclusive range [lo, hi]. */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /** Species record for an id, falling back to the default species. */
  function speciesOf(id) {
    const R = speciesData();
    return R.byId[id] || R.byId[R.defaultSpecies];
  }

  /**
   * Species of one stored inhabitant, also for saves written before species existed.
   */
  function personSpecies(village, person) {
    return speciesOf((person && person.species) || (village && village.species));
  }

  /**
   * Draws a family name that is not used by another household yet.
   * Falls back to a numbered name if the pool is exhausted, so a village of
   * 300 souls still gets distinct people.
   */
  function pickSurname(rng, taken) {
    const pool = names().surnames[DD.locale.getLang()] || names().surnames.de;
    for (let i = 0; i < 25; i++) {
      const s = rng.pick(pool);
      if (!taken.has(s)) { taken.add(s); return s; }
    }
    return rng.pick(pool) + ' ' + rng.int(2, 9);
  }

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
    /* A prefix that already ends in a hyphen ("Alt-") attaches to the stem
       without a space, otherwise the name reads "Alt- Rehdorf". */
    const joiner = prefix ? (/[-\u2013]$/.test(prefix) ? '' : ' ') : '';
    return prefix + joiner + stem + suffix;
  }

  /** Trades that exist in this region and tone (region/tone are whitelists). */
  function tradePool(region, tone) {
    return soc().professions.filter(p =>
      (!p.regions || p.regions.indexOf(region) >= 0) &&
      (!p.tone || p.tone.indexOf(tone) >= 0));
  }

  /**
   * Age for a household role, taken from the life stages of the species.
   * A species record carries adult / elder / max, so a human headman sits between
   * 23 and 54 while an elf elder of the same role is a few centuries old.
   */
  function rollAge(rng, role, species) {
    const span = species.max - species.adult;
    if (role === 'kind') return rng.int(1, Math.max(2, species.adult - 1));
    if (role === 'haupt') return rng.int(species.adult + Math.round(span * 0.12), species.adult + Math.round(span * 0.62));
    if (role === 'partner') return rng.int(species.adult, species.adult + Math.round(span * 0.7));
    return rng.int(species.adult, species.adult + Math.round(span * 0.85));
  }

  /**
   * How much life a person has behind them, measured in their own species.
   * Returns 1 while they are still a child, 2 for somebody young for their kind
   * and 3 for somebody who has been around for a while. Character facts are
   * gated on this stage: "has been through something" is not a fixed number of
   * years, an elven youth is a century old and a half-orc youth is fifteen.
   */
  function lifeStage(age, species) {
    if (age < species.adult) return 1;
    const seasoned = species.adult + (species.max - species.adult) * 0.3;
    return age >= seasoned ? 3 : 2;
  }

  /**
   * Trait ids for one inhabitant: only traits whose tier reaches their life
   * stage, and a child draws a single trait instead of a pair. Children may be
   * stubborn or curious, but never vindictive, paranoid or hypocritical.
   */
  function traitsFor(rng, stage) {
    const pool = soc().traits.filter(tr => (tr.tier || 1) <= stage);
    return rng.weightedSample(pool, stage === 1 ? 1 : 2).map(tr => tr.id);
  }

  /**
   * One backstory line (a secret or a goal) that somebody of that life stage
   * could plausibly have lived. The lists live bilingually in the data file and
   * are resolved to plain text here, as older village files already store them.
   */
  function backstoryFor(rng, list, stage, lang) {
    const pool = list.filter(item => (item.tier || 1) <= stage);
    return pool.length ? rng.pick(pool).text[lang] : '';
  }

  /**
   * Which households belong to another species?
   * The budget counts inhabitants: the requested share of the population,
   * rounded down, so the cap from the species data can never be exceeded.
   * Households are visited in a shuffled order and marked foreign only while
   * the whole family still fits into the budget – families keep one species, the
   * total stays at or below the request, and which species shows up follows how
   * common it is. Returns one entry per household: a species id, or null.
   */
  function foreignSpeciesPlan(rng, sizes, budget, mainSpecies) {
    const others = speciesData().list.filter(r => r.id !== mainSpecies.id);
    const plan = new Array(sizes.length).fill(null);
    if (!others.length || budget <= 0) return plan;
    let room = budget;
    rng.sample(sizes.map((_, i) => i), sizes.length).forEach(i => {
      if (sizes[i] > room) return;
      plan[i] = rng.weighted(others.map(r => [r.id, r.weight]));
      room -= sizes[i];
    });
    return plan;
  }

  /**
   * Trade for one inhabitant: the regional pool, but with a chance to take one
   * of the trades their species is known for (dwarves smith, halflings brew).
   * Trades the region does not allow are simply not in the pool.
   */
  function pickTrade(rng, species, trades) {
    if (!species.trades.length || !rng.chance(speciesData().tradeBoostChance)) return rng.pick(trades);
    const pool = trades.filter(p => species.trades.indexOf(p.id) >= 0);
    return pool.length ? rng.pick(pool) : rng.pick(trades);
  }

  /**
   * Rolls one villager.
   * role: 'haupt' head of household, 'partner' second adult,
   *       'kind' child, 'ledig' single adult (lodger, servant, grown child)
   * species: species record; ages follow its life stages
   * fixedAge: age already settled elsewhere (a partner close to the head);
   *           without it the age is rolled for the role
   */
  function makePerson(rng, id, surname, houseId, role, trade, species, fixedAge) {
    const lang = DD.locale.getLang();
    const C = cfg();
    const sex = rng.chance(0.5) ? 'm' : 'w';
    const first = rng.pick(sex === 'm' ? names().maleNames[lang] : names().femaleNames[lang]);
    const age = (typeof fixedAge === 'number') ? fixedAge : rollAge(rng, role, species);
    const stage = lifeStage(age, species);
    const faction = trade.faction
      ? trade.faction
      : rng.weighted(soc().factionWeights);
    /* Standing of their own, a child has none: they belong to the household, so
       they carry no political camp, no influence and at most a little wealth. */
    const standing = stage === 1
      ? { influence: 0, wealth: Math.min(1, rng.weighted(C.statWeights.wealth)), politics: '' }
      : {
          influence: rng.weighted(C.statWeights.influence),
          wealth: rng.weighted(C.statWeights.wealth),
          politics: rng.pick(soc().politics[lang])
        };
    return {
      id, first, surname, sex, age,
      species: species.id,
      job: trade.id, jobName: trade.name,
      faction,
      influence: standing.influence,
      wealth: standing.wealth,
      politics: standing.politics,
      /* Trait ids, not labels: the label follows the UI language and the
         valence/rarity data stays available for the interface. Only traits that
         fit the life stage are drawn, and a child carries no secret at all. */
      traits: traitsFor(rng, stage),
      quirks: rng.chance(0.7) ? [rng.pick(soc().quirks[lang])] : [],
      secret: stage === 1 ? '' : (rng.chance(0.45) ? backstoryFor(rng, soc().secrets, stage, lang) : ''),
      goal: backstoryFor(rng, soc().goals, stage, lang),
      householdRole: role,
      houseId,
      favoritePlace: rng.weighted(C.favouritePlaces),
      mood: rng.int(-1, 2),
      alive: true,
      arrivedDay: 0,
      leftDay: null
    };
  }

  /**
   * Scatter plot for a street village: two rows of buildings along a road,
   * each point jittered so the map does not look like a grid.
   */
  function layout(rng, count) {
    const M = cfg().map;
    const pts = [];
    const span = M.width - 2 * M.marginX;
    const step = Math.max(24, Math.floor(span / Math.ceil(count / 2)));
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? 0 : 1;
      const along = M.marginX + 24 + Math.floor(i / 2) * step;
      pts.push({
        x: clamp(along + rng.int(-M.jitterX, M.jitterX), M.marginX, M.width - M.marginX),
        y: (side ? M.rowBottom : M.rowTop) + rng.int(-M.jitterY, M.jitterY)
      });
    }
    return pts;
  }

  /** Picks the dishes this tavern actually serves, filtered by region. */
  function rollMenu(rng, region, tone) {
    const C = cfg();
    const surcharge = C.priceModifier[tone] || 0;
    const menu = [];
    Object.keys(tav().menu).forEach(cat => {
      const pool = tav().menu[cat].filter(m => m.reg.indexOf(region) >= 0 || m.reg.indexOf('*') >= 0);
      const range = cat === 'Hauptgericht' ? C.menuCounts.main : C.menuCounts.other;
      const n = Math.min(pool.length, rng.int(range[0], range[1]));
      rng.sample(pool, n).forEach(m => menu.push({
        cat, name: m.n, price: m.p + surcharge, desc: m.d
      }));
    });
    return menu;
  }

  /**
   * Creates a village.
   * opts: { seed, size, region, tone, houses, pop, species, outsider, name, lang }
   * species     id of the population that makes up the village
   * outsider share of the population belonging to other species, 0..0.10
   * houses/pop: null takes the baseline of the chosen size profile.
   * Returns the village object that storage and simulation work on.
   * Same seed and options always produce the same village.
   */
  function generateVillage(opts) {
    const o = Object.assign({
      seed: 'beispiel', size: 'dorf', region: 'wald', tone: 'angekratzt',
      houses: null, pop: null, species: null, outsider: null, name: ''
    }, opts || {});
    DD.locale.setLang(o.lang || DD.locale.getLang());
    const lang = DD.locale.getLang();
    const C = cfg();
    const R = speciesData();
    const size = C.sizeProfiles[o.size] || C.sizeProfiles.dorf;
    const tone = C.toneModifiers[o.tone] || C.toneModifiers.angekratzt;
    const mainSpecies = speciesOf(o.species);
    /* Contract: a village never has more than 10 % inhabitants of other species. */
    const outsiderShare = clamp(o.outsider == null ? R.defaultOutsider : Number(o.outsider), 0, R.maxOutsider);
    /* The size class sets the baseline, the form may still override it. */
    o.houses = Math.round(clamp(o.houses == null ? size.houses : o.houses, 3, 60));
    o.pop = Math.round(clamp(o.pop == null ? size.pop : o.pop, o.houses, 400));
    const rng = new DD.Rng(o.seed + '|' + o.region + '|' + o.size + '|' + mainSpecies.id + '|' + outsiderShare);
    const trades = tradePool(o.region, o.tone);

    const village = {
      id: 'v' + Date.now().toString(36) + rng.int(100, 999),
      seed: String(o.seed), lang,
      name: o.name || composeVillageName(rng),
      size: o.size, region: o.region, tone: o.tone,
      species: mainSpecies.id, outsiderShare,
      day: 0, intensity: 1, questSeq: 0,
      params: { houses: o.houses, pop: o.pop, species: mainSpecies.id, outsiderShare },
      meters: {
        morale: clamp(size.meters[0] + tone.morale + rng.int(-5, 5), 5, 95),
        supply: clamp(size.meters[1] + tone.supply + rng.int(-5, 5), 5, 95),
        security: clamp(size.meters[2] + tone.security + rng.int(-5, 5), 5, 95),
        faith: clamp(size.meters[3] + rng.int(-8, 8), 5, 95),
        noble: clamp(size.meters[4] + rng.int(-8, 8), 5, 95)
      },
      npcs: [], houses: [], buildings: [], relations: [],
      tavern: null, quests: [], chronicle: [], rumors: [], eventsSeen: 0
    };

    /* --- households ------------------------------------------------------ */
    const housePlot = layout(rng, o.houses);
    const takenSurnames = new Set();
    const houses = [];
    const npcs = [];
    let nextId = 1;
    /* Household sizes are drawn up front so the foreign budget can be planned
       around them: a family only starts under another species when the whole
       family still fits into the share that was asked for (see foreignSpeciesPlan). */
    const sizeRolls = [];
    for (let h = 0; h < o.houses; h++) sizeRolls.push(rng.weighted(C.householdSizes));
    const foreignBudget = Math.floor(o.pop * clamp(outsiderShare, 0, speciesData().maxOutsider));
    const foreignPlan = foreignSpeciesPlan(rng, sizeRolls, foreignBudget, mainSpecies);
    const otherSpecies = speciesData().list.filter(r => r.id !== mainSpecies.id);
    let foreignRoom = foreignBudget -
      sizeRolls.reduce((sum, size, i) => sum + (foreignPlan[i] ? size : 0), 0);
    /**
     * Species for someone arriving alone (a lodger): they take one place from the
     * foreign budget, so the share of the village stays inside the request.
     */
    const singleSpecies = () => {
      if (!otherSpecies.length || foreignRoom < 1) return mainSpecies;
      foreignRoom -= 1;
      return speciesOf(rng.weighted(otherSpecies.map(r => [r.id, r.weight])));
    };

    for (let h = 0; h < o.houses; h++) {
      const surname = (rng.chance(C.householdOdds.sameSurnameChance) && houses.length)
        ? rng.pick(houses).surname
        : pickSurname(rng, takenSurnames);
      const sizeRoll = sizeRolls[h];
      const house = {
        id: 'h' + (h + 1),
        addr: (o.size === 'weiler' ? 'Am Saumpfad ' : 'HausNr. ') + (h + 1),
        type: rng.pick(soc().houseTypes[lang]),
        condition: rng.pick(soc().houseConditions[lang]),
        note: rng.chance(0.5) ? rng.pick(soc().houseNotes[lang]) : '',
        members: [], plot: housePlot[h], surname
      };
      houses.push(house);

      /* The head of the household sets the species for everyone living there. */
      const houseSpecies = speciesOf(foreignPlan[h] || mainSpecies.id);
      const head = makePerson(rng, 'p' + (nextId++), surname, house.id, 'haupt', pickTrade(rng, houseSpecies, trades), houseSpecies);
      npcs.push(head); house.members.push(head.id);

      if (sizeRoll >= 2 && rng.chance(C.householdOdds.partnerChance)) {
        const partnerTrade = rng.chance(C.householdOdds.partnerOwnTradeChance)
          ? pickTrade(rng, houseSpecies, trades)
          : soc().professions.find(p => p.id === 'hauswart');
        /* Partners stay close in age; the spread scales with the species, because
           a century is nothing between elves and much between half-orcs. The age
           is settled before the partner is rolled, so character facts are drawn
           for the years they actually end up with. */
        const spread = Math.max(2, Math.round((houseSpecies.max - houseSpecies.adult) * 0.08));
        const partnerAge = clamp(head.age + rng.int(-spread, spread), houseSpecies.adult, houseSpecies.max);
        const partner = makePerson(rng, 'p' + (nextId++), surname, house.id, 'partner', partnerTrade, houseSpecies, partnerAge);
        npcs.push(partner); house.members.push(partner.id);
      }

      for (let k = 3; k <= sizeRoll; k++) {
        if (npcs.length >= o.pop) break;
        const isChild = rng.chance(C.householdOdds.childChance);
        const role = isChild ? 'kind' : 'ledig';
        const trade = isChild
          ? soc().professions.find(p => p.id === 'kinder')
          : pickTrade(rng, houseSpecies, trades);
        const member = makePerson(rng, 'p' + (nextId++), surname, house.id, role, trade, houseSpecies);
        npcs.push(member); house.members.push(member.id);
      }
    }

    /* Population beyond the households: land as single adults in existing houses. */
    let guard = 0;
    while (npcs.length < o.pop && guard++ < 400) {
      const host = rng.pick(houses);
      const lodgerSpecies = singleSpecies();
      const lodger = makePerson(rng, 'p' + (nextId++), host.surname, host.id, 'ledig', pickTrade(rng, lodgerSpecies, trades), lodgerSpecies);
      npcs.push(lodger); host.members.push(lodger.id);
    }

    /* --- trades the village must have ------------------------------------ */
    /* A village without a smith or a priest is not playable, so if none of the
       rolled villagers holds an essential trade, the most influential adult
       takes it over. Adult means adult for that species, not 16 years.
       Villagers who already carry an essential trade are not candidates:
       handing the herbwife role to the trader would simply remove the trader. */
    const essentialIds = trades.filter(p => p.essential).map(p => p.id);
    trades.filter(p => p.essential).forEach(p => {
      if (npcs.some(n => n.job === p.id && n.householdRole !== 'kind')) return;
      const free = npcs.filter(n =>
        n.householdRole !== 'kind' &&
        n.age >= speciesOf(n.species).adult &&
        essentialIds.indexOf(n.job) < 0);
      const candidate = rng.sample(free, 3)
        .sort((a, b) => b.influence - a.influence)[0];
      if (candidate) {
        candidate.job = p.id;
        candidate.jobName = p.name;
        if (p.faction) candidate.faction = p.faction;
      }
    });

    /* --- public buildings ------------------------------------------------ */
    const buildingPool = soc().buildings.filter(b =>
      (!b.regions || b.regions.indexOf(o.region) >= 0) &&
      (!b.tone || b.tone.indexOf(o.tone) >= 0));
    const chosen = buildingPool.filter(b => b.essential).concat(
      rng.sample(buildingPool.filter(b => !b.essential), size.extra + size.essential));
    const buildingPlot = layout(rng.fork('b'), chosen.length);
    const buildings = [];
    chosen.forEach((b, i) => {
      /* The tavern always gets a proper inn sign; other buildings keep their
         generic name 70 % of the time. */
      const sign = b.id === 'kneipe'
        ? rng.pick(tav().innNames[lang])
        : (rng.chance(0.3) ? b.name : null);
      buildings.push({
        id: 'b' + (i + 1), type: b.id,
        name: sign || b.name,
        ownerId: null,
        note: '',
        plot: {
          x: clamp(buildingPlot[i].x, 20, C.map.width - 20),
          y: C.map.buildingBandY + (i % 3) * C.map.buildingBandStep + rng.int(-8, 8)
        }
      });
    });

    /* Assign an owner to every building that implies a trade. */
    buildings.forEach(b => {
      const trade = soc().buildingTrades[b.type];
      if (!trade) return;
      const owner = npcs.find(n => n.job === trade && n.alive);
      if (owner) { b.ownerId = owner.id; b.ownerName = owner.first + ' ' + owner.surname; }
    });

    village.npcs = npcs;
    village.houses = houses;
    village.buildings = buildings;

    /* --- tavern ------------------------------------------------------------ */
    const innBuilding = buildings.find(b => b.type === 'kneipe') || buildings[0];
    const innkeeper = npcs.find(n => n.job === 'wirt') || npcs[0];
    const menu = rollMenu(rng, o.region, o.tone);
    const drinks = rng.sample(tav().drinks.filter(x => !x.reg || x.reg.indexOf(o.region) >= 0), C.drinkCount);
    const regularCount = Math.min(C.regulars.max, Math.max(C.regulars.min, Math.round(o.pop / C.regulars.perPopulation)));
    const regulars = rng.sample(
      npcs.filter(n => n.alive && n.age >= 15 && n.favoritePlace === 'tavern'),
      regularCount
    ).map(n => n.id);
    const tables = Math.max(C.tavernTables.min, Math.min(C.tavernTables.max, Math.round(o.houses / C.tavernTables.housesPerTable)));

    village.tavern = {
      buildingId: innBuilding ? innBuilding.id : null,
      name: innBuilding ? innBuilding.name : rng.pick(tav().innNames[lang]),
      innkeeperId: innkeeper ? innkeeper.id : null,
      founded: rng.int(6, 40) * 30,     /* day the inn is said to have opened */
      trait: rng.pick(tav().innTraits[lang]),
      houseRules: rng.sample(tav().houseRules[lang], C.houseRuleCount),
      rooms: tav().rooms[lang].slice(0, rng.int(C.roomCount[0], C.roomCount[1])),
      menu, drinks,
      specials: rng.sample(menu.filter(m => m.cat === 'Hauptgericht' || m.cat === 'Suppe'), 2),
      regulars, tables,
      seats: [],      /* filled by the simulation: who sits where today */
      dayRumor: ''    /* the line the innkeeper drops today */
    };

    /* --- relations ---------------------------------------------------------
       Every pair of villagers holds at most one relation, so 'has'/'add' guard
       against duplicates in both directions. */
    const relations = [];
    const pairKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    const addRelation = (a, b, type, strength, note, since) => {
      if (a === b || !a || !b) return false;
      if (relations.some(r => pairKey(r.a, r.b) === pairKey(a, b))) return false;
      relations.push({ a, b, type, strength: clamp(strength, 1, 5), note: note || '', since: since || 0 });
      return true;
    };

    /* Kinship inside a household comes for free. */
    houses.forEach(h => {
      for (let i = 0; i < h.members.length; i++) {
        for (let j = i + 1; j < h.members.length; j++) {
          addRelation(h.members[i], h.members[j], 'kin', rng.int(2, 5), '', 0);
        }
      }
    });
    /* Neighbours: households next to each other on the street. */
    for (let i = 0; i < houses.length - 1; i++) {
      if (rng.chance(0.5)) {
        addRelation(rng.pick(houses[i].members), rng.pick(houses[i + 1].members), 'neighbor', rng.int(1, 4), '', 0);
      }
    }
    /* Everything else is rolled over the adult population. */
    const adults = npcs.filter(n => n.householdRole !== 'kind');
    const wanted = {};
    Object.keys(C.relationMix).forEach(type => {
      const factor = C.conflictTypes.indexOf(type) >= 0 ? tone.feudChance : 1;
      wanted[type] = Math.round(adults.length * C.relationMix[type] * factor);
    });
    Object.keys(wanted).forEach(type => {
      let tries = 0;
      while (wanted[type]-- > 0 && tries++ < C.relationAttempts) {
        addRelation(rng.pick(adults).id, rng.pick(adults).id, type, rng.int(1, 5), '', 0);
      }
    });
    village.relations = relations;

    /* --- starting quests, rumours, first chronicle line -------------------- */
    const foreignCount = npcs.filter(n => n.species !== mainSpecies.id).length;
    village.quests = DD.quests.seedQuests(village, rng);
    village.rumors = DD.simulation.makeRumors(village, rng, size.rumors);
    village.chronicle.push({
      day: 0, kind: 'note',
      /* Both languages are stored, like every other chronicle entry, and each
         one names the species in its own language – not in whatever the interface
         happens to show while the village is being generated. */
      de: 'Das Dorf wurde angelegt: ' + village.name + ' mit ' + houses.length + ' Häusern und ' + npcs.length +
          ' Seelen, ' + mainSpecies.name.de + ' unter sich' +
          (foreignCount ? ' – dazu ' + foreignCount + ' vom anderen Volke.' : '.'),
      en: 'Village recorded: ' + village.name + ', ' + houses.length + ' houses, ' + npcs.length +
          ' souls, mostly ' + mainSpecies.name.en +
          (foreignCount ? ' – plus ' + foreignCount + ' of another species.' : '.')
    });
    return village;
  }

  /** Preview of the village name for a seed, used by the name roller in the form. */
  function villageNameForSeed(seed, region, size) {
    const rng = new DD.Rng(seed + '|' + region + '|' + size);
    return composeVillageName(rng);
  }

  DD.generateVillage = generateVillage;
  DD.villageNameForSeed = villageNameForSeed;
  /* Species helpers: the simulation and the interface both need them. */
  DD.speciesById = speciesOf;
  DD.personSpecies = personSpecies;
  /* Character facts: the simulation draws them for newcomers with the same age
     check, so nobody arrives with a past they could not have lived. */
  DD.lifeStage = lifeStage;
  DD.traitsFor = traitsFor;
  DD.backstoryFor = backstoryFor;
})(typeof window !== 'undefined' ? window : globalThis);
