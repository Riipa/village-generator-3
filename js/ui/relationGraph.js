/* Relation graph.
   A full village graph is unreadable, so the view always centres on one
   person: that person in the middle, everyone they are connected to around
   them, edges coloured by relation type and weighted by strength.
   Without a selection the most influential villagers are shown instead. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const html = htm.bind(React.createElement);

  /* Stroke colour per relation type; kept in the UI layer, not in the data. */
  const REL_COLORS = {
    kin: '#7a8b99', friend: '#3f8f5f', neighbor: '#9aa63f', patron: '#8a6bb0',
    mentor: '#5b8bb5', romance: '#c2557f', debt: '#b58b3f', feud: '#c0453f', suspicion: '#8d6f5e'
  };

  const MAX_SPOKES = 14;

  /**
   * Renders the graph.
   * focusId: villager to centre on, or null for the notables overview
   * onSelect: called with a villager id when a node is clicked
   */
  function RelationGraph({ village, focusId, onSelect }) {
    const U = DD.ui;
    const size = 420, cx = size / 2, cy = size / 2, radius = 160;

    const focus = focusId ? U.findPerson(village, focusId) : null;
    /* Without a focus person: the three most influential villagers, side by side. */
    const centers = focus ? [focus]
      : village.npcs.filter(n => n.alive).sort((a, b) => b.influence - a.influence).slice(0, 3);
    const centerIds = new Set(centers.map(n => n.id));

    /* Neighbours of the centre(s), strongest relations first, capped. */
    const links = village.relations
      .filter(r => centerIds.has(r.a) || centerIds.has(r.b))
      .sort((x, y) => y.strength - x.strength)
      .slice(0, MAX_SPOKES * centers.length);

    /* Node positions: centres on a small inner ring, spokes on the outer ring. */
    const pos = {};
    centers.forEach((n, i) => {
      const a = (i / centers.length) * Math.PI * 2 - Math.PI / 2;
      pos[n.id] = { x: cx + Math.cos(a) * (centers.length > 1 ? 45 : 0),
                    y: cy + Math.sin(a) * (centers.length > 1 ? 45 : 0), center: true, person: n };
    });
    const others = [];
    links.forEach(r => {
      const otherId = centerIds.has(r.a) ? r.b : r.a;
      if (!pos[otherId]) others.push(otherId);
    });
    const uniqueOthers = others.filter((id, i) => others.indexOf(id) === i).slice(0, MAX_SPOKES);
    uniqueOthers.forEach((id, i) => {
      const a = (i / uniqueOthers.length) * Math.PI * 2 - Math.PI / 2;
      pos[id] = { x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius,
                  center: false, person: U.findPerson(village, id) };
    });

    return html`
      <div className="graph-wrap">
        <svg viewBox=${'0 0 ' + size + ' ' + size} className="relation-graph" role="img">
          <g className="edges">
            ${links.map((r, i) => {
              const a = pos[r.a], b = pos[r.b];
              if (!a || !b) return null;
              return html`<line key=${i} x1=${a.x} y1=${a.y} x2=${b.x} y2=${b.y}
                        stroke=${REL_COLORS[r.type] || '#888'}
                        strokeWidth=${0.8 + r.strength * 0.7}
                        className=${'edge edge-' + r.type}>
                        <title>${U.personName(village, r.a)} → ${U.personName(village, r.b)}: ${U.t('rel_' + r.type)}</title>
                      </line>`;
            })}
          </g>
          <g className="nodes">
            ${Object.keys(pos).map(id => {
              const p = pos[id];
              if (!p.person) return null;
              return html`
                <g key=${id} className=${'node' + (p.center ? ' center' : '')}
                   onClick=${() => onSelect && onSelect(id)}>
                  <title>${U.personName(village, id, true)} – ${U.L(p.person.jobName)}</title>
                  <circle cx=${p.x} cy=${p.y} r=${p.center ? 16 : 11} />
                  <text x=${p.x} y=${p.y + (p.center ? 30 : 24)} textAnchor="middle" className="node-label">
                    ${p.person.first}
                  </text>
                </g>`;
            })}
          </g>
        </svg>
        <ul className="graph-legend">
          ${DD.simulation.REL_KEYS.map(k => html`
            <li key=${k}><span className="swatch" style=${{ background: REL_COLORS[k] }}></span>${U.t('rel_' + k)}</li>`)}
        </ul>
      </div>`;
  }

  DD.ui.RelationGraph = RelationGraph;
})(typeof window !== 'undefined' ? window : globalThis);
