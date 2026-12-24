// Atlas świata. Indeksy odpowiadają mapom w assets/data/maps.json.
const LocationsUI = (() => {
  const kingdoms = {
    north:{name:'Shinsoo', maps:[1,3], first:1},
    south:{name:'Chunjo', maps:[21,23], first:21},
    west:{name:'Jinno', maps:[41,43], first:41}
  };
  const regions = [61,62,63,64,65,66,67,68,69,70];
  const dungeons = [5,25,45,10,71,202,73,74,108,109,208];
  const names = {
    1:'Joan',3:'Bokjung',21:'Yongan',23:'Jayang',41:'Pyungmoo',43:'Bakra',
    5:'Loch Małp · Shinsoo',25:'Loch Małp · Chunjo',45:'Loch Małp · Jinno',
    63:'Pustynia Yongbi',64:'Dolina Seungryong',67:'Lungsam',
    10:'Loch Pająków V1',71:'Loch Pająków V2',74:'Komnata smoka',
    108:'Loch Małp · średni',109:'Loch Małp · trudny'
  };
  let selected = null, onlyKingdom = false;
  const mapName = map => names[map.index] || map.name;
  function caption(index) {
    for (const k of Object.values(kingdoms)) {
      if (k.maps.includes(index)) return `${k.name} · ${k.first === index ? 'M1' : 'M2'}`;
    }
    return 'Mapa · ' + index;
  }
  function art(index, large = false) {
    const entry = LocationArt[index];
    return entry
      ? `<span class="atlas-art ${large ? 'atlas-art-large' : ''}"><img src="${entry.src}" alt="Mapa: ${escapeHTML(names[index] || entry.title)}" ${large ? '' : 'loading="lazy"'}></span>`
      : '<span class="atlas-art atlas-no-art" aria-label="Brak ilustracji mapy">◇</span>';
  }
  function card(map, hero) {
    const targets = IdleEngine.mapTargets(map.index).filter(m => m.type === 0);
    const levels = targets.map(m => m.level);
    const range = levels.length ? `Potwory: poz. ${Math.min(...levels)}–${Math.max(...levels)}` : 'Brak spotów w danych';
    const current = hero.mapIndex === map.index;
    return `<button class="atlas-card ${current ? 'atlas-current' : ''}" data-location="${map.index}">
      ${art(map.index)}<span class="atlas-card-text"><small>${current ? 'Obecna lokacja' : caption(map.index)}</small>
      <strong>${escapeHTML(mapName(map))}</strong><span>${range}</span></span></button>`;
  }
  function section(title, indices, maps, hero) {
    const rows = indices.map(i => maps.find(m => m.index === i)).filter(Boolean);
    if (!rows.length) return '';
    return `<section class="atlas-section"><h2>${title}</h2><div class="atlas-grid">${rows.map(m => card(m,hero)).join('')}</div></section>`;
  }
  function render(hero, kingdom) {
    const maps = IdleEngine.maps();
    const own = kingdoms[kingdom] || kingdoms.north;
    let html = `<div class="world-heading"><div class="section-kicker">Atlas świata</div><h1>Lokacje</h1>
      <p>Wybierz mapę, aby zobaczyć przeciwników i rozpocząć aktywność.</p></div>
      <label class="atlas-filter"><input type="checkbox" data-atlas-filter ${onlyKingdom ? 'checked' : ''}> Ukryj inne królestwa</label>
      <section class="atlas-section"><h2>Królestwa</h2><div class="atlas-grid">`;
    for (const k of Object.values(kingdoms)) {
      if (onlyKingdom && k !== own) continue;
      for (const index of k.maps) {
        const map = maps.find(m => m.index === index);
        if (map) html += card({...map, name:k.name},hero);
      }
    }
    html += '</div></section>';
    html += section('Regiony neutralne',regions,maps,hero);
    html += section('Lochy',dungeons,maps,hero);
    const used = new Set([...Object.values(kingdoms).flatMap(k => k.maps),...regions,...dungeons]);
    html += section('Mapy specjalne',maps.filter(m => !used.has(m.index)).map(m => m.index),maps,hero);
    return html;
  }
  function detail() {
    const map = IdleEngine.maps().find(m => m.index === selected);
    if (!map) return '';
    const entry = LocationArt[map.index], targets = IdleEngine.mapTargets(map.index);
    return `<div class="world-heading"><button class="secondary" data-atlas-back>← Wszystkie lokacje</button>
      <div class="section-kicker">Atlas świata · ${map.index}</div><h1>${escapeHTML(mapName(map))}</h1></div>
      <div class="atlas-detail"><div class="atlas-map-panel">${art(map.index,true)}
        ${entry ? `<a href="${entry.source}" target="_blank" rel="noopener noreferrer">Źródło mapy · Metin2 Wiki</a>` : '<p>Brak ilustracji tej mapy.</p>'}
      </div><section class="world-box"><div class="box-title">Cele na mapie</div><div class="detail-body">
      ${targets.length ? `<div class="atlas-targets">${targets.map(m => `<div><strong>${escapeHTML(m.name)}</strong>
        <small>${m.type === 2 ? 'Kamień' : 'Potwór'} · poz. ${m.level}</small></div>`).join('')}</div>` : '<p>Brak rozpoznanych spotów na tej mapie.</p>'}
      <div class="m1-actions">
        <button class="primary" data-atlas-mode="HUNT_MOBS" ${targets.some(m => m.type === 0) ? '' : 'disabled'}>Poluj</button>
        <button class="secondary" data-atlas-mode="DESTROY_METINS" ${targets.some(m => m.type === 2) ? '' : 'disabled'}>Szukaj kamieni</button>
      </div></div></section></div>`;
  }
  function bind(root, hero, changed, openM1, start) {
    root.querySelector('[data-atlas-filter]')?.addEventListener('change', e => {
      onlyKingdom = e.target.checked; changed();
    });
    root.querySelectorAll('[data-location]').forEach(button => button.onclick = () => {
      const index = Number(button.dataset.location);
      const kingdom = Object.keys(kingdoms).find(k => kingdoms[k].first === index);
      if (kingdom) { openM1(kingdom); return; }
      selected = index; changed('location-detail');
    });
    const back = root.querySelector('[data-atlas-back]');
    if (back) back.onclick = () => changed('locations');
    root.querySelectorAll('[data-atlas-mode]').forEach(button => button.onclick = () => {
      if (!IdleEngine.warp(hero,selected)) return;
      IdleEngine.setMode(hero,button.dataset.atlasMode); hero.paused = false;
      start(button.dataset.atlasMode === 'HUNT_MOBS' ? 'hunt' : 'expedition');
    });
  }
  return {render,detail,bind};
})();
