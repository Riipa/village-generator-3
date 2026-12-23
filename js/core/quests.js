/* Mini quests: short hooks, either seeded at village creation or sprung from
   the simulation. A quest stores its texts in both languages, so it reads
   correctly whichever one the interface shows. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const stories = () => DD.DATA.stories;
  const { fullName, fillBoth } = DD.util;
  const bi = DD.util.bi;

  /** Quest ids are unique per village and stable across saves. */
  function nextId(v) {
    v.questSeq = (v.questSeq || 0) + 1;
    return 'q' + v.day + '_' + v.questSeq;
  }

  /** Localised place phrase for a quest (with article, dative case in German). */
  function placeText(placeKey, lang) {
    const p = stories().questPlaces[placeKey];
    return p ? p[lang || DD.locale.getLang()] : '';
  }

  /**
   * Chooses the quest giver: a living adult whose trade matches the template,
   * any living adult if the village has nobody of that trade.
   */
  function pickGiver(v, rng, wantedTrades) {
    const pool = DD.people.livingAdults(v);
    const match = pool.filter(n => wantedTrades.indexOf(n.job) >= 0);
    return rng.pick(match.length ? match : pool);
  }

  /**
   * Rolls one quest and appends it to the village.
   * opts.tpl: force a template (used when seeding a village)
   * opts.fromEvent: day of the chronicle entry that produced this hook
   * Returns the quest object.
   */
  function rollQuest(v, rng, opts) {
    const o = opts || {};
    const tpl = o.tpl || rng.pick(stories().questTemplates);
    const giver = pickGiver(v, rng, tpl.giver);
    const other = rng.pick(v.npcs.filter(n => n.alive && n.id !== (giver && giver.id)));
    const hint = fillBoth(tpl.hint, {
      place: stories().questPlaces[tpl.place],
      a: giver ? giver.first : bi('jemand', 'someone'),
      b: other ? other.first : bi('der Nachbar', 'the neighbour')
    });
    const quest = {
      id: nextId(v),
      titleDe: tpl.t.de, titleEn: tpl.t.en,
      giverId: giver ? giver.id : null,
      giverName: giver ? fullName(giver) : '',
      placeKey: tpl.place,
      difficulty: tpl.diff,
      reward: tpl.reward,
      hintDe: hint.de, hintEn: hint.en,
      status: 'open',
      createdDay: v.day,
      dueDay: v.day + rng.int(4, 30),
      fromEvent: o.fromEvent || null
    };
    v.quests.push(quest);
    return quest;
  }

  /** Rolls an extra hook on request; every press of the button gives another one. */
  function rollExtra(v) {
    return rollQuest(v, new DD.Rng(DD.simulation.streamSeed(v) + '|q' + v.day + '|' + v.quests.length));
  }

  /** Adds the starting quests to a fresh village (count comes from the size class). */
  function seedQuests(v, rng) {
    const size = DD.DATA.config.sizeProfiles[v.size] || DD.DATA.config.sizeProfiles.dorf;
    rng.sample(stories().questTemplates, size.quests).forEach(tpl => rollQuest(v, rng, { tpl }));
  }

  /** Changes quest status ('open' | 'taken' | 'done' | 'failed') from the UI. */
  function setStatus(v, questId, status) {
    const quest = v.quests.find(q => q.id === questId);
    if (!quest) return null;
    quest.status = status;
    quest.settledDay = (status === 'done' || status === 'failed') ? v.day : null;
    return quest;
  }

  DD.quests = { rollQuest, rollExtra, seedQuests, setStatus, placeText };
})(typeof window !== 'undefined' ? window : globalThis);
