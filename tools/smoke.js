/* Smoke test for the browser-free core (run it with the bundled node.exe):
     "C:\...\node.exe" tools/smoke.js
   No test framework: each ok() that fails prints a line and sets the exit code. */
const fs = require('fs');
const path = require('path');

/* The load order comes from index.html, so a script that is missing or listed
   too early there fails here as well. */
const ROOT = path.join(__dirname, '..');
const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
for (const [, file] of page.matchAll(/<script src="(js\/(?:data|core)\/[^"]+)"/g)) {
  require(path.join(ROOT, file));
}

const DD = globalThis.DD;
let failures = 0;
function ok(condition, message) { if (!condition) { failures++; console.log('FAIL: ' + message); } }
function idsCheck(v, id) { return v.npcs.some(n => n.id === id); }

/* --- determinism: one seed must always give the same village ------------- */
const options = { seed: 'test-1', size: 'dorf', region: 'wald', tone: 'angekratzt', houses: 14, pop: 58, lang: 'de' };
const a = DD.generateVillage(options);
const b = DD.generateVillage(options);
ok(JSON.stringify(a.npcs) === JSON.stringify(b.npcs), 'same seed -> same villagers');
ok(a.relations.length === b.relations.length, 'same seed -> same number of relations');

/* --- structural consistency --------------------------------------------- */
const ids = new Set(a.npcs.map(n => n.id));
a.relations.forEach(r => ok(ids.has(r.a) && ids.has(r.b), 'relation points at an existing villager'));
a.npcs.forEach(n => ok(a.houses.some(h => h.id === n.houseId), 'villager belongs to a house'));
ok(a.npcs.length >= 50, 'population close to target: ' + a.npcs.length);
ok(a.tavern && a.tavern.menu.length >= 6, 'menu filled: ' + (a.tavern ? a.tavern.menu.length : 0));
['schultheiss', 'wirt', 'schmied', 'priester', 'kaufmann', 'krauterfrau'].forEach(job =>
  ok(a.npcs.some(n => n.job === job), 'essential trade present: ' + job));
ok(a.npcs.every(n => n.jobName && n.jobName.de), 'every trade is named');
ok(a.npcs.every(n => n.age >= 0), 'age is set');
ok(a.npcs.every(n => n.first && n.surname), 'every villager has a name');

/* --- traits: weighted, rated, and rare ones really are rare ------------- */
const traitIds = new Set(DD.DATA.society.traits.map(tr => tr.id));
ok(a.npcs.every(n => n.traits.every(id => traitIds.has(id))), 'villagers store known trait ids');
ok(a.npcs.every(n => n.traits.length <= 2), 'no villager has more than two traits');
ok(DD.DATA.society.traits.every(tr => tr.v >= -3 && tr.v <= 3), 'trait rating inside -3..+3');
ok(DD.DATA.society.traits.every(tr => tr.w > 0), 'every trait has a positive draw weight');
ok(DD.DATA.society.traits.some(tr => tr.w === 1), 'very rare traits exist');
const drawRng = new DD.Rng('trait-draw');
let drawn = 0, rareDrawn = 0;
for (let i = 0; i < 400; i++) {
  drawRng.weightedSample(DD.DATA.society.traits, 2).forEach(tr => {
    drawn++; if (tr.w <= 1) rareDrawn++;
  });
}
ok(rareDrawn > 0, 'rare traits are still reachable: ' + rareDrawn);
ok(rareDrawn / drawn < 0.1, 'rare traits stay rare: ' + Math.round(100 * rareDrawn / drawn) + '%');

/* --- simulation: seven single steps must equal one step of seven --------- */
const byOne = JSON.parse(JSON.stringify(a));
for (let i = 0; i < 7; i++) DD.simulation.advanceDays(byOne, 1, 2);
const bySeven = JSON.parse(JSON.stringify(a));
DD.simulation.advanceDays(bySeven, 7, 2);
ok(byOne.day === 7 && bySeven.day === 7, 'day counter advances');
ok(JSON.stringify(byOne.chronicle) === JSON.stringify(bySeven.chronicle), 'chronicle independent of step size');
ok(bySeven.chronicle.length > a.chronicle.length, 'chronicle grows');
ok(bySeven.tavern.seats.length === bySeven.tavern.tables, 'every table is set');
ok(bySeven.tavern.seats.some(t => t.guests.length), 'guests are seated');
ok(bySeven.quests.length >= a.quests.length, 'quests appear');

