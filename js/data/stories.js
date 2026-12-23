/* Story material: rumours, day events, life events, quest templates.
   Placeholders: {a} {b} are villager first names, {place} a location, {night} a time of night,
   {child} a newborn name, {building} a building name. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  DD.DATA = DD.DATA || {};
  const bi = DD.util.bi;

  DD.DATA.stories = {

    /* Generic locations mentioned in rumours and events. */
    places: {
      de: ['Backhaus', 'Gemeindehaus', 'alte Linde', 'Friedhof', 'Mühle', 'Schmiede', 'Zollhaus', 'Weiher'],
      en: ['bakehouse', 'council house', 'old linden', 'graveyard', 'mill', 'smithy', 'customs house', 'pond']
    },

    nights: {
      de: ['Mitternacht', 'drei Uhr', 'Mondaufgang'],
      en: ['midnight', 'three in the morning', 'moonrise']
    },

    rumors: {
      de: [
        'Man sagt, nachts brennt am {place} ein Licht, das niemand angezündet hat.',
        '{a} soll {b} etwas geschuldet haben, das man nicht mit Gold zahlt.',
        'Im {place} riecht es seit drei Tagen nach Schwefel.',
        'Wer nach {night} allein zum {place} geht, kommt mit nassen Schuhen zurück.',
        '{a} hat mit einem Fremden gesprochen, der keinen Namen nannte.',
        'Die Ernte im Feld des {b} steht zu hoch für dieses Jahr.',
        'Ein Reiter des Landadels wurde gesehen, aber nicht bewirtet.',
        '{b} hat den Brunnen gesegnet, seitdem schmeckt das Wasser anders.',
        '{a} will das Dorf verlassen, sagt zumindest die Schwester.',
        'Am {place} hat jemand drei Kerben in den Balken geschlagen – ein Zeichen.'
      ],
      en: [
        'They say a light burns at the {place} that nobody lit.',
        '{a} is said to owe {b} something gold cannot pay.',
        'The {place} has smelled of brimstone for three days.',
        'Who walks alone to the {place} after {night} returns with wet shoes.',
        '{a} spoke with a stranger who gave no name.',
        '{b}’s field stands taller than this year allows.',
        'A rider of the local lord was seen, but never served.',
        '{b} blessed the well; the water tastes different since.',
        '{a} means to leave the village, so her sister claims.',
        'Someone cut three notches into the beam at the {place} – a sign.'
      ]
    },

    /* Day-to-day events. Buckets are chosen by the relation type and by whether
       things got better or worse (see RELATION_BEATS in simulation.js).
       A weather entry marked severe costs supply and morale. */
    events: {
      friendUp: [bi('{a} und {b} haben sich beim Bier ausgesöhnt.', '{a} and {b} reconciled over beer.'),
                 bi('{a} half {b} beim Dachdecken, ohne Bezahlung.', '{a} helped {b} re-roof, unpaid.')],
      friendDown: [bi('{a} steht nicht mehr zu {b}, seit die Zeche strittig ist.', '{a} no longer stands by {b} since the tab dispute.'),
                   bi('{a} und {b} reden nicht mehr – es ging um das Saatgut.', '{a} and {b} no longer speak – it was about seed grain.')],
      feudEnded: [bi('Die Fehde zwischen {a} und {b} ist beendet, besiegelt mit einem Handschlag.', 'The feud between {a} and {b} is over, sealed with a handshake.')],
      feudEased: [bi('{a} zahlte {b} vor versammelter Gemeinde.', '{a} paid {b} before the assembled community.')],
      feudWorse: [bi('{a} warf {b} einen Stein an den Stall.', '{a} threw a stone at {b}’s byre.'),
                 bi('Man fand {b}s Vieh auf {a}s Weide. Es eskaliert.', '{b}’s cattle were found on {a}’s pasture. It escalates.')],
      romance: [bi('{a} wirbt um {b} – mit wenig Takt, viel Herz.', '{a} courts {b} – little tact, much heart.'),
                bi('{a} und {b} trafen sich am Brunnen, obwohl es kalt war.', '{a} and {b} met at the well although it was cold.')],
      debtUp: [bi('{a} leiht {b} Getreide für den Winter.', '{a} lends {b} grain for the winter.')],
      debtDown: [bi('{b} drängt {a} wegen der alten Schulden.', '{b} presses {a} over the old debt.')],
      suspicion: [bi('{a} erzählt, {b} sei nachts am {place} gesehen worden.', '{a} claims {b} was seen at the {place} at night.')],
      neutral: [bi('{a} erzählte am Brunnen Neuigkeiten aus der Fremde.', '{a} told news from abroad at the well.'),
                bi('Der Markttag brachte {a} gute Preise.', 'Market day brought {a} good prices.'),
                bi('Am {place} wurde gefeiert; {a} sang schlecht, aber laut.', 'There was celebrating at the {place}; {a} sang badly but loudly.')],
      weather: [bi('Der Regen verwandelt die Straße in einen Bach.', 'The rain turns the street into a brook.'),
                bi('Nebel liegt bis Mittag über dem {place}.', 'Fog lies over the {place} until noon.'),
                bi('Frost sprengt die Brunnenrinne.', 'Frost splits the well trough.'),
                Object.assign(bi('Ein Gewitter schlägt in die Scheune des {b} ein.', 'A storm strikes {b}’s barn.'), { severe: true })]
    },

    /* Events only used when the simulation is set to "living world". */
    lifeEvents: {
      death: bi('{a} ist gestorben; das Dorf trug ihn zum Friedhof.', '{a} has died; the village carried them to the graveyard.'),
      birth: bi('Bei {a} wurde ein Kind geboren; es heißt {child}.', 'A child was born to {a}; it is called {child}.'),
      arrival: bi('{a} zog zu und mietet sich ein.', '{a} arrived and took a lodging.'),
      departure: bi('{a} hat das Dorf verlassen; das Haus steht leer.', '{a} left the village; the house stands empty.'),
      build: bi('Man begann, {building} zu richten.', 'Work began on {building}.'),
      fire: bi('Ein Brand am {place} kostete {a} das Dach.', 'A fire at the {place} cost {a} the roof.'),
      fair: bi('Viehmarkt: {a} bekam den besten Preis.', 'Livestock fair: {a} got the best price.'),
      noble: bi('Der Landadel ließ Abgaben holen; {a} musste zahlen.', 'The local lord sent for dues; {a} had to pay.'),
      blight: bi('Das Getreide am {place} schwärzte; die Vorräte schmelzen.', 'The grain at the {place} blackened; supplies dwindle.')
    },

    /* Weights for the life-event roll (living world only). */
    lifeEventWeights: [['death', 2], ['birth', 3], ['arrival', 3], ['departure', 2],
                       ['build', 2], ['fire', 1], ['fair', 3], ['noble', 3], ['blight', 2]],

    festivals: {
      de: ['Kerb', 'Erntedank', 'Sonnwendfeuer', 'Narrenumzug', 'Fischsegen'],
      en: ['Kirmess', 'Harvest thanks', 'Midsummer fire', 'Fools’ parade', 'Blessing of the fish']
    },

    /**
     * Quest templates.
     * giver: trade ids preferred as quest giver (falls back to any adult villager)
     * place: key into questPlaces
     */
    questTemplates: [
      { t: bi('Das vermisste Schwein', 'The missing pig'), place: 'farm', diff: 'low', giver: ['bauer', 'hirte'], reward: '15–25 gp',
        hint: bi('Zuletzt am {place} gesehen; der Wolf pflegt hier nicht allein zu kommen.', 'Last seen at the {place}; a wolf rarely comes alone here.') },
      { t: bi('Ratten im Kornspeicher', 'Rats in the granary'), place: 'storage', diff: 'low', giver: ['kaufmann', 'mueller'], reward: '10–20 gp',
        hint: bi('Die Ratten sind zu clever für Fallen – wer stellt sie?', 'The rats are too clever for traps – who set them?') },
      { t: bi('Der zerbrochene Pflug', 'The broken plough'), place: 'smithy', diff: 'low', giver: ['bauer', 'schmied'], reward: '12 gp und ein Gefallen',
        hint: bi('Der Bruch sieht aus wie ein Hieb, nicht wie Verschleiß.', 'The break looks like a blow, not wear.') },
      { t: bi('Die unbezahlte Zeche', 'The unpaid tab'), place: 'tavern', diff: 'low', giver: ['wirt'], reward: '20 gp und ein Fass',
        hint: bi('Wer angeschrieben hat, ist seit einer Woche nicht gesehen worden.', 'Whoever wrote a tab has not been seen for a week.') },
      { t: bi('Grenzsteine versetzt', 'Boundary stones moved'), place: 'field', diff: 'mid', giver: ['schultheiss', 'bauer'], reward: '35 gp',
        hint: bi('Nur ein Fremder kennt die alte Markung.', 'Only a stranger knows the old marker line.') },
      { t: bi('Das Kind mit Fieber', 'The fevered child'), place: 'house', diff: 'mid', giver: ['krauterfrau', 'barbier'], reward: '30 gp und Dankbarkeit',
        hint: bi('Das Fieber kam nach dem Bad im {place}.', 'The fever came after bathing in the {place}.') },
      { t: bi('Lärm in der Schmiede', 'Noise in the smithy'), place: 'smithy', diff: 'low', giver: ['schmied', 'zimmermann'], reward: '18 gp',
        hint: bi('Nachts hämmert es, obwohl der Hammer ruht.', 'At night it hammers although the hammer rests.') },
      { t: bi('Der fremde Bote', 'The stranger with letters'), place: 'square', diff: 'mid', giver: ['schreiber', 'schultheiss'], reward: '40 gp',
        hint: bi('Er fragt nach {a}, nicht nach dem Namen des Dorfes.', 'He asks after {a}, not the village’s name.') },
      { t: bi('Die gestohlene Gans', 'The stolen goose'), place: 'farm', diff: 'low', giver: ['loehner', 'wirt'], reward: '8 gp und eine Gans',
        hint: bi('Federn führen zum {place}.', 'Feathers lead toward the {place}.') },
      { t: bi('Die Mühle steht still', 'The mill stands still'), place: 'mill', diff: 'mid', giver: ['mueller', 'bauer'], reward: '30 gp',
        hint: bi('Das Rad ist blockiert – von außen.', 'The wheel is jammed – from outside.') },
      { t: bi('Ein Messer im Gasthausbett', 'A knife in the inn bed'), place: 'tavern', diff: 'high', giver: ['wirt', 'ritter'], reward: '60 gp',
        hint: bi('Der Gast zahlte bar und verschwand vor Morgengrauen.', 'The guest paid in coin and vanished before dawn.') },
      { t: bi('Die Pilgergruppe', 'The pilgrim band'), place: 'chapel', diff: 'mid', giver: ['priester', 'wirt'], reward: '25 gp und Schutz',
        hint: bi('Sie wallfahren zur falschen Kapelle – oder zur richtigen.', 'They pilgrim to the wrong chapel – or the right one.') },
      { t: bi('Der Wolf am Rande', 'Wolves at the edge'), place: 'edge', diff: 'high', giver: ['jaeger', 'hirte'], reward: '55 gp',
        hint: bi('Der Wolf hat die Scheu vor Menschen verloren.', 'The wolf has lost its fear of people.') },
      { t: bi('Schwarzmarkt am Backhaus', 'Black market by the bakehouse'), place: 'bake', diff: 'mid', giver: ['kaufmann', 'baecker'], reward: '40 gp',
        hint: bi('Verkauft wird, was niemand verloren hat.', 'They sell what nobody has lost.') },
      { t: bi('Das versunkene Fass', 'The sunken barrel'), place: 'water', diff: 'mid', giver: ['fischer', 'fuhrmann'], reward: '45 gp',
        hint: bi('Das Fass ist verbleit – absichtlich.', 'The barrel is lead-weighted – deliberately.') },
      { t: bi('Streit um den Brunnen', 'Quarrel over the well'), place: 'well', diff: 'mid', giver: ['schultheiss', 'wirt'], reward: '30 gp',
        hint: bi('Seit dem Streit führt das Wasser weniger.', 'Since the quarrel the water runs lower.') },
      { t: bi('Die versiegelte Truhe', 'The sealed chest'), place: 'house', diff: 'high', giver: ['schreiber', 'totengraeber'], reward: '70 gp',
        hint: bi('Der Siegelwachs stammt vom Landadel.', 'The seal wax comes from the local lord.') },
      { t: bi('Ernte vor dem Regen', 'Harvest before the rain'), place: 'field', diff: 'mid', giver: ['bauer', 'loehner'], reward: '25 gp und Kost',
        hint: bi('Vier Tage Wetter, sonst verfault alles.', 'Four days of weather, or it all rots.') }
    ],

    /* place key -> localised phrase used inside sentences (with article). */
    questPlaces: {
      farm: bi('dem Feld am Dorfrand', 'the field at the village edge'),
      storage: bi('dem Kornspeicher', 'the granary'),
      smithy: bi('der Schmiede', 'the smithy'),
      tavern: bi('der Kneipe', 'the tavern'),
      field: bi('der Gemeindewiese', 'the common meadow'),
      house: bi('dem Haus am Brunnen', 'the house by the well'),
      square: bi('dem Marktplatz', 'the market square'),
      mill: bi('der Mühle', 'the mill'),
      chapel: bi('der Kapelle', 'the chapel'),
      edge: bi('dem Waldrand', 'the wood edge'),
      bake: bi('dem Backhaus', 'the bakehouse'),
      water: bi('dem Weiher', 'the pond'),
      well: bi('dem Dorfbrunnen', 'the village well')
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
