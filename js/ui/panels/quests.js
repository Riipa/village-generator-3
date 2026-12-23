/* Quest book: filter by status, change a status, roll an extra hook. A hook
   that came out of the chronicle is marked with its day. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const { useState, Fragment } = React;
  const STATUSES = Object.keys(U.QUEST_STATUS);

  function QuestCard({ quest: q, onStatus }) {
    return html`
      <article className=${'quest quest-' + q.status}>
        <header>
          <strong>${U.questText(q, 'title')}</strong>
          <${U.Badge} kind=${q.difficulty}>${t('diff_' + q.difficulty)}</${U.Badge}>
        </header>
        <dl className="facts tight">
          <dt>${t('qGiver')}</dt><dd>${q.giverName || t('none')}</dd>
          <dt>${t('qPlace')}</dt><dd>${DD.quests.placeText(q.placeKey)}</dd>
          <dt>${t('qReward')}</dt><dd>${q.reward}</dd>
          <dt>${t('qDue')}</dt><dd>${DD.calendar.formatDate(q.dueDay)}</dd>
          ${q.fromEvent ? html`
            <${Fragment}><dt>${t('qFrom')}</dt><dd>${t('dayWord')} ${q.fromEvent}</dd></${Fragment}>` : null}
        </dl>
        <p className="hint">${U.questText(q, 'hint')}</p>
        <div className="quest-actions">
          ${STATUSES.map(s => html`
            <button key=${s} className=${'chip' + (q.status === s ? ' on' : '')}
                    onClick=${() => onStatus(s)}>${t(U.QUEST_STATUS[s])}</button>`)}
        </div>
      </article>`;
  }

  U.panels.quests = function QuestsPanel({ village, onChange }) {
    const [status, setStatus] = useState('all');
    const list = village.quests
      .filter(q => status === 'all' || q.status === status)
      .sort((a, b) => a.dueDay - b.dueDay);

    return html`
      <div className="stack">
        <div className="toolbar">
          <select value=${status} onChange=${e => setStatus(e.target.value)}>
            <option value="all">${t('all')}</option>
            ${STATUSES.map(s => html`<option key=${s} value=${s}>${t(U.QUEST_STATUS[s])}</option>`)}
          </select>
          <button className="primary"
                  onClick=${() => { DD.quests.rollExtra(village); onChange(); }}>${t('qRoll')}</button>
        </div>
        <div className="quest-grid">
          ${list.map(q => html`
            <${QuestCard} key=${q.id} quest=${q}
              onStatus=${s => { DD.quests.setStatus(village, q.id, s); onChange(); }} />`)}
        </div>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
