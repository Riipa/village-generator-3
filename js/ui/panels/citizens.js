/* Citizens: table of all villagers with a search box and two filters. Clicking
   a row opens the profile with character, secret, goal and relations. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const { useState, Fragment } = React;

  const factionName = id => {
    const faction = DD.DATA.society.factions.find(f => f.id === id);
    return faction ? L(faction.name) : '';
  };

  /** Everything the search box looks at, in the interface language. */
  function searchText(n) {
    const species = DD.people.speciesById(n.species);
    return [n.first, n.surname, L(n.jobName), L(n.secret), L(n.goal), L(n.politics),
            U.traitNames(n.traits), L(species.name), L(species.single)].join(' ').toLowerCase();
  }

  /** Expanded profile of one villager. */
  function Profile({ village, person: n }) {
    const species = DD.people.speciesById(n.species);
    const house = village.houses.find(h => h.id === n.houseId);
    const relations = village.relations.filter(r => r.a === n.id || r.b === n.id);
    return html`
      <${Fragment}>
        <dl className="facts">
          <dt>${t('household')}</dt><dd>${house ? house.addr : t('none')}</dd>
          <dt>${t('species')}</dt>
          <dd>${L(species.name)} <span className="muted">${L(species.note)}</span></dd>
          <dt>${t('politics')}</dt><dd>${L(n.politics) || t('none')}</dd>
          <dt>${t('trait')}</dt>
          <dd className="traits">${n.traits.length ? U.traitChips(n.traits) : t('none')}</dd>
          <dt>${t('quirk')}</dt><dd>${n.quirks.map(L).join(', ') || t('none')}</dd>
          <dt>${t('secret')}</dt><dd className="secret">${L(n.secret) || t('none')}</dd>
          <dt>${t('goal')}</dt><dd>${L(n.goal) || t('none')}</dd>
          <dt>${t('newcomer')}</dt><dd>${n.arrivedDay ? DD.calendar.formatDate(n.arrivedDay) : t('none')}</dd>
        </dl>
        <h4>${t('tab_relations')}</h4>
        <ul className="rel-list">
          ${relations.map((r, i) => html`
            <li key=${i}>
              <${U.Badge} kind=${r.type}>${t('rel_' + r.type)}</${U.Badge}>
              ${U.personName(village, r.a === n.id ? r.b : r.a)} <span className="muted">${r.strength}/5</span>
            </li>`)}
        </ul>
      </${Fragment}>`;
  }

  U.panels.citizens = function CitizensPanel({ village }) {
    const [query, setQuery] = useState('');
    const [headsOnly, setHeadsOnly] = useState(false);
    const [innOnly, setInnOnly] = useState(false);
    const [openId, setOpenId] = useState(null);

    /* Not memoised: villages are mutated in place, so the village object stays
       the same while people arrive, and a cached list would miss them. */
    const wanted = query.trim().toLowerCase();
    const regulars = village.tavern ? village.tavern.regulars : [];
    const rows = village.npcs.filter(n =>
      (!headsOnly || n.householdRole === 'haupt') &&
      (!innOnly || regulars.indexOf(n.id) >= 0) &&
      (!wanted || searchText(n).indexOf(wanted) >= 0));

    return html`
      <div className="stack">
        <${U.FilterBar} query=${query} onQuery=${setQuery} placeholder=${t('search')}
          checks=${[
            { key: 'heads', label: t('onlyHeads'), checked: headsOnly, onToggle: setHeadsOnly },
            { key: 'inn', label: t('onlyInn'), checked: innOnly, onToggle: setInnOnly }
          ]} />
        <p className="count">${rows.length} ${t('people')}</p>
        <p className="hint trait-legend">${t('traitLegend')}</p>
        <table className="table wide">
          <thead>
            <tr>
              <th>${t('relWho')}</th><th>${t('trade')}</th><th>${t('species')}</th><th>${t('age')}</th>
              <th>${t('household')}</th><th>${t('faction')}</th>
              <th>${t('influence')}</th><th>${t('wealth')}</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(n => {
              const species = DD.people.speciesById(n.species);
              const isOpen = openId === n.id;
              const toggle = () => setOpenId(isOpen ? null : n.id);
              return html`
                <${Fragment} key=${n.id}>
                  <tr className=${'row' + (isOpen ? ' open' : '')} onClick=${toggle}>
                    <td>
                      <button type="button" className="row-toggle" aria-expanded=${isOpen}
                              onClick=${e => { e.stopPropagation(); toggle(); }}>
                        ${U.personName(village, n.id)}
                      </button>
                    </td>
                    <td>${L(n.jobName)}</td>
                    <td className=${n.species !== village.species ? 'foreign' : ''}
                        title=${L(species.note)}>${L(species.single)}</td>
                    <td>${n.age}</td>
                    <td>${t('hh_' + n.householdRole)}</td>
                    <td>${factionName(n.faction)}</td>
                    <td>${U.dots(n.influence + 1)}</td>
                    <td>${U.dots(n.wealth + 1)}</td>
                  </tr>
                  ${isOpen ? html`
                    <tr className="detail">
                      <td colSpan="8"><${Profile} village=${village} person=${n} /></td>
                    </tr>` : null}
                </${Fragment}>`;
            })}
          </tbody>
        </table>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
