/* Relations: graph and table. Clicking a person or a row focuses the graph. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const { useState } = React;

  /* A town has several hundred relations; the search narrows them down. */
  const MAX_ROWS = 200;

  U.panels.relations = function RelationsPanel({ village }) {
    const [focus, setFocus] = useState(null);
    const [query, setQuery] = useState('');
    const wanted = query.trim().toLowerCase();
    const rows = village.relations.filter(r => !wanted ||
      [U.personName(village, r.a), U.personName(village, r.b), t('rel_' + r.type)]
        .join(' ').toLowerCase().indexOf(wanted) >= 0);

    return html`
      <div className="grid two">
        <${U.Section} title=${t('relGraph')} hint=${t('relHint')}>
          <${U.RelationGraph} village=${village} focusId=${focus} onSelect=${setFocus} />
        </${U.Section}>
        <${U.Section} title=${t('tab_relations')}>
          <${U.FilterBar} query=${query} onQuery=${setQuery} placeholder=${t('search')} />
          <p className="count">
            ${rows.length > MAX_ROWS ? MAX_ROWS + ' ' + t('shownOf') + ' ' : ''}${rows.length} ${t('entries')}
          </p>
          <table className="table">
            <thead>
              <tr>
                <th>${t('relWho')}</th><th>${t('relKind')}</th><th>${t('relWhom')}</th>
                <th>${t('relStrength')}</th><th>${t('relSince')}</th>
              </tr>
            </thead>
            <tbody>
              ${rows.slice(0, MAX_ROWS).map((r, i) => html`
                <tr key=${i} onClick=${() => setFocus(r.a)}>
                  <td>${U.personName(village, r.a)}</td>
                  <td><${U.Badge} kind=${r.type}>${t('rel_' + r.type)}</${U.Badge}></td>
                  <td>${U.personName(village, r.b)}</td>
                  <td>${U.dots(r.strength)}</td>
                  <td>${r.since ? t('dayWord') + ' ' + r.since : '—'}</td>
                </tr>`)}
            </tbody>
          </table>
        </${U.Section}>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
