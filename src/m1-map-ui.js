// Mapa królestwa i lista miejsc. Dane potworów pochodzą z pętli idle.
const M1MapUI = (() => {
  let kingdom = 'north', selected = null, allTargets = false;
  const capitals = {north:'Stolica Shinsho',south:'Stolica Chunjo',west:'Stolica Jinno'};
  function open(id,hero) {
    kingdom = ExpAreas.kingdoms[id] ? id : 'north';
    selected = null; allTargets = false;
  }
  function range(info) {
    if (!info?.mobs.length) return '—';
    const levels = info.mobs.map(m => m.level);
    return Math.min(...levels) + '–' + Math.max(...levels);
  }
  function animal(m) {
    const shape = /niedźw/i.test(m.name)
      ? 'M7 39 12 26 26 20 41 22 47 19 49 13 55 14 57 19 61 23 57 29 49 32 49 43 46 52 38 52 39 42 27 42 23 52 15 52 17 40 10 43Z'
      : /dzik/i.test(m.name) ? 'M8 38 13 26 29 21 43 25 48 20 53 23 58 26 62 29 59 35 49 38 45 50 38 50 40 40 27 40 23 50 16 50 18 39 10 42Z'
      : 'M8 40 14 29 28 24 39 27 48 20 50 12 55 18 61 19 57 26 49 30 47 43 43 53 38 53 40 40 28 39 23 50 17 51 20 39 13 43 8 47Z';
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${shape}"
      fill="#75624b" stroke="#ba9b69" stroke-width="1.5"/><path d="m47 23 5-3 3 2-4 3z" fill="#d4ae69"/></svg>`;
  }
  function enemyCard(m) {
    const drops = IdleEngine.possibleDrops(m.vnum);
    return `<article class="m1-enemy"><div class="m1-enemy-main"><div class="m1-animal">${m.type === 2
      ? '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 50 18 20 34 7 51 24 54 49 34 58Z" fill="#776184" stroke="#bca7ca" stroke-width="2"/></svg>'
      : animal(m)}</div><div><h3>${m.name}</h3>
      <p>Poz. ${m.level} · ${m.exp} EXP</p><small>Odradzanie: ${m.spawnCount} punktów</small></div></div>
      <details class="m1-drops"><summary>Wybrane łupy</summary>
        ${drops.length ? drops.map(d => `<p>${d.name} × ${d.count}</p>`).join('') : '<p>Brak danych w tej kategorii.</p>'}
      </details></article>`;
  }
  function render(hero) {
    const map = ExpAreas.kingdoms[kingdom];
    if (allTargets) return `<div class="world-heading m1-detail-heading"><button class="secondary" data-map-back>← Wróć do mapy</button>
      <div class="section-kicker">${capitals[kingdom]} · M1</div><h1>Cele na mapie</h1></div>
      <section class="world-box"><div class="box-title">Przeciwnicy i kamienie</div><div class="detail-body">
      <div class="m1-enemies">${IdleEngine.mapTargets(map.mapIndex).map(enemyCard).join('')}</div></div></section>`;
    if (selected) {
      const info = IdleEngine.areaInfo(map.mapIndex,selected);
      if (!info) { selected = null; return render(hero); }
      return `<div class="world-heading m1-detail-heading"><button class="secondary" data-map-back>← Wróć do mapy</button>
        <div class="section-kicker">${capitals[kingdom]} · M1</div><h1>Automatyczne polowanie</h1>
        <p>Miejsce walki · ${info.name}</p></div>
        <section class="world-box"><div class="box-title">Przeciwnicy w tym miejscu</div>
          <div class="detail-body"><p>Poziomy ${range(info)} · Punkty odradzania ${info.spawnCount}</p>
            <div class="m1-enemies">${info.mobs.map(enemyCard).join('')}</div>
            <button class="primary" data-start-area="${info.id}">${hero.mapIndex === map.mapIndex && hero.expArea === info.id
              ? 'Wznów polowanie' : 'Rozpocznij polowanie'}</button>
          </div></section>`;
    }
    return `<div class="world-heading"><button class="secondary" data-locations-back>← Wszystkie lokacje</button><div class="section-kicker">Lokacje · M1</div><h1>${capitals[kingdom]}</h1>
      <p>Wybierz miejsce na mapie królestwa.</p></div>
      <div class="m1-tabs" role="group" aria-label="Królestwo">${Object.entries(ExpAreas.kingdoms).map(([id,k]) =>
        `<button class="secondary ${id === kingdom ? 'active-mode' : ''}" data-map-kingdom="${id}" aria-pressed="${id === kingdom}">${k.name}</button>`).join('')}</div>
      <div class="m1-layout m1-reference-layout">
        <div class="m1-map-art"><img src="${LocationArt[map.mapIndex]?.src || 'assets/maps/m1-' + map.theme + '.svg'}" alt="Mapa ${capitals[kingdom]}">
          <p>Mapa · ${map.name}</p>
          ${LocationArt[map.mapIndex] ? `<a href="${LocationArt[map.mapIndex].source}" target="_blank" rel="noopener noreferrer">Metin2 Wiki</a>` : ''}</div>
        <section class="world-box"><div class="box-title">Lokacje na mapie</div><div class="m1-places">
          <div class="m1-actions"><button class="secondary" data-map-targets>Zobacz cele i łupy</button></div>
          <article class="m1-place"><div class="m1-place-title"><h3>Plac stolicy</h3></div>
            <p>Miasto · NPC</p><div class="m1-npcs"><span>Kowal</span><span>NPC miasta</span></div>
            <div class="m1-actions"><button class="secondary" data-page="npc">NPC miasta</button></div></article>
          <article class="m1-place"><div class="m1-place-title"><h3>Brzeg królestwa</h3></div><p>Łowienie</p>
            <div class="m1-actions"><button class="secondary" data-map-fishing>Idź na ryby</button></div></article>
          ${map.areas.map(a => {
            const info = IdleEngine.areaInfo(map.mapIndex,a.id);
            return `<article class="m1-place"><div class="m1-place-title"><h3>${a.name}</h3>
              ${hero.mapIndex === map.mapIndex && hero.expArea === a.id ? '<small>Obecny obszar</small>' : ''}</div>
              <p>Automatyczne polowanie · poz. mobów ${range(info)}</p>
              <div class="m1-actions"><button class="secondary" data-map-area="${a.id}">Przeciwnicy i szczegóły</button>
                <button class="secondary" data-start-area="${a.id}" ${info?.spawnCount ? '' : 'disabled'}>Poluj</button></div></article>`;
          }).join('')}
        </div></section>
      </div>`;
  }
  function bind(root,hero,changed,start,fish) {
    root.querySelectorAll('[data-map-kingdom]').forEach(b => b.onclick = () => {
      open(b.dataset.mapKingdom,hero); changed();
    });
    root.querySelectorAll('[data-map-area]').forEach(b => b.onclick = () => {
      selected = b.dataset.mapArea; changed();
    });
    const back = root.querySelector('[data-map-back]');
    if (back) back.onclick = () => { selected = null; allTargets = false; changed(); };
    const targets = root.querySelector('[data-map-targets]');
    if (targets) targets.onclick = () => { allTargets = true; changed(); };
    root.querySelectorAll('[data-start-area]').forEach(b => b.onclick = () => {
      if (IdleEngine.selectArea(hero,ExpAreas.kingdoms[kingdom].mapIndex,b.dataset.startArea)) start();
    });
    const fishing = root.querySelector('[data-map-fishing]');
    if (fishing) fishing.onclick = () => fish(ExpAreas.kingdoms[kingdom].mapIndex);
  }
  return {open,render,bind};
})();
