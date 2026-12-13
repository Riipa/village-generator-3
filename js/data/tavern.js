/* Tavern content: names, character, house rules, rooms, food and drink. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  DD.DATA = DD.DATA || {};
  const bi = DD.util.bi;

  DD.DATA.tavern = {

    innNames: {
      de: ['Zum müden Esel', 'Zur goldenen Garbe', 'Beim halben Fass', 'Zur silbernen Forelle', 'Drei Schwalben',
           'Zum rauchigen Besen', 'Zur grünen Krücke', 'Beim schlafenden Bären', 'Zum letzten Licht',
           'Zwei Hände voll', 'Zur salzigen Suppe'],
      en: ['The Tired Ass', 'The Golden Sheaf', 'At the Half Barrel', 'The Silver Trout', 'Three Swallows',
           'The Smoky Broom', 'The Green Crutch', 'The Sleeping Bear', 'The Last Light',
           'Two Hands Full', 'The Salted Soup']
    },

    /* One-line character description shown in the tavern profile. */
    innTraits: {
      de: ['Rußige Balken, immer ein freier Platz am Kamin.', 'Zwei Katzen, eine namens Steuer.',
           'Der Wirt hört alles und erzählt nichts.', 'Sitzbänke, die nach alter Suppe riechen.',
           'Eine Kerbe im Balken für jeden ausgeschenkten Krug.', 'Man spielt hier Wurfscheiben – über den Tisch.',
           'Der Hinterraum ist Mägden und Knechten vorbehalten.', 'Der Zapfhahn ist aus einem gezinkten Knochen.'],
      en: ['Soot-blackened beams, always a free seat by the hearth.', 'Two cats, one named Tax.',
           'The keeper hears everything and repeats nothing.', 'Benches that smell of old soup.',
           'A notch in the beam for every jug poured.', 'Darts are thrown here – across the table.',
           'The back room is reserved for serving folk.', 'The tap handle is carved from a cheated bone.']
    },

    houseRules: {
      de: ['Wer etwas zerbricht, zahlt den Krug des Nachbarn.', 'Keine Waffen an der Theke.', 'Karten nur bis Mitternacht.',
           'Fremde zahlen einen halben Kreuzer mehr.', 'Wer anschreibt, pflegt danach die Ställe.'],
      en: ['Break it, pay your neighbour’s jug.', 'No weapons at the bar.', 'Cards only until midnight.',
           'Strangers pay half a crown more.', 'Write a tab, muck the stables after.']
    },

    /* [room label, price in gp, note] */
    rooms: {
      de: [['Kammer unterm Dach', 3, 'Heu statt Matratze, dafür warm'],
           ['Stube mit Fenster', 6, 'Fenster! Und ein Krug Wasser gratis.'],
           ['Bettenraum für vier', 4, 'Zusammenrücken, aber günstig'],
           ['Adelskammer', 12, 'Nur mit Geleit, Bett mit Vorhang']],
      en: [['Loft room', 3, 'Hay instead of a mattress, but warm'],
           ['Window parlour', 6, 'A window! Jug of water free.'],
           ['Shared room for four', 4, 'Crowded but cheap'],
           ['Lord’s chamber', 12, 'By escort only, curtained bed']]
    },

    /**
     * Menu pools per category.
     * reg: regions the dish fits ('*' = everywhere); p: base price in copper pieces.
     */
    menu: {
      Vorspeise: [
        { n: bi('Brot mit Lauchbutter', 'Bread with leek butter'), p: 2, reg: ['*'], d: bi('Grobes Brot, dicke Butter, Schnittlauch', 'Coarse bread, thick butter, chives') },
        { n: bi('Geräucherte Forelle', 'Smoked trout'), p: 6, reg: ['fluss', 'kueste', 'moor'], d: bi('Mit sauren Gurken', 'With pickled cucumbers') },
        { n: bi('Schwarzwurzel-Salat', 'Salsify salad'), p: 4, reg: ['*'], d: bi('Mit Essig und Haselnüssen', 'With vinegar and hazelnuts') },
        { n: bi('Eierfladen', 'Egg flatbread'), p: 3, reg: ['*'], d: bi('Speckwürfel, grobes Salz', 'Bacon dice, coarse salt') },
        { n: bi('Miesmuscheln am Topf', 'Mussels from the pot'), p: 5, reg: ['kueste'], d: bi('Mit Weißwein und Fenchel', 'With white wine and fennel') }
      ],
      Suppe: [
        { n: bi('Kartoffel-Schinken-Suppe', 'Potato and ham soup'), p: 5, reg: ['*'], d: bi('Dick, mit Krümeln', 'Thick, with crumbs') },
        { n: bi('Krautsuppe mit Rauchfleisch', 'Cabbage soup with smoked meat'), p: 4, reg: ['*'], d: bi('Der Klassiker hier', 'The house staple') },
        { n: bi('Fischsud mit Wurzelwerk', 'Fish broth with roots'), p: 6, reg: ['fluss', 'kueste'], d: bi('Scharf gewürzt', 'Spiced hot') },
        { n: bi('Kürbissuppe mit Kernöl', 'Pumpkin soup with seed oil'), p: 4, reg: ['*'], d: bi('Süßlich, Herbstküche', 'Sweetish, autumn fare') },
        { n: bi('Brenssel mit Eierstich', 'Nettle soup with custard'), p: 3, reg: ['wald', 'huegel'], d: bi('Frühling im Napf', 'Spring in a bowl') }
      ],
      Hauptgericht: [
        { n: bi('Geschmortes Wildbret mit Wacholder', 'Venison stew with juniper'), p: 12, reg: ['wald', 'gebirge', 'huegel'], d: bi('Mit Rösti und Preiselbeeren', 'With grated potato and lingonberries') },
        { n: bi('Schweinebauch mit Sauerkraut', 'Pork belly with sourkraut'), p: 9, reg: ['*'], d: bi('Kartoffeln, fetter Saft', 'Potatoes, rich gravy') },
        { n: bi('Gebratene Gans mit Äpfeln', 'Roast goose with apples'), p: 14, reg: ['*'], d: bi('Nur an guten Tagen', 'Only on good days') },
        { n: bi('Forelle blau', 'Trout, blue'), p: 10, reg: ['fluss', 'moor'], d: bi('In Essig gezogen, Meerrettich', 'Drawn in vinegar, horseradish') },
        { n: bi('Kabeljau mit Senkröste', 'Cod with mustard crust'), p: 11, reg: ['kueste'], d: bi('Und Salzkarotten', 'And salted carrots') },
        { n: bi('Topf mit Bohnen und Speck', 'Pot of beans and bacon'), p: 7, reg: ['*'], d: bi('Sättigt zwei für einen', 'Feeds two for one') },
        { n: bi('Klöße in Zwiebelsauce', 'Dumplings in onion sauce'), p: 6, reg: ['huegel', 'moor'], d: bi('Der Arme-Leute-Sonntag', 'Poor folk’s Sunday') },
        { n: bi('Gebackener Kürbis mit Käse', 'Baked pumpkin with cheese'), p: 8, reg: ['*'], d: bi('Schwarzbrot dazu', 'Dark bread alongside') },
        { n: bi('Steinbeißer am Spieß', 'Grilled rockfish on a spit'), p: 12, reg: ['kueste'], d: bi('Zitrone, viel Pfeffer', 'Lemon, much pepper') },
        { n: bi('Rindpökel mit Rote Bete', 'Salt beef with beetroot'), p: 10, reg: ['gebirge', 'huegel'], d: bi('Salz aus dem Zollhaus', 'Salt from the customs house') }
      ],
      Beilage: [
        { n: bi('Röstkartoffeln', 'Roast potatoes'), p: 3, reg: ['*'], d: bi('Mit Schmalz', 'In rendered fat') },
        { n: bi('Geröstete Nudeln', 'Fried noodles'), p: 3, reg: ['*'], d: bi('Mit Mohn', 'With poppy seeds') },
        { n: bi('Wurzelgemüse aus dem Aschbett', 'Root vegetables from the ash bed'), p: 3, reg: ['*'], d: bi('Langsam, sehr langsam', 'Slowly, very slowly') }
      ],
      Nachtisch: [
        { n: bi('Apfelkringel', 'Apple ring'), p: 4, reg: ['*'], d: bi('Zimt, heiß', 'Cinnamon, hot') },
        { n: bi('Milchreis mit Dornbeeren', 'Milk rice with sloes'), p: 3, reg: ['*'], d: bi('Süß und sauer', 'Sweet and sour') },
        { n: bi('Honigfladen mit Nüssen', 'Honey flatbread with nuts'), p: 5, reg: ['wald', 'huegel'], d: bi('Aus dem letzten Sommer', 'From last summer') },
        { n: bi('Buttermilch mit Kräutern', 'Buttermilk with herbs'), p: 2, reg: ['*'], d: bi('Magenberuhigend', 'Soothes the gut') }
      ]
    },

    /* Category labels for the menu board, order matters for display. */
    menuCategories: {
      de: { Vorspeise: 'Vorspeisen', Suppe: 'Suppen', Hauptgericht: 'Hauptgerichte', Beilage: 'Beilagen', Nachtisch: 'Nachtisch' },
      en: { Vorspeise: 'Starters', Suppe: 'Soups', Hauptgericht: 'Main dishes', Beilage: 'Sides', Nachtisch: 'Desserts' }
    },

    drinks: [
      { n: bi('Dorfbier, hell', 'Village ale, pale'), p: 2, d: bi('Aus der Brauerei nebenan', 'From the brewhouse next door') },
      { n: bi('Dunkles Bock', 'Dark bock'), p: 3, d: bi('Schwer, für Winter', 'Heavy, for winter') },
      { n: bi('Most', 'Cider'), p: 2, d: bi('Trüb, vom Streuobst', 'Cloudy, from orchard fruit') },
      { n: bi('Kräuterschnaps', 'Herbal spirit'), p: 4, d: bi('Medizin, behauptet sie', 'Medicine, she claims') },
      { n: bi('Wein vom Pass', 'Wine from the pass'), p: 6, reg: ['gebirge', 'huegel'], d: bi('Sauer, aber ehrlich', 'Sour but honest') },
      { n: bi('Heißer Met mit Zimt', 'Hot mead with cinnamon'), p: 5, d: bi('Gegen Kälte und Mutlosigkeit', 'Against cold and despair') },
      { n: bi('Quellwasser', 'Spring water'), p: 1, d: bi('Aus dem Dorfbrunnen', 'From the village well') },
      { n: bi('Tee aus Waldkräutern', 'Wood-herb tea'), p: 2, reg: ['wald', 'moor'], d: bi('Schmeckt nach Wald', 'Tastes of the forest') }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
