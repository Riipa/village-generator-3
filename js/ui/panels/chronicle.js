/* Chronicle: searchable day log, newest entry first, filterable by kind. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const { useState } = React;
  const KINDS = ['all', 'relation', 'weather', 'life', 'quest', 'festival', 'note'];

  U.panels.chronicle = function ChroniclePanel({ village }) {
    const [query, setQuery] = useState('');
    const [kind, setKind] = useState('all');
    const wanted = query.trim().toLowerCase();
    const entries = village.chronicle
      .filter(e => (kind === 'all' || e.kind === kind) &&
        (!wanted || U.chronicleText(e).toLowerCase().indexOf(wanted) >= 0))
      .reverse();

    return html`
      <div className="stack">
        <div className="filters">
          <input type="search" placeholder=${t('chronSearch')} value=${query}
                 onChange=${e => setQuery(e.target.value)} />
          <select value=${kind} onChange=${e => setKind(e.target.value)}>
            ${KINDS.map(k => html`<option key=${k} value=${k}>${t('kind_' + k)}</option>`)}
          </select>
          <span className="count">${entries.length} ${t('entries')}</span>
        </div>
        <ol className="chronicle">
          ${entries.map((e, i) => html`
            <li key=${i} className=${'entry entry-' + e.kind}>
              <span className="day">${DD.calendar.formatDate(e.day)}</span>
              <span className="text">${U.chronicleText(e)}</span>
            </li>`)}
        </ol>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
