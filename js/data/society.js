/* People and community: trades, allegiances, character flavour, house descriptions. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  DD.DATA = DD.DATA || {};
  const bi = DD.util.bi;

  DD.DATA.society = {

    /**
     * Trades. Fields:
     *  essential  1 = the village must have exactly one holder of this trade
     *  weight     relative chance when filling the population
     *  regions    whitelist; omitted = available everywhere
     *  tone       whitelist; omitted = available in every tone
     *  faction    fixed allegiance, otherwise drawn from FACTION_WEIGHTS
     */
    professions: [
      { id: 'schultheiss', name: bi('Schultheiß', 'Reeve'), essential: 1, weight: 1, faction: 'gemeinde' },
      { id: 'wirt', name: bi('Wirt/in', 'Tavern keeper'), essential: 1, weight: 2 },
      { id: 'schankmagd', name: bi('Schankmagd/-knecht', 'Bar worker'), weight: 3 },
      { id: 'koch', name: bi('Koch/Köchin', 'Cook'), weight: 2 },
      { id: 'schmied', name: bi('Schmied', 'Blacksmith'), essential: 1, weight: 2 },
      { id: 'zimmermann', name: bi('Zimmermann', 'Carpenter'), weight: 2 },
      { id: 'maurer', name: bi('Maurer', 'Mason'), weight: 1 },
      { id: 'gerber', name: bi('Gerber', 'Tanner'), weight: 1 },
      { id: 'waertner', name: bi('Torwart / Wärter', 'Gatekeeper'), weight: 1 },
      { id: 'bauer', name: bi('Bauer / Bäuerin', 'Farmer'), weight: 10 },
      { id: 'pachter', name: bi('Pächter', 'Tenant farmer'), weight: 4 },
      { id: 'hirte', name: bi('Hirte', 'Herdsman'), weight: 3 },
      { id: 'jaeger', name: bi('Jäger', 'Hunter'), weight: 3 },
      { id: 'fischer', name: bi('Fischer', 'Fisher'), weight: 2, regions: ['fluss', 'kueste', 'moor'] },
      { id: 'mueller', name: bi('Müller', 'Miller'), essential: 1, weight: 1, regions: ['fluss', 'huegel'] },
      { id: 'kaufmann', name: bi('Krämer / Händler', 'Trader'), essential: 1, weight: 2 },
      { id: 'fuhrmann', name: bi('Fuhrmann', 'Wagoner'), weight: 2 },
      { id: 'priester', name: bi('Priester / Geistliche', 'Priest'), essential: 1, weight: 1, faction: 'tempel' },
      { id: 'krauterfrau', name: bi('Kräuterfrau/-mann', 'Herbalist'), essential: 1, weight: 2 },
      { id: 'barbier', name: bi('Barbier', 'Barber-surgeon'), weight: 1 },
      { id: 'schreiber', name: bi('Schreiber', 'Scribe'), weight: 1 },
      { id: 'brauer', name: bi('Brauer/in', 'Brewer'), weight: 1 },
      { id: 'baecker', name: bi('Bäcker/in', 'Baker'), weight: 2 },
      { id: 'metzger', name: bi('Metzger', 'Butcher'), weight: 2 },
      { id: 'weber', name: bi('Weber/in', 'Weaver'), weight: 2 },
      { id: 'loehner', name: bi('Tagelöhner', 'Labourer'), weight: 6 },
      { id: 'holzhauer', name: bi('Holzhauer', 'Woodcutter'), weight: 3, regions: ['wald', 'gebirge'] },
      { id: 'kohler', name: bi('Köhler', 'Charcoal burner'), weight: 1, regions: ['wald', 'moor'] },
      { id: 'bergmann', name: bi('Bergmann', 'Miner'), weight: 2, regions: ['gebirge', 'huegel'] },
      { id: 'zollner', name: bi('Zöllner', 'Customs officer'), weight: 1, regions: ['gebirge', 'fluss', 'kueste'] },
      { id: 'seiler', name: bi('Seiler', 'Ropemaker'), weight: 1 },
      { id: 'faesser', name: bi('Fassbinder', 'Cooper'), weight: 1 },
      { id: 'totengraeber', name: bi('Totengräber', 'Gravedigger'), weight: 1 },
      { id: 'musikant', name: bi('Spielleute', 'Minstrel'), weight: 1 },
      { id: 'hexe', name: bi('Einsiedlerin / „die Hexe“', 'Recluse “the witch”'), weight: 1 },
      { id: 'bettler', name: bi('Bettler', 'Beggar'), weight: 2 },
      { id: 'scharfrichter', name: bi('Scharfrichter', 'Executioner'), weight: 1, tone: ['angekratzt', 'duester'] },
      { id: 'ritter', name: bi('verpflichteter Reiter', 'Hired man-at-arms'), weight: 1, faction: 'adel' },
      { id: 'gelehrter', name: bi('Wandergelehrter', 'Wandering scholar'), weight: 1 },
      { id: 'hauswart', name: bi('Hauswart/-wartin', 'Homemaker'), weight: 0 },
      { id: 'kinder', name: bi('Kind', 'Child'), weight: 0 }
    ],

    factions: [
      { id: 'gemeinde', name: bi('Gemeinde', 'Village council') },
      { id: 'tempel', name: bi('Tempel', 'Temple') },
      { id: 'gilde', name: bi('Gilde', 'Guild') },
      { id: 'adel', name: bi('Der Landadel', 'Local nobility') },
      { id: 'frei', name: bi('Niemandem verpflichtet', 'Loyal to no one') }
    ],

    /* [faction id, weight] used when a trade has no fixed allegiance. */
    factionWeights: [['frei', 6], ['gemeinde', 3], ['gilde', 2], ['tempel', 1], ['adel', 1]],

    politics: {
      de: ['will mehr Selbstverwaltung', 'hält zum Adel', 'will den Tempel stärken', 'ist gegen neue Steuern',
           'sorgt sich um die Armen', 'will die Mühle erweitern', 'baut auf die Gilde', 'fürchtet fremde Händler',
           'will die Fehde beenden', 'drängt auf eine Wachordnung'],
      en: ['wants self-rule', 'backs the nobility', 'wants the temple strengthened', 'opposes new taxes',
           'cares for the poor', 'wants the mill expanded', 'trusts the guild', 'fears foreign traders',
           'wants the feud ended', 'pushes for a watch']
    },

    /**
     * Character traits.
     * w  draw weight: how often the trait appears (weights sum to ~110, so
     *    w 9 is roughly every tenth draw and w 1 is a one-in-a-hundred trait)
     * v  moral valence on a -3..+3 scale: -3 = outright harmful to the
     *    community, 0 = two-edged or neutral, +3 = a pillar of the village
     * tier life stage needed to carry the trait: 1 = plausible at any talking
     *    age (the default, so it is left out), 2 = needs the experience of an
     *    adult life, 3 = needs a past of their own. The generator measures the
     *    stage against the life span of the species, so a half-orc youth and
     *    an elven youth are judged by their own years.
     * Villagers store the trait *id*, so the label follows the UI language.
     */
    traits: [
      { id: 'geschwatzig',  w: 9, v:  0, name: bi('geschwätzig', 'gossipy') },
      { id: 'hilfsbereit',  w: 8, v:  2, name: bi('hilfsbereit', 'helpful') },
      { id: 'puenktlich',   w: 8, v:  2, tier: 2, name: bi('pünktlich', 'punctual') },
      { id: 'stur',         w: 8, v: -1, name: bi('stur', 'stubborn') },
      { id: 'neugierig',    w: 7, v:  1, name: bi('neugierig', 'curious') },
      { id: 'misstrauisch', w: 6, v: -1, name: bi('misstrauisch', 'wary') },
      { id: 'humorvoll',    w: 6, v:  2, name: bi('humorvoll', 'witty') },
      { id: 'fromm',        w: 6, v:  1, tier: 2, name: bi('fromm', 'devout') },
      { id: 'aberglaeubisch', w: 5, v: 0, name: bi('abergläubisch', 'superstitious') },
      { id: 'bedaechtig',   w: 5, v:  1, tier: 2, name: bi('bedächtig', 'deliberate') },
      { id: 'geizig',       w: 5, v: -2, tier: 2, name: bi('geizig', 'miserly') },
      { id: 'schweigsam',   w: 4, v:  0, name: bi('schweigsam', 'taciturn') },
      { id: 'jaehzornig',   w: 4, v: -2, tier: 2, name: bi('jähzornig', 'hot-tempered') },
      { id: 'ehrgeizig',    w: 4, v:  0, tier: 2, name: bi('ehrgeizig', 'ambitious') },
      { id: 'redlich',      w: 4, v:  3, tier: 2, name: bi('redlich', 'honest') },
      { id: 'mutig',        w: 4, v:  2, tier: 2, name: bi('mutig', 'brave') },
      { id: 'muerrisch',    w: 4, v: -1, name: bi('mürrisch', 'grouchy') },
      { id: 'feige',        w: 3, v: -2, tier: 2, name: bi('feige', 'cowardly') },
      { id: 'eitel',        w: 3, v: -1, tier: 2, name: bi('eitel', 'vain') },
      { id: 'neidisch',     w: 3, v: -2, name: bi('neidisch', 'envious') },
      { id: 'gutglaeubig',  w: 3, v:  0, name: bi('gutgläubig', 'gullible') },
      { id: 'spendabel',    w: 3, v:  3, tier: 2, name: bi('spendabel', 'generous') },
      { id: 'rachgierig',   w: 2, v: -3, tier: 3, name: bi('rachgierig', 'vindictive') },
      { id: 'heuchlerisch', w: 2, v: -3, tier: 3, name: bi('heuchlerisch', 'hypocritical') },
      { id: 'einnehmend',   w: 2, v:  2, tier: 2, name: bi('einnehmend', 'charming') },
      { id: 'unberechenbar', w: 2, v: -1, tier: 2, name: bi('unberechenbar', 'unpredictable') },
      /* Deliberately rare: a village of 60 souls will show one of these at most,
         which is exactly what makes them worth a side quest. */
      { id: 'soziopathisch', w: 1, v: -3, tier: 3, name: bi('soziopathisch', 'sociopathic') },
      { id: 'skrupellos',   w: 1, v: -3, tier: 3, name: bi('skrupellos', 'unscrupulous') },
      { id: 'paranoid',     w: 1, v: -2, tier: 3, name: bi('paranoid', 'paranoid') },
      { id: 'aufopfernd',   w: 1, v:  3, tier: 3, name: bi('aufopfernd', 'self-sacrificing') },
      { id: 'wahnsinnig',   w: 1, v: -2, tier: 3, name: bi('wirr im Kopf', 'unhinged') }
    ],

    quirks: {
      de: ['klopft beim Sprechen zweimal auf den Tisch', 'trägt immer denselben verbeulten Hut',
           'lacht laut, wenn es unpassend ist', 'zählt beim Denken laut', 'mag keine Hunde',
           'trinkt den Tee stets zu heiß', 'grüßt nur mit dem Ellenbogen', 'hat für jedes Wetter einen anderen Stock',
           'spricht mit dem Vieh auf Namen', 'weint bei Hochzeiten'],
      en: ['knocks twice on the table when talking', 'always wears the same dented hat',
           'laughs loudly at the wrong moments', 'counts aloud while thinking', 'hates dogs',
           'drinks tea far too hot', 'greets only with an elbow', 'owns a different stick for every weather',
           'names the cattle and talks to them', 'weeps at weddings']
    },

    /* Backstory lines a person may carry. tier works exactly like the trait
       tiers: 1 = could happen to a youngster, 2 = something an adult did,
       3 = a past that takes years to gather. Children get no secret at all,
       so a five-year-old never carries a broken oath. */
    secrets: [
      { tier: 3, text: bi('hat einst für einen fremden Herrn gespioniert', 'once spied for a foreign lord') },
      { tier: 1, text: bi('ist mit einem Banditen verwandt', 'is kin to a bandit') },
      { tier: 2, text: bi('kennt den echten Urheber des Dorfbrandes', 'knows who truly started the village fire') },
      { tier: 3, text: bi('hat einen Treueid gebrochen', 'broke an oath once') },
      { tier: 2, text: bi('hortete Getreide aus dem letzten Hungerwinter', 'hoarded grain through the last hunger winter') },
      { tier: 3, text: bi('hat ein Kind vor dem Tempel versteckt', 'hid a child from the temple') },
      { tier: 2, text: bi('weiß, wo die Grenzsteine wirklich stehen', 'knows where the boundary stones really stand') },
      { tier: 2, text: bi('ist nicht, der oder die zu sein er vorgibt', 'is not who they claim to be') },
      { tier: 2, text: bi('hat aus der Mühle gestohlen', 'stole from the mill') },
      { tier: 2, text: bi('besitzt eine verbotene Schriftrolle', 'owns a forbidden scroll') },
    ],

    /* What a person is working towards right now; the mini quests grow out of
       these, so the tiers keep them believable: tier 1 = a child can want this,
       tier 2 = adult business, tier 3 = a standing or a burden only somebody
       older carries. */
    goals: [
      { tier: 2, text: bi('will die Ernte vor dem Regen retten', 'wants to save the harvest before the rain') },
      { tier: 3, text: bi('braucht einen Heiler für sein Kind', 'needs a healer for a child') },
      { tier: 3, text: bi('will die Mühle kaufen', 'wants to buy the mill') },
      { tier: 2, text: bi('will eine Fehde beilegen', 'wants to end a feud') },
      { tier: 1, text: bi('hofft auf ein Fest', 'hopes for a festival') },
      { tier: 2, text: bi('will den neuen Nachbarn verjagen', 'wants to drive off the new neighbour') },
      { tier: 3, text: bi('sucht eine Heirat', 'is looking for a marriage') },
      { tier: 3, text: bi('will die Schulden tilgen', 'wants to clear their debts') },
      { tier: 3, text: bi('will den Wald ausmessen lassen', 'wants the forest surveyed') },
      { tier: 1, text: bi('hofft auf ein Zeichen der Götter', 'hopes for a sign from the gods') },
      { tier: 2, text: bi('will den Braten beim Fest gewinnen', 'wants to win the feast roast') },
      { tier: 2, text: bi('will verschollenes Vieh finden', 'wants to find lost cattle') },
      { tier: 1, text: bi('will einen Hund haben', 'wants a dog of their own') },
      { tier: 1, text: bi('will das Schnitzen lernen', 'wants to learn carving') },
      { tier: 1, text: bi('will reiten lernen', 'wants to learn to ride') },
      { tier: 1, text: bi('erzählt gern von Drachen', 'loves telling stories about dragons') }
    ],

    houseTypes: {
      de: ['Fachwerkhaus', 'Lehmhaus', 'Steinhaus mit Stall', 'Schindeldach-Hütte', 'Doppelhaus mit Tenne',
           'Weberei-Wohnhaus', 'Wohnhaus am Brunnen', 'Verfallene Hütte', 'Haus mit Webstuhl', 'Rauchhaus'],
      en: ['timber-frame house', 'clay house', 'stone house with byre', 'shingle cottage',
           'double house with threshing floor', 'weaver’s dwelling', 'house at the well',
           'decaying hut', 'house with a loom', 'smoke house']
    },

    houseConditions: {
      de: ['solide', 'reparaturbedürftig', 'frisch geflickt', 'baufällig', 'stolz erhalten'],
      en: ['sound', 'needing repair', 'freshly patched', 'rickety', 'proudly kept']
    },

    houseNotes: {
      de: ['Garten mit Kräuterspirale', 'Gatter mit drei Ziegen', 'Rußschwarte am Dach', 'Brunnen im Hof',
           'Weinkeller unter dem Haus', 'eingestürzter Schuppen', 'Großer Webstuhl im Erdgeschoss',
           'Grabstein im Vorgarten', 'Alte Eiche am Giebel', 'Nur notdürftig verglaste Fenster'],
      en: ['herb spiral in the garden', 'pen with three goats', 'smoke-blackened eaves', 'well in the yard',
           'wine cellar beneath', 'collapsed shed', 'large loom on the ground floor',
           'grave stone in the front yard', 'old oak at the gable', 'windows only roughly glazed']
    },

    /**
     * Buildings. Fields:
     *  essential 1 = always built; regions/tone work as in professions.
     * Building names stay bilingual so the label follows the UI language.
     */
    buildings: [
      { id: 'kneipe', name: bi('Zur letzten Kerze', 'The Last Candle'), essential: 1 },
      { id: 'tempel', name: bi('Kapelle', 'Chapel'), essential: 1 },
      { id: 'marktplatz', name: bi('Marktplatz', 'Market square'), essential: 1 },
      { id: 'brunnen', name: bi('Dorfbrunnen', 'Village well'), essential: 1 },
      { id: 'schmiede', name: bi('Schmiede', 'Smithy'), essential: 1 },
      { id: 'gemeindehaus', name: bi('Gemeindehaus', 'Council house'), essential: 1 },
      { id: 'friedhof', name: bi('Friedhof mit Beinhaus', 'Graveyard with ossuary'), essential: 1 },
      { id: 'muehle', name: bi('Mühle', 'Mill'), regions: ['fluss', 'huegel'] },
      { id: 'moorhuette', name: bi('Moorkate', 'Moor croft'), regions: ['moor'] },
      { id: 'anlegestelle', name: bi('Anlegestelle', 'Landing stage'), regions: ['fluss', 'kueste'] },
      { id: 'leuchtturm', name: bi('Feuerzeichen', 'Beacon'), regions: ['kueste'] },
      { id: 'wachtturm', name: bi('Wachturm', 'Watchtower'), tone: ['angekratzt', 'duester'] },
      { id: 'saege', name: bi('Säge', 'Sawmill'), regions: ['wald', 'gebirge'] },
      { id: 'gerberei', name: bi('Gerberei', 'Tannery') },
      { id: 'brauerei', name: bi('Brauerei', 'Brewhouse') },
      { id: 'backhaus', name: bi('Backhaus', 'Bakehouse') },
      { id: 'gasthof', name: bi('Gasthof', 'Inn with rooms') },
      { id: 'steinbruch', name: bi('Steinbruch', 'Quarry'), regions: ['gebirge', 'huegel'] },
      { id: 'speicher', name: bi('Kornspeicher', 'Granary') },
      { id: 'siechenhaus', name: bi('Siechenhaus', 'Sick house'), tone: ['duester', 'angekratzt'] },
      { id: 'meiler', name: bi('Köhlermeiler', 'Charcoal clamp'), regions: ['wald'] },
      { id: 'zollhaus', name: bi('Zollhaus', 'Customs house'), regions: ['gebirge', 'fluss'] },
      { id: 'gestuet', name: bi('Gestüt des Landadels', 'Stud of the lord') }
    ],

    /* building type id -> trade id of its usual owner */
    buildingTrades: {
      kneipe: 'wirt', schmiede: 'schmied', muehle: 'mueller', brauerei: 'brauer',
      backhaus: 'baecker', gerberei: 'gerber', gasthof: 'wirt', zollhaus: 'zollner',
      speicher: 'kaufmann', tempel: 'priester', gemeindehaus: 'schultheiss', saege: 'zimmermann'
    }
  };

  /**
   * Trait id -> trait record, built once at load time.
   * Villagers only store trait ids, so this map is how the interface turns
   * 'puenktlich' back into 'pünktlich' / 'punctual'.
   */
  DD.DATA.society.traitById = {};
  DD.DATA.society.traits.forEach(function (tr) { DD.DATA.society.traitById[tr.id] = tr; });
})(typeof window !== 'undefined' ? window : globalThis);