/* --- stress: every size/region/tone combination over 100 days ----------- */
const combos = [];
['weiler', 'dorf', 'groesserdorf', 'flecken'].forEach(size =>
  ['wald', 'fluss', 'huegel', 'kueste', 'moor', 'gebirge'].forEach(region =>
    ['gemuetlich', 'angekratzt', 'duester'].forEach(tone => combos.push({ size, region, tone }))));
combos.forEach(c => {
  const v = DD.generateVillage(Object.assign({ seed: c.region + c.size + c.tone, houses: 12, pop: 45, lang: 'de' }, c));
  DD.simulation.advanceDays(v, 100, 2);
  const tag = c.size + '/' + c.region + '/' + c.tone;
  ok(v.chronicle.length > 30, 'chronicle after 100 days (' + tag + '): ' + v.chronicle.length);
  ok(v.npcs.length > 0, 'villagers remain after 100 days (' + tag + ')');
  v.relations.forEach(r => {
    ok(idsCheck(v, r.a) && idsCheck(v, r.b), 'relation still valid after simulation (' + tag + ')');
    ok(DD.locale.LABELS.de['rel_' + r.type], 'relation type known: ' + r.type);
  });
  Object.keys(v.meters).forEach(k => ok(v.meters[k] >= 0 && v.meters[k] <= 100, 'meter in range: ' + k));
  v.quests.forEach(q => ok(!!DD.quests.placeText(q.placeKey, 'de'), 'quest place known: ' + q.placeKey));
});

/* --- calendar and the English content pools ----------------------------- */
DD.locale.setLang('en');
const en = DD.generateVillage({ seed: 'englisch', size: 'dorf', region: 'kueste', tone: 'gemuetlich', houses: 10, pop: 40, lang: 'en' });
ok(/[A-Za-z]/.test(en.name), 'English village name: ' + en.name);
ok(DD.calendar.formatDate(65, 'en').indexOf('Ploughmoon') >= 0, 'English date: ' + DD.calendar.formatDate(65, 'en'));
DD.locale.setLang('de');

/* --- quest bookkeeping -------------------------------------------------- */
const expired = bySeven.quests.find(x => x.status === 'failed');
ok(!expired || expired.settledDay != null, 'expired quest records the day');
const someQuest = bySeven.quests[0];
DD.quests.setStatus(bySeven, someQuest.id, 'done');
ok(bySeven.quests.find(q => q.id === someQuest.id).status === 'done', 'status can be set from the UI');

/* --- storage normalisation (import of an older file) -------------------- */
const fixed = DD.storage.normalize({ villages: [{ seed: 'x', npcs: [], houses: [] }] });
ok(fixed.villages[0].relations.length === 0 && fixed.villages[0].params.houses === 0, 'imported file is filled up');

/* --- village name composition ------------------------------------------- */
/* Hyphenated prefixes ("Alt-", "Nieder-") must join the stem without a space,
   and no name may ever contain a double space. */
let prefixed = 0;
for (let i = 0; i < 200; i++) {
  const nm = DD.villageNameForSeed('name-' + i, 'wald', 'dorf');
  ok(!/[-\u2013] \S/.test(nm), 'hyphen prefix joins without a space: ' + nm);
  ok(!/\s{2,}/.test(nm), 'no double space in village name: ' + nm);
  if (/^(Alt|Neu|Ober|Nieder|Gro|Klein)/.test(nm)) prefixed++;
}
ok(prefixed > 20, 'some names carry a prefix: ' + prefixed);

/* --- village size sets the baseline numbers ----------------------------- */
/* Choosing a size class in the form fills houses and population from the
   config; the generator has to do the same when the caller leaves them open. */
