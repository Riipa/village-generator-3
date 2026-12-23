/* Sidebar: the list of villages and the form for a new one. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;
  const C = () => DD.DATA.config;

  /** Blank form used when the user opens "new village".
      Every default comes from the data files, not from this component. */
  function blankForm() {
    const size = C().sizeProfiles.dorf;
    const S = DD.DATA.species;
    return {
      seed: DD.randomSeed(), name: '', size: 'dorf', region: 'wald', tone: 'angekratzt',
      species: S.defaultSpecies, outsider: S.defaultOutsider,
      houses: size.houses, pop: size.pop
    };
  }

  function CreateForm({ form, onForm, onCreate }) {
    return html`
      <form className="create-form" onSubmit=${e => { e.preventDefault(); onCreate(); }}>
        <label className="field">
          <span>${t('seed')}</span>
          <input value=${form.seed} onChange=${e => onForm({ seed: e.target.value })} />
          <button type="button" title=${t('rollSeed')} onClick=${() => onForm({ seed: DD.randomSeed() })}>${t('dice')}</button>
        </label>
        <label className="field">
          <span>${t('villageName')}</span>
          <input value=${form.name} placeholder=${t('rollName')}
                 onChange=${e => onForm({ name: e.target.value })} />
        </label>
        <label className="field">
          <span>${t('size')}</span>
          <!-- Picking a size class also fills in its baseline for houses and
               population; both stay editable afterwards. -->
          <select value=${form.size}
                  onChange=${e => {
                    const profile = C().sizeProfiles[e.target.value];
                    onForm({ size: e.target.value, houses: profile.houses, pop: profile.pop });
                  }}>
            ${Object.keys(C().sizeProfiles).map(k => html`<option key=${k} value=${k}>${L(C().sizeProfiles[k].label)}</option>`)}
          </select>
        </label>
        <label className="field">
          <span>${t('region')}</span>
          <select value=${form.region} onChange=${e => onForm({ region: e.target.value })}>
            ${Object.keys(C().regions).map(k => html`<option key=${k} value=${k}>${L(C().regions[k].label)}</option>`)}
          </select>
        </label>
        <label className="field">
          <span>${t('tone')}</span>
          <select value=${form.tone} onChange=${e => onForm({ tone: e.target.value })}>
            ${Object.keys(C().toneModifiers).map(k => html`<option key=${k} value=${k}>${L(C().toneModifiers[k].label)}</option>`)}
          </select>
        </label>
        <div className="field-row">
          <label className="field">
            <span>${t('mainSpecies')}</span>
            <select value=${form.species} onChange=${e => onForm({ species: e.target.value })}>
              ${DD.DATA.species.list.map(r => html`<option key=${r.id} value=${r.id}>${L(r.name)}</option>`)}
            </select>
          </label>
          <label className="field">
            <span>${t('outsiderShare')}</span>
            <select value=${form.outsider} onChange=${e => onForm({ outsider: Number(e.target.value) })}>
              ${DD.DATA.species.outsiderShares.map(s => html`<option key=${s.value} value=${s.value}>${L(s.label)}</option>`)}
            </select>
          </label>
        </div>
        <!-- The note of the chosen species explains what it changes about the
             village; the second half states the hard 10 % cap. -->
        <p className="hint">${L(DD.people.speciesById(form.species).note)} · ${t('outsiderNote')}</p>
        <div className="field-row">
          <label className="field">
            <span>${t('houses')}</span>
            <input type="number" min="3" max="60" value=${form.houses}
                   onChange=${e => onForm({ houses: Number(e.target.value) })} />
          </label>
          <label className="field">
            <span>${t('population')}</span>
            <input type="number" min="8" max="400" value=${form.pop}
                   onChange=${e => onForm({ pop: Number(e.target.value) })} />
          </label>
        </div>
        <div className="field-row">
          <button className="primary" type="submit">${t('create')}</button>
          <!-- Clears the typed name so the generator rolls one instead. -->
          <button className="link" type="button" onClick=${() => onForm({ name: '' })}>${t('rollName')}</button>
        </div>
      </form>`;
  }

  function VillageList({ villages, activeId, onSelect, onRename, onDelete, onDuplicate, form, onForm, onCreate }) {
    return html`
      <aside className="sidebar">
        <h2>${t('villages')}</h2>
        <ul className="village-list">
          ${villages.map(v => html`
            <li key=${v.id} className=${v.id === activeId ? 'active' : ''} onClick=${() => onSelect(v.id)}>
              <!-- Not wrapped in a button: Firefox swallows clicks on an input
                   inside one. Focusing the name selects the village instead. -->
              <div className="village-name">
                <${U.InlineEdit} value=${v.name} ariaLabel=${t('villageName')}
                  onFocus=${() => onSelect(v.id)} onCommit=${name => onRename(v.id, name)} />
              </div>
              <span className="village-meta">${U.livingCount(v)} ${t('people')} · ${t('dayWord')} ${v.day}</span>
              <span className="village-tools" onClick=${e => e.stopPropagation()}>
                <button title=${t('duplicate')} onClick=${() => onDuplicate(v.id)}>⧉</button>
                <button title=${t('del')} onClick=${() => onDelete(v.id)}>✕</button>
              </span>
            </li>`)}
          ${!villages.length ? html`<li className="empty">${t('empty')}</li>` : null}
        </ul>
        <h2>${t('newVillage')}</h2>
        <${CreateForm} form=${form} onForm=${onForm} onCreate=${onCreate} />
      </aside>`;
  }

  U.Sidebar = VillageList;
  U.blankForm = blankForm;
})(typeof window !== 'undefined' ? window : globalThis);
