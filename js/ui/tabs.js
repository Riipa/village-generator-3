/* The tabs: overview, villagers, relations, houses & buildings, quests,
   chronicle. The tavern lives in its own file (tavernPanel.js).
   Every panel receives the village object plus an `onChange` callback that
   triggers a re-render and a save. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { useState, useMemo } = React;
  const html = htm.bind(React.createElement);

  /* ------------------------------------------------------------------ overview */
  /**
   * One-screen brief for the game master: meters, today's rumours, the most
   * influential people, the tavern in one line and the running quest count.
   */
  function OverviewPanel({ village, onNavigate }) {
    const U = DD.ui;
    const notables = village.npcs
      .filter(n => n.alive && n.householdRole !== 'kind')
      .sort((a, b) => (b.influence - a.influence) || (b.wealth - a.wealth))
      .slice(0, 6);
    const open = village.quests.filter(q => q.status === 'open' || q.status === 'taken');
    const recent = village.chronicle.slice(-5).reverse();
    const sizeLabel = DD.DATA.config.sizeProfiles[village.size].label;
    const regionLabel = DD.DATA.config.regions[village.region].label;
    const toneLabel = DD.DATA.config.toneModifiers[village.tone].label;
    /* Species of the population and how many inhabitants belong to another one. */
    const mainSpecies = DD.people.speciesById(village.species);
    const foreign = village.npcs.filter(n => n.alive && n.species !== village.species).length;

    return html`
      <div className="grid two">
        ${U.Section({
          title: U.t('villageCore'),
          children: html`
            <dl className="facts">
              <dt>${U.t('size')}</dt><dd>${U.L(sizeLabel)}</dd>
              <dt>${U.t('region')}</dt><dd>${U.L(regionLabel)}</dd>
              <dt>${U.t('tone')}</dt><dd>${U.L(toneLabel)}</dd>
              <dt>${U.t('mainSpecies')}</dt><dd>${U.L(mainSpecies.name)}</dd>
              <dt>${U.t('foreigners')}</dt><dd>${foreign} · ${Math.round((village.outsiderShare || 0) * 100)} %</dd>
              <dt>${U.t('population')}</dt><dd>${village.npcs.filter(n => n.alive).length} · ${village.npcs.length} ${U.t('entries')}</dd>
              <dt>${U.t('houses')}</dt><dd>${village.houses.length}</dd>
              <dt>${U.t('simDay')}</dt><dd>${DD.calendar.formatDate(village.day)}</dd>
            </dl>
            <p className="hint">${U.L(mainSpecies.note)}</p>
            <h4>${U.t('meters')}</h4>
            ${U.METER_KEYS.map(k => html`<${U.Meter} key=${k} label=${U.t('m_' + k)} value=${village.meters[k]} />`)}
          `
        })}
        ${U.Section({
          title: U.t('rumorsTitle'),
          children: html`<ul className="rumors">
            ${(village.rumors || []).map((r, i) => html`<li key=${i}>${r}</li>`)}
          </ul>`
        })}
        ${U.Section({
          title: U.t('notables'),
          children: html`<ul className="people">
            ${notables.map(p => html`
              <li key=${p.id}>
                <strong>${U.personName(village, p.id, true)}</strong>
                <span>${U.L(p.jobName)}</span>
                <span className="muted">${U.L(DD.people.speciesById(p.species).single)} · ${U.L(p.politics)}</span>
              </li>`)}
          </ul>`
        })}
        ${U.Section({
          title: U.t('tab_quests'),
          children: html`
            <p>${open.length} ${U.t('qOpen')} · ${village.quests.length} ${U.t('questsCount')}</p>
            <ul className="quests-mini">
              ${open.slice(0, 4).map(q => html`
                <li key=${q.id}>
                  <strong>${U.questText(q, 'title')}</strong>
                  <span className="muted">${q.giverName} · ${U.t('diff_' + q.difficulty)}</span>
                </li>`)}
            </ul>
            <button className="link" onClick=${() => onNavigate('quests')}>${U.t('tab_quests')}</button>
          `
        })}
        ${U.Section({
          title: U.t('tab_chronicle'),
          children: html`<ul className="chronicle">
            ${recent.map((e, i) => html`
              <li key=${i}><span className="day">${U.t('dayWord')} ${e.day}</span> ${U.chronicleText(e)}</li>`)}
          </ul>`
        })}
      </div>`;
  }

  /* -------------------------------------------------------------- villagers */
  /**
   * Table of all villagers with a search box and two filters. Clicking a row
   * expands the profile: personality, stance, secret and today's goal, plus
   * the person's relations.
   */
  function CitizensPanel({ village }) {
    const U = DD.ui;
    const [query, setQuery] = useState('');
    const [headsOnly, setHeadsOnly] = useState(false);
    const [innOnly, setInnOnly] = useState(false);
    const [openId, setOpenId] = useState(null);

    const rows = useMemo(() => {
      const q = query.trim().toLowerCase();
      return village.npcs.filter(n => {
        if (headsOnly && n.householdRole !== 'haupt') return false;
        if (innOnly && !(village.tavern && village.tavern.regulars.indexOf(n.id) >= 0)) return false;
        if (!q) return true;
        const hay = [n.first, n.surname, U.L(n.jobName), U.L(n.secret), U.L(n.goal), n.politics,
                     U.traitNames(n.traits),
                     /* Searching "elf" or "zwerg" finds the inhabitants of that species. */
                     U.L(DD.people.speciesById(n.species).name), U.L(DD.people.speciesById(n.species).single)]
          .filter(Boolean).join(' ').toLowerCase();
        return hay.indexOf(q) >= 0;
      });
    }, [village, query, headsOnly, innOnly, DD.locale.getLang()]);

    const relationsOf = id => village.relations
      .filter(r => r.a === id || r.b === id)
      .map(r => ({ type: r.type, other: U.personName(village, r.a === id ? r.b : r.a, true), strength: r.strength }));

    return html`
      <div className="stack">
        ${U.FilterBar({
          query, onQuery: setQuery, placeholder: U.t('search'),
          checks: [
            { key: 'heads', label: U.t('onlyHeads'), checked: headsOnly, onToggle: setHeadsOnly },
            { key: 'inn', label: U.t('onlyInn'), checked: innOnly, onToggle: setInnOnly }
          ]
        })}
        <p className="count">${rows.length} ${U.t('people')}</p>
        <p className="hint trait-legend">${U.t('traitLegend')}</p>
        <table className="table wide">
          <thead>
            <tr>
              <th>${U.t('relWho')}</th><th>${U.t('trade')}</th><th>${U.t('species')}</th><th>${U.t('age')}</th>
              <th>${U.t('household')}</th><th>${U.t('faction')}</th>
              <th>${U.t('influence')}</th><th>${U.t('wealth')}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(n => html`
              <tr key=${n.id} className=${'row' + (openId === n.id ? ' open' : '')}
                  onClick=${() => setOpenId(openId === n.id ? null : n.id)}>
                <td>
                  <button type="button" className="row-toggle"
                          aria-expanded=${openId === n.id ? 'true' : 'false'}
                          onClick=${e => { e.stopPropagation(); setOpenId(openId === n.id ? null : n.id); }}>
                    ${U.personName(village, n.id, true)}
                  </button>
                </td>
                <td>${U.L(n.jobName)}</td>
                <!-- Species column: the note of the species sits in the title, and
                     anybody outside the main population is highlighted. -->
                <td className=${n.species !== village.species ? 'foreign' : ''}
                    title=${U.L(DD.people.speciesById(n.species).note)}>${U.L(DD.people.speciesById(n.species).single)}</td>
                <td>${n.age}</td>
                <td>${U.t('hh_' + n.householdRole)}</td>
                <td>${U.L((DD.DATA.society.factions.find(f => f.id === n.faction) || { name: '' }).name)}</td>
                <td>${'●'.repeat(n.influence + 1)}</td>
                <td>${'●'.repeat(n.wealth + 1)}</td>
              </tr>
              ${openId === n.id ? html`
                <tr key=${n.id + ':detail'} className="detail">
                  <td colspan="8">
                    <dl className="facts">
                      <dt>${U.t('household')}</dt><dd>${(village.houses.find(h => h.id === n.houseId) || {}).addr || U.t('none')}</dd>
                      <dt>${U.t('species')}</dt>
                      <dd>${U.L(DD.people.speciesById(n.species).name)} <span className="muted">${U.L(DD.people.speciesById(n.species).note)}</span></dd>
                      <dt>${U.t('politics')}</dt><dd>${n.politics || U.t('none')}</dd>
                      <dt>${U.t('trait')}</dt>
                      <dd className="traits">${n.traits.length ? U.traitChips(n.traits) : U.t('none')}</dd>
                      <dt>${U.t('quirk')}</dt><dd>${n.quirks.join(', ') || U.t('none')}</dd>
                      <dt>${U.t('secret')}</dt><dd class="secret">${n.secret || U.t('none')}</dd>
                      <dt>${U.t('goal')}</dt><dd>${U.L(n.goal)}</dd>
                      <dt>${U.t('newcomer')}</dt><dd>${n.arrivedDay ? DD.calendar.formatDate(n.arrivedDay) : U.t('none')}</dd>
                    </dl>
                    <h4>${U.t('tab_relations')}</h4>
                    <ul className="rel-list">
                      ${relationsOf(n.id).map((r, i) => html`
                        <li key=${i}>
                          <${U.Badge} kind=${r.type}>${U.t('rel_' + r.type)}</${U.Badge}>
                          ${r.other} <span className="muted">${r.strength}/5</span>
                        </li>`)}
                    </ul>
                  </td>
                </tr>` : null}`)}
          </tbody>
        </table>
      </div>`;
  }

  /* -------------------------------------------------------------- relations */
  /** Table plus graph of all relations; clicking a person focuses the graph. */
  function RelationsPanel({ village }) {
    const U = DD.ui;
    const [focus, setFocus] = useState(null);
    const [query, setQuery] = useState('');
    const rows = village.relations.filter(r => {
      if (!query) return true;
      const q = query.toLowerCase();
      return (U.personName(village, r.a) + ' ' + U.personName(village, r.b) + ' ' + U.t('rel_' + r.type)).toLowerCase().indexOf(q) >= 0;
    });

    return html`
      <div className="grid two">
        ${U.Section({
          title: U.t('relGraph'), hint: U.t('relHint'),
          children: html`<${DD.ui.RelationGraph} village=${village} focusId=${focus} onSelect=${setFocus} />`
        })}
        ${U.Section({
          title: U.t('tab_relations'),
          children: html`
            ${U.FilterBar({ query, onQuery: setQuery, placeholder: U.t('search') })}
            <table className="table">
              <thead><tr>
                <th>${U.t('relWho')}</th><th>${U.t('relKind')}</th><th>${U.t('relWhom')}</th>
                <th>${U.t('relStrength')}</th><th>${U.t('relSince')}</th>
              </tr></thead>
              <tbody>
                ${rows.slice(0, 200).map((r, i) => html`
                  <tr key=${i} onClick=${() => setFocus(r.a)}>
                    <td>${U.personName(village, r.a, true)}</td>
                    <td><${U.Badge} kind=${r.type}>${U.t('rel_' + r.type)}</${U.Badge}></td>
                    <td>${U.personName(village, r.b, true)}</td>
                    <td>${'●'.repeat(r.strength)}</td>
                    <td>${r.since ? U.t('dayWord') + ' ' + r.since : '—'}</td>
                  </tr>`)}
              </tbody>
            </table>
          `
        })}
      </div>`;
  }

  /* ------------------------------------------------- houses & buildings */
  /** House list, building list and the schematic village plan. */
  function HousesPanel({ village }) {
    const U = DD.ui;
    const [picked, setPicked] = useState(null);
    const detail = picked && picked.kind === 'house'
      ? {
          title: picked.item.addr,
          lines: [
            [U.t('type'), picked.item.type],
            [U.t('condition'), picked.item.condition],
            [U.t('note'), picked.item.note || U.t('none')],
            [U.t('household'), picked.item.members.map(m => U.personName(village, m, true)).join(', ')]
          ]
        }
      : picked && picked.kind === 'building'
        ? {
            title: U.L(picked.item.name),
            lines: [
              [U.t('owner'), picked.item.ownerName || U.t('none')],
              [U.t('note'), picked.item.note || U.t('none')]
            ]
          }
        : null;

    return html`
      <div className="grid two">
        ${U.Section({
          /* Full width: the map is the wide element of this tab, the two long
             tables fit side by side underneath it instead of fighting for the
             same row. */
          className: 'span-all',
          title: U.t('villageMap'),
          children: html`
            <${DD.ui.VillageMap} village=${village} highlight=${picked && picked.item.id} onSelect=${setPicked} />
            ${detail ? html`
              <dl className="facts">
                <dt>${detail.title}</dt>
                ${detail.lines.map((l, i) => html`<div key=${i} className="fact-pair">
                  <dt>${l[0]}</dt><dd>${l[1]}</dd></div>`)}
              </dl>` : null}
          `
        })}
        ${/* The two long tables share one row of their own. They sit side by side
              while each has room for its words and stack into one column below
              that, so no cell has to be broken mid-word. */
          html`<div className="span-all table-pair">
            ${U.Section({
              title: U.t('housesTitle'),
              children: html`<table className="table houses-table">
                <thead><tr><th>${U.t('addr')}</th><th>${U.t('condition')}</th><th>${U.t('people')}</th><th>${U.t('note')}</th></tr></thead>
                <tbody>${village.houses.map(h => html`
                  <tr key=${h.id}>
                    <td>${h.addr}</td><td>${h.condition}</td><td>${h.members.length}</td>
                    <td>${h.note || U.t('none')}</td>
                  </tr>`)}
                </tbody>
              </table>`
            })}
            ${U.Section({
              title: U.t('buildingsTitle'),
              children: html`<table className="table buildings-table">
                <thead><tr><th>${U.t('villageName')}</th><th>${U.t('owner')}</th><th>${U.t('note')}</th></tr></thead>
                <tbody>${village.buildings.map(b => html`
                  <tr key=${b.id}>
                    <td>${U.L(b.name)}</td><td>${b.ownerName || U.t('none')}</td><td>${b.note || U.t('none')}</td>
                  </tr>`)}
                </tbody>
              </table>`
            })}
          </div>`}
      </div>`;
  }

  /* -------------------------------------------------------------- quests */
  /**
   * Quest book: filter by status, change status, roll an extra hook.
   * A hook that came out of the chronicle is marked with its day.
   */
  function QuestsPanel({ village, onChange }) {
    const U = DD.ui;
    const [status, setStatus] = useState('all');
    const list = village.quests
      .filter(q => status === 'all' || q.status === status)
      .sort((a, b) => (a.dueDay - b.dueDay));

    const roll = () => {
      const rng = new DD.Rng(village.seed + '|q' + village.day + '|' + village.quests.length);
      DD.quests.rollQuest(village, rng);
      onChange();
    };
    const setQuest = (id, value) => { DD.quests.setStatus(village, id, value); onChange(); };

    return html`
      <div className="stack">
        <div className="toolbar">
          <select value=${status} onChange=${e => setStatus(e.target.value)}>
            ${['all', 'open', 'taken', 'done', 'failed'].map(s => html`
              <option key=${s} value=${s}>${s === 'all' ? U.t('all') : U.t(U.QUEST_STATUS[s])}</option>`)}
          </select>
          <button className="primary" onClick=${roll}>${U.t('qRoll')}</button>
        </div>
        <div className="quest-grid">
          ${list.map(q => html`
            <article key=${q.id} className=${'quest quest-' + q.status}>
              <header>
                <strong>${U.questText(q, 'title')}</strong>
                <${U.Badge} kind=${q.difficulty}>${U.t('diff_' + q.difficulty)}</${U.Badge}>
              </header>
              <dl className="facts tight">
                <dt>${U.t('qGiver')}</dt><dd>${q.giverName}</dd>
                <dt>${U.t('qPlace')}</dt><dd>${DD.quests.placeText(q.placeKey)}</dd>
                <dt>${U.t('qReward')}</dt><dd>${q.reward}</dd>
                <dt>${U.t('qDue')}</dt><dd>${DD.calendar.formatDate(q.dueDay)}</dd>
                ${q.fromEvent ? html`<dt>${U.t('qFrom')}</dt><dd>${U.t('dayWord')} ${q.fromEvent}</dd>` : null}
              </dl>
              <p className="hint">${U.questText(q, 'hint')}</p>
              <div className="quest-actions">
                ${['open', 'taken', 'done', 'failed'].map(s => html`
                  <button key=${s} className=${'chip' + (q.status === s ? ' on' : '')}
                          onClick=${() => setQuest(q.id, s)}>${U.t(U.QUEST_STATUS[s])}</button>`)}
              </div>
            </article>`)}
        </div>
      </div>`;
  }

  /* ---------------------------------------------------------- chronicle */
  /** Searchable day log, grouped by day, filterable by entry kind. */
  function ChroniclePanel({ village }) {
    const U = DD.ui;
    const [query, setQuery] = useState('');
    const [kind, setKind] = useState('all');
    const kinds = ['all', 'relation', 'weather', 'life', 'quest', 'festival', 'note'];

    const entries = village.chronicle
      .filter(e => kind === 'all' || e.kind === kind)
      .filter(e => {
        if (!query) return true;
        return U.chronicleText(e).toLowerCase().indexOf(query.toLowerCase()) >= 0;
      })
      .slice()
      .reverse();

    return html`
      <div className="stack">
        <div className="filters">
          <input type="search" placeholder=${U.t('chronSearch')} value=${query}
                 onChange=${e => setQuery(e.target.value)} />
          <select value=${kind} onChange=${e => setKind(e.target.value)}>
            ${kinds.map(k => html`<option key=${k} value=${k}>${k}</option>`)}
          </select>
          <span className="count">${entries.length} ${U.t('entries')}</span>
        </div>
        <ol className="chronicle">
          ${entries.map((e, i) => html`
            <li key=${i} className=${'entry entry-' + e.kind}>
              <span className="day">${DD.calendar.formatDate(e.day)}</span>
              <span className="text">${U.chronicleText(e)}</span>
            </li>`)}
        </ol>
      </div>`;
  }

  DD.ui.panels = {
    overview: OverviewPanel,
    citizens: CitizensPanel,
    relations: RelationsPanel,
    houses: HousesPanel,
    tavern: props => DD.ui.TavernPanel(props),
    quests: QuestsPanel,
    chronicle: ChroniclePanel
  };
})(typeof window !== 'undefined' ? window : globalThis);