const weiler = DD.generateVillage({ seed: 'klein-1', size: 'weiler', region: 'wald', tone: 'angekratzt', lang: 'de' });
const weilerProfile = DD.DATA.config.sizeProfiles.weiler;
ok(weiler.houses.length === weilerProfile.houses, 'size class sets the house count: ' + weiler.houses.length);
ok(weiler.npcs.length === weilerProfile.pop, 'size class sets the population: ' + weiler.npcs.length);
const flecken = DD.generateVillage({ seed: 'gross-1', size: 'flecken', region: 'fluss', tone: 'gemuetlich', lang: 'de' });
ok(flecken.houses.length > weiler.houses.length && flecken.npcs.length > weiler.npcs.length,
  'a bigger size class means more houses and more people');

/* --- species: main population, minority cap, species-specific ages ----------- */
const R = DD.DATA.species;
ok(Object.keys(R.byId).length === R.list.length, 'every species has an entry by id');
ok(R.list.every(r => r.adult < r.elder && r.elder < r.max), 'species life stages are in order');
ok(R.list.every(r => r.weight > 0), 'every species can be drawn as a minority');
['menschen', 'zwergen', 'elfen', 'halblinge', 'gnome', 'halbelfen', 'halborcs'].forEach(id =>
  ok(!!R.byId[id], 'species exists: ' + id));
/* Names are still human for now, so species must not invent name pools. */
ok(!R.list.some(r => r.maleNames || r.surnames), 'species carry no own name pools yet');

const elfDorf = DD.generateVillage({
  seed: 'elfisch', size: 'groesserdorf', region: 'wald', tone: 'gemuetlich',
  species: 'elfen', outsider: 0.1, lang: 'de'
});
ok(elfDorf.species === 'elfen', 'the village records its main population');
ok(elfDorf.params.species === 'elfen', 'the profile keeps the species for a re-roll');
const elfTotal = elfDorf.npcs.length;
const elfForeign = elfDorf.npcs.filter(n => n.species !== 'elfen').length;
ok(elfForeign > 0, 'a 10 % share actually shows up: ' + elfForeign);
ok(elfForeign / elfTotal <= R.maxOutsider, 'minority stays inside the cap: ' + elfForeign + '/' + elfTotal);
/* The request itself is the limit, not only the cap, and a wish beyond the cap
   is clamped instead of flooding the village. */
const fewShare = DD.generateVillage({ seed: 'wenige', size: 'flecken', region: 'wald', tone: 'gemuetlich', species: 'elfen', outsider: 0.05, lang: 'de' });
const fewForeign = fewShare.npcs.filter(n => n.species !== 'elfen').length;
ok(fewForeign <= Math.floor(fewShare.npcs.length * 0.05), 'a 5 % request stays at 5 % or less: ' + fewForeign + '/' + fewShare.npcs.length);
const greedyShare = DD.generateVillage({ seed: 'gierig', size: 'flecken', region: 'wald', tone: 'gemuetlich', species: 'elfen', outsider: 0.5, lang: 'de' });
const greedyForeign = greedyShare.npcs.filter(n => n.species !== 'elfen').length;
ok(greedyForeign <= Math.floor(greedyShare.npcs.length * R.maxOutsider), 'asking for half of the village stops at the cap: ' + greedyForeign + '/' + greedyShare.npcs.length);
/* Households keep one species; only single newcomers may join as an outsider. */
const byHouse = {};
elfDorf.npcs.forEach(n => { (byHouse[n.houseId] = byHouse[n.houseId] || []).push(n); });
ok(Object.keys(byHouse).every(hid => {
  const head = byHouse[hid].find(n => n.householdRole === 'haupt');
  return head && byHouse[hid].every(n => n.householdRole === 'ledig' || n.species === head.species);
}), 'partners and children follow the species of the household head');
elfDorf.npcs.forEach(n => {
  const rec = DD.people.speciesById(n.species);
  ok(n.age >= 0 && n.age <= rec.max, 'age inside the life span of the species: ' + n.species + ' ' + n.age);
  ok(n.householdRole === 'kind' || n.age >= rec.adult, 'grown-up means adult for that species: ' + n.species + ' ' + n.age);
});
const elfHeads = elfDorf.npcs.filter(n => n.householdRole === 'haupt' && n.species === 'elfen');
ok(elfHeads.length > 0, 'the main population also leads the households');
ok(elfHeads.every(n => n.age >= R.byId.elfen.adult), 'elven heads are centuries old, not teenagers');
/* A dwarven village with no minority at all, and trades they are known for. */
const dwarfDorf = DD.generateVillage({
  seed: 'bergheim', size: 'groesserdorf', region: 'gebirge', tone: 'angekratzt',
  species: 'zwergen', outsider: 0, lang: 'de'
});
ok(dwarfDorf.npcs.every(n => n.species === 'zwergen'), 'zero share keeps the village among itself');
ok(dwarfDorf.npcs.some(n => ['schmied', 'bergmann', 'maurer', 'seiler'].indexOf(n.job) >= 0),
  'dwarves take the trades they are known for');
