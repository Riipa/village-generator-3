/* Everything about a single inhabitant: species, age, trade and character.
   The generator uses it for the founding villagers, the simulation for births
   and newcomers, so both follow the same rules. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { clamp } = DD.util;
  const cfg = () => DD.DATA.config;
  const names = () => DD.DATA.names;
  const soc = () => DD.DATA.society;
  const speciesData = () => DD.DATA.species;

  /* --- species and age --------------------------------------------------- */

  /** Species record for an id, falling back to the default species. */
  function speciesById(id) {
    const S = speciesData();
    return S.byId[id] || S.byId[S.defaultSpecies];
  }

  /** Species of one stored inhabitant, also for saves written before species existed. */
  function speciesOf(village, person) {
    return speciesById((person && person.species) || (village && village.species));
  }

  /** Weighted pick among all species except the given one; null if there is no other. */
  function rollOtherSpecies(rng, speciesId) {
    const others = speciesData().list.filter(s => s.id !== speciesId);
    return others.length ? speciesById(rng.weighted(others.map(s => [s.id, s.weight]))) : null;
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
   * Age of a partner, close to the head of the household. The spread scales with
   * the species, because a century is nothing between elves and much between
   * half-orcs.
   */
  function rollPartnerAge(rng, headAge, species) {
    const spread = Math.max(2, Math.round((species.max - species.adult) * 0.08));
    return clamp(headAge + rng.int(-spread, spread), species.adult, species.max);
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
   * Grown up by the standards of their own species: a 90-year-old elf is still a
   * child, a half-orc of 20 is not.
   */
  function isAdult(village, person) {
    return person.householdRole !== 'kind' && person.age >= speciesOf(village, person).adult;
  }

  /** Living adults: the people who carry rumours, give quests and make trouble. */
  function livingAdults(village) {
    return village.npcs.filter(n => n.alive && isAdult(village, n));
  }

  /* --- names ------------------------------------------------------------- */

  /**
   * Draws a family name that is not used by another household yet. Once the
   * pool is exhausted the names are numbered ("Vogt 2").
   */
  function rollSurname(rng, taken) {
    const pool = names().surnames[DD.locale.getLang()] || names().surnames.de;
    for (let i = 0; i < 25; i++) {
      const surname = rng.pick(pool);
      if (!taken.has(surname)) { taken.add(surname); return surname; }
    }
    const base = rng.pick(pool);
    let number = 2;
    while (taken.has(base + ' ' + number)) number++;
    taken.add(base + ' ' + number);
    return base + ' ' + number;
  }

  /** First name matching the sex ('m' or 'w'), in the current language. */
  function rollFirstName(rng, sex) {
    return rng.pick((sex === 'm' ? names().maleNames : names().femaleNames)[DD.locale.getLang()]);
  }

  /* --- trades ------------------------------------------------------------ */

  /** True when a data entry with region/tone whitelists fits this village. */
  function isAvailable(entry, region, tone) {
    return (!entry.regions || entry.regions.indexOf(region) >= 0) &&
           (!entry.tone || entry.tone.indexOf(tone) >= 0);
  }

  /** Trades an adult can hold in this region and tone; weight 0 is never drawn. */
  function tradePool(region, tone) {
    return soc().professions.filter(p => p.weight > 0 && isAvailable(p, region, tone));
  }

  /** Trade record by id. */
  function tradeById(id) { return soc().professions.find(p => p.id === id); }

  /**
   * Trade for one inhabitant, drawn by weight so that farmers are common and
   * scribes are not. There is a chance to take one of the trades their species is known for (dwarves smith, halflings brew).
   * Trades the region does not allow are simply not in the pool.
   */
  function rollTrade(rng, species, trades) {
    const favoured = species.trades.length && rng.chance(speciesData().tradeBoostChance)
      ? trades.filter(p => species.trades.indexOf(p.id) >= 0)
      : [];
    return rng.weighted((favoured.length ? favoured : trades).map(p => [p, p.weight]));
  }

  /* --- character --------------------------------------------------------- */

  /**
   * Trait ids for one inhabitant: only traits whose tier reaches their life
   * stage, and a child draws a single trait instead of a pair. Children may be
   * stubborn or curious, but never vindictive, paranoid or hypocritical.
   */
  function rollTraits(rng, stage) {
    const pool = soc().traits.filter(tr => (tr.tier || 1) <= stage);
    return rng.weightedSample(pool, stage === 1 ? 1 : 2).map(tr => tr.id);
  }

  /**
   * One backstory line (a secret or a goal) that somebody of that life stage
   * could plausibly have lived. The lists live bilingually in the data file and
   * are resolved to plain text here, as older village files already store them.
   */
  function rollBackstory(rng, list, stage) {
    const pool = list.filter(item => (item.tier || 1) <= stage);
    return pool.length ? rng.pick(pool).text[DD.locale.getLang()] : '';
  }

  /**
   * Rolls one founding villager.
   * role: 'haupt' head of household, 'partner' second adult,
   *       'kind' child, 'ledig' single adult (lodger, servant, grown child)
   * secretChance: how likely an adult carries a secret, set by the tone
   * age:  optional, settled elsewhere (a partner close to the head); without it
   *       the age is rolled for the role
   */
  function rollPerson(rng, { id, surname, houseId, role, trade, species, secretChance, age }) {
    const lang = DD.locale.getLang();
    const C = cfg();
    const sex = rng.chance(0.5) ? 'm' : 'w';
    const first = rollFirstName(rng, sex);
    const years = (typeof age === 'number') ? age : rollAge(rng, role, species);
    const stage = lifeStage(years, species);
    const isChild = stage === 1;
    const faction = trade.faction || rng.weighted(soc().factionWeights);
    /* Standing of their own, a child has none: they belong to the household, so
       they carry no political camp, no influence and at most a little wealth. */
    const influence = isChild ? 0 : rng.weighted(C.statWeights.influence);
    const wealth = isChild
      ? Math.min(1, rng.weighted(C.statWeights.wealth))
      : rng.weighted(C.statWeights.wealth);
    const politics = isChild ? '' : rng.pick(soc().politics[lang]);
    return {
      id, first, surname, sex, age: years,
      species: species.id,
      job: trade.id, jobName: trade.name,
      faction, influence, wealth, politics,
      /* Trait ids, not labels: the label follows the UI language and the
         valence/rarity data stays available for the interface. */
      traits: rollTraits(rng, stage),
      quirks: rng.chance(0.7) ? [rng.pick(soc().quirks[lang])] : [],
      secret: !isChild && rng.chance(secretChance) ? rollBackstory(rng, soc().secrets, stage) : '',
      goal: rollBackstory(rng, soc().goals, stage),
      householdRole: role,
      houseId,
      favoritePlace: rng.weighted(C.favouritePlaces),
      mood: rng.int(-1, 2),
      alive: true,
      arrivedDay: 0,
      leftDay: null
    };
  }

  DD.people = {
    speciesById, speciesOf, rollOtherSpecies,
    rollAge, rollPartnerAge, lifeStage, isAdult, livingAdults,
    rollSurname, rollFirstName,
    isAvailable, tradePool, tradeById, rollTrade,
    rollTraits, rollBackstory, rollPerson
  };
})(typeof window !== 'undefined' ? window : globalThis);
