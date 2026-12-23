/* Language handling for interface labels.
   The name "locale" is deliberate: this module picks the language of the UI
   chrome (buttons, table headings, tab names). Generated *content* – names,
   dishes, rumours – is stored bilingually inside the data files and resolved
   with DD.locale.text(). */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});

  /* UI strings, one map per language. Keys are shared across languages. */
  const LABELS = {
    de: {
      appTitle: 'Dorfschmiede',
      appSub: 'Dorf, Bürger, Kneipe & Miniquests für deine D&D-Runde',
      newVillage: 'Neues Dorf', dice: 'Würfeln', language: 'Sprache',
      villages: 'Meine Dörfer', create: 'Anlegen', duplicate: 'Duplizieren', del: 'Löschen',
      export: 'Export', import: 'Import', seed: 'Seed', rollSeed: 'Seed würfeln',
      villageName: 'Dorfname', rollName: 'würfeln', houses: 'Häuser', population: 'Bevölkerung',
      size: 'Größe', region: 'Region', tone: 'Ton',
      simDay: 'Tag',
      day1: '+1 Tag', day7: '+7 Tage', day30: '+30 Tage', day100: '+100 Tage', resetSim: 'Zurücksetzen',
      intensity: 'Eingriff der Simulation',
      intensity_0: 'Aus', intensity_1: 'Würzige Aufhänger', intensity_2: 'Lebendige Welt',
      tab_overview: 'Übersicht', tab_citizens: 'Bürger', tab_relations: 'Beziehungen',
      tab_houses: 'Häuser & Gebäude', tab_tavern: 'Kneipe', tab_quests: 'Miniquests', tab_chronicle: 'Chronik',
      villageCore: 'Der Dorfkern', rumorsTitle: 'Was gerade in aller Munde ist',
      meters: 'Dorfzustand', notables: 'Wichtige Leute',
      m_morale: 'Stimmung', m_supply: 'Vorräte', m_security: 'Sicherheit', m_faith: 'Frömmigkeit', m_noble: 'Gunst des Adels',
      search: 'Suchen: Name, Beruf, Geheimnis …', onlyHeads: 'nur Familienoberhäupter', onlyInn: 'nur Stammgäste',
      age: 'Jahre', household: 'Haushalt', faction: 'Gefolgschaft', influence: 'Einfluss', wealth: 'Wohlstand',
      politics: 'Haltung', trait: 'Art', quirk: 'Marotte', secret: 'Geheimnis', goal: 'Will heute',
      traitLegend: 'Züge: grün = nützlich fürs Dorf, grau = zwiespältig, rot = schädlich · ◆ = sehr selten',
      traitRare: 'Sehr seltener Zug',
      newcomer: 'Neu im Dorf seit',
      hh_haupt: 'Familienoberhaupt', hh_partner: 'Partner/in', hh_kind: 'Kind', hh_ledig: 'Alleinstehend',
      species: 'Volk', mainSpecies: 'Hauptvolk', outsiderShare: 'Andere Völker',
      outsiderNote: 'Höchstens 10 % der Bewohner gehören einem anderen Volk an.',
      foreigners: 'Fremde',
      relWho: 'Wer', relKind: 'Beziehung', relWhom: 'Zu wem', relStrength: 'Intensität', relSince: 'Seit',
      relGraph: 'Beziehungsdiagramm', relHint: 'Klicke eine Person, um nur ihre Beziehungen zu sehen.',
      rel_friend: 'Freundschaft', rel_feud: 'Fehde', rel_kin: 'Verwandtschaft', rel_romance: 'Zuneigung',
      rel_debt: 'Schuld', rel_patron: 'Gönner', rel_mentor: 'Lehrherr', rel_neighbor: 'Nachbarschaft', rel_suspicion: 'Misstrauen',
      housesTitle: 'Häuser', addr: 'Anschrift', condition: 'Zustand', note: 'Anmerkung',
      type: 'Typ', trade: 'Beruf', all: 'Alle',
      buildingsTitle: 'Öffentliche Gebäude & Betriebe', owner: 'Inhaber', villageMap: 'Dorfplan',
      innProfile: 'Wirtshaus', innDesc: 'Steckbrief', innMap: 'Grundriss des Schankraums',
      innMapHint: 'Klick auf einen Tisch: dort sitzt jemand – und die Karte zeigt, was er gerade bestellt.',
      menu: 'Speisekarte', drinks: 'Getränkekarte', rooms: 'Kammer & Preise', houseRules: 'Hausregeln',
      specials: 'Heutige Specials', regulars: 'Stammtisch', founded: 'Gegründet',
      qOpen: 'offen', qTaken: 'angenommen', qDone: 'erledigt', qFailed: 'gescheitert',
      qRoll: 'Miniquest würfeln', qGiver: 'Auftraggeber', qPlace: 'Ort', qReward: 'Belohnung',
      qDue: 'Fällig', qFrom: 'Aus der Chronik',
      chronSearch: 'Chronik durchsuchen …',
      diff_low: 'leicht', diff_mid: 'mittel', diff_high: 'gefährlich',
      empty: 'Noch kein Dorf. Lege oben eines an.',
      none: '—', entries: 'Einträge', people: 'Personen', questsCount: 'Quests',
      confirmDelete: 'Dieses Dorf wirklich löschen?',
      needNet: 'React konnte nicht geladen werden. Diese App braucht Internet für das React-Paket.',
      name: 'Name', price: 'Preis', kitchen: 'Küche', innkeeper: 'Wirt/in', shownOf: 'von',
      kind_all: 'Alle Einträge', kind_relation: 'Beziehungen', kind_weather: 'Wetter', kind_life: 'Dorfleben',
      kind_quest: 'Quests', kind_festival: 'Feste', kind_note: 'Notizen',
      importDone: 'Importierte Dörfer', importEmpty: 'In dieser Datei ist kein Dorf.',
      importFailed: 'Diese Datei ist kein lesbarer JSON-Export.',
      saveFailed: 'Speichern im Browser hat nicht geklappt. Sichere deine Dörfer mit „Export JSON“.',
      saveDamaged: 'Der Speicherstand war beschädigt. Lesbare Dörfer sind geladen, das Original liegt als Kopie im Browserspeicher.',
      dayWord: 'Tag',
    },
    en: {
      appTitle: 'Village Forge',
      appSub: 'Village, villagers, tavern & mini quests for your D&D group',
      newVillage: 'New village', dice: 'Roll', language: 'Language',
      villages: 'My villages', create: 'Create', duplicate: 'Duplicate', del: 'Delete',
      export: 'Export', import: 'Import', seed: 'Seed', rollSeed: 'Roll seed',
      villageName: 'Village name', rollName: 'roll', houses: 'Houses', population: 'Population',
      size: 'Size', region: 'Region', tone: 'Tone',
      simDay: 'Day',
      day1: '+1 day', day7: '+7 days', day30: '+30 days', day100: '+100 days', resetSim: 'Reset',
      intensity: 'Simulation impact',
      intensity_0: 'Off', intensity_1: 'Flavour hooks only', intensity_2: 'Living world',
      tab_overview: 'Overview', tab_citizens: 'Villagers', tab_relations: 'Relations',
      tab_houses: 'Houses & buildings', tab_tavern: 'Tavern', tab_quests: 'Mini quests', tab_chronicle: 'Chronicle',
      villageCore: 'The heart of the village', rumorsTitle: 'On everyone’s lips',
      meters: 'Village condition', notables: 'Notable people',
      m_morale: 'Morale', m_supply: 'Supply', m_security: 'Safety', m_faith: 'Piety', m_noble: 'Noble favour',
      search: 'Search: name, trade, secret …', onlyHeads: 'household heads only', onlyInn: 'regulars only',
      age: 'years', household: 'Household', faction: 'Allegiance', influence: 'Influence', wealth: 'Wealth',
      politics: 'Stance', trait: 'Trait', quirk: 'Quirk', secret: 'Secret', goal: 'Wants today',
      traitLegend: 'Traits: green = helps the village, grey = two-edged, red = harmful · ◆ = very rare',
      traitRare: 'Very rare trait',
      newcomer: 'Arrived',
      hh_haupt: 'Head of household', hh_partner: 'Partner', hh_kind: 'Child', hh_ledig: 'Single adult',
      species: 'Species', mainSpecies: 'Main species', outsiderShare: 'Other species',
      outsiderNote: 'At most 10 % of the inhabitants belong to another species.',
      foreigners: 'Of another species',
      relWho: 'Who', relKind: 'Relation', relWhom: 'To whom', relStrength: 'Strength', relSince: 'Since',
      relGraph: 'Relation graph', relHint: 'Click a person to show only their relations.',
      rel_friend: 'Friendship', rel_feud: 'Feud', rel_kin: 'Kinship', rel_romance: 'Romance',
      rel_debt: 'Debt', rel_patron: 'Patronage', rel_mentor: 'Mentor', rel_neighbor: 'Neighbours', rel_suspicion: 'Suspicion',
      housesTitle: 'Houses', addr: 'Address', condition: 'Condition', note: 'Note',
      type: 'Type', trade: 'Trade', all: 'All',
      buildingsTitle: 'Public buildings & trades', owner: 'Owner', villageMap: 'Village map',
      innProfile: 'Tavern', innDesc: 'Profile', innMap: 'Tavern floor plan',
      innMapHint: 'Click a table: someone sits there – the card shows what they ordered.',
      menu: 'Menu', drinks: 'Drinks', rooms: 'Rooms & rates', houseRules: 'House rules',
      specials: 'Today’s specials', regulars: 'Regulars', founded: 'Founded',
      qOpen: 'open', qTaken: 'taken', qDone: 'done', qFailed: 'failed',
      qRoll: 'Roll a mini quest', qGiver: 'Quest giver', qPlace: 'Place', qReward: 'Reward',
      qDue: 'Due', qFrom: 'From the chronicle',
      chronSearch: 'Search chronicle …',
      diff_low: 'easy', diff_mid: 'moderate', diff_high: 'dangerous',
      empty: 'No village yet. Create one above.',
      none: '—', entries: 'entries', people: 'people', questsCount: 'quests',
      confirmDelete: 'Really delete this village?',
      needNet: 'React could not be loaded. This app needs internet for the React package.',
      name: 'Name', price: 'Price', kitchen: 'Kitchen', innkeeper: 'Keeper', shownOf: 'of',
      kind_all: 'All entries', kind_relation: 'Relations', kind_weather: 'Weather', kind_life: 'Village life',
      kind_quest: 'Quests', kind_festival: 'Festivals', kind_note: 'Notes',
      importDone: 'Villages imported', importEmpty: 'There is no village in this file.',
      importFailed: 'This file is not a readable JSON export.',
      saveFailed: 'Saving in the browser failed. Keep your villages safe with “Export JSON”.',
      saveDamaged: 'The saved data was damaged. Readable villages are loaded, the original is kept as a copy in the browser storage.',
      dayWord: 'Day',
    }
  };

  let current = 'de';

  /** Sets the UI language; anything other than "en" falls back to German. */
  function setLang(l) { current = (l === 'en') ? 'en' : 'de'; }

  /** Runs fn with another language active and restores the current one afterwards. */
  function withLang(lang, fn) {
    const before = current;
    setLang(lang);
    try { return fn(); } finally { current = before; }
  }

  /** Returns the active UI language. */
  function getLang() { return current; }

  /** Looks up an interface label, falling back to German, then to the key. */
  function t(key) { return (LABELS[current] && LABELS[current][key]) || LABELS.de[key] || key; }

  /** Resolves a bilingual data value ({de, en}) into the active language. */
  function text(value) {
    if (value == null) return '';
    if (typeof value === 'string') return value;
    return value[current] || value.de || value.en || '';
  }

  DD.locale = { setLang, getLang, withLang, t, text, LABELS };
})(typeof window !== 'undefined' ? window : globalThis);