/* The founding entry is stored in both languages, species name included. */
ok(/Zwergen/.test(dwarfDorf.chronicle[0].de), 'chronicle line names the species in German');
ok(/dwarves/.test(dwarfDorf.chronicle[0].en), 'chronicle line names the species in English');
/* The simulation must keep species: children and newcomers carry one. */
const living = DD.generateVillage({ seed: 'leben', size: 'dorf', region: 'huegel', tone: 'angekratzt', species: 'halblinge', outsider: 0.05, lang: 'de' });
DD.simulation.advanceDays(living, 100, 2);
ok(living.npcs.every(n => !!R.byId[n.species]), 'every simulated inhabitant has a known species');
ok(living.npcs.every(n => n.age <= DD.people.speciesById(n.species).max), 'ages stay inside the species span after 100 days');
/* Files from before species get the default species instead of an empty column. */
const legacy = DD.storage.normalize({ villages: [{ seed: 'alt', npcs: [{ id: 'p1' }], houses: [] }] });
ok(legacy.villages[0].species === R.defaultSpecies && legacy.villages[0].npcs[0].species === R.defaultSpecies,
  'old saves fall back to the default species');

/* --- character facts fit the years a villager has lived ------------------- */
/* Data first: tiers stay inside 1..3 and every life stage keeps a pool to pick
   from, otherwise the age gate would silently drop facts instead of sorting. */
const soc0 = DD.DATA.society;
soc0.traits.forEach(tr => ok(!tr.tier || (tr.tier >= 1 && tr.tier <= 3), 'trait tier inside 1..3: ' + tr.id));
['secrets', 'goals'].forEach(key => soc0[key].forEach(item =>
  ok(item.tier >= 1 && item.tier <= 3 && item.text && item.text.de && item.text.en,
     key + ' entry carries a tier and both languages')));
[1, 2, 3].forEach(stage => {
  ok(soc0.traits.filter(t => (t.tier || 1) <= stage).length >= 4, 'traits to choose from at life stage ' + stage);
  ok(soc0.goals.filter(g => (g.tier || 1) <= stage).length >= 3, 'goals to choose from at life stage ' + stage);
  ok(soc0.secrets.filter(s => (s.tier || 1) <= stage).length >= 1, 'secrets to choose from at life stage ' + stage);
});
/* Then the villagers: nobody may carry a trait, a secret or a goal that takes
   more years than their own species counts as a life. */
const noneLabel = DD.locale.LABELS.de.none;      /* the placeholder for "nothing yet" */
function agePlausible(v, label) {
  v.npcs.forEach(n => {
    const rec = DD.people.speciesById(n.species);
    const stage = DD.people.lifeStage(n.age, rec);
    n.traits.forEach(id => {
      const tr = soc0.traits.find(x => x.id === id);
      ok(tr && (tr.tier || 1) <= stage,
         label + ': trait fits the age (' + n.first + ', ' + n.age + ' ' + n.species + '): ' + id);
    });
    const goal = soc0.goals.find(g => g.text.de === n.goal || g.text.en === n.goal);
    /* A newborn gets the "—" placeholder instead of a goal, which is fine. */
    ok(!n.goal || n.goal === noneLabel || (goal && (goal.tier || 1) <= stage),
       label + ': goal fits the age (' + n.first + ', ' + n.age + '): ' + n.goal);
    if (stage === 1) {
      ok(!n.secret, label + ': a child carries no secret: ' + n.first + ' aged ' + n.age);
      ok(n.traits.length <= 1, label + ': a child has at most one trait: ' + n.first);
      ok(!n.politics && n.influence === 0, label + ': a child holds no camp and no rank: ' + n.first);
    }
    /* The line the request named: no youngster with a broken oath of loyalty. */
    if (/Treueid|oath/i.test(n.secret || '')) {
      ok(stage >= 3, label + ': a broken oath belongs to somebody who has lived: ' + n.first + ' aged ' + n.age);
    }
  });
}
[a, fewShare, greedyShare, elfDorf, dwarfDorf, living].forEach(v => agePlausible(v, v.name));
/* Files that still call it "race" are renamed on load: village, parameters and
   each inhabitant, and the old key disappears so nothing reads it twice. */
