/* The day-by-day simulation.
   advanceDays(village, n, intensity) mutates the village: relations shift,
   rumours and quests appear, the chronicle grows.

   Determinism rule: the random stream for a day is seeded from
   streamSeed(village) + day + intensity only. So stepping +7 days at once and
   stepping +1 day seven times give byte-identical results. Never draw from a
   shared random stream across days. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { bi, clamp, fullName, nameOf, fillBoth, pickBoth } = DD.util;
  const P = DD.people;
  const stories = () => DD.DATA.stories;
  const soc = () => DD.DATA.society;
  const names = () => DD.DATA.names;
  const cfg = () => DD.DATA.config;

  /* All relation types the simulation can produce. */
  const REL_KEYS = ['friend', 'feud', 'kin', 'romance', 'debt', 'patron', 'mentor', 'neighbor', 'suspicion'];

  /**
   * How a relation develops when the pair crosses paths.
   * improve: chance that things get better between the two
   * hostile: strength measures the grudge, so an improvement lowers it
   * better/worse: text bucket for each outcome (stories.events)
   * ended: text for the improvement that uses up the last bit of a grudge
   * flipsTo: what the relation becomes once its strength is used up
   * Types that are not listed (kinship, neighbours …) are stable.
   */
  const RELATION_BEATS = {
    friend: { improve: 0.7, better: 'friendUp', worse: 'friendDown', flipsTo: 'feud' },
    romance: { improve: 0.6, better: 'romance', worse: 'friendDown', flipsTo: 'feud' },
    debt: { improve: 0.5, better: 'debtUp', worse: 'debtDown', flipsTo: 'suspicion' },
    feud: { improve: 0.6, hostile: true, better: 'feudEased', worse: 'feudWorse', ended: 'feudEnded', flipsTo: 'friend' },
    suspicion: { improve: 0.6, hostile: true, better: 'neutral', worse: 'suspicion', flipsTo: 'friend' }
  };

  /**
   * Seed of the simulation stream. A duplicated village keeps the seed it was
   * rolled from but gets a stream of its own, so the two develop differently.
   */
  function streamSeed(v) { return v.simSeed || v.seed; }

  /** Appends a bilingual chronicle entry; the UI shows the one for its language. */
  function pushChronicle(v, day, kind, de, en, questId) {
    v.chronicle.push({ day, kind, de, en, questId: questId || null });
    const limit = cfg().chronicleLimit;
    if (v.chronicle.length > limit) v.chronicle.splice(0, v.chronicle.length - limit);
  }

  /** Fills a bilingual template and writes it to the chronicle. */
  function chronicle(v, day, kind, template, map) {
    const text = fillBoth(template, map);
    pushChronicle(v, day, kind, text.de, text.en);
  }

  /** Rolls a quest hook and announces it in the chronicle. */
  function announceQuest(v, rng, day, opts) {
    if (!P.livingAdults(v).length) return;   /* nobody left to ask for help */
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
   * Normal state of a village, set by its size and tone. The meters start near
   * it and drift back to it, so a bad harvest hurts for a while but the values
   * do not run into 0 or 100 and stay there.
   */
  function meterBaseline(v) {
    const C = cfg();
    const [morale, supply, security, faith, noble] = (C.sizeProfiles[v.size] || C.sizeProfiles.dorf).meters;
    const tone = C.toneModifiers[v.tone] || C.toneModifiers.angekratzt;
    return {
      morale: morale + tone.morale, supply: supply + tone.supply, security: security + tone.security,
      faith, noble
    };
  }

  /** Moves every meter towards the baseline by at most `pull` points. */
  function driftMeters(v, pull) {
    const base = meterBaseline(v);
    Object.keys(base).forEach(key => { v.meters[key] += clamp(base[key] - v.meters[key], -pull, pull); });
  }

  /**
   * One relation beat: two living villagers interact and their relation gets
   * better or worse; text, strength and morale all follow that one outcome.
   * A relation that hits strength 0 flips (a friendship into a feud, a feud into
   * reconciliation). Any beat can spawn a quest hook.
   */
  function relationEvent(v, rng, day) {
    const living = new Set(v.npcs.filter(n => n.alive).map(n => n.id));
    const candidates = v.relations.filter(r => living.has(r.a) && living.has(r.b));
    if (!candidates.length) return;
    const rel = rng.pick(candidates);
    const beat = RELATION_BEATS[rel.type];
    let bucket = 'neutral';
    if (beat) {
      const better = rng.chance(beat.improve);
      bucket = better ? beat.better : beat.worse;
      rel.strength = clamp(rel.strength + (better === !beat.hostile ? 1 : -1), 0, 5);
      if (rel.strength === 0) {
        bucket = beat.ended || bucket;
        rel.type = beat.flipsTo;
        rel.strength = rng.int(1, 2);
        rel.since = day;
        rel.note = bi('umgeschlagen', 'turned');
      }
      adjustMeters(v, { morale: better ? 1 : -1 });
    }
    chronicle(v, day, 'relation', rng.pick(stories().events[bucket]),
      { a: nameOf(v, rel.a), b: nameOf(v, rel.b), place: pickBoth(rng, stories().places) });
    if (rng.chance(0.18)) announceQuest(v, rng, day, { fromEvent: day });
  }

  /** Weather / general flavour beat; bad weather costs supply and morale. */
  function weatherEvent(v, rng, day) {
    const adults = P.livingAdults(v);
    if (!adults.length) return;
    const template = rng.pick(stories().events.weather);
    chronicle(v, day, 'weather', template,
      { place: pickBoth(rng, stories().places), b: rng.pick(adults).first });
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
   * Species of a newcomer: mostly the population of the village, from time to
   * time another one, as long as the minority stays within the agreed share.
   */
  function rollNewcomerSpecies(v, rng) {
    const S = DD.DATA.species;
    const share = clamp(typeof v.outsiderShare === 'number' ? v.outsiderShare : S.defaultOutsider, 0, S.maxOutsider);
    const living = v.npcs.filter(n => n.alive);
    const foreign = living.filter(n => n.species !== v.species).length;
    const fits = foreign + 1 <= (living.length + 1) * share;
    return (fits && rng.chance(share) && P.rollOtherSpecies(rng, v.species)) || P.speciesById(v.species);
  }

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
      const parent = rng.pick(P.livingAdults(v));
      if (!parent) return null;
      const house = v.houses.find(h => h.id === parent.houseId) || v.houses[0];
      const sex = rng.chance(0.5) ? 'm' : 'w';
      const child = {
        id: newcomerId(v, day), first: P.rollFirstName(rng, sex), surname: parent.surname, sex, age: 0,
        species: P.speciesOf(v, parent).id,
        job: 'kinder', jobName: P.tradeById('kinder').name, faction: 'frei', influence: 0, wealth: 0,
        politics: '', traits: [], quirks: [], secret: '', goal: DD.locale.t('none'),
        householdRole: 'kind', houseId: house.id, favoritePlace: 'house', mood: 1,
        alive: true, arrivedDay: day, leftDay: null
      };
      moveIn(v, house, child);
      return { a: fullName(parent), child: child.first };
    },

    arrival(v, rng, day) {
      const lang = DD.locale.getLang();
      const species = rollNewcomerSpecies(v, rng);
      const trade = P.rollTrade(rng, species, P.tradePool(v.region, v.tone));
      const house = rng.pick(v.houses);
      const surname = rng.pick(names().surnames[lang]);
      const sex = rng.chance(0.5) ? 'm' : 'w';
      const age = rng.int(species.adult, species.adult + Math.round((species.max - species.adult) * 0.55));
      /* A stranger brings a past with them, but only one their own years allow. */
      const stage = P.lifeStage(age, species);
      const newcomer = {
        id: newcomerId(v, day), first: P.rollFirstName(rng, sex), surname, sex, age,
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

    build(v, rng, day) {
      /* Something the village does not have yet, as long as there is anything. */
      const allowed = soc().buildings.filter(b => !b.essential && P.isAvailable(b, v.region, v.tone));
      const missing = allowed.filter(b => !v.buildings.some(x => x.type === b.id));
      const plan = rng.pick(missing.length ? missing : allowed);
      v.buildings.push({
        id: 'b' + (v.buildings.length + 1) + '_' + day, type: plan.id, name: plan.name,
        ownerId: null,
        note: bi('im Bau seit Tag ' + day, 'under construction since day ' + day),
        plot: { x: rng.int(30, cfg().map.width - 30), y: rng.int(120, 340) }
      });
      return { building: plan.name };
    },

    blight() { return {}; }
  };

  /** Events without a structural effect only name one villager. */
  const namesOneVillager = (v, rng) => {
    const person = rng.pick(P.livingAdults(v));
    return person ? { a: person.first } : null;
  };
  LIFE_EVENTS.fire = LIFE_EVENTS.fair = LIFE_EVENTS.noble = namesOneVillager;

  /**
   * Structural change in the village: deaths, births, newcomers, departures,
   * construction, fires, fairs, noble demands, crop failure.
   * Only rolled when the simulation runs at "living world" (level 2), because
   * these changes are permanent and shape the campaign.
   */
  function lifeEvent(v, rng, day) {
    const S = stories();
    const kind = rng.weighted(S.lifeEventWeights);
    const place = pickBoth(rng, S.places);
    const map = LIFE_EVENTS[kind](v, rng, day);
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
  function festivalEvent(v, rng, day) {
    const festival = pickBoth(rng, stories().festivals);
    pushChronicle(v, day, 'festival',
      'Fest: ' + festival.de + ' – das Dorf feiert, die Kneipe ist voll.',
      'Festival: ' + festival.en + ' – the village celebrates, the tavern is packed.');
    adjustMeters(v, { morale: 8, faith: 3 });
  }

  /** Everything that happens on one day. */
  function simulateDay(v, day, level) {
    v.day = day;
    if (level === 0) return;   /* switched off: only the date moves on */
    const T = cfg().simTuning;
    const rng = new DD.Rng(streamSeed(v) + '|d' + day + '|i' + level);

    DD.tavern.seatTables(v, rng);
    relationEvent(v, rng, day);
    if (rng.chance(T.secondRelationChance)) relationEvent(v, rng, day);
    if (rng.chance(T.weatherChance)) weatherEvent(v, rng, day);

    if (rng.chance(T.rumorChance[level])) v.rumors = DD.rumors.roll(v, rng, 3);
    adjustMeters(v, { morale: rng.int(-2, 2), supply: rng.int(-3, 1) });
    driftMeters(v, T.meterDrift[level]);
    if (level >= 2) {
      if (rng.chance(T.lifeEventChance)) lifeEvent(v, rng, day);
      if (rng.chance(T.festivalChance)) festivalEvent(v, rng, day);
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
    for (let k = 0; k < n; k++) simulateDay(v, v.day + 1, v.intensity);
    return v;
  }

  /** Re-rolls a village from its own seed, wiping the simulation back to day 0. */
  function resetSimulation(v) {
    const fresh = DD.generateVillage({
      seed: v.seed, size: v.size, region: v.region, tone: v.tone,
      name: v.name, lang: v.lang, houses: v.params.houses, pop: v.params.pop,
      species: v.params.species || v.species, outsider: v.outsiderShare
    });
    /* Keep the storage id and the chosen intensity, replace everything else. */
    return Object.assign(v, fresh, { id: v.id, intensity: v.intensity });
  }

  /** Copy of a village at its current day that develops on its own from here on. */
  function duplicate(v) {
    const id = 'v' + Date.now().toString(36);
    return Object.assign(JSON.parse(JSON.stringify(v)), {
      id, name: v.name + ' (2)', simSeed: v.seed + '|' + id
    });
  }

  DD.simulation = { advanceDays, resetSimulation, duplicate, streamSeed, meterBaseline, REL_KEYS };
})(typeof window !== 'undefined' ? window : globalThis);
