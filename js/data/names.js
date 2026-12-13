/* Proper nouns: village name parts, personal names, calendar month names.
   All bilingual entries use the shape { de, en }. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  DD.DATA = DD.DATA || {};
  const d = (de, en) => ({ de, en });

  DD.DATA.names = {

    /* Month names of the local calendar (30 days each). */
    months: {
      de: ['Eismond', 'Jungfraumond', 'Pfluegemonde', 'Saatmond', 'Bluemonde', 'Heumond',
           'Reifmond', 'Erntemond', 'Nebelmond', 'Nebelkron', 'Rauchmond', 'Totenmond'],
      en: ['Icemoon', 'Fledglingmoon', 'Ploughmoon', 'Seedmoon', 'Bloomingmoon', 'Haymoon',
           'Hoarfrostmoon', 'Harvestmoon', 'Mistmoon', 'Frostcrown', 'Smokemonth', 'Deathmoon']
    },

    /* Ready-made village names, used with a probability of 55 %. */
    villageNames: {
      de: ['Ebenhof', 'Frohmarkt', 'Grünwiesen', 'Hagstein', 'Kaltbach', 'Lindau', 'Mühlenried',
           'Nassau', 'Öd am Wald', 'Pflaumendorf', 'Rehfels', 'Schluchtsee', 'Trostenberg',
           'Uferheim', 'Vogtsruh', 'Wolfsgrund'],
      en: ['Ashvale', 'Briarford', 'Copperburn', 'Dunmoor', 'Eastwick', 'Fenrow', 'Grimsby Hollow',
           'Hallowmere', 'Ironlea', 'Kettleby', 'Longmere', 'Mossender', 'Nettlebrook',
           'Oakenshaw', 'Rookery', 'Thistledown']
    },

    /* First element of a composed village name (empty string = no prefix). */
    namePrefixes: {
      de: ['Alt-', 'Neu-', 'Ober-', 'Nieder-', 'Groß-', 'Klein-', ''],
      en: ['Upper ', 'Lower ', 'Old ', 'New ', 'Great ', 'Little ', '']
    },

    /* Root of a composed village name, e.g. "Grün" + "bach". */
    nameStems: {
      de: ['Brunn', 'Grün', 'Stein', 'Eichen', 'Moor', 'Wolfs', 'Kalte', 'Linden', 'Froh', 'Vogts', 'Reh', 'Trosten'],
      en: ['Burn', 'Green', 'Stone', 'Oak', 'Moor', 'Wolf', 'Cold', 'Linden', 'Bright', 'Reeve', 'Roan', 'Trost']
    },

    /* Second element of a composed village name as [suffix, weight]. */
    nameSuffixes: {
      de: [['dorf', 2], ['heim', 2], ['ried', 1], ['bach', 2], ['fels', 1],
           ['mühle', 1], ['grund', 1], ['see', 1], ['hof', 2], ['wald', 1]],
      en: [['ton', 2], ['ham', 2], ['ford', 2], ['bury', 1], ['wick', 1],
           ['mere', 1], ['shaw', 1], ['dale', 1], ['stead', 1], ['thorpe', 1]]
    },

    /* Given names by sex. */
    maleNames: {
      de: ['Alwin', 'Bertram', 'Cord', 'Dorn', 'Eidrich', 'Falk', 'Gerd', 'Hanning', 'Ilves', 'Jorick',
           'Kelwin', 'Lambrecht', 'Mertel', 'Nolen', 'Ostrand', 'Pirk', 'Quint', 'Ravel', 'Selko', 'Tobias',
           'Ulbrecht', 'Veit', 'Wenzel', 'Yven', 'Zender', 'Anselm', 'Bruno', 'Everin', 'Fabian', 'Günther',
           'Heiner', 'Kaspar', 'Leopold', 'Matthis', 'Norbert', 'Otto', 'Ruprecht', 'Sebastian', 'Wotan'],
      en: ['Aldous', 'Bram', 'Cuthbert', 'Dorian', 'Emric', 'Fenwick', 'Godwin', 'Hodge', 'Ivo', 'Jory',
           'Kester', 'Lambert', 'Merton', 'Nollan', 'Oswin', 'Piers', 'Quill', 'Rennick', 'Sayer', 'Tobin',
           'Ulric', 'Vaughn', 'Wendel', 'Yorick', 'Zeph', 'Ambrose', 'Barnaby', 'Edric', 'Hubert', 'Peregrine']
    },
    femaleNames: {
      de: ['Almut', 'Cordula', 'Dorothea', 'Else', 'Frauke', 'Gesa', 'Hildegard', 'Irmgard', 'Johanna',
           'Katrin', 'Lisbeth', 'Mechthild', 'Nola', 'Ottilie', 'Petra', 'Roswitha', 'Sibeille', 'Trudi',
           'Ursula', 'Vitolde', 'Wilhelmine', 'Xenia', 'Ydis', 'Zdenka', 'Annegret', 'Barbara', 'Elke',
           'Gerlinde', 'Kunigunde', 'Margarethe'],
      en: ['Aldis', 'Berta', 'Cicely', 'Doutie', 'Elsbeth', 'Fenella', 'Godiva', 'Ide', 'Joan', 'Katy',
           'Maud', 'Nesta', 'Odile', 'Philippa', 'Rose', 'Sabel', 'Tillie', 'Ursula', 'Vira', 'Winnie',
           'Yeva', 'Zenna', 'Agnes', 'Bridget', 'Ethel', 'Mabel', 'Prudence']
    },

    /* Syllables used to invent a readable seed string when the user rolls one. */
    seedSyllables: ['ab', 'bel', 'cor', 'din', 'el', 'fen', 'gor', 'han', 'ith', 'jur', 'kel',
                    'lom', 'mir', 'nor', 'or', 'pir', 'qua', 'run', 'sel', 'tor', 'ul', 'ver',
                    'wyn', 'xan', 'yl', 'zur'],

    /* Family names. The generator avoids duplicates inside one village. */
    surnames: {
      de: ['Brandhuber', 'Dornwald', 'Eichenfels', 'Falkenstein', 'Grünwald', 'Hammerschmied', 'Kübel',
           'Lichtenecker', 'Maulwurf', 'Quellbach', 'Rauhfuß', 'Sattler', 'Tränkemüller', 'Unterberg',
           'Vogt', 'Wagenbauer', 'Ziegler', 'Becher', 'Faschner', 'Greifenberg', 'Hülsberg', 'Kohlstatt',
           'Lerch', 'Moosbrugger', 'Pflüger', 'Rebhuhn', 'Strohmann', 'Thorandt'],
      en: ['Ashcroft', 'Blackthorn', 'Crowfoot', 'Deepdelve', 'Emberleigh', 'Fallowfield', 'Greenhalgh',
           'Hobb', 'Ironside', 'Jefferies', 'Kettle', 'Larkspur', 'Mudlark', 'Nettleton', 'Oakhart',
           'Pennywhistle', 'Quilp', 'Roughshod', 'Stoutheart', 'Thatch', 'Underhill', 'Venables',
           'Wicker', 'Yearling']
    }
  };

  DD.util = DD.util || {};
  /** Wraps two strings into the bilingual shape used by every data file. */
  DD.util.bi = d;
})(typeof window !== 'undefined' ? window : globalThis);