const oldSave = DD.storage.normalize({ villages: [{
  seed: 'uralt', race: 'elfen', params: { race: 'elfen', houses: 1, pop: 2 },
  npcs: [{ id: 'p1', race: 'zwergen' }, { id: 'p2' }], houses: [{ id: 'h1' }]
}] });
const moved = oldSave.villages[0];
ok(moved.species === 'elfen', 'a saved race becomes the species of the village');
ok(moved.params.species === 'elfen', 'a saved race becomes the species in the parameters');
ok(moved.npcs[0].species === 'zwergen', 'a saved race becomes the species of an inhabitant');
ok(moved.npcs[1].species === 'elfen', 'an inhabitant without one joins the village population');
ok(!('race' in moved) && !('race' in moved.params) && !('race' in moved.npcs[0]), 'the old race key is gone');

/* --- regressions -------------------------------------------------------- */
const peopleOf = v => v.npcs.map(n => n.id + n.first + n.surname + n.age + n.job).join();

/* Trades follow their weights: nobody grown up works as a "child", and farmers
   are far more common than any one-in-a-village trade. */
{
  const grown = [];
  for (let i = 0; i < 30; i++) {
    DD.generateVillage({ seed: 'trade-' + i, lang: 'de' }).npcs
      .filter(n => n.householdRole !== 'kind').forEach(n => grown.push(n.job));
  }
  const count = id => grown.filter(job => job === id).length;
  ok(count('kinder') === 0, 'no adult has the trade "child": ' + count('kinder'));
  ok(count('bauer') > 3 * count('schreiber'), 'farmers outnumber scribes: ' + count('bauer') + '/' + count('schreiber'));
}

/* Resetting brings back the founding villagers, whether or not the name was
   typed in, and keeps the id and the chosen intensity. */
['', 'Eigenname'].forEach(name => {
  const v = DD.generateVillage({ seed: 'reset', name, lang: 'de' });
  const before = peopleOf(v), id = v.id;
  DD.simulation.advanceDays(v, 40, 2);
  DD.simulation.resetSimulation(v);
  ok(peopleOf(v) === before, 'reset restores the same villagers (name: "' + name + '")');
  ok(v.id === id && v.day === 0 && v.intensity === 2, 'reset keeps id and intensity');
});

/* A duplicate lives its own future but still resets to the village it came from. */
{
  const v = DD.generateVillage({ seed: 'original', lang: 'de' });
  const copy = DD.simulation.duplicate(v);
  const before = peopleOf(v);
  DD.simulation.advanceDays(v, 20, 1);
  DD.simulation.advanceDays(copy, 20, 1);
  ok(JSON.stringify(v.chronicle) !== JSON.stringify(copy.chronicle), 'a duplicate develops differently');
  DD.simulation.resetSimulation(copy);
  ok(peopleOf(copy) === before, 'a duplicate resets to the original villagers');
}

/* The requested population is a limit, and big households stay fast. */
ok(DD.generateVillage({ seed: 'eng', houses: 60, pop: 60, lang: 'de' }).npcs.length === 60, 'population never exceeds the request');
{
  const start = Date.now();
  DD.generateVillage({ seed: 'voll', houses: 3, pop: 400, lang: 'de' });
  ok(Date.now() - start < 3000, 'a crowded village is generated quickly: ' + (Date.now() - start) + ' ms');
}
{
  const xs = DD.generateVillage({ seed: 'lang', houses: 60, pop: 200, lang: 'de' }).houses.map(h => h.plot.x);
  ok(xs.filter(x => x >= DD.DATA.config.map.width - DD.DATA.config.map.marginX).length <= 2, 'houses do not pile up at the edge of the map');
}

