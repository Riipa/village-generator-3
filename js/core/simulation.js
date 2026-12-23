/* The day-by-day simulation.
   advanceDays(village, n, intensity) mutates the village: relations shift,
   rumours and quests appear, the chronicle grows.

   Determinism rule: the random stream for a day is seeded from
   village.seed + day + intensity only. So stepping +7 days at once and
   stepping +1 day seven times give byte-identical results. Never draw from a
   shared random stream across days. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { clamp, fullName, nameOf } = DD.util;
  const P = DD.people;
  const stories = () => DD.DATA.stories;
  const soc = () => DD.DATA.society;
  const names = () => DD.DATA.names;
  const cfg = () => DD.DATA.config;

  /* All relation types the simulation can produce. */
  const REL_KEYS = ['friend', 'feud', 'kin', 'romance', 'debt', 'patron', 'mentor', 'neighbor', 'suspicion'];

  /* What a relation turns into once its strength is used up. */
  const FLIPPED = { friend: 'feud', feud: 'friend', suspicion: 'friend', romance: 'feud', debt: 'suspicion' };

  /** Appends a bilingual chronicle entry; the UI shows the one for its language. */
  function pushChronicle(v, day, kind, de, en, questId) {
    v.chronicle.push({ day, kind, de, en, questId: questId || null });
    const limit = cfg().chronicleLimit;
    if (v.chronicle.length > limit) v.chronicle.splice(0, v.chronicle.length - limit);
  }

  /** Fills a bilingual template and writes it to the chronicle. */
  function chronicle(v, day, kind, template, map) {
    pushChronicle(v, day, kind, DD.quests.fill(template.de, map), DD.quests.fill(template.en, map));
  }

  /** Rolls a quest hook and announces it in the chronicle. */
  function announceQuest(v, rng, day, opts) {
    const q = DD.quests.rollQuest(v, rng, opts);
    pushChronicle(v, day, 'quest',
      'Aufhänger: ' + q.titleDe + ' (' + q.giverName + ')',
      'Hook: ' + q.titleEn + ' (' + q.giverName + ')', q.id);
  }

  /** Applies { meter: delta } to the village meters, clamped to 0..100. */
  function adjustMeters(v, deltas) {
    Object.keys(deltas).forEach(key => { v.meters[key] = clamp(v.meters[key] + deltas[key], 0, 100); });
  }

  /**
   * One relation beat: two villagers interact, their relation grows or decays.
   * A relation that hits strength 0 flips into its opposite (a friendship into
   * a feud, a feud into reconciliation) and the change is recorded.
   * Tense relations can spawn a quest hook.
   */
  function relationEvent(v, rng, day, lang) {
    if (!v.relations.length) return;
    const rel = rng.pick(v.relations);
    const pool = stories().events;
    let bucket = 'neutral', dir = 0;
    if (rel.type === 'friend') { bucket = rng.chance(0.7) ? 'friendUp' : 'friendDown'; dir = rng.chance(0.7) ? 1 : -1; }
    else if (rel.type === 'feud' || rel.type === 'suspicion') { bucket = rng.chance(0.4) ? 'feudUp' : 'feudDown'; dir = rng.chance(0.4) ? 1 : -1; }
    else if (rel.type === 'romance') { bucket = 'romance'; dir = rng.chance(0.6) ? 1 : -1; }
    else if (rel.type === 'debt') { bucket = 'debt'; dir = rng.chance(0.5) ? 1 : -1; }
    const template = rng.pick(pool[bucket]);
    const map = { a: nameOf(v, rel.a), b: nameOf(v, rel.b), place: rng.pick(stories().places[lang]) };
    rel.strength = clamp(rel.strength + dir, 0, 5);
    if (rel.strength === 0) {
      rel.type = FLIPPED[rel.type];
      rel.strength = rng.int(1, 2);
      rel.since = day;
      rel.note = lang === 'de' ? 'umgeschlagen' : 'turned';
    }
    chronicle(v, day, 'relation', template, map);
    adjustMeters(v, { morale: dir });
    if (rng.chance(0.18)) announceQuest(v, rng, day, { fromEvent: day });
  }

  /** Weather / general flavour beat; bad weather costs supply and morale. */
  function weatherEvent(v, rng, day, lang) {
    const template = rng.pick(stories().events.weather);
    const map = { place: rng.pick(stories().places[lang]), b: rng.pick(P.livingAdults(v)).first };
    chronicle(v, day, 'weather', template, map);
    const season = DD.calendar.seasonOf(day);
    if (template.severe) adjustMeters(v, { supply: -4, morale: -3 });
    else if (season === 'summer' || season === 'autumn') adjustMeters(v, { supply: 2 });
  }

  /* --- permanent changes ------------------------------------------------- */

  /** Puts a new inhabitant into a house. */
  function moveIn(v, house, person) {
    v.npcs.push(person);
    house.members.push(person.id);
  }

  /** Id for somebody who joins after the founding day. */
  function newcomerId(v, day) { return 'p' + (v.npcs.length + 1) + '_' + day; }

  /**
   * One handler per life event. Each one changes the village and returns the
   * placeholders for its chronicle line, or null when the event cannot happen.
   */
  const LIFE_EVENTS = {
    death(v, rng, day) {
      /* Old age follows the species: an elf is old at 520, a half-orc at 45. */
      const adults = P.livingAdults(v);
      const elders = adults.filter(n => n.age >= P.speciesOf(v, n).elder);
      const person = rng.pick(elders.length ? elders : adults);
      if (!person) return null;
      person.alive = false;
      person.leftDay = day;
      return { a: fullName(person) };
    },

    birth(v, rng, day) {
      const lang = DD.locale.getLang();
      const house = rng.pick(v.houses);
      /* A child follows the species of the household head. */
      const head = v.npcs.find(n => house.members.indexOf(n.id) >= 0 && n.householdRole === 'haupt');
      const first = rng.pick(names().maleNames[lang].concat(names().femaleNames[lang]));
      const child = {
        id: newcomerId(v, day), first, surname: house.surname, sex: rng.chance(0.5) ? 'm' : 'w', age: 0,
        species: P.speciesOf(v, head).id,
        job: 'kinder', jobName: { de: 'Kind', en: 'Child' }, faction: 'frei', influence: 0, wealth: 0,
        politics: '', traits: [], quirks: [], secret: '', goal: DD.locale.LABELS[lang].none,
        householdRole: 'kind', houseId: house.id, favoritePlace: 'house', mood: 1,
        alive: true, arrivedDay: day, leftDay: null
      };
      moveIn(v, house, child);
      return { a: nameOf(v, rng.pick(house.members)), child: first };
    },

    arrival(v, rng, day) {
      const lang = DD.locale.getLang();
      const S = DD.DATA.species;
      const trade = rng.pick(soc().professions.filter(p => !p.regions || p.regions.indexOf(v.region) >= 0));
      const house = rng.pick(v.houses);
      const surname = rng.pick(names().surnames[lang]);
      const first = P.rollFirstName(rng, rng.chance(0.5) ? 'm' : 'w');
      /* Newcomers mostly belong to the population of the village; from time to
         time one of them arrives from another species. */
      const share = clamp(typeof v.outsiderShare === 'number' ? v.outsiderShare : S.defaultOutsider, 0, S.maxOutsider);
      const species = (share > 0 && rng.chance(share) && P.rollOtherSpecies(rng, v.species)) || P.speciesById(v.species);
      const age = rng.int(species.adult, species.adult + Math.round((species.max - species.adult) * 0.55));
      /* A stranger brings a past with them, but only one their own years allow. */
      const stage = P.lifeStage(age, species);
      const newcomer = {
        id: newcomerId(v, day), first, surname, sex: rng.chance(0.5) ? 'm' : 'w', age,
        species: species.id,
        job: trade.id, jobName: trade.name,
        faction: trade.faction || 'frei', influence: 0, wealth: rng.int(0, 1),
        politics: rng.pick(soc().politics[lang]), traits: P.rollTraits(rng, stage),
        quirks: [rng.pick(soc().quirks[lang])],
        secret: P.rollBackstory(rng, soc().secrets, stage),
        goal: P.rollBackstory(rng, soc().goals, stage),
        householdRole: 'ledig', houseId: house.id,
        favoritePlace: 'tavern', mood: 0, alive: true, arrivedDay: day, leftDay: null
      };
      moveIn(v, house, newcomer);
      return { a: fullName(newcomer) };
    },

    departure(v, rng, day) {
      const person = rng.pick(P.livingAdults(v));
      if (!person) return null;
      person.alive = false;
      person.leftDay = day;
      person.departed = true;   /* left, not dead */
      return { a: fullName(person) };
    },

    build(v, rng, day, lang) {
      const plan = rng.pick(soc().buildings.filter(b => !b.essential));
      v.buildings.push({
        id: 'b' + (v.buildings.length + 1) + '_' + day, type: plan.id, name: plan.name,
        ownerId: null,
        note: (lang === 'de' ? 'im Bau seit ' : 'under construction since ') + day,
        plot: { x: rng.int(30, cfg().map.width - 30), y: rng.int(120, 340) }
      });
      return { building: plan.name[lang] };
    },

    blight() { return {}; }
  };

  /** Events without a structural effect only name one villager. */
  const namesOneVillager = (v, rng) => ({ a: rng.pick(P.livingAdults(v)).first });
  LIFE_EVENTS.fire = LIFE_EVENTS.fair = LIFE_EVENTS.noble = namesOneVillager;

  /**
   * Structural change in the village: deaths, births, newcomers, departures,
   * construction, fires, fairs, noble demands, crop failure.
   * Only rolled when the simulation runs at "living world" (level 2), because
   * these changes are permanent and shape the campaign.
   */
  function lifeEvent(v, rng, day, lang) {
    const S = stories();
    const kind = rng.weighted(S.lifeEventWeights);
    const place = rng.pick(S.places[lang]);
    const map = LIFE_EVENTS[kind](v, rng, day, lang);
    if (!map) return;
    adjustMeters(v, cfg().lifeEventMeters[kind]);
    chronicle(v, day, 'life', S.lifeEvents[kind], Object.assign({ place }, map));
  }

  /* --- the daily round --------------------------------------------------- */

  /** Hooks whose day has come fail: a village does not wait for the party. */
  function expireQuests(v, day) {
    v.quests.forEach(q => {
      if ((q.status !== 'open' && q.status !== 'taken') || q.dueDay > day) return;
      q.status = 'failed';
      q.settledDay = day;
      pushChronicle(v, day, 'quest',
        'Der Aufhänger „' + q.titleDe + '“ ist verstrichen.',
        'The hook “' + q.titleEn + '” has passed.', q.id);
    });
  }

  /** The village celebrates; one of the local festivals. */
  function festivalEvent(v, rng, day, lang) {
    const festival = rng.pick(stories().festivals[lang]);
    pushChronicle(v, day, 'festival',
      'Fest: ' + festival + ' – das Dorf feiert, die Kneipe ist voll.',
      'Festival: ' + festival + ' – the village celebrates, the tavern is packed.');
    adjustMeters(v, { morale: 8, faith: 3 });
  }

  /** Everything that happens on one day. */
  function simulateDay(v, day, level, lang) {
    const T = cfg().simTuning;
    const rng = new DD.Rng(v.seed + '|d' + day + '|i' + level);
    v.day = day;

    DD.tavern.seatTables(v, rng);
    relationEvent(v, rng, day, lang);
    if (rng.chance(T.secondRelationChance)) relationEvent(v, rng, day, lang);
    if (rng.chance(T.weatherChance)) weatherEvent(v, rng, day, lang);

    if (level >= 1) {
      if (rng.chance(T.rumorChance[level])) v.rumors = DD.rumors.roll(v, rng, 3);
      adjustMeters(v, { morale: rng.int(-2, 2), supply: rng.int(-3, 1) });
    }
    if (level >= 2) {
      if (rng.chance(T.lifeEventChance)) lifeEvent(v, rng, day, lang);
      if (rng.chance(T.festivalChance)) festivalEvent(v, rng, day, lang);
    }
    expireQuests(v, day);
    if (rng.chance(T.questChance[level])) announceQuest(v, rng, day);
    v.eventsSeen++;
  }

  /**
   * Advances a village by n days.
   * intensity: 0 = nothing changes but the date,
   *            1 = relations, rumours, weather, quest hooks,
   *            2 = additionally permanent changes (births, deaths, buildings).
   * Returns the same village object, mutated.
   */
  function advanceDays(v, n, intensity) {
    if (intensity != null) v.intensity = intensity;
    if (v.intensity == null) v.intensity = 1;
    const lang = DD.locale.getLang();
    for (let k = 0; k < n; k++) simulateDay(v, v.day + 1, v.intensity, lang);
    return v;
  }

  /** Re-rolls a village from its own seed, wiping the simulation back to day 0. */
  function resetSimulation(v) {
    const fresh = DD.generateVillage({
      seed: v.seed, size: v.size, region: v.region, tone: v.tone,
      name: v.name, lang: v.lang, houses: v.params.houses, pop: v.params.pop,
      species: v.params.species || v.species, outsider: v.outsiderShare
    });
    /* Keep the storage id, replace everything else. */
    return Object.assign(v, fresh, { id: v.id });
  }

  DD.simulation = { advanceDays, resetSimulation, REL_KEYS };
})(typeof window !== 'undefined' ? window : globalThis);
