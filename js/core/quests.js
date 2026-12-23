/* Mini quests: short hooks, either seeded at village creation or sprung from
   the simulation. A quest stores no translated text: it keeps the template
   reference (titleDe/titleEn, placeKey) so the same quest reads correctly in
   both interface languages. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const stories = () => DD.DATA.stories;
  const { fullName } = DD.util;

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

  /** Replaces {a} {b} {place} {night} {child} {building} placeholders. */
  function fill(str, map) {
    return String(str).replace(/\{(\w+)\}/g, (m, k) => (map[k] != null ? map[k] : m));
  }

  /**
   * Chooses the quest giver: a living adult whose trade matches the template,
   * any living adult if the village has nobody of that trade.
   */
  function pickGiver(v, rng, wantedTrades) {
    const pool = v.npcs.filter(n => n.alive && n.age >= 15 && n.householdRole !== 'kind');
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
    const lang = DD.locale.getLang();
    const o = opts || {};
    const tpl = o.tpl || rng.pick(stories().questTemplates);
    const giver = pickGiver(v, rng, tpl.giver);
    const other = rng.pick(v.npcs.filter(n => n.alive && n.id !== (giver && giver.id)));
    const map = {
      place: placeText(tpl.place, lang),
      a: giver ? giver.first : 'jemand',
      b: other ? other.first : 'der Nachbar'
    };
    const quest = {
      id: nextId(v),
      titleDe: tpl.t.de, titleEn: tpl.t.en,
      giverId: giver ? giver.id : null,
      giverName: giver ? fullName(giver) : '',
      placeKey: tpl.place,
      difficulty: tpl.diff,
      reward: tpl.reward,
      hintDe: fill(tpl.hint.de, map),
      hintEn: fill(tpl.hint.en, map),
      status: 'open',
      createdDay: v.day,
      dueDay: v.day + rng.int(4, 30),
      fromEvent: o.fromEvent || null
    };
    v.quests.push(quest);
    return quest;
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

  DD.quests = { rollQuest, seedQuests, setStatus, fill, placeText };
})(typeof window !== 'undefined' ? window : globalThis);
