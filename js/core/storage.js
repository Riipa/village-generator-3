/* Persistence boundary.
   Today everything lives in localStorage. Because the app is meant to run on a
   website later, all reads and writes go through one adapter object: swapping
   LocalStorageAdapter for a RemoteAdapter (server + Google sign-in) only
   touches DD.storage.setAdapter(), never the UI code.

   Adapter contract:
     load()  -> { villages: [...], settings: { lang, activeId }, damaged? }
     save(data) -> true | false
*/
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const STORAGE_KEY = 'dorfschmiede.villages.v1';
  const BACKUP_KEY = STORAGE_KEY + '.backup';
  const SCHEMA_VERSION = 1;
  const { clamp } = DD.util;

  /** Empty document used on first start and after a corrupted read. */
  function emptyDocument() {
    return { version: SCHEMA_VERSION, villages: [], settings: { lang: 'de', activeId: null } };
  }

  /** Storage adapter backed by the browser's localStorage. */
  function LocalStorageAdapter() {
    this.store = (typeof global.localStorage !== 'undefined') ? global.localStorage : null;
  }

  /**
   * Brings one village from an older document up to date.
   * Before the wording was corrected these entries stored the species of a
   * village and of each inhabitant under the field name "race"; the field is
   * renamed once here so every later reader only ever sees "species".
   */
  function renameSpeciesFields(v) {
    if (v.species === undefined && v.race !== undefined) v.species = v.race;
    delete v.race;
    if (isObject(v.params)) {
      if (v.params.species === undefined && v.params.race !== undefined) v.params.species = v.params.race;
      delete v.params.race;
    }
    v.npcs.forEach(n => {
      if (n.species === undefined && n.race !== undefined) n.species = n.race;
      delete n.race;
    });
    return v;
  }

  /**
   * Reads the stored document; never throws. The app saves right after loading,
   * so whatever could not be read completely is copied to BACKUP_KEY first –
   * otherwise one damaged entry would cost the user every village.
   */
  LocalStorageAdapter.prototype.load = function () {
    if (!this.store) return emptyDocument();
    let raw = null;
    try { raw = this.store.getItem(STORAGE_KEY); } catch (err) { /* storage is blocked */ }
    if (!raw) return emptyDocument();
    let stored = null, doc = emptyDocument();
    try { stored = JSON.parse(raw); doc = normalize(stored); } catch (err) { /* handled below */ }
    const complete = stored && Array.isArray(stored.villages) && stored.villages.length === doc.villages.length;
    if (!complete) {
      doc.damaged = true;
      try { this.store.setItem(BACKUP_KEY, raw); } catch (err) { /* no room for a copy */ }
    }
    return doc;
  };

  /** Writes the document; false when the quota is exceeded or storage is blocked. */
  LocalStorageAdapter.prototype.save = function (data) {
    if (!this.store) return false;
    try {
      this.store.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      return false;
    }
  };

  /* --- normalisation ------------------------------------------------------ */

  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const objects = list => (Array.isArray(list) ? list : []).filter(isObject);
  const array = list => (Array.isArray(list) ? list : []);
  const number = (x, fallback) => (typeof x === 'number' && isFinite(x) ? x : fallback);
  const oneOf = (table, key, fallback) => (Object.prototype.hasOwnProperty.call(table, key) ? key : fallback);

  function normalizePerson(n, v) {
    const species = DD.people.speciesById(n.species || v.species);
    n.species = species.id;
    n.first = String(n.first || '?');
    n.surname = String(n.surname || '');
    n.age = number(n.age, n.householdRole === 'kind' ? 1 : species.adult);
    n.householdRole = n.householdRole || 'ledig';
    n.alive = n.alive !== false;
    n.influence = clamp(number(n.influence, 0), 0, 3);
    n.wealth = clamp(number(n.wealth, 0), 0, 3);
    n.traits = array(n.traits);
    n.quirks = array(n.quirks);
  }

  /** A place on the map; entries without one end up on the road, still clickable. */
  function normalizePlot(item) {
    const M = DD.DATA.config.map;
    const plot = isObject(item.plot) ? item.plot : {};
    item.plot = { x: number(plot.x, M.width / 2), y: number(plot.y, M.roadY) };
  }

  function normalizeTavern(tavern) {
    if (!isObject(tavern)) return null;
    ['menu', 'drinks', 'specials', 'seats'].forEach(key => { tavern[key] = objects(tavern[key]); });
    ['houseRules', 'rooms', 'regulars'].forEach(key => { tavern[key] = array(tavern[key]); });
    tavern.seats.forEach(seat => { seat.guests = objects(seat.guests); });
    tavern.founded = number(tavern.founded, 0);
    tavern.tables = number(tavern.tables, DD.DATA.config.tavernTables.min);
    return tavern;
  }

  /** Fills in everything the interface and the simulation rely on. */
  function normalizeVillage(v) {
    const C = DD.DATA.config, S = DD.DATA.species;
    v.npcs = objects(v.npcs);
    renameSpeciesFields(v);
    v.id = String(v.id || 'v' + Date.now().toString(36) + Math.floor(Math.random() * 1e6));
    v.seed = String(v.seed);
    v.name = String(v.name || v.seed);
    v.size = oneOf(C.sizeProfiles, v.size, 'dorf');
    v.region = oneOf(C.regions, v.region, 'wald');
    v.tone = oneOf(C.toneModifiers, v.tone, 'angekratzt');
    v.day = Math.max(0, Math.floor(number(v.day, 0)));
    v.intensity = [0, 1, 2].indexOf(v.intensity) >= 0 ? v.intensity : 1;
    v.questSeq = number(v.questSeq, 0);
    v.eventsSeen = number(v.eventsSeen, 0);

    v.species = oneOf(S.byId, v.species, S.defaultSpecies);
    v.outsiderShare = clamp(number(v.outsiderShare, S.defaultOutsider), 0, S.maxOutsider);

    v.npcs.forEach(n => normalizePerson(n, v));
    v.houses = objects(v.houses);
    v.houses.forEach(h => { h.members = array(h.members); h.addr = String(h.addr || h.id || '?'); normalizePlot(h); });
    v.buildings = objects(v.buildings);
    v.buildings.forEach(normalizePlot);
    v.params = isObject(v.params) ? v.params : { houses: v.houses.length, pop: v.npcs.length };
    v.params.species = oneOf(S.byId, v.params.species, v.species);

    const base = DD.simulation.meterBaseline(v);
    const meters = isObject(v.meters) ? v.meters : {};
    Object.keys(base).forEach(key => { meters[key] = clamp(number(meters[key], base[key]), 0, 100); });
    v.meters = meters;

    const ids = new Set(v.npcs.map(n => n.id));
    v.relations = objects(v.relations).filter(r =>
      ids.has(r.a) && ids.has(r.b) && DD.simulation.REL_KEYS.indexOf(r.type) >= 0);
    v.relations.forEach(r => { r.strength = clamp(number(r.strength, 1), 1, 5); });
    v.quests = objects(v.quests);
    v.rumors = array(v.rumors);
    v.chronicle = objects(v.chronicle);
    v.tavern = normalizeTavern(v.tavern);
    return v;
  }

  /**
   * Normalises a stored or imported document. Drops entries that cannot be a
   * village and fills in the fields newer code expects, so files exported by an
   * older version still load.
   */
  function normalize(doc) {
    const base = emptyDocument();
    if (!isObject(doc)) return base;
    const villages = objects(doc.villages).filter(v =>
      v.seed && Array.isArray(v.npcs) && Array.isArray(v.houses));
    return {
      version: SCHEMA_VERSION,
      villages: villages.map(normalizeVillage),
      settings: Object.assign(base.settings, isObject(doc.settings) ? doc.settings : {})
    };
  }

  /**
   * Adds imported villages to the existing ones. A village that is already
   * there (same id) is replaced by the imported version, all others stay.
   */
  function mergeVillages(current, imported) {
    const incoming = new Map(imported.map(v => [v.id, v]));
    const merged = current.map(v => {
      const update = incoming.get(v.id);
      incoming.delete(v.id);
      return update || v;
    });
    return merged.concat(Array.from(incoming.values()));
  }

  /** Triggers a browser download of an object as a JSON file. */
  function downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    /* Give the browser time to start the download before the blob goes away. */
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  DD.storage = {
    adapter: new LocalStorageAdapter(),
    setAdapter: function (a) { DD.storage.adapter = a; },
    load: function () { return DD.storage.adapter.load(); },
    save: function (data) { return DD.storage.adapter.save(data); },
    normalize, mergeVillages, downloadJson, LocalStorageAdapter, STORAGE_KEY, BACKUP_KEY, SCHEMA_VERSION
  };
})(typeof window !== 'undefined' ? window : globalThis);
