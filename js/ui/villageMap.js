/* Village plan: a simple schematic SVG.
   Houses sit in two rows along the road, public buildings in the middle band.
   The coordinates are generated once (plot fields) so the plan stays stable
   while the village ages – only names and owners change. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const html = htm.bind(React.createElement);

  const BUILDING_ICONS = {
    kneipe: '🍺', tempel: '⛪', marktplatz: '🏮', brunnen: '💧', schmiede: '⚒', gemeindehaus: '📜',
    friedhof: '✝', muehle: '⚙', gerberei: '🧵', brauerei: '🍺', backhaus: '🥖', gasthof: '🛏',
    wachtturm: '🗼', saege: '🪚', speicher: '🌾', zollhaus: '💰', steinbruch: '⛰', siechenhaus: '🩺',
    meiler: '🔥', gestuet: '🐴', anlegestelle: '⛵', leuchtturm: '🔦', moorhuette: '🏚'
  };

  /**
   * Draws the plan.
   * onSelect: called with { kind: 'house'|'building', item } when a marker is clicked
   * highlight: id of the currently selected object
   */
  function VillageMap({ village, highlight, onSelect }) {
    const M = DD.DATA.config.map;
    const U = DD.ui;
    const houses = village.houses, buildings = village.buildings;

    const marker = (kind, item, r) => {
      const active = item.id === highlight;
      const label = kind === 'building'
        ? (BUILDING_ICONS[item.type] || '🏛')
        : '';
      return html`
        <g key=${kind + ':' + item.id}
           className=${'plot ' + kind + (active ? ' active' : '')}
           onClick=${() => onSelect && onSelect({ kind, item })}>
          <title>${kind === 'building' ? U.L(item.name) : item.addr}</title>
          <circle cx=${item.plot.x} cy=${item.plot.y} r=${r} />
          ${label ? html`<text x=${item.plot.x} y=${item.plot.y + 4} className="plot-icon" textAnchor="middle">${label}</text>` : null}
          ${kind === 'house' ? html`<text x=${item.plot.x} y=${item.plot.y + 3} className="plot-num" textAnchor="middle">${item.addr.replace(/\D+$/, '')}</text>` : null}
        </g>`;
    };

    return html`
      <div className="map-wrap">
        <svg viewBox=${'0 0 ' + M.width + ' ' + M.height} className="village-map" role="img">
          <rect x="0" y=${M.roadY - 16} width=${M.width} height="32" className="road" />
          <text x="8" y=${M.roadY + 4} className="road-label">${U.t('villageMap')}</text>
          <line x1="0" y1=${M.roadY - 16} x2=${M.width} y2=${M.roadY - 16} className="road-edge" />
          <line x1="0" y1=${M.roadY + 16} x2=${M.width} y2=${M.roadY + 16} className="road-edge" />
          <g className="plots">${houses.map(h => marker('house', h, 9))}</g>
          <g className="buildings">${buildings.map(b => marker('building', b, 13))}</g>
        </svg>
        <ul className="map-legend">
          <li><span className="dot house"></span>${U.t('housesTitle')} (${houses.length})</li>
          <li><span className="dot building"></span>${U.t('buildingsTitle')} (${buildings.length})</li>
        </ul>
      </div>`;
  }

  DD.ui.VillageMap = VillageMap;
})(typeof window !== 'undefined' ? window : globalThis);
