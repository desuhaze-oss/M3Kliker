/* Widoki świata i lokalny czat. Dane są częścią wspólnego zapisu gry. */
const World = (() => {
  const cities = {
    M1: { name: 'Miasto Północy', subtitle: 'Plac pierwszej stolicy', description: 'Kamienne mury otaczają plac, na którym spotykają się wędrowcy.' },
    M2: { name: 'Miasto Zachodu', subtitle: 'Plac zachodniej stolicy', description: 'Ciepłe światła kuźni rozjaśniają ulice drugiej stolicy.' }
  };
  const icons = {
    city: '<path d="M3 21V9l4-3 4 3v12M11 21V5l4-3 5 4v15M1 21h22M6 12h2m-2 4h2m7-8h2m-2 4h2m-2 4h2"/>',
    map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
    bag: '<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M8 7V5a4 4 0 0 1 8 0v2M4 13h16m-10 0v3h4v-3"/>',
    star: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>',
    shield: '<path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6zM8 12l3 3 5-6"/>',
    chat: '<path d="M21 11a9 8 0 0 1-9 8H8l-5 3 1-6a8 8 0 0 1-1-5 9 8 0 0 1 18 0Z"/>',
    exit: '<path d="M10 4H4v16h6m4-13 6 5-6 5m-6-5h12"/>',
    npc: '<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8M9 16l3 3 3-3"/>'
  };
  function icon(name) {
    return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.star}</svg>`;
  }
  let page = 'city';
  let chatOpen = false;
  let notice = '';
  function cityId() {
    const id = current().character.city;
    return cities[id] ? id : 'M1';
  }
  function messages() {
    if (!Array.isArray(state.chat)) state.chat = [];
    return state.chat;
  }
  function nav(id, label, symbol) {
    return `<button class="world-nav ${page === id ? 'chosen' : ''}" data-page="${id}" aria-current="${page === id ? 'page' : 'false'}">${icon(symbol)}<span>${label}</span></button>`;
  }
  function bar(label, value, max, cls) {
    return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, value/max*100))}%"></i><span>${label} ${value} / ${max}</span></div>`;
  }
  function expOrbs(ch) {
    const need = Progression.required(ch.level);
    const percent = need ? Math.min(100, ch.exp / need * 100) : 100;
    return `<div class="exp-orbs" aria-label="Doświadczenie ${percent.toFixed(1)}%">${Progression.orbs(ch).map((fill, i) =>
      `<span class="exp-orb" style="--fill:${fill * 100}%" title="${need ? `Kula ${i+1} · ${Math.round(fill*100)}%` : 'Maksymalny poziom'}"><i></i></span>`
    ).join('')}</div>`;
  }
  function statusContent(ch, c) {
    const d = Progression.derived(ch), need = Progression.required(ch.level);
    const rows = [
      ['Maks. HP',ch.maxHp], ['Maks. MP',ch.maxMp],
      ['Atak',`${d.attackMin}–${d.attackMax}`], ['Obrona',d.defense],
      ['Szybkość ruchu',d.moveSpeed], ['Szybkość ataku',d.attackSpeed],
      ['Szybkość magii',d.castSpeed], ['Obrażenia magiczne',`${d.magicMin}–${d.magicMax}`],
      ['Obrona magiczna',d.magicDefense], ['Uniki',d.evasion], ['Szansa na krytyk',d.crit + '%']
    ];
    return `<div class="world-heading"><div class="section-kicker">Postać</div><h1>Status postaci</h1><p>Atrybuty, statystyki i postępy bohatera.</p></div>
      <div class="status-layout">
        <section class="world-box status-card">
          <div class="box-title"><span>${c.name}</span></div>
          <div class="profile-art status-model">${CharacterModels.get(ch.classId, ch.gender || 'male')
            ? `<character-viewer gear="${EquipmentUI.gear(ch)}" model="${CharacterModels.get(ch.classId, ch.gender || 'male')}">${Art.portrait(c.id)}</character-viewer>`
            : Art.portrait(c.id)}</div>
          <div class="profile-caption"><strong>${escapeHTML(ch.nickname)}</strong><span>Poziom ${ch.level} / 120</span></div>
          <div class="status-progress"><div class="progress-label"><span>Doświadczenie</span>${expOrbs(ch)}</div>
            <p class="muted">${need ? ch.exp.toLocaleString('pl-PL') + ' / ' + need.toLocaleString('pl-PL') + ' EXP' : 'Maksymalny poziom'}</p>
            <label class="lock-label"><input type="checkbox" id="exp-lock" ${ch.expLocked ? 'checked' : ''}> Blokada EXP</label>
            <div class="point-line"><span>Wolne punkty statusu</span><b>${ch.statusPoints}</b></div>
            <div class="point-line"><span>Wolne punkty umiejętności</span><b>${ch.skillPoints}</b></div>
            ${ch.classId !== 'warrior' || ch.gender === 'female' ? '<button class="secondary" id="change-warrior">Zmień na Wojownika (M)</button>' : ''}
          </div>
        </section>
        <div class="status-details">
          <section class="world-box"><div class="box-title">Status</div>
            <div class="status-table">
              <div class="table-heading">Atrybuty · rozdziel punkty</div>
              ${Progression.attributes.map(key => `<div class="status-row"><span>${key}</span><b>${ch.stats[key]}</b>
                <button class="point-add" data-stat="${key}" aria-label="Dodaj punkt ${key}" ${ch.statusPoints < 1 ? 'disabled' : ''}>+</button></div>`).join('')}
              <div class="table-heading">Statystyki pochodne</div>
              ${rows.map(([label,value]) => `<div class="status-row"><span>${label}</span><b>${value}</b></div>`).join('')}
            </div>
          </section>
          <section class="world-box"><div class="box-title">Suma bonusów</div><div class="detail-body"><p>${Kingdoms.find(k => k.id === current().kingdom)?.bonus || 'Brak bonusu królestwa'}</p><p>${Object.entries(ch.equipmentBonuses || {}).map(([key,value]) => (EquipmentUI.labels?.[key] || key) + ' +' + value).join(' · ') || 'Brak bonusów wyposażenia'}</p></div></section>
          <section class="world-box"><div class="box-title">Aktywne efekty</div><div class="detail-body"><p>Brak aktywnych efektów.</p></div></section>
          <section class="world-box"><div class="box-title">Test progresji</div><div class="detail-body"><p>Podgląd pozwala dodać EXP potrzebny do kolejnej kuli.</p>
            <button class="secondary test-exp" id="test-exp" ${ch.expLocked || ch.level >= 120 ? 'disabled' : ''}>Dodaj EXP do kolejnej kuli</button></div></section>
        </div>
      </div>`;
  }
  let pendingPath = null;
  function skillContent(ch) {
    const path = SkillTree.selected(ch);
    const heading = `<div class="world-heading"><div class="section-kicker">Rozwój postaci</div><h1>Umiejętności</h1><p>Specjalizacja i rozwój umiejętności klasy.</p></div>`;
    if (!path) {
      const locked = ch.level < SkillTree.unlockLevel;
      return heading + `<section class="world-box"><div class="box-title">Wybór specjalizacji</div>
        <div class="detail-body"><p>${locked ? 'Wybór odblokuje się na poziomie 5.' : 'Wybierz jedną ścieżkę rozwoju. Wybór jest stały.'}</p>
        <div class="skill-paths">${SkillTree.options(ch.classId).map(p => `<button class="skill-path ${pendingPath === p.id ? 'chosen' : ''}" data-path="${p.id}" ${locked ? 'disabled' : ''} aria-pressed="${pendingPath === p.id}">
          ${icon('star')}<strong>${p.name}</strong><span>${p.description}</span>
          <small>${p.skills.map(([name]) => name).join(' · ')}</small></button>`).join('')}</div>
        <button class="primary confirm-path" id="confirm-path" ${locked || !pendingPath ? 'disabled' : ''}>Zatwierdź specjalizację</button></div></section>`;
    }
    return heading + `<section class="world-box"><div class="box-title">${icon('star')} <span>Specjalizacja · ${path.name}</span></div>
      <div class="detail-body"><p>${path.description} · Wolne punkty umiejętności <b>${ch.skillPoints}</b></p>
      <div class="skill-list">${path.skills.map(([name,description],i) => {
        const rank = ch.skillRanks[i] || 0;
        const required = SkillTree.requiredLevel(rank + 1);
        const maxed = rank >= SkillTree.maxRank;
        return `<article class="skill-item"><div class="skill-symbol">${icon('star')}</div><div><h3>${name}</h3><p>${description}</p>
          <small>Ranga ${rank} / ${SkillTree.maxRank}${!maxed && ch.level < required ? ' · Wymaga poziomu ' + required : ''}</small></div>
          <button class="secondary" data-upgrade="${i}" ${maxed || ch.skillPoints < 1 || ch.level < required ? 'disabled' : ''}>Rozwiń</button></article>`;
      }).join('')}</div><p class="muted">Efekty umiejętności będą działać po dodaniu systemu walki.</p></div></section>`;
  }
  function profileCard(nickname, classId, subtitle, featured = false) {
    const c = Classes.find(x => x.id === classId) || Classes[1];
    return `<section class="world-box profile-card">
      <div class="box-title"><span>${escapeHTML(nickname)}</span><small>${c.name}</small></div>
      <div class="profile-art">${Art.portrait(c.id)}</div>
      <div class="profile-caption"><strong>${escapeHTML(nickname)}</strong><span>${subtitle}</span></div>
      ${featured ? '<div class="profile-badge">✧ &nbsp; Game Master · profil przykładowy</div>' : ''}
    </section>`;
  }
  function cityContent() {
    const id = cityId(), city = cities[id];
    return `<div class="world-heading"><div class="section-kicker">Lokalizacja</div><h1>${city.name}</h1><p>${city.subtitle} · ${id}</p></div>
      <section class="world-scene">${Art.landscape()}<div class="scene-label"><span class="location-pill">${id}</span><div><h2>${city.subtitle}</h2><p>${city.description}</p></div></div></section>
      <div class="world-section"><div class="section-kicker">Miasto</div><h2>Miejsca i NPC</h2></div>
      <div class="world-tiles">
        <button class="world-tile" data-page="locations">${icon('map')}<span><strong>Lokacje</strong><small>Wybierz M1 lub M2</small></span></button>
        <button class="world-tile" data-page="npc">${icon('npc')}<span><strong>NPC miasta</strong><small>Lista w przygotowaniu</small></span></button>
        <button class="world-tile" data-page="expedition">${icon('star')}<span><strong>Wyprawa idle</strong><small>Polowanie, kamienie i łowienie</small></span></button>
      </div>`;
  }
  function content(ch, c) {
    if (['hunt','fishing','expedition'].includes(page)) return IdleUI.render(ch);
    if (page === 'm1-map') return M1MapUI.render(ch);
    if (page === 'city') return cityContent();
    if (page === 'locations') return LocationsUI.render(ch,state.kingdom);
    if (page === 'location-detail') return LocationsUI.detail();
    if (page === 'character') return statusContent(ch, c);
    if (page === 'skills') return skillContent(ch);
    if (page === 'equipment') return EquipmentUI.render(ch,c);
    if (page === 'smith') return RefinementUI.render(ch);
    if (page === 'npc') return `<div class="world-heading"><div class="section-kicker">Miasto</div><h1>NPC miasta</h1></div>
      <div class="world-tiles"><button class="world-tile" data-page="smith">${icon('shield')}<span><strong>Kowal</strong><small>Ulepszanie wyposażenia</small></span></button></div>`;
    const labels = { npc:'NPC miasta', equipment:'Ekwipunek', skills:'Umiejętności', hunt:'Polowanie', fishing:'Łowienie' };
    return `<div class="world-heading"><div class="section-kicker">Vesperfall</div><h1>${labels[page] || 'Vesperfall'}</h1><p>${cities[cityId()].name} · ${cityId()}</p></div>
      <section class="world-box detail-box"><div class="box-title">${labels[page] || ''}</div><div class="detail-body">
      ${page === 'skills' ? ch.skills.map(s => `<p>✧ &nbsp; ${escapeHTML(s)}</p>`).join('') : page === 'equipment' ? '<p>Ekwipunek jest na razie pusty.</p>' : '<p>Ta część świata jest w przygotowaniu.</p>'}</div></section>`;
  }
  function chat() {
    const list = messages().slice(-50);
    return `<section class="chat-box">
      <button class="chat-toggle" id="chat-toggle" aria-expanded="${chatOpen}">${icon('chat')} <strong>Czat świata</strong><span>· Lokalny</span><b>${chatOpen ? '⌄' : '⌃'}</b></button>
      ${chatOpen ? `<div class="chat-body"><div class="chat-messages" role="log">${list.length ? list.map(m => `<p><strong>${escapeHTML(m.name)}</strong> <span>${escapeHTML(m.text)}</span></p>`).join('') : '<p class="muted">Brak wiadomości. Wpisz /help, aby zobaczyć komendy.</p>'}</div>
      <form id="chat-form" class="chat-form"><input name="message" maxlength="240" placeholder="Napisz wiadomość lub /help" autocomplete="off" required><button class="secondary">Wyślij</button></form>
      ${notice ? `<p class="chat-notice" role="status">${escapeHTML(notice)}</p>` : ''}</div>` : ''}
    </section>`;
  }
  function render() {
    const ch = current().character, c = Classes.find(x => x.id === ch.classId) || Classes[1];
    const migrated = Progression.initialize(ch, c.stats);
    const skillMigrated = SkillTree.initialize(ch);
    const refineMigrated = Refinement.initialize(ch);
    const gearMigrated = Equipment.initialize(ch);
    if (gearMigrated || refineMigrated) { Equipment.recalculate(ch); Progression.refreshVitals(ch); }
    if (migrated || skillMigrated || gearMigrated || refineMigrated) persist();
    const city = cities[cityId()];
    const activeMap = IdleEngine.maps().find(m => m.index === ch.mapIndex);
    app.innerHTML = `<div class="world">
      <header class="world-header">
        <button class="world-brand" data-page="city" title="Miasto">✧</button>
        <div class="world-user"><div class="avatar">${Art.portrait(c.id)}</div><div><strong>${escapeHTML(ch.nickname)}</strong><small>${c.name} · Poziom ${ch.level}</small></div></div>
        <div class="world-vitals"><div class="world-bars">${bar('HP',ch.hp,ch.maxHp,'hp')}${bar('MP',ch.mp,ch.maxMp,'mp')}</div>${expOrbs(ch)}</div>
        <span class="world-gold" title="Złoto">✧ ${ch.gold.toLocaleString('pl-PL')}</span>
        <button class="location-button" data-current-location>${icon('map')}<span><small>Obecna lokacja</small><strong>${activeMap ? escapeHTML(activeMap.name) + ' · ' + activeMap.index : city.subtitle + ' · ' + cityId()}</strong></span></button>
        <div class="world-header-actions"><button class="secondary" data-page="character" title="Postać">${icon('user')}</button></div>
      </header>
      <div class="world-layout"><aside class="world-sidebar">
        <div class="nav-group">Świat</div>${nav('city','Miasto','city')}${nav('locations','Lokacje','map')}
        <div class="nav-group">NPC</div>${nav('npc','NPC miasta','npc')}${nav('smith','Kowal','shield')}
        <div class="nav-group">Postać i ekwipunek</div>${nav('character','Postać','user')}${nav('equipment','Ekwipunek','bag')}${nav('skills','Umiejętności','star')}
        <div class="nav-group">Aktywności</div>${nav('hunt','Polowanie','star')}${nav('fishing','Łowienie','map')}${nav('expedition','Wyprawa idle','star')}
        <details class="debug-drawer"><summary>Menu deweloperskie</summary>
          <p>Debug Tools · lokalny sandbox</p><form id="debug-form"><input name="command" placeholder="/level 20" required><button class="secondary">Wykonaj</button></form>
          <p>/level · /item · /gold · /mode · /heal · /spawn · /warp</p>
          <p>Cele 101, 102, 201 · mapy 1, 2</p><output id="debug-result"></output></details>
      </aside><section class="world-main"><div class="world-content">${content(ch,c)}</div><div class="world-chat">${chat()}</div></section></div>
    </div>`;
    IdleUI.bind(app,ch,() => { persist(); render(); });
    const debug = app.querySelector('#debug-form');
    if (debug) debug.onsubmit = event => {
      event.preventDefault();
      const result = Sandbox.execute(ch,String(new FormData(debug).get('command')),Equipment,Progression,IdleEngine);
      persist(); render();
      const drawer = app.querySelector('.debug-drawer');
      drawer.open = true; app.querySelector('#debug-result').textContent = result;
    };
    if (page === 'smith') RefinementUI.bind(app,ch,changed => {
      if (changed) { Progression.refreshVitals(ch); persist(); }
      render();
    });
    if (page === 'equipment') EquipmentUI.bind(app,ch,changed => {
      if (changed) { Progression.refreshVitals(ch); persist(); }
      render();
    });
    app.querySelectorAll('[data-page]').forEach(b => b.onclick = () => { page = b.dataset.page; notice = ''; render(); });
    if (page === 'locations' || page === 'location-detail') LocationsUI.bind(app,ch,destination => {
      if (destination) page = destination;
      render();
    },kingdom => {
      M1MapUI.open(kingdom,ch); page = 'm1-map'; render();
    },destination => {
      persist(); page = destination; render();
    });
    const atlasBack = app.querySelector('[data-locations-back]');
    if (atlasBack) atlasBack.onclick = () => { page = 'locations'; render(); };
    const locationButton = app.querySelector('[data-current-location]');
    if (locationButton) locationButton.onclick = () => {
      if ([1,21,41].includes(ch.mapIndex || 1)) {
        const kingdom = Object.entries(ExpAreas.kingdoms).find(([,k]) => k.mapIndex === ch.mapIndex)?.[0] || state.kingdom;
        M1MapUI.open(kingdom,ch); page = 'm1-map';
      } else page = 'locations';
      render();
    };
    if (page === 'm1-map') M1MapUI.bind(app,ch,render,() => {
      persist(); page = 'hunt'; render();
    },index => {
      if (!IdleEngine.warp(ch,index)) return;
      IdleEngine.setMode(ch,'FISHING'); ch.paused = false;
      persist(); page = 'fishing'; render();
    });
    app.querySelectorAll('[data-city]').forEach(b => b.onclick = () => {
      if (!cities[b.dataset.city]) return;
      if (b.dataset.city === 'M1') {
        M1MapUI.open(state.kingdom,ch);
        page = 'm1-map'; render(); return;
      }
      ch.city = b.dataset.city;
      const kingdom = ExpAreas.kingdoms[state.kingdom] || ExpAreas.kingdoms.north;
      IdleEngine.warp(ch,kingdom.mapIndex + (ch.city === 'M2' ? 2 : 0));
      persist(); page = 'city'; render();
    });
    app.querySelectorAll('[data-path]').forEach(b => b.onclick = () => { pendingPath = b.dataset.path; render(); });
    const confirmPath = app.querySelector('#confirm-path');
    if (confirmPath) confirmPath.onclick = () => {
      if (SkillTree.choose(ch, pendingPath)) { pendingPath = null; persist(); render(); }
    };
    app.querySelectorAll('[data-upgrade]').forEach(b => b.onclick = () => {
      if (SkillTree.upgrade(ch, Number(b.dataset.upgrade))) { persist(); render(); }
    });
    app.querySelectorAll('[data-stat]').forEach(b => b.onclick = () => {
      if (Progression.spend(ch, b.dataset.stat)) { persist(); render(); }
    });
    const change = app.querySelector('#change-warrior');
    if (change) change.onclick = () => {
      // Zachowujemy poziom, EXP i rozdane punkty statusu. Punkty rang wracają do puli.
      const oldBase = c.stats, newBase = Classes.find(x => x.id === 'warrior').stats;
      for (const key of Progression.attributes) ch.stats[key] = newBase[key] + Math.max(0, ch.stats[key] - oldBase[key]);
      ch.skillPoints += Object.values(ch.skillRanks || {}).reduce((sum, rank) => sum + rank, 0);
      ch.classId = 'warrior';
      Equipment.recalculate(ch);
      Equipment.add(ch, 'body-warrior-0');
      ch.gender = 'male';
      ch.specialization = null;
      ch.skillRanks = {};
      ch.skills = [...Classes.find(x => x.id === 'warrior').skills];
      Progression.refreshVitals(ch, true);
      persist(); render();
    };
    const lock = app.querySelector('#exp-lock');
    if (lock) lock.onchange = () => { ch.expLocked = lock.checked; persist(); render(); };
    const test = app.querySelector('#test-exp');
    if (test) test.onclick = () => {
      const need = Progression.required(ch.level);
      if (!need) return;
      const next = Math.min(need, Math.ceil((Math.floor(ch.exp * 4 / need) + 1) * need / 4));
      if (Progression.gain(ch, next - ch.exp)) { persist(); render(); }
    };

    app.querySelector('#chat-toggle').onclick = () => { chatOpen = !chatOpen; notice = ''; render(); };
    const form = app.querySelector('#chat-form');
    if (form) {
      const log = app.querySelector('.chat-messages');
      log.scrollTop = log.scrollHeight;
      form.onsubmit = event => {
        event.preventDefault();
        const text = String(new FormData(form).get('message')).trim();
        if (!text) return;
        notice = '';
        if (text.startsWith('/')) {
          const command = text.split(/\s+/)[0].toLowerCase();
          if (command === '/help') notice = '/level · /item · /gold · /mode · /heal · /spawn · /warp';
          else {
            notice = Sandbox.execute(ch,text,Equipment,Progression,IdleEngine);
            persist();
          }
        } else {
          messages().push({ name: ch.nickname, text });
          state.chat = state.chat.slice(-100);
          persist();
        }
        render();
        app.querySelector('[name="message"]')?.focus();
      };
    }
  }
  function refreshIdle() {
    const ch = current().character;
    const vitals = app.querySelector('.world-vitals');
    if (vitals) vitals.innerHTML = '<div class="world-bars">' + bar('HP',ch.hp,ch.maxHp,'hp') + bar('MP',ch.mp,ch.maxMp,'mp') + '</div>' + expOrbs(ch);
    const gold = app.querySelector('.world-gold');
    if (gold) gold.textContent = '✧ ' + ch.gold.toLocaleString('pl-PL');
    const label = app.querySelector('.world-user small');
    if (label) label.textContent = (Classes.find(c => c.id === ch.classId)?.name || '') + ' · Poziom ' + ch.level;
    IdleUI.refresh();
  }
  function go(destination) { page = destination; render(); }
  return { render, refreshIdle, go };
})();

/* Pierwszy widok wybieramy po załadowaniu wszystkich modułów. */
resume();

