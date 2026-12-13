/* Persistence boundary.
   Today everything lives in localStorage. Because the app is meant to run on a
   website later, all reads and writes go through one adapter object: swapping
   LocalStorageAdapter for a RemoteAdapter (server + Google sign-in) only
   touches DD.storage.setAdapter(), never the UI code.

   Adapter contract:
     load()  -> { villages: [...], settings: { lang, activeId } }
                plus, when the stored document could not be read:
                { loadFailed: true, backedUp: bool, raw: '<stored text>' }
     save(data) -> true | false

   A document that cannot be read is never treated as "no villages": the
   interface must not save over it, because that would erase the only copy.
*/
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const STORAGE_KEY = 'dorfschmiede.villages.v1';
  /* Copy of the last stored document that could not be read. */
  const BACKUP_KEY = STORAGE_KEY + '.unreadable';
  const SCHEMA_VERSION = 1;

  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);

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
      if (!isObject(n)) return;
      if (n.species === undefined && n.race !== undefined) n.species = n.race;
      delete n.race;
    });
    return v;
  }

  /**
   * Removes list entries that are not objects (null, numbers …) from a village.
   * One damaged inhabitant must cost that inhabitant, not the whole village:
   * every reader expects npcs/houses/relations to hold objects only.
   */
  function dropBrokenEntries(v) {
    ['npcs', 'houses', 'relations', 'quests', 'buildings'].forEach(key => {
      if (Array.isArray(v[key])) v[key] = v[key].filter(isObject);
    });
    return v;
  }

  /**
   * Reads the stored document; never throws.
   * Nothing stored yet gives an empty document. A stored document that cannot
   * be read is copied to BACKUP_KEY and reported with loadFailed, so the
   * caller knows that an empty list here does not mean "the user has none".
   */
  LocalStorageAdapter.prototype.load = function () {
    if (!this.store) return emptyDocument();
    let raw = null;
    try {
      raw = this.store.getItem(STORAGE_KEY);
      if (!raw) return emptyDocument();
      const data = JSON.parse(raw);
      if (!isObject(data) || !Array.isArray(data.villages)) throw new Error('no village list');
      return {
        version: data.version || SCHEMA_VERSION,
        villages: data.villages.filter(isObject).map(v => renameSpeciesFields(dropBrokenEntries(v))),
        settings: Object.assign({ lang: 'de', activeId: null }, isObject(data.settings) ? data.settings : {})
      };
    } catch (err) {
      /* Storage itself is blocked: there is nothing on hand that could be lost. */
      if (raw == null) return emptyDocument();
      let backedUp = false;
      try {
        this.store.setItem(BACKUP_KEY, raw);
        backedUp = true;
      } catch (quotaErr) {
        backedUp = false;
      }
      return Object.assign(emptyDocument(), { loadFailed: true, backedUp, raw });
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
      dropBrokenEntries(v);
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

  /**
   * Adds imported villages to the existing list instead of replacing it.
   * - A village whose id is not taken yet is added as it is.
   * - The very same village again (same id, same content, e.g. re-importing
   *   one's own export) is skipped, so nothing is doubled.
   * - A different village under a taken id is kept as well: it gets a fresh id
   *   and " (Import)" after its name, so both versions survive side by side.
   * Returns { villages, added, skipped }; added lists the villages that were
   * appended (in their final form), the input arrays are left untouched.
   */
  function mergeVillages(existing, incoming) {
    const byId = {};
    existing.forEach(v => { byId[v.id] = v; });
    const taken = new Set(existing.map(v => v.id));
    const stamp = Date.now().toString(36);
    let counter = 0;
    const freshId = () => {
      let id;
      do { id = 'v' + stamp + 'i' + (counter++); } while (taken.has(id));
      return id;
    };
    const added = [];
    let skipped = 0;
    incoming.forEach(v => {
      if (v.id && byId[v.id] && JSON.stringify(byId[v.id]) === JSON.stringify(v)) { skipped++; return; }
      const copy = Object.assign({}, v);
      if (!copy.id || taken.has(copy.id)) {
        if (copy.id) copy.name = (copy.name || '') + ' (Import)';
        copy.id = freshId();
      }
      taken.add(copy.id);
      byId[copy.id] = copy;
      added.push(copy);
    });
    return { villages: existing.concat(added), added, skipped };
  }

  /** Triggers a browser download of a text as a file. */
  function downloadText(text, filename, type) {
    const blob = new Blob([text], { type: type || 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /** Triggers a browser download of an object as a JSON file. */
  function downloadJson(obj, filename) {
    downloadText(JSON.stringify(obj, null, 2), filename, 'application/json');
  }

  DD.storage = {
    adapter: new LocalStorageAdapter(),
    setAdapter: function (a) { DD.storage.adapter = a; },
    load: function () { return DD.storage.adapter.load(); },
    save: function (data) { return DD.storage.adapter.save(data); },
    normalize, mergeVillages, downloadJson, downloadText, renameSpeciesFields,
    LocalStorageAdapter, STORAGE_KEY, BACKUP_KEY, SCHEMA_VERSION
  };
})(typeof window !== 'undefined' ? window : globalThis);
