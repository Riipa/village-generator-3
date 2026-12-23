/* Overview: a one-screen brief for the game master – meters, today's rumours,
   the most influential people and the running quests. */
(function (global) {
  'use strict';
  const DD = global.DD;
  const U = DD.ui;
  const { html, t, L } = U;

  function CoreFacts({ village }) {
    const C = DD.DATA.config;
    const species = DD.people.speciesById(village.species);
    const foreign = village.npcs.filter(n => n.alive && n.species !== village.species).length;
    return html`
      <${U.Section} title=${t('villageCore')}>
        <dl className="facts">
          <dt>${t('size')}</dt><dd>${L(C.sizeProfiles[village.size].label)}</dd>
          <dt>${t('region')}</dt><dd>${L(C.regions[village.region].label)}</dd>
          <dt>${t('tone')}</dt><dd>${L(C.toneModifiers[village.tone].label)}</dd>
          <dt>${t('mainSpecies')}</dt><dd>${L(species.name)}</dd>
          <dt>${t('foreigners')}</dt><dd>${foreign} · ${Math.round(village.outsiderShare * 100)} %</dd>
          <dt>${t('population')}</dt><dd>${U.livingCount(village)} · ${village.npcs.length} ${t('entries')}</dd>
          <dt>${t('houses')}</dt><dd>${village.houses.length}</dd>
          <dt>${t('simDay')}</dt><dd>${DD.calendar.formatDate(village.day)}</dd>
        </dl>
        <p className="hint">${L(species.note)}</p>
        <h4>${t('meters')}</h4>
        ${U.METER_KEYS.map(k => html`<${U.Meter} key=${k} label=${t('m_' + k)} value=${village.meters[k]} />`)}
      </${U.Section}>`;
  }

  U.panels.overview = function OverviewPanel({ village, onNavigate }) {
    const notables = village.npcs
      .filter(n => n.alive && n.householdRole !== 'kind')
      .sort((a, b) => (b.influence - a.influence) || (b.wealth - a.wealth))
      .slice(0, 6);
    const open = village.quests.filter(q => q.status === 'open' || q.status === 'taken');
    const recent = village.chronicle.slice(-5).reverse();

    return html`
      <div className="grid two">
        <${CoreFacts} village=${village} />
        <${U.Section} title=${t('rumorsTitle')}>
          <ul className="rumors">
            ${village.rumors.map((rumor, i) => html`<li key=${i}>${L(rumor)}</li>`)}
          </ul>
        </${U.Section}>
        <${U.Section} title=${t('notables')}>
          <ul className="people">
            ${notables.map(p => html`
              <li key=${p.id}>
                <strong>${U.personName(village, p.id)}</strong>
                <span>${L(p.jobName)}</span>
                <span className="muted">${L(DD.people.speciesById(p.species).single)} · ${L(p.politics)}</span>
              </li>`)}
          </ul>
        </${U.Section}>
        <${U.Section} title=${t('tab_quests')}>
          <p>${open.length} ${t('qOpen')} · ${village.quests.length} ${t('questsCount')}</p>
          <ul className="quests-mini">
            ${open.slice(0, 4).map(q => html`
              <li key=${q.id}>
                <strong>${U.questText(q, 'title')}</strong>
                <span className="muted">${q.giverName} · ${t('diff_' + q.difficulty)}</span>
              </li>`)}
          </ul>
          <button className="link" onClick=${() => onNavigate('quests')}>${t('tab_quests')}</button>
        </${U.Section}>
        <${U.Section} title=${t('tab_chronicle')}>
          <ul className="chronicle">
            ${recent.map((e, i) => html`
              <li key=${i}><span className="day">${t('dayWord')} ${e.day}</span> ${U.chronicleText(e)}</li>`)}
          </ul>
        </${U.Section}>
      </div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
