/* Tavern panel: profile, floor plan of the taproom, menu, drinks, rooms and
   the regulars. The floor plan is the piece a group actually looks at during
   play, so a table is clickable and reveals who sits there and what they
   ordered today (data from simulation.seatTables). */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { useState } = React;
  const html = htm.bind(React.createElement);

  /* Table positions inside the taproom, in viewBox units. Tables are placed
     in two rows; the bar runs along the top. */
  function tablePositions(count) {
    const spots = [
      [70, 120], [170, 120], [270, 120], [370, 120],
      [120, 210], [220, 210], [320, 210], [420, 210]
    ];
    return spots.slice(0, count);
  }

  /** One price line: name, description, price in copper pieces. */
  function MenuLine({ item }) {
    const U = DD.ui;
    return html`
      <li className="menu-line">
        <span className="dish">${U.L(item.name)}</span>
        <span className="dots"></span>
        <span className="price">${item.price} cp</span>
        ${item.desc ? html`<span className="dish-desc">${U.L(item.desc)}</span>` : null}
      </li>`;
  }

  /** Floor plan of the taproom with clickable tables. */
  function FloorPlan({ tavern, activeTable, onPick }) {
    const U = DD.ui;
    const seats = tavern.seats && tavern.seats.length ? tavern.seats
      : Array.from({ length: tavern.tables }, (_, i) => ({ table: i + 1, guests: [] }));
    const spots = tablePositions(tavern.tables);
    return html`
      <svg viewBox="0 0 480 280" className="tavern-plan" role="img">
        <rect x="8" y="8" width="464" height="264" className="room" />
        <rect x="20" y="20" width="300" height="26" className="bar" />
        <text x="26" y="38" className="plan-label">${U.t('innProfile')} · ${U.L(tavern.name)}</text>
        <rect x="380" y="20" width="84" height="26" className="kitchen" />
        <text x="386" y="38" className="plan-label">Küche</text>
        ${seats.map((seat, i) => {
          const p = spots[i] || spots[spots.length - 1];
          const active = activeTable === seat.table;
          return html`
            <g key=${seat.table} className=${'table' + (active ? ' active' : '')}
               onClick=${() => onPick(seat.table)}>
              <title>${U.t('innMapHint')}</title>
              <circle cx=${p[0]} cy=${p[1]} r="22" />
              <text x=${p[0]} y=${p[1] + 4} textAnchor="middle" className="table-num">${seat.table}</text>
              ${seat.guests.map((g, k) => html`
                <circle key=${g.npcId} className="guest"
                        cx=${p[0] + Math.cos(k * 2.1) * 30} cy=${p[1] + Math.sin(k * 2.1) * 30} r="7">
                  <title>${g.name}</title>
                </circle>`)}
            </g>`;
        })}
      </svg>`;
  }

  /** Who sits at the picked table and what they ordered. */
  function TableCard({ tavern, table }) {
    const U = DD.ui;
    const seat = (tavern.seats || []).find(s => s.table === table);
    if (!seat || !seat.guests.length) {
      return html`<p className="empty-inline">${U.t('none')}</p>`;
    }
    return html`
      <ul className="guest-list">
        ${seat.guests.map(g => html`
          <li key=${g.npcId}>
            <strong>${g.name}</strong>
            <span className="order">
              ${g.dish ? html`<span>${U.L(g.dish.name)} · ${g.dish.price} cp</span>` : null}
              ${g.drink ? html`<span>${U.L(g.drink.n)} · ${g.drink.p} cp</span>` : null}
            </span>
            <span className="mood">${U.L(g.mood)}</span>
          </li>`)}
      </ul>`;
  }

  /** The whole tavern tab. */
  function TavernPanel({ village }) {
    const U = DD.ui;
    const tavern = village.tavern;
    const [activeTable, setActiveTable] = useState(1);
    if (!tavern) return html`<p>${U.t('empty')}</p>`;

    const keeper = U.findPerson(village, tavern.innkeeperId);
    const cats = Object.keys(DD.DATA.tavern.menuCategories[DD.locale.getLang()]);
    const catsLabel = DD.DATA.tavern.menuCategories[DD.locale.getLang()];

    return html`
      <div className="grid two">
        ${U.Section({
          title: U.t('innDesc'),
          children: html`
            <dl className="facts">
              <dt>${U.t('villageName')}</dt><dd>${U.L(tavern.name)}</dd>
              <dt>${U.t('qGiver')}</dt><dd>${keeper ? U.personName(village, keeper.id, true) + ' · ' + U.L(keeper.jobName) : U.t('none')}</dd>
              <dt>${U.t('founded')}</dt><dd>${DD.calendar.formatDate(tavern.founded)}</dd>
              <dt>${U.t('trait')}</dt><dd>${U.L(tavern.trait)}</dd>
            </dl>
            <h4>${U.t('houseRules')}</h4>
            <ul className="bullets">${tavern.houseRules.map((r, i) => html`<li key=${i}>${r}</li>`)}</ul>
            <h4>${U.t('specials')}</h4>
            <ul className="bullets">${(tavern.specials || []).map((s, i) => html`<li key=${i}>${U.L(s.name)} · ${s.price} cp</li>`)}</ul>
            ${tavern.dayRumor ? html`<p className="rumor">„${tavern.dayRumor}“</p>` : null}
          `
        })}
        ${U.Section({
          title: U.t('innMap'), hint: U.t('innMapHint'),
          children: html`
            ${FloorPlan({ tavern, activeTable, onPick: setActiveTable })}
            <h4>${U.t('regulars')} · ${U.t('tab_tavern')} #${activeTable}</h4>
            ${TableCard({ tavern, table: activeTable })}
          `
        })}
        ${U.Section({
          title: U.t('menu'),
          children: html`
            ${cats.map(cat => html`
              <div key=${cat} className="menu-group">
                <h4>${catsLabel[cat]}</h4>
                <ul className="menu">
                  ${tavern.menu.filter(m => m.cat === cat).map((m, i) => html`<${MenuLine} key=${cat + i} item=${m} />`)}
                </ul>
              </div>`)}
          `
        })}
        ${U.Section({
          title: U.t('drinks'),
          children: html`<ul className="menu">
            ${tavern.drinks.map((d, i) => html`<${MenuLine} key=${i} item=${{ name: d.n, desc: d.d, price: d.p }} />`)}
          </ul>`
        })}
        ${U.Section({
          title: U.t('rooms'),
          children: html`<table className="table">
            <thead><tr><th>${U.t('type')}</th><th>${U.t('qReward')}</th><th>${U.t('note')}</th></tr></thead>
            <tbody>${(tavern.rooms || []).map((r, i) => html`
              <tr key=${i}><td>${r[0]}</td><td>${r[1]} gp</td><td>${r[2]}</td></tr>`)}</tbody>
          </table>`
        })}
        ${U.Section({
          title: U.t('regulars'),
          children: html`<ul className="people">
            ${(tavern.regulars || []).map(id => {
              const p = U.findPerson(village, id);
              if (!p) return null;
              return html`<li key=${id}>
                <strong>${U.personName(village, id, true)}</strong>
                <span>${U.L(p.jobName)}</span>
                <span className="muted">${U.L(p.goal)}</span>
              </li>`;
            })}
          </ul>`
        })}
      </div>`;
  }

  DD.ui.TavernPanel = TavernPanel;
})(typeof window !== 'undefined' ? window : globalThis);
