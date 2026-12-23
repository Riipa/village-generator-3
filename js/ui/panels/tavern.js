/* Tavern: profile, floor plan of the taproom, menu, drinks, rooms and the
   regulars. The floor plan is the piece a group actually looks at during play,
   so a table is clickable and reveals who sits there and what they ordered
   today (data from DD.tavern.seatTables). */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const { useState } = React;

  /* Table positions inside the taproom in viewBox units: two rows, the bar runs
     along the top. The config never asks for more tables than there are spots. */
  const SPOTS = [
    [70, 120], [170, 120], [270, 120], [370, 120],
    [120, 210], [220, 210], [320, 210], [420, 210]
  ];

  /** One price line: name, description, price in copper pieces. */
  function MenuLine({ name, desc, price }) {
    return html`
      <li className="menu-line">
        <span className="dish">${L(name)}</span>
        <span className="price">${price} cp</span>
        ${desc ? html`<span className="dish-desc">${L(desc)}</span>` : null}
      </li>`;
  }

  /** Floor plan of the taproom with clickable tables. */
  function FloorPlan({ tavern, activeTable, onPick }) {
    /* Nobody is seated before the first simulated day. */
    const seats = tavern.seats.length ? tavern.seats
      : Array.from({ length: tavern.tables }, (_, i) => ({ table: i + 1, guests: [] }));
    return html`
      <svg viewBox="0 0 480 280" className="tavern-plan" role="img">
        <rect x="8" y="8" width="464" height="264" className="room" />
        <rect x="20" y="20" width="300" height="26" className="bar" />
        <text x="26" y="38" className="plan-label">${t('innProfile')} · ${L(tavern.name)}</text>
        <rect x="380" y="20" width="84" height="26" className="kitchen" />
        <text x="386" y="38" className="plan-label">${t('kitchen')}</text>
        ${seats.slice(0, SPOTS.length).map((seat, i) => {
          const [x, y] = SPOTS[i];
          return html`
            <g key=${seat.table} className=${'table' + (activeTable === seat.table ? ' active' : '')}
               onClick=${() => onPick(seat.table)}>
              <title>${t('innMapHint')}</title>
              <circle cx=${x} cy=${y} r="22" />
              <text x=${x} y=${y + 4} textAnchor="middle" className="table-num">${seat.table}</text>
              ${seat.guests.map((g, k) => html`
                <circle key=${g.npcId} className="guest"
                        cx=${x + Math.cos(k * 2.1) * 30} cy=${y + Math.sin(k * 2.1) * 30} r="7">
                  <title>${g.name}</title>
                </circle>`)}
            </g>`;
        })}
      </svg>`;
  }

  /** Who sits at the picked table and what they ordered. */
  function TableCard({ tavern, table }) {
    const seat = tavern.seats.find(s => s.table === table);
    if (!seat || !seat.guests.length) return html`<p className="empty-inline">${t('none')}</p>`;
    return html`
      <ul className="guest-list">
        ${seat.guests.map(g => html`
          <li key=${g.npcId}>
            <strong>${g.name}</strong>${' '}
            <span className="order">
              ${[g.dish && L(g.dish.name) + ' · ' + g.dish.price + ' cp',
                 g.drink && L(g.drink.n) + ' · ' + g.drink.p + ' cp'].filter(Boolean).join(', ')}
            </span>${' '}
            <span className="mood">${L(g.mood)}</span>
          </li>`)}
      </ul>`;
  }

  U.panels.tavern = function TavernPanel({ village }) {
    const [activeTable, setActiveTable] = useState(1);
    const tavern = village.tavern;
    if (!tavern) return html`<p>${t('none')}</p>`;

    const keeper = DD.util.findPerson(village, tavern.innkeeperId);
    const categories = DD.DATA.tavern.menuCategories[DD.locale.getLang()];

    return html`
      <div className="grid two">
        <${U.Section} title=${t('innDesc')}>
          <dl className="facts">
            <dt>${t('name')}</dt><dd>${L(tavern.name)}</dd>
            <dt>${t('innkeeper')}</dt>
            <dd>${keeper ? U.personName(village, keeper.id) + ' · ' + L(keeper.jobName) : t('none')}</dd>
            <dt>${t('founded')}</dt><dd>${DD.calendar.formatDate(-tavern.founded)}</dd>
            <dt>${t('trait')}</dt><dd>${L(tavern.trait)}</dd>
          </dl>
          <h4>${t('houseRules')}</h4>
          <ul className="bullets">${tavern.houseRules.map((rule, i) => html`<li key=${i}>${L(rule)}</li>`)}</ul>
          <h4>${t('specials')}</h4>
          <ul className="bullets">
            ${tavern.specials.map((s, i) => html`<li key=${i}>${L(s.name)} · ${s.price} cp</li>`)}
          </ul>
          ${tavern.dayRumor ? html`<p className="rumor">„${L(tavern.dayRumor)}“</p>` : null}
        </${U.Section}>
        <${U.Section} title=${t('innMap')} hint=${t('innMapHint')}>
          <${FloorPlan} tavern=${tavern} activeTable=${activeTable} onPick=${setActiveTable} />
          <h4>${t('regulars')} · ${t('tab_tavern')} #${activeTable}</h4>
          <${TableCard} tavern=${tavern} table=${activeTable} />
        </${U.Section}>
        <${U.Section} title=${t('menu')}>
          ${Object.keys(categories).map(cat => html`
            <div key=${cat} className="menu-group">
              <h4>${categories[cat]}</h4>
              <ul className="menu">
                ${tavern.menu.filter(m => m.cat === cat).map((m, i) => html`
                  <${MenuLine} key=${i} name=${m.name} desc=${m.desc} price=${m.price} />`)}
              </ul>
            </div>`)}
        </${U.Section}>
        <${U.Section} title=${t('drinks')}>
          <ul className="menu">
            ${tavern.drinks.map((d, i) => html`<${MenuLine} key=${i} name=${d.n} desc=${d.d} price=${d.p} />`)}
          </ul>
        </${U.Section}>
        <${U.Section} title=${t('rooms')}>
          <table className="table">
            <thead><tr><th>${t('type')}</th><th>${t('price')}</th><th>${t('note')}</th></tr></thead>
            <tbody>
              ${tavern.rooms.map(([label, price, note], i) => html`
                <tr key=${i}><td>${label}</td><td>${price} gp</td><td>${note}</td></tr>`)}
            </tbody>
          </table>
        </${U.Section}>
        <${U.Section} title=${t('regulars')}>
          <ul className="people">
            ${tavern.regulars.map(id => DD.util.findPerson(village, id)).filter(Boolean).map(p => html`
              <li key=${p.id}>
                <strong>${U.personName(village, p.id)}</strong>
                <span>${L(p.jobName)}</span>
                <span className="muted">${L(p.goal)}</span>
              </li>`)}
          </ul>
        </${U.Section}>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
