/* Persistence boundary.
   Today everything lives in localStorage. Because the app is meant to run on a
   website later, all reads and writes go through one adapter object: swapping
   LocalStorageAdapter for a RemoteAdapter (server + Google sign-in) only
   touches DD.storage.setAdapter(), never the UI code.

   Adapter contract:
     load()  -> { villages: [...], settings: { lang, activeId } }
     save(data) -> true | false
*/
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const STORAGE_KEY = 'dorfschmiede.villages.v1';
  const SCHEMA_VERSION = 1;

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
    if (v.params) {
      if (v.params.species === undefined && v.params.race !== undefined) v.params.species = v.params.race;
      delete v.params.race;
    }
    (Array.isArray(v.npcs) ? v.npcs : []).forEach(n => {
      if (n && n.species === undefined && n.race !== undefined) n.species = n.race;
      delete n.race;
    });
    return v;
  }

  /** Reads the stored document; never throws, returns an empty one on damage. */
  LocalStorageAdapter.prototype.load = function () {
    if (!this.store) return emptyDocument();
    try {
      const raw = this.store.getItem(STORAGE_KEY);
      if (!raw) return emptyDocument();
      const data = JSON.parse(raw);
      return {
        version: data.version || SCHEMA_VERSION,
        villages: (Array.isArray(data.villages) ? data.villages : []).map(renameSpeciesFields),
        settings: Object.assign({ lang: 'de', activeId: null }, data.settings || {})
      };
    } catch (err) {
      return emptyDocument();
    }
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

  /**
   * Normalises a document read from an imported JSON file.
   * Drops entries that cannot be a village and fills in the fields newer code
   * expects, so files exported by an older version still load.
   */
  function normalize(doc) {
    const base = emptyDocument();
    if (!doc || typeof doc !== 'object') return base;
    const villages = (Array.isArray(doc.villages) ? doc.villages : []).filter(v =>
      v && typeof v === 'object' && v.seed && Array.isArray(v.npcs) && Array.isArray(v.houses));
    villages.forEach(v => {
      renameSpeciesFields(v);
      v.questSeq = v.questSeq || 0;
      v.relations = v.relations || [];
      v.quests = v.quests || [];
      v.rumors = v.rumors || [];
      v.chronicle = v.chronicle || [];
      v.intensity = (v.intensity == null) ? 1 : v.intensity;
      /* Species arrived later: files from before that get the default species,
         and so does every inhabitant that has no species of their own yet. */
      const R = DD.DATA.species;
      v.species = R.byId[v.species] ? v.species : R.defaultSpecies;
      v.outsiderShare = (typeof v.outsiderShare === 'number')
        ? Math.max(0, Math.min(R.maxOutsider, v.outsiderShare))
        : R.defaultOutsider;
      v.params = v.params || { houses: (v.houses || []).length, pop: (v.npcs || []).length };
      v.params.species = R.byId[v.params.species] ? v.params.species : v.species;
      v.npcs.forEach(n => { n.species = R.byId[n.species] ? n.species : v.species; });
    });
    return {
      version: SCHEMA_VERSION,
      villages,
      settings: Object.assign(base.settings, doc.settings || {})
    };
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
  }

  DD.storage = {
    adapter: new LocalStorageAdapter(),
    setAdapter: function (a) { DD.storage.adapter = a; },
    load: function () { return DD.storage.adapter.load(); },
    save: function (data) { return DD.storage.adapter.save(data); },
    normalize, downloadJson, renameSpeciesFields, STORAGE_KEY, SCHEMA_VERSION
  };
})(typeof window !== 'undefined' ? window : globalThis);
