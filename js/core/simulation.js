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
  const stories = () => DD.DATA.stories;
  const soc = () => DD.DATA.society;
  const names = () => DD.DATA.names;
  const cfg = () => DD.DATA.config;

  /* All relation types the simulation can produce. */
  const REL_KEYS = ['friend', 'feud', 'kin', 'romance', 'debt', 'patron', 'mentor', 'neighbor', 'suspicion'];

  /** Full display name of a villager, "?" if the id is unknown. */
  function npcName(v, id) {
    const n = v.npcs.find(x => x.id === id);
    return n ? n.first + ' ' + n.surname : '?';
  }

  /**
   * Living adults (children are never rumour-carriers or quest givers).
   * Adult means adult for that species: a 90-year-old elf is still a child, a
   * half-orc of 20 is not.
   */
  function adults(v) {
    return v.npcs.filter(n => n.alive && n.householdRole !== 'kind' && n.age >= DD.personSpecies(v, n).adult);
  }

  function clamp(x, lo, hi) { return Math.max(lo, Math.min(hi, x)); }

  /** Label of a relation type in the given language. */
  function relLabel(type, lang) { return DD.locale.LABELS[lang]['rel_' + type] || type; }

  /**
   * Rolls n fresh rumours, each filled with two living villagers, a place and
   * a time of night. Returns plain strings for the current language; the
   * German/English pair is re-rolled on demand, so old rumours are replaced
   * rather than translated when the UI language changes.
   */
  function makeRumors(v, rng, n) {
    const lang = DD.locale.getLang();
    const S = stories();
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = rng.pick(adults(v)), b = rng.pick(adults(v));
      out.push(DD.quests.fill(rng.pick(S.rumors[lang]), {
        a: a.first, b: b.first,
        place: rng.pick(S.places[lang]),
        night: rng.pick(S.nights[lang])
      }));
    }
    return out;
  }

  /**
   * Decides who sits at which table today and what they ordered. This is what
   * makes the tavern floor plan worth looking at, so it is refreshed every day.
   */
  function seatTables(v, rng) {
    const t = v.tavern;
    if (!t) return;
    const pool = t.regulars.map(id => v.npcs.find(n => n.id === id)).filter(n => n && n.alive);
    const seats = [];
    const dishes = t.menu.filter(m => m.cat !== 'Getraenk');
    for (let table = 1; table <= t.tables; table++) {
      const guests = [];
      const k = rng.int(1, Math.min(3, Math.max(1, pool.length)));
      for (let i = 0; i < k && pool.length; i++) {
        const guest = pool.splice(rng.int(0, pool.length - 1), 1)[0];
        if (!guest) continue;
        const dish = rng.chance(0.75) && dishes.length ? rng.pick(dishes) : null;
        const drink = t.drinks.length ? rng.pick(t.drinks) : null;
        guests.push({ npcId: guest.id, name: guest.first + ' ' + guest.surname, dish, drink, mood: guest.goal });
      }
      seats.push({ table, guests });
    }
    t.seats = seats;
    t.specials = rng.sample(t.menu.filter(m => m.cat === 'Hauptgericht' || m.cat === 'Suppe'), 2);
    t.dayRumor = rng.chance(0.6) ? makeRumors(v, rng, 1)[0] : t.dayRumor || '';
  }

  /** Appends a bilingual chronicle entry; the UI shows the one for its language. */
  function pushChronicle(v, day, kind, de, en, questId) {
    v.chronicle.push({ day, kind, de, en, questId: questId || null });
    const limit = cfg().chronicleLimit;
    if (v.chronicle.length > limit) v.chronicle.splice(0, v.chronicle.length - limit);
  }

  /** Moves one village meter, clamped to 0..100. */
  function adjustMeter(v, key, delta) { v.meters[key] = clamp(v.meters[key] + delta, 0, 100); }

  /**
   * One relation beat: two villagers interact, their relation grows or decays.
   * A relation that hits strength 0 flips into its opposite (a friendship into
   * a feud, a feud into reconciliation) and the change is recorded.
   * Tense relations can spawn a quest hook.
   */
  function relationEvent(v, rng, day, lang) {
    const rels = v.relations;
    if (!rels.length) return;
    const rel = rng.pick(rels);
    const pool = stories().events;
    let bucket = 'neutral', dir = 0;
    if (rel.type === 'friend') { bucket = rng.chance(0.7) ? 'friendUp' : 'friendDown'; dir = rng.chance(0.7) ? 1 : -1; }
    else if (rel.type === 'feud' || rel.type === 'suspicion') { bucket = rng.chance(0.4) ? 'feudUp' : 'feudDown'; dir = rng.chance(0.4) ? 1 : -1; }
    else if (rel.type === 'romance') { bucket = 'romance'; dir = rng.chance(0.6) ? 1 : -1; }
    else if (rel.type === 'debt') { bucket = 'debt'; dir = rng.chance(0.5) ? 1 : -1; }
    const tpl = rng.pick(pool[bucket]);
    const place = rng.pick(stories().places[lang]);
    const names2 = { a: npcName(v, rel.a), b: npcName(v, rel.b), place };
    rel.strength = clamp(rel.strength + dir, 0, 5);
    if (rel.strength === 0) {
      const flip = { friend: 'feud', feud: 'friend', suspicion: 'friend', romance: 'feud', neighbor: 'feud' };
      rel.type = flip[rel.type] || 'suspicion';
      rel.strength = rng.int(1, 2);
      rel.since = day;
      rel.note = lang === 'de' ? 'umgeschlagen' : 'turned';
    }
    pushChronicle(v, day, 'relation',
      DD.quests.fill(tpl.de, names2),
      DD.quests.fill(tpl.en, names2));
    adjustMeter(v, 'morale', dir);
    if (rng.chance(0.18)) {
      const q = DD.quests.rollQuest(v, rng, { fromEvent: day });
      pushChronicle(v, day, 'quest',
        'Aufhänger: ' + q.titleDe + ' (' + q.giverName + ')',
        'Hook: ' + q.titleEn + ' (' + q.giverName + ')', q.id);
    }
  }

  /** Weather / general flavour beat; bad weather costs supply and morale. */
  function weatherEvent(v, rng, day, lang) {
    const tpl = rng.pick(stories().events.weather);
    const map = { place: rng.pick(stories().places[lang]), b: rng.pick(adults(v)).first };
    pushChronicle(v, day, 'weather', DD.quests.fill(tpl.de, map), DD.quests.fill(tpl.en, map));
    const season = DD.calendar.seasonOf(day);
    if (/brand|storm|blacken/i.test(tpl.en)) { adjustMeter(v, 'supply', -4); adjustMeter(v, 'morale', -3); }
    else if (season === 'summer' || season === 'autumn') adjustMeter(v, 'supply', 2);
  }

  /**
   * Structural change in the village: deaths, births, newcomers, departures,
   * construction, fires, fairs, noble demands, crop failure.
   * Only rolled when the simulation runs at "living world" (level 2), because
   * these changes are permanent and shape the campaign.
   */
  function lifeEvent(v, rng, day, lang) {
    const S = stories();
    const langNow = DD.locale.getLang();
    const kind = rng.weighted(S.lifeEventWeights);
    const map = { place: rng.pick(S.places[lang]) };

    if (kind === 'death') {
      /* Old age follows the species: an elf is old at 520, a half-orc at 45. */
      const elders = adults(v).filter(n => n.age >= DD.personSpecies(v, n).elder);
      const n = elders.length ? rng.pick(elders) : rng.pick(adults(v));
      if (!n) return;
      n.alive = false; n.leftDay = day;
      map.a = n.first + ' ' + n.surname;
      adjustMeter(v, 'morale', -8); adjustMeter(v, 'faith', -2);
    } else if (kind === 'birth') {
      const house = rng.pick(v.houses);
      /* A child follows the species of the household head. */
      const head = v.npcs.find(x => house.members.indexOf(x.id) >= 0 && x.householdRole === 'haupt');
      const childSpecies = DD.personSpecies(v, head || { species: v.species });
      const first = rng.pick(names().maleNames[langNow].concat(names().femaleNames[langNow]));
      const id = 'p' + (v.npcs.length + 1) + '_' + day;
      v.npcs.push({
        id, first, surname: house.surname, sex: rng.chance(0.5) ? 'm' : 'w', age: 0,
        species: childSpecies.id,
        job: 'kinder', jobName: { de: 'Kind', en: 'Child' }, faction: 'frei', influence: 0, wealth: 0,
        politics: '', traits: [], quirks: [], secret: '', goal: DD.locale.LABELS[langNow].none,
        householdRole: 'kind', houseId: house.id, favoritePlace: 'house', mood: 1,
        alive: true, arrivedDay: day, leftDay: null
      });
      house.members.push(id);
      map.a = npcName(v, rng.pick(house.members) || id);
      map.child = first;
      adjustMeter(v, 'morale', 5);
    } else if (kind === 'arrival') {
      const pool = soc().professions.filter(p => !p.regions || p.regions.indexOf(v.region) >= 0);
      const job = rng.pick(pool);
      const house = rng.pick(v.houses);
      const surname = rng.pick(names().surnames[langNow]);
      const first = rng.pick(rng.chance(0.5) ? names().maleNames[langNow] : names().femaleNames[langNow]);
      const id = 'p' + (v.npcs.length + 1) + '_' + day;
      /* Newcomers mostly belong to the population of the village; from time to
         time one of them arrives from another species, within the 10 % cap. */
      const R = DD.DATA.species;
      const share = clamp(typeof v.outsiderShare === 'number' ? v.outsiderShare : R.defaultOutsider, 0, R.maxOutsider);
      const others = R.list.filter(r => r.id !== v.species);
      const newcomerSpecies = (share > 0 && others.length && rng.chance(share))
        ? DD.speciesById(rng.weighted(others.map(r => [r.id, r.weight])))
        : DD.speciesById(v.species);
      const grownUp = newcomerSpecies.adult + Math.round((newcomerSpecies.max - newcomerSpecies.adult) * 0.55);
      const newcomerAge = rng.int(newcomerSpecies.adult, grownUp);
      /* A stranger brings a past with them, but only one their own years allow:
         the same life-stage check the generator uses for the founding villagers. */
      const stage = DD.lifeStage(newcomerAge, newcomerSpecies);
      v.npcs.push({
        id, first, surname, sex: rng.chance(0.5) ? 'm' : 'w', age: newcomerAge,
        species: newcomerSpecies.id,
        job: job.id, jobName: job.name,
        faction: job.faction || 'frei', influence: 0, wealth: rng.int(0, 1),
        politics: rng.pick(soc().politics[langNow]), traits: DD.traitsFor(rng, stage),
        quirks: [rng.pick(soc().quirks[langNow])],
        secret: DD.backstoryFor(rng, soc().secrets, stage, langNow),
        goal: DD.backstoryFor(rng, soc().goals, stage, langNow),
        householdRole: 'ledig', houseId: house.id,
        favoritePlace: 'tavern', mood: 0, alive: true, arrivedDay: day, leftDay: null
      });
      house.members.push(id);
      map.a = first + ' ' + surname;
      adjustMeter(v, 'morale', 3);
    } else if (kind === 'departure') {
      const n = rng.pick(adults(v));
      if (!n) return;
      n.alive = false; n.leftDay = day; n.departed = true;   /* left, not dead */
      map.a = n.first + ' ' + n.surname;
      adjustMeter(v, 'supply', -2);
    } else if (kind === 'build') {
      const plan = rng.pick(soc().buildings.filter(b => !b.essential)) || soc().buildings[0];
      v.buildings.push({
        id: 'b' + (v.buildings.length + 1) + '_' + day, type: plan.id, name: plan.name,
        ownerId: null,
        note: (lang === 'de' ? 'im Bau seit ' : 'under construction since ') + day,
        plot: { x: rng.int(30, cfg().map.width - 30), y: rng.int(120, 340) }
      });
      map.building = plan.name[lang];
      adjustMeter(v, 'morale', 4);
    } else if (kind === 'fire') {
      map.a = rng.pick(adults(v)).first;
      adjustMeter(v, 'supply', -8); adjustMeter(v, 'morale', -6); adjustMeter(v, 'security', -3);
    } else if (kind === 'fair') {
      map.a = rng.pick(adults(v)).first;
      adjustMeter(v, 'supply', 6); adjustMeter(v, 'morale', 5);
    } else if (kind === 'noble') {
      map.a = rng.pick(adults(v)).first;
      adjustMeter(v, 'noble', -6); adjustMeter(v, 'morale', -4);
    } else if (kind === 'blight') {
      adjustMeter(v, 'supply', -12); adjustMeter(v, 'morale', -6);
    }
    pushChronicle(v, day, 'life', DD.quests.fill(S.lifeEvents[kind].de, map), DD.quests.fill(S.lifeEvents[kind].en, map));
  }

  /**
   * Quest upkeep: hooks that were never picked up expire, because a village
   * that is left alone does not wait for the party. New hooks keep appearing
   * at the rate set by the intervention level.
   */
  function settleQuests(v, rng, day, lang) {
    const T = cfg().simTuning;
    v.quests.forEach(q => {
      if (q.status !== 'open' && q.status !== 'taken') return;
      if (q.dueDay <= day) {
        q.status = 'failed';
        q.settledDay = day;
        pushChronicle(v, day, 'quest',
          'Der Aufhänger „' + q.titleDe + '“ ist verstrichen.',
          'The hook “' + q.titleEn + '” has passed.', q.id);
      }
    });
    if (rng.chance(T.questChance[levelOf(v)])) {
      const q = DD.quests.rollQuest(v, rng);
      pushChronicle(v, day, 'quest', 'Aufhänger: ' + q.titleDe + ' (' + q.giverName + ')',
        'Hook: ' + q.titleEn + ' (' + q.giverName + ')', q.id);
    }
  }

  /** Current intervention level of a village (0 = off, 1 = flavour, 2 = living). */
  function levelOf(v) { return v.intensity == null ? 1 : v.intensity; }

  /**
   * Advances a village by n days.
   * intensity: 0 = nothing changes but the date,
   *            1 = relations, rumours, weather, quest hooks,
   *            2 = additionally permanent changes (births, deaths, buildings).
   * Returns the same village object, mutated.
   */
  function advanceDays(v, n, intensity) {
    const level = (intensity == null) ? levelOf(v) : intensity;
    v.intensity = level;
    const T = cfg().simTuning;
    const lang = DD.locale.getLang();
    for (let k = 0; k < n; k++) {
      const day = v.day + 1;
      const rng = new DD.Rng(v.seed + '|d' + day + '|i' + level);
      v.day = day;

      seatTables(v, rng);
      relationEvent(v, rng, day, lang);
      if (rng.chance(0.5)) relationEvent(v, rng, day, lang);
      if (rng.chance(0.45)) weatherEvent(v, rng, day, lang);

      if (level >= 1) {
        if (rng.chance(T.rumorChance[level])) v.rumors = makeRumors(v, rng, 3);
        adjustMeter(v, 'morale', rng.int(-2, 2));
        adjustMeter(v, 'supply', rng.int(-3, 1));
      }
      if (level >= 2) {
        if (rng.chance(0.16)) lifeEvent(v, rng, day, lang);
        if (rng.chance(0.08)) {
          const festival = rng.pick(stories().festivals[lang]);
          pushChronicle(v, day, 'festival',
            'Fest: ' + festival + ' – das Dorf feiert, die Kneipe ist voll.',
            'Festival: ' + festival + ' – the village celebrates, the tavern is packed.');
          adjustMeter(v, 'morale', 8); adjustMeter(v, 'faith', 3);
        }
      }
      settleQuests(v, rng, day, lang);
      v.eventsSeen++;
    }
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
    Object.assign(v, fresh, { id: v.id });
    return v;
  }

  DD.simulation = {
    advanceDays, resetSimulation, makeRumors, seatTables,
    pushChronicle, npcName, relLabel, REL_KEYS
  };
})(typeof window !== 'undefined' ? window : globalThis);
