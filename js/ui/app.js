/* Application root.
   Holds the list of villages, the selected village, the active tab and the
   interface language; writes everything to the storage adapter after each
   change. Villages are mutated in place (they are plain data), and `touch()`
   makes React re-render and persists the document. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t } = U;
  const { useState, useEffect, useRef } = React;

  const TABS = ['overview', 'citizens', 'relations', 'houses', 'tavern', 'quests', 'chronicle'];

  /** Header bar: title, language, export/import. */
  function Header({ lang, onLang, onExport, onImportFile }) {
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
                 onChange=${e => {
                   if (e.target.files[0]) onImportFile(e.target.files[0]);
                   e.target.value = '';
                 }} />
        </div>
      </header>`;
  }

  /** Bar above the tabs: current date, day steps, intensity, reset. */
  function SimBar({ village, onStep, onIntensity, onReset }) {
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
    const [initial] = useState(DD.storage.load);   /* read once, not on every render */
    const [villages, setVillages] = useState(initial.villages);
    const [activeId, setActiveId] = useState(initial.settings.activeId);
    const [lang, setLang] = useState(initial.settings.lang);
    const [tab, setTab] = useState('overview');
    const [form, setForm] = useState(U.blankForm);
    const [notice, setNotice] = useState(initial.damaged ? 'saveDamaged' : '');
    const [saved, setSaved] = useState(true);
    const noticeTimer = useRef(null);

    /* Labels are read while the tree is being built, so the language has to be
       active before that. An effect would only run after the render and leave
       parts of the interface in the old language. */
    DD.locale.setLang(lang);
    useEffect(() => { document.documentElement.lang = DD.locale.getLang(); }, [lang]);

    /* The document as it is stored and exported. */
    const documentOf = () => ({ version: DD.storage.SCHEMA_VERSION, villages, settings: { lang, activeId } });

    /* Persist after every change, including the language and the open village. */
    useEffect(() => { setSaved(DD.storage.save(documentOf())); }, [villages, lang, activeId]);

    const active = villages.find(v => v.id === activeId) || villages[0] || null;

    /** Re-renders and saves; villages are mutated in place before calling this. */
    const touch = () => setVillages(list => list.slice());

    /** Shows a message for a few seconds. */
    const flash = message => {
      clearTimeout(noticeTimer.current);
      setNotice(message);
      noticeTimer.current = setTimeout(() => setNotice(''), 4000);
    };

    const open = village => {
      setVillages(list => list.concat([village]));
      setActiveId(village.id);
    };

    const create = () => {
      open(DD.generateVillage(Object.assign({ lang }, form)));
      setForm(U.blankForm());
      setTab('overview');
    };

    const remove = id => {
      if (!global.confirm(t('confirmDelete'))) return;
      const next = villages.filter(v => v.id !== id);
      setVillages(next);
      if (activeId === id) setActiveId(next.length ? next[0].id : null);
    };

    const rename = (id, name) => {
      villages.find(v => v.id === id).name = name;
      touch();
    };

    const importFile = file => {
      const reader = new global.FileReader();
      reader.onload = () => {
        let imported;
        try { imported = DD.storage.normalize(JSON.parse(String(reader.result))).villages; }
        catch (err) { flash('importFailed'); return; }
        if (!imported.length) { flash('importEmpty'); return; }
        setVillages(list => DD.storage.mergeVillages(list, imported));
        setActiveId(imported[0].id);
        flash('importDone');
      };
      reader.readAsText(file);
    };

    const Panel = U.panels[tab];

    return html`
      <div className="app">
        <${Header} lang=${lang} onLang=${setLang} onImportFile=${importFile}
          onExport=${() => DD.storage.downloadJson(documentOf(), 'dorfschmiede.json')} />
        <div className="body">
          <${U.Sidebar} villages=${villages} activeId=${active && active.id}
            onSelect=${setActiveId} onRename=${rename} onDelete=${remove}
            onDuplicate=${id => open(DD.simulation.duplicate(villages.find(v => v.id === id)))}
            form=${form} onForm=${patch => setForm(Object.assign({}, form, patch))}
            onCreate=${create} />
          <main className="content">
            ${saved ? null : html`<p className="notice">${t('saveFailed')}</p>`}
            ${notice ? html`<p className="notice">${t(notice)}</p>` : null}
            ${active ? html`
              <${React.Fragment}>
                <div className="village-head">
                  <h2>${active.name}</h2>
                  <span className="seed">${t('seed')}: ${active.seed}</span>
                </div>
                <${SimBar} village=${active}
                  onStep=${days => { DD.simulation.advanceDays(active, days); touch(); }}
                  onIntensity=${value => { active.intensity = value; touch(); }}
                  onReset=${() => { DD.simulation.resetSimulation(active); touch(); }} />
                <nav className="tabs">
                  ${TABS.map(k => html`
                    <button key=${k} className=${'tab' + (tab === k ? ' active' : '')}
                            onClick=${() => setTab(k)}>${t('tab_' + k)}</button>`)}
                </nav>
                <!-- The key gives every village fresh panels: ids like "h1" exist in
                     each of them, so a selection must not carry over. -->
                <${Panel} key=${tab + active.id} village=${active} onChange=${touch} onNavigate=${setTab} />
              </${React.Fragment}>`
            : html`<p className="empty">${t('empty')}</p>`}
          </main>
        </div>
      </div>`;
  }

  /** Starts the app. */
  DD.mount = function () {
    ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
