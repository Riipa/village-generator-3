/* Shared building blocks for the interface: small presentational components
   and helpers every tab needs. React comes from the UMD build in index.html,
   htm provides the html`...` template tag (JSX without a build step). */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { useState } = React;
  const html = htm.bind(React.createElement);

  DD.ui = DD.ui || {};

  /** Interface label in the current language. */
  const t = key => DD.locale.t(key);
  /** Resolve a bilingual data value ({de, en}). */
  const L = value => DD.locale.text(value);

  /** Meter name -> css class, used for the coloured bars in the overview. */
  const METER_KEYS = ['morale', 'supply', 'security', 'faith', 'noble'];

  /** Horizontal bar for a village meter (0..100). */
  function Meter({ label, value }) {
    const tone = value >= 66 ? 'good' : (value >= 34 ? 'mid' : 'bad');
    return html`
      <div className="meter">
        <span className="meter-label">${label}</span>
        <span className="meter-track"><span className=${'meter-fill ' + tone} style=${{ width: value + '%' }}></span></span>
        <span className="meter-value">${value}</span>
      </div>`;
  }

  /** Small coloured pill, e.g. for quest difficulty or relation type. */
  function Badge({ kind, children }) {
    return html`<span className=${'badge badge-' + kind}>${children}</span>`;
  }

  /**
   * One character trait as a chip.
   * The colour carries the moral rating from the data file (v = -3..+3):
   * green helps the village, grey is two-edged, red works against it.
   * Traits with a draw weight of 1 (soziopathisch, aufopfernd …) get a diamond
   * and a dashed border, because they are worth a side quest.
   * Unknown ids come from saves made before traits were weighted; they are
   * rendered as plain text instead of breaking the table.
   */
  function TraitChip({ id }) {
    const tr = (DD.DATA.society.traitById || {})[id];
    if (!tr) return html`<span className="chip trait unknown">${id}</span>`;
    const rating = tr.v >= 1 ? 'pos' : (tr.v <= -1 ? 'neg' : 'neu');
    const rare = tr.w <= 1;
    return html`
      <span className=${'chip trait ' + rating + (rare ? ' rare' : '')}
            title=${rare ? t('traitRare') : ''}>${rare ? '◆ ' : ''}${L(tr.name)}</span>`;
  }

  /** List of trait chips for a villager (accepts ids and legacy strings). */
  const traitChips = ids => (ids || []).map(id => html`<${TraitChip} key=${id} id=${id} />`);

  /** Searchable text of a villager's traits in the current language. */
  function traitNames(ids) {
    return (ids || []).map(id => {
      const tr = (DD.DATA.society.traitById || {})[id];
      return tr ? L(tr.name) : String(id);
    }).join(' ');
  }

  /**
   * Section with a heading and arbitrary children.
   * className adds a layout class to the card (e.g. "span-all" on the village
   * map), the "card" base class is always present.
   */
  function Section({ title, hint, className, children }) {
    return html`
      <section className=${'card' + (className ? ' ' + className : '')}>
        <h3>${title}</h3>
        ${hint ? html`<p className="hint">${hint}</p>` : null}
        ${children}
      </section>`;
  }

  /** Search box + checkbox pair used by the citizen and relation tables. */
  function FilterBar({ query, onQuery, placeholder, checks }) {
    return html`
      <div className="filters">
        <input type="search" placeholder=${placeholder} value=${query}
               onChange=${e => onQuery(e.target.value)} />
        ${(checks || []).map(c => html`
          <label key=${c.key} className="check">
            <input type="checkbox" checked=${c.checked} onChange=${e => c.onToggle(e.target.checked)} />
            <span>${c.label}</span>
          </label>`)}
      </div>`;
  }

  /**
   * Text input that commits on blur or Enter. Keeps typing snappy and avoids
   * re-rendering the whole village on every keystroke.
   */
  function InlineEdit({ value, onCommit, ariaLabel }) {
    const [draft, setDraft] = useState(value);
    React.useEffect(() => setDraft(value), [value]);
    const commit = () => { if (draft !== value) onCommit(draft); };
    return html`
      <input className="inline-edit" value=${draft} aria-label=${ariaLabel || ''}
             onChange=${e => setDraft(e.target.value)}
             onBlur=${commit}
             onKeyDown=${e => { if (e.key === 'Enter') { e.preventDefault(); commit(); } }} />`;
  }

  /** Translated quest status. */
  const QUEST_STATUS = { open: 'qOpen', taken: 'qTaken', done: 'qDone', failed: 'qFailed' };

  /** Localised quest title/hint depending on the interface language. */
  function questText(quest, field) {
    return DD.locale.getLang() === 'en' ? quest[field + 'En'] : quest[field + 'De'];
  }

  /** Localised chronicle sentence. */
  function chronicleText(entry) {
    return DD.locale.getLang() === 'en' ? entry.en : entry.de;
  }

  /** Villager display name, marked when dead or newly arrived. */
  function personName(village, id, withMark) {
    const p = village.npcs.find(n => n.id === id);
    if (!p) return '?';
    const name = p.first + ' ' + p.surname;
    if (!withMark) return name;
    if (!p.alive) return name + (p.departed ? ' ✧' : ' †');
    return name;
  }

  /** Finds a villager object by id (null when missing). */
  const findPerson = (village, id) => village.npcs.find(n => n.id === id) || null;

  Object.assign(DD.ui, {
    t, L, METER_KEYS, Meter, Badge, TraitChip, traitChips, traitNames,
    Section, FilterBar, InlineEdit,
    QUEST_STATUS, questText, chronicleText, personName, findPerson
  });
})(typeof window !== 'undefined' ? window : globalThis);