/* Level 0 moves the date and nothing else. */
{
  const v = DD.generateVillage({ seed: 'aus', lang: 'de' });
  const still = x => JSON.stringify(Object.assign({}, x, { day: 0, intensity: 0 }));
  const before = still(v);
  DD.simulation.advanceDays(v, 50, 0);
  ok(v.day === 50 && still(v) === before, 'switched off, the simulation only moves the date');
}

/* Living world, day by day: only the living act, texts match what happened,
   buildings and minority respect the rules of the village. */
for (let i = 0; i < 12; i++) {
  const v = DD.generateVillage({ seed: 'welt-' + i, region: 'gebirge', tone: 'gemuetlich', outsider: 0.05, lang: 'de' });
  for (let d = 0; d < 200; d++) {
    const seen = v.chronicle.length;
    const feuds = v.relations.filter(r => r.type === 'feud').length;
    const newborns = v.npcs.length;
    DD.simulation.advanceDays(v, 1, 2);
    const today = v.chronicle.slice(seen);
    const total = {};
    v.npcs.forEach(n => { const name = n.first + ' ' + n.surname; total[name] = (total[name] || 0) + 1; });
    v.npcs.filter(n => !n.alive && n.leftDay < v.day && total[n.first + ' ' + n.surname] === 1).forEach(n =>
      ok(!today.some(e => e.kind === 'relation' && e.de.indexOf(n.first + ' ' + n.surname) >= 0),
        'the dead and departed stay out of the chronicle: ' + n.first + ' ' + n.surname));
    if (today.some(e => /^Die Fehde zwischen .* ist beendet/.test(e.de)) && !today.some(e => /reden nicht mehr|steht nicht mehr/.test(e.de))) {
      ok(v.relations.filter(r => r.type === 'feud').length < feuds, 'a feud reported as ended is over');
    }
    v.npcs.slice(newborns).forEach(n => {
      const list = n.sex === 'm' ? DD.DATA.names.maleNames.de : DD.DATA.names.femaleNames.de;
      ok(list.indexOf(n.first) >= 0, 'first name fits the sex: ' + n.first + ' (' + n.sex + ')');
    });
    today.forEach(e => ok(!/\{\w+\}/.test(e.de + e.en), 'no open placeholder: ' + e.de + ' / ' + e.en));
  }
  const living = v.npcs.filter(n => n.alive);
  ok(living.filter(n => n.species !== v.species).length <= living.length * 0.1, 'newcomers respect the minority cap');
  ok(v.buildings.every(b => { const p = DD.DATA.society.buildings.find(x => x.id === b.type); return DD.people.isAvailable(p, v.region, v.tone); }),
    'new buildings fit region and tone');
}

/* The meters recover instead of sticking to 0 or 100. */
{
  const sums = { morale: 0, supply: 0, security: 0, faith: 0, noble: 0 };
  for (let i = 0; i < 15; i++) {
    const v = DD.generateVillage({ seed: 'werte-' + i, lang: 'de' });
    DD.simulation.advanceDays(v, 300, 2);
    Object.keys(sums).forEach(k => { sums[k] += v.meters[k] / 15; });
  }
  Object.keys(sums).forEach(k => ok(sums[k] > 15 && sums[k] < 85, 'meter stays off the limits: ' + k + ' ' + Math.round(sums[k])));
}

/* Years of simulation, even when every adult has died or left. */
{
  const v = DD.generateVillage({ seed: 'long0', size: 'weiler', lang: 'de' });
  v.npcs.forEach(n => { if (n.householdRole !== 'kind') n.alive = false; });
  try { DD.simulation.advanceDays(v, 200, 2); DD.simulation.advanceDays(v, 200, 1); }
  catch (err) { ok(false, 'an abandoned village does not crash: ' + err.message); }
}

