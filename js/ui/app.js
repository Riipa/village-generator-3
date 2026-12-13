/* Application root.
   Holds the list of villages, the selected village, the active tab and the
   interface language; writes everything to the storage adapter after each
   change. Villages are mutated in place (they are plain data), and `touch()`
   makes React re-render and persists the document. */
(function (global) {
  'use strict';
  const DD = global.DD || (global.DD = {});
  const { useState, useEffect, useRef } = React;
  const html = htm.bind(React.createElement);
  const U = () => DD.ui;

  const TABS = ['overview', 'citizens', 'relations', 'houses', 'tavern', 'quests', 'chronicle'];
  const SIZE_KEYS = ['weiler', 'dorf', 'groesserdorf', 'flecken'];
  const TONE_KEYS = ['gemuetlich', 'angekratzt', 'duester'];
  const REGION_KEYS = ['wald', 'fluss', 'huegel', 'gebirge', 'kueste', 'moor'];

  /** Species record for an id, with a fallback so old saves never break the form. */
  const speciesRec = id => DD.DATA.species.byId[id] || DD.DATA.species.byId[DD.DATA.species.defaultSpecies];

  /** Blank form used when the user opens "new village".
      Every default comes from the data files, not from this component. */
  function blankForm() {
    const size = DD.DATA.config.sizeProfiles.dorf;
    const R = DD.DATA.species;
    return {
      seed: DD.randomSeed(), name: '', size: 'dorf', region: 'wald', tone: 'angekratzt',
      species: R.defaultSpecies, outsider: R.defaultOutsider,
      houses: size.houses, pop: size.pop
    };
  }

  /** Header bar: title, language, export/import. */
  function Header({ lang, onLang, onExport, onImportFile }) {
    const t = DD.locale.t;
    const fileRef = useRef(null);
    return html`
      <header className="topbar">
        <div className="brand">
          <h1>${t('appTitle')}</h1>
          <p>${t('appSub')}</p>
        </div>
        <div className="topbar-actions">
          <!-- "inline" keeps label and select on one line, so the language
               picker sits level with the export buttons instead of pushing
               above and below them. -->
          <label className="field inline">
            <span>${t('language')}</span>
            <select value=${lang} onChange=${e => onLang(e.target.value)}>
              <option value="de">Deutsch</option><option value="en">English</option>
            </select>
          </label>
          <button onClick=${onExport}>${t('export')} JSON</button>
          <button onClick=${() => fileRef.current.click()}>${t('import')}</button>
          <input ref=${fileRef} type="file" accept="application/json" className="hidden-file"
                 onChange=${e => { const f = e.target.files[0]; if (f) onImportFile(f); e.target.value = ''; }} />
        </div>
      </header>`;
  }

  /** Sidebar: list of villages plus the "create new" form. */
  function VillageList({ villages, activeId, onSelect, onRename, onDelete, onDuplicate, form, onForm, onCreate }) {
    const t = DD.locale.t;
    return html`
      <aside className="sidebar">
        <h2>${t('villages')}</h2>
        <ul className="village-list">
          ${villages.map(v => html`
            <li key=${v.id} className=${v.id === activeId ? 'active' : ''}>
              <button className="village-name" onClick=${() => onSelect(v.id)}>
                <${U().InlineEdit} value=${v.name} onCommit=${name => onRename(v.id, name)} />
              </button>
              <span className="village-meta">${v.npcs.length} ${t('people')} · ${t('dayWord')} ${v.day}</span>
              <span className="village-tools">
                <button title=${t('duplicate')} onClick=${() => onDuplicate(v.id)}>⧉</button>
                <button title=${t('del')} onClick=${() => onDelete(v.id)}>✕</button>
              </span>
            </li>`)}
          ${!villages.length ? html`<li className="empty">${t('empty')}</li>` : null}
        </ul>
        <h2>${t('newVillage')}</h2>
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
                      const profile = DD.DATA.config.sizeProfiles[e.target.value];
                      onForm({ size: e.target.value, houses: profile.houses, pop: profile.pop });
                    }}>
              ${SIZE_KEYS.map(k => html`<option key=${k} value=${k}>${DD.locale.text(DD.DATA.config.sizeProfiles[k].label)}</option>`)}
            </select>
          </label>
          <label className="field">
            <span>${t('region')}</span>
            <select value=${form.region} onChange=${e => onForm({ region: e.target.value })}>
              ${REGION_KEYS.map(k => html`<option key=${k} value=${k}>${DD.locale.text(DD.DATA.config.regions[k].label)}</option>`)}
            </select>
          </label>
          <label className="field">
            <span>${t('tone')}</span>
            <select value=${form.tone} onChange=${e => onForm({ tone: e.target.value })}>
              ${TONE_KEYS.map(k => html`<option key=${k} value=${k}>${DD.locale.text(DD.DATA.config.toneModifiers[k].label)}</option>`)}
            </select>
          </label>
          <div className="field-row">
            <label className="field">
              <span>${t('mainSpecies')}</span>
              <select value=${form.species} onChange=${e => onForm({ species: e.target.value })}>
                ${DD.DATA.species.list.map(r => html`<option key=${r.id} value=${r.id}>${DD.locale.text(r.name)}</option>`)}
              </select>
            </label>
            <label className="field">
              <span>${t('outsiderShare')}</span>
              <select value=${form.outsider} onChange=${e => onForm({ outsider: Number(e.target.value) })}>
                ${DD.DATA.species.outsiderShares.map(s => html`<option key=${s.value} value=${s.value}>${DD.locale.text(s.label)}</option>`)}
              </select>
            </label>
          </div>
          <!-- The note of the chosen species explains what it changes about the
               village; the second half states the hard 10 % cap. -->
          <p className="hint">${DD.locale.text(speciesRec(form.species).note)} · ${t('outsiderNote')}</p>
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
        </form>
      </aside>`;
  }

  /** Bar above the tabs: current date, day steps, intensity, reset. */
  function SimBar({ village, onStep, onIntensity, onReset }) {
    const t = DD.locale.t;
    if (!village) return null;
    return html`
      <div className="simbar">
        <span className="sim-date">${t('simDay')} ${village.day} · ${DD.calendar.formatDate(village.day)}</span>
        <span className="sim-buttons">
          ${[1, 7, 30, 100].map(n => html`
            <button key=${n} onClick=${() => onStep(n)}>${t('day' + n)}</button>`)}
        </span>
        <label className="field inline">
          <span>${t('intensity')}</span>
          <select value=${village.intensity} onChange=${e => onIntensity(Number(e.target.value))}>
            ${[0, 1, 2].map(i => html`<option key=${i} value=${i}>${t('intensity_' + i)}</option>`)}
          </select>
        </label>
        <button className="link" onClick=${onReset}>${t('resetSim')}</button>
      </div>`;
  }

  /** The whole app. */
  function App() {
    const t = key => DD.locale.t(key);
    /* Read storage once, not on every render. */
    const [initial] = useState(() => DD.storage.load());
    const [villages, setVillages] = useState(initial.villages);
    const [activeId, setActiveId] = useState(initial.settings.activeId);
    const [lang, setLang] = useState(initial.settings.lang || 'de');
    const [tab, setTab] = useState('overview');
    const [form, setForm] = useState(blankForm());
    const [notice, setNotice] = useState('');
    /* Set when the stored document could not be read. The empty list on screen
       is then not the user's data, so the first automatic save is skipped and,
       if no backup copy could be made, saving waits until the old data has been
       downloaded. */
    const [broken, setBroken] = useState(
      initial.loadFailed ? { raw: initial.raw, backedUp: initial.backedUp } : null);
    const skipFirstSave = useRef(!!initial.loadFailed);

    /* Labels are read while the tree is being built, so the language has to be
       active before that: here for the stored setting on startup, and again
       whenever the picker in the header changes lang. An effect would only run
       after the render and leave parts of the interface in the old language. */
    DD.locale.setLang(lang);

    /* Persist after every change, including the language and the open village. */
    useEffect(() => {
      if (skipFirstSave.current) { skipFirstSave.current = false; return; }
      if (broken && !broken.backedUp) return;
      DD.storage.save({ version: DD.storage.SCHEMA_VERSION, villages, settings: { lang, activeId } });
    }, [villages, lang, activeId, broken]);

    const downloadBroken = () => {
      DD.storage.downloadText(broken.raw, 'dorfschmiede-unlesbar.json');
      setBroken(null);
    };

    const active = villages.find(v => v.id === activeId) || villages[0] || null;

    /** Re-renders and saves; villages are mutated in place before calling this. */
    const touch = () => setVillages(villages.slice());

    const flash = message => { setNotice(message); setTimeout(() => setNotice(''), 4000); };

    const create = () => {
      const village = DD.generateVillage(Object.assign({ lang }, form));
      village.intensity = 1;
      setVillages(villages.concat([village]));
      setActiveId(village.id);
      setForm(blankForm());
      setTab('overview');
    };

    const step = days => {
      if (!active) return;
      DD.simulation.advanceDays(active, days, active.intensity);
      touch();
    };

    const remove = id => {
      if (!global.confirm(t('confirmDelete'))) return;
      const next = villages.filter(v => v.id !== id);
      setVillages(next);
      if (activeId === id) setActiveId(next.length ? next[0].id : null);
    };

    const duplicate = id => {
      const source = villages.find(v => v.id === id);
      if (!source) return;
      const copy = JSON.parse(JSON.stringify(source));
      copy.id = 'v' + Date.now().toString(36);
      copy.name = source.name + ' (2)';
      copy.seed = source.seed + '-kopie';
      setVillages(villages.concat([copy]));
      setActiveId(copy.id);
    };

    const rename = (id, name) => {
      const v = villages.find(x => x.id === id);
      if (!v || !name.trim()) return;
      v.name = name.trim();
      touch();
    };

    const exportAll = () => DD.storage.downloadJson(
      { version: DD.storage.SCHEMA_VERSION, villages, settings: { lang, activeId } },
      'dorfschmiede.json'
    );

    const importFile = file => {
      const reader = new global.FileReader();
      reader.onload = () => {
        try {
          const doc = DD.storage.normalize(JSON.parse(String(reader.result)));
          if (!doc.villages.length) { flash('JSON: ' + t('empty')); return; }
          /* Imported villages join the list; nothing that is already there is replaced. */
          const merged = DD.storage.mergeVillages(villages, doc.villages);
          if (merged.added.length) {
            setVillages(merged.villages);
            setActiveId(merged.added[0].id);
          }
          flash(t('import') + ': ' + merged.added.length + ' ' + t('importAdded') +
            (merged.skipped ? ' · ' + merged.skipped + ' ' + t('importSkipped') : ''));
        } catch (err) {
          flash('JSON ✕');
        }
      };
      reader.readAsText(file);
    };

    const Panel = DD.ui.panels[tab];

    return html`
      <div className="app">
        <${Header} lang=${lang} onLang=${setLang} onExport=${exportAll} onImportFile=${importFile} />
        <div className="body">
          <${VillageList} villages=${villages} activeId=${active && active.id}
            onSelect=${setActiveId} onRename=${rename} onDelete=${remove} onDuplicate=${duplicate}
            form=${form} onForm=${patch => setForm(Object.assign({}, form, patch))}
            onCreate=${create} />
          <main className="content">
            ${broken ? html`
              <div className="notice warning">
                <p>${t(broken.backedUp ? 'storageBroken' : 'storageBrokenNoBackup')}</p>
                <button onClick=${downloadBroken}>${t('storageDownload')}</button>
              </div>` : null}
            ${notice ? html`<p className="notice">${notice}</p>` : null}
            ${active ? html`
              <div className="village-head">
                <h2>${active.name}</h2>
                <span className="seed">${t('seed')}: ${active.seed}</span>
              </div>
              <${SimBar} village=${active}
                onStep=${step}
                onIntensity=${value => { active.intensity = value; touch(); }}
                onReset=${() => { DD.simulation.resetSimulation(active); touch(); }} />
              <nav className="tabs">
                ${TABS.map(k => html`
                  <button key=${k} className=${'tab' + (tab === k ? ' active' : '')}
                          onClick=${() => setTab(k)}>${t('tab_' + k)}</button>`)}
              </nav>
              <${Panel} village=${active} onChange=${touch} onNavigate=${setTab} />`
            : html`<p className="empty">${t('empty')}</p>`}
          </main>
        </div>
      </div>`;
  }

  /** Boots the app once React and htm are available. */
  function mount() {
    const root = document.getElementById('root');
    if (!global.React || !global.htm) {
      root.innerHTML = '<p class="notice">' + DD.locale.t('needNet') + '</p>';
      return;
    }
    ReactDomRoot.render(html`<${App} />`, root);
  }

  DD.mount = mount;
})(typeof window !== 'undefined' ? window : globalThis);

/* React 18 removed ReactDOM.render; createRoot is used when present. */
var ReactDomRoot = (function () {
  if (window.ReactDOM && window.ReactDOM.createRoot) {
    const root = window.ReactDOM.createRoot(document.getElementById('root'));
    return { render: el => root.render(el) };
  }
  return { render: (el, node) => window.ReactDOM.render(el, node) };
})();
