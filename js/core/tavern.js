/* The tavern: rolled once with the village, seated anew every simulated day. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { clamp, fullName, findPerson } = DD.util;
  const cfg = () => DD.DATA.config;
  const data = () => DD.DATA.tavern;

  /** Picks the dishes this tavern actually serves, filtered by region. */
  function rollMenu(rng, region, tone) {
    const C = cfg();
    const surcharge = C.priceModifier[tone] || 0;
    const menu = [];
    Object.keys(data().menu).forEach(cat => {
      const pool = data().menu[cat].filter(m => m.reg.indexOf(region) >= 0 || m.reg.indexOf('*') >= 0);
      const range = cat === 'Hauptgericht' ? C.menuCounts.main : C.menuCounts.other;
      const count = Math.min(pool.length, rng.int(range[0], range[1]));
      rng.sample(pool, count).forEach(m => menu.push({
        cat, name: m.n, price: m.p + surcharge, desc: m.d
      }));
    });
    return menu;
  }

  /** Two dishes of the day out of the soups and mains on the menu. */
  function rollSpecials(rng, menu) {
    return rng.sample(menu.filter(m => m.cat === 'Hauptgericht' || m.cat === 'Suppe'), 2);
  }

  /** Rolls the tavern of a village whose inhabitants and buildings already exist. */
  function createTavern(village, rng) {
    const C = cfg();
    const lang = DD.locale.getLang();
    const building = village.buildings.find(b => b.type === 'kneipe') || village.buildings[0];
    const innkeeper = village.npcs.find(n => n.job === 'wirt') || village.npcs[0];
    const menu = rollMenu(rng, village.region, village.tone);
    const drinks = rng.sample(
      data().drinks.filter(d => !d.reg || d.reg.indexOf(village.region) >= 0), C.drinkCount);
    const regularCount = clamp(
      Math.round(village.params.pop / C.regulars.perPopulation), C.regulars.min, C.regulars.max);
    const regulars = rng.sample(
      village.npcs.filter(n => DD.people.isAdult(village, n) && n.favoritePlace === 'tavern'),
      regularCount
    ).map(n => n.id);

    return {
      buildingId: building ? building.id : null,
      name: building ? building.name : rng.pick(data().innNames[lang]),
      innkeeperId: innkeeper ? innkeeper.id : null,
      founded: rng.int(6, 40) * 30,     /* days the inn was already open on day 0 */
      trait: rng.pick(data().innTraits[lang]),
      houseRules: rng.sample(data().houseRules[lang], C.houseRuleCount),
      rooms: data().rooms[lang].slice(0, rng.int(C.roomCount[0], C.roomCount[1])),
      menu, drinks,
      specials: rollSpecials(rng, menu),
      regulars,
      tables: clamp(Math.round(village.params.houses / C.tavernTables.housesPerTable),
        C.tavernTables.min, C.tavernTables.max),
      seats: [],      /* filled by the simulation: who sits where today */
      dayRumor: ''    /* the line the innkeeper drops today */
    };
  }

  /**
   * Decides who sits at which table today and what they ordered. This is what
   * makes the tavern floor plan worth looking at, so it is refreshed every day.
   */
  function seatTables(village, rng) {
    const tavern = village.tavern;
    if (!tavern) return;
    const pool = tavern.regulars.map(id => findPerson(village, id)).filter(n => n && n.alive);
    const seats = [];
    for (let table = 1; table <= tavern.tables; table++) {
      const guests = [];
      const count = rng.int(1, clamp(pool.length, 1, 3));
      for (let i = 0; i < count && pool.length; i++) {
        const guest = pool.splice(rng.int(0, pool.length - 1), 1)[0];
        const dish = rng.chance(0.75) && tavern.menu.length ? rng.pick(tavern.menu) : null;
        const drink = tavern.drinks.length ? rng.pick(tavern.drinks) : null;
        guests.push({ npcId: guest.id, name: fullName(guest), dish, drink, mood: guest.goal });
      }
      seats.push({ table, guests });
    }
    tavern.seats = seats;
    tavern.specials = rollSpecials(rng, tavern.menu);
    if (rng.chance(0.6)) tavern.dayRumor = DD.rumors.roll(village, rng, 1)[0] || '';
  }

  DD.tavern = { createTavern, seatTables };
})(typeof window !== 'undefined' ? window : globalThis);
