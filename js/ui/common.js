/* Shared building blocks for the interface: small presentational components
   and helpers every tab needs. React comes from the UMD build in index.html,
   htm provides the html`...` template tag (JSX without a build step). */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { useState, useEffect } = React;
  const html = htm.bind(React.createElement);
  const { nameOf, findPerson } = DD.util;

  /** Interface label in the current language. */
  const t = key => DD.locale.t(key);
  /** Resolve a bilingual data value ({de, en}). */
  const L = value => DD.locale.text(value);

  /** Village meters in display order. */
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
   * re-rendering the whole village on every keystroke. An empty value is not
   * accepted: the field goes back to what it was.
   */
  function InlineEdit({ value, onCommit, onFocus, ariaLabel }) {
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);
    const commit = () => {
      const next = draft.trim();
      setDraft(next || value);
      if (next && next !== value) onCommit(next);
    };
    return html`
      <input className="inline-edit" value=${draft} aria-label=${ariaLabel}
             onChange=${e => setDraft(e.target.value)}
             onFocus=${onFocus} onBlur=${commit}
             onKeyDown=${e => { if (e.key === 'Enter') e.target.blur(); }} />`;
  }

  /** Row of dots for a small number. */
  const dots = n => '●'.repeat(n);

  /** Quest status -> label key, in the order the buttons are shown. */
  const QUEST_STATUS = { open: 'qOpen', taken: 'qTaken', done: 'qDone', failed: 'qFailed' };

  /** Quest title or hint in the interface language. */
  const questText = (quest, field) => L({ de: quest[field + 'De'], en: quest[field + 'En'] });

  /** Chronicle sentence in the interface language. */
  const chronicleText = entry => L(entry);

  /** Name of a villager by id, marked when they died (†) or left (✧). */
  function personName(village, id) {
    const person = findPerson(village, id);
    const mark = !person || person.alive ? '' : (person.departed ? ' ✧' : ' †');
    return nameOf(village, id) + mark;
  }

  /** How many of the given villagers still live here; all of them without ids. */
  const livingCount = (village, ids) =>
    village.npcs.filter(n => n.alive && (!ids || ids.indexOf(n.id) >= 0)).length;

  DD.ui = {
    html, t, L, METER_KEYS, Meter, Badge, TraitChip, traitChips, traitNames,
    Section, FilterBar, InlineEdit, dots, QUEST_STATUS, questText, chronicleText,
    personName, livingCount,
    panels: {}   /* filled by the files in js/ui/panels, one per tab */
  };
})(typeof window !== 'undefined' ? window : globalThis);
