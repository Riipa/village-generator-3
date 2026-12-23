/* Houses & buildings: the village plan and one table each. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const { useState, Fragment } = React;

  /** Facts about the marker that was clicked on the plan. */
  function PlotFacts({ village, id }) {
    const house = village.houses.find(h => h.id === id);
    const building = village.buildings.find(b => b.id === id);
    if (!house && !building) return null;
    const title = house ? house.addr : L(building.name);
    const lines = house
      ? [
          [t('type'), L(house.type)],
          [t('condition'), L(house.condition)],
          [t('note'), L(house.note)],
          [t('household'), house.members.map(m => U.personName(village, m)).join(', ')]
        ]
      : [
          [t('owner'), building.ownerName],
          [t('note'), L(building.note)]
        ];
    return html`
      <${Fragment}>
        <h4>${title}</h4>
        <dl className="facts">
          ${lines.map(([label, value]) => html`
            <div key=${label} className="fact-pair"><dt>${label}</dt><dd>${value || t('none')}</dd></div>`)}
        </dl>
      </${Fragment}>`;
  }

  U.panels.houses = function HousesPanel({ village }) {
    const [pickedId, setPickedId] = useState(null);
    /* The plan takes the full width. The two long tables share a row below it
       while each has room for its words and stack when it gets tight. */
    return html`
      <div className="grid two">
        <${U.Section} className="span-all" title=${t('villageMap')}>
          <${U.VillageMap} village=${village} highlight=${pickedId} onSelect=${setPickedId} />
          <${PlotFacts} village=${village} id=${pickedId} />
        </${U.Section}>
        <div className="span-all table-pair">
          <${U.Section} title=${t('housesTitle')}>
            <table className="table houses-table">
              <thead>
                <tr><th>${t('addr')}</th><th>${t('condition')}</th><th>${t('people')}</th><th>${t('note')}</th></tr>
              </thead>
              <tbody>
                ${village.houses.map(h => html`
                  <tr key=${h.id}>
                    <td>${h.addr}</td><td>${L(h.condition)}</td><td>${U.livingCount(village, h.members)}</td>
                    <td>${L(h.note) || t('none')}</td>
                  </tr>`)}
              </tbody>
            </table>
          </${U.Section}>
          <${U.Section} title=${t('buildingsTitle')}>
            <table className="table buildings-table">
              <thead><tr><th>${t('name')}</th><th>${t('owner')}</th><th>${t('note')}</th></tr></thead>
              <tbody>
                ${village.buildings.map(b => html`
                  <tr key=${b.id}>
                    <td>${L(b.name)}</td><td>${b.ownerName || t('none')}</td><td>${L(b.note) || t('none')}</td>
                  </tr>`)}
              </tbody>
            </table>
          </${U.Section}>
        </div>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