/* Texts are stored in both languages; German must not leak into the English side. */
{
  const v = DD.generateVillage({ seed: 'sprache', lang: 'de' });
  DD.simulation.advanceDays(v, 200, 2);
  const german = DD.DATA.stories.places.de.concat(DD.DATA.stories.festivals.de);
  const english = v.chronicle.map(e => e.en).concat(v.quests.map(q => q.hintEn), v.rumors.map(r => r.en));
  german.forEach(word => ok(!english.some(text => text.indexOf(word) >= 0), 'German word in English text: ' + word));
  DD.locale.setLang('de');
  DD.generateVillage({ seed: 'x', lang: 'en' });
  ok(DD.locale.getLang() === 'de', 'generating a village leaves the interface language alone');
}
Object.keys(DD.locale.LABELS.de).forEach(k => ok(DD.locale.LABELS.en[k], 'label exists in English: ' + k));
Object.keys(DD.locale.LABELS.en).forEach(k => ok(DD.locale.LABELS.de[k], 'label exists in German: ' + k));

/* The inn is older than the village sheet. */
ok(DD.calendar.dateOf(-1).year === 1500 && DD.calendar.dateOf(-1).dayOfMonth === 30 && DD.calendar.dateOf(-1).monthIndex === 11, 'days before day 0 have a date');
ok(DD.calendar.dateOf(360).year === 1502 && DD.calendar.dateOf(360).dayOfMonth === 1, 'the year turns after 360 days');

/* Storage: a minimal file is filled up far enough to be simulated, damaged data
   is backed up, and an import never drops villages. */
{
  const thin = DD.storage.normalize({ villages: [null, 5, { seed: 'duenn', npcs: [{ id: 'p1' }, null], houses: [{ id: 'h1' }], relations: [{ a: 'p1', b: 'weg' }] }] });
  ok(thin.villages.length === 1, 'entries that are no village are dropped');
  const v = thin.villages[0];
  ok(v.id && v.name && v.meters.morale > 0 && v.npcs.length === 1 && v.relations.length === 0, 'a minimal village is filled up');
  try { DD.simulation.advanceDays(v, 100, 2); } catch (err) { ok(false, 'a minimal village can be simulated: ' + err.message); }

  const store = {
    data: {},
    getItem(k) { return k in this.data ? this.data[k] : null; },
    setItem(k, value) { this.data[k] = value; }
  };
  const adapter = new DD.storage.LocalStorageAdapter();
  adapter.store = store;
  const good = DD.generateVillage({ seed: 'gut', lang: 'de' });
  adapter.save({ version: 1, villages: [good], settings: { lang: 'de', activeId: good.id } });
  const roundTrip = adapter.load();
  ok(!roundTrip.damaged && JSON.stringify(roundTrip.villages[0]) === JSON.stringify(good), 'saving and loading changes nothing');
  ['{"villages":[', '{"villages":[null,' + JSON.stringify(good) + ']}'].forEach(raw => {
    store.data = { [DD.storage.STORAGE_KEY]: raw };
    ok(adapter.load().damaged && store.data[DD.storage.BACKUP_KEY] === raw, 'damaged data is backed up before it can be overwritten');
  });
  ok(adapter.load().villages.length === 1, 'the readable villages of a damaged file survive');

  const merged = DD.storage.mergeVillages([{ id: 'a', n: 1 }, { id: 'b', n: 1 }], [{ id: 'b', n: 2 }, { id: 'c', n: 2 }]);
  ok(merged.map(x => x.id + x.n).join() === 'a1,b2,c2', 'an import adds and updates, it never removes');
}

console.log(failures === 0 ? 'ALLE PRUEFUNGEN BESTANDEN' : (failures + ' PRUEFUNGEN FEHLGESCHLAGEN'));
console.log('Beispiel: ' + a.name + ', ' + a.npcs.length + ' Seelen, ' + a.houses.length + ' Haeuser, ' +
  a.relations.length + ' Beziehungen, ' + a.quests.length + ' Quests, ' + a.chronicle.length + ' Chronik');
console.log('Volk: ' + a.species + ' (' + a.npcs.filter(n => n.species !== a.species).length + ' Fremde), ' +
  'Elfen-Dorf: ' + elfDorf.npcs.length + ' Seelen, ' + elfForeign + ' Fremde');
process.exit(failures ? 1 : 0);
