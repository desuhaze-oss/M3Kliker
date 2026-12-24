/* Siatka wyposażenia i dwie strony torby. */
const EquipmentUI = (() => {
  let page = 0, selection = null, catalogOpen = false, catalogSlot = 'body', catalogId = '';
  const labels = { maxHp:'Maks. HP', maxMp:'Maks. MP', defense:'Obrona', magicDefense:'Obrona magiczna',
    moveSpeed:'Szybkość ruchu', attackSpeed:'Szybkość ataku', crit:'Krytyk', expRate:'Doświadczenie', dropRate:'Szansa na łup' };
  const shapes = {
    body:'<path d="m8 3-5 3 2 6 3-2v11h8V10l3 2 2-6-5-3-4 3z"/>',
    shield:'<path d="m12 2 9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6zM8 12l3 3 5-6"/>',
    head:'<path d="M5 15V11a7 7 0 0 1 14 0v4l-3 4H8zM5 13h14M9 14v4m6-4v4"/>',
    feet:'<path d="M7 3h8v11l5 3v4H4v-5l3-3zM7 8h8"/>',
    hands:'<path d="M7 21 3 12l2-2 3 4V5l2-1 1 7V3h3v8l1-7h3l-1 9 2-5 2 1-3 10-3 2z"/>',
    neck:'<path d="M4 5c0 12 4 14 8 14s8-2 8-14M9 16l3-3 3 3-3 5z"/>',
    ears:'<path d="M9 7a3 3 0 1 0-5 2l2 3m0 0-3 5 3 4 3-4zM18 7a3 3 0 1 0-5 2l2 3m0 0-3 5 3 4 3-4z"/>',
    wrist:'<path d="m5 7 12-3 3 13-12 3zM6 11l12-3M8 16l12-3"/>',
    waist:'<path d="M2 8h20v8H2zM9 6h6v12H9zM11 12h5"/>',
    thief:'<path d="M7 21 3 12l2-2 3 4V5l2-1 1 7V3h3v8l1-7h3l-1 9 2-5 2 1-3 10-3 2z"/>',
    xp:'<circle cx="12" cy="14" r="6"/><path d="m8 6 4-4 4 4-4 5z"/>',
    charm:'<path d="m12 2 8 9-8 11-8-11zM8 11l4-5 4 5-4 6z"/>',
    luck:'<circle cx="12" cy="14" r="6"/><path d="m8 6 4-4 4 4-4 5z"/>'
  };
  function icon(slot) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shapes[slot] || ''}</svg>`;
  }
  function itemIcon(item,slot) {
    return item?.icon ? `<img class="inv-image" src="${item.icon}" alt="" loading="lazy">` : icon(slot);
  }
  function bonusText(bonus) {
    return Object.entries(bonus || {}).map(([key,value]) => `${labels[key] || key} ${value >= 0 ? '+' : ''}${value}${['expRate','dropRate','crit'].includes(key) ? '%' : ''}`);
  }
  function gear(ch) {
    const equipped = ch.equipped || {};
    return escapeHTML(JSON.stringify({ ...equipped, armorRank:Refinement.level(ch,equipped.body) }));
  }
  function itemName(ch,item) {
    const rank = Refinement.level(ch,item.id);
    return item.name + (item.slot === 'body' || rank ? ' +' + rank : '');
  }
  function glowClass(ch,item) {
    const rank = item ? Refinement.level(ch,item.id) : 0;
    return rank >= 7 ? 'refine-glow-' + rank + (item.slot === 'body' ? ' armor-shine' : '') : '';
  }
  function badge(ch,item) {
    const rank = item ? Refinement.level(ch,item.id) : 0;
    return item && (item.slot === 'body' || rank) ? `<span class="refine-badge">+${rank}</span>` : '';
  }
  function slotButton(ch,slot) {
    const item = Equipment.byId(ch.equipped[slot]);
    const selected = selection?.kind === 'slot' && selection.id === slot;
    return `<button class="inv-slot ${slot === 'body' ? 'inv-body' : ''} ${item ? 'filled' : ''} ${selected ? 'selected' : ''} ${glowClass(ch,item)}"
      data-inv-slot="${slot}" title="${Equipment.slots[slot]}: ${item ? itemName(ch,item) : 'Puste'}" aria-label="${Equipment.slots[slot]}: ${item ? itemName(ch,item) : 'Puste'}"
      style="--item-color:${item?.color || '#61533e'}">${itemIcon(item,slot)}${badge(ch,item)}</button>`;
  }
  function catalogItems(ch) {
    return Equipment.catalog.filter(i => !i.hidden && i.slot === catalogSlot &&
      i.slot !== 'hands' && (!i.classId || i.classId === ch.classId) && (!i.classIds || i.classIds.includes(ch.classId)))
      .sort((a,b) => a.level - b.level || a.name.localeCompare(b.name,'pl'));
  }
  function render(ch,c) {
    const choices = catalogItems(ch);
    if (!choices.some(i => i.id === catalogId)) catalogId = choices[0]?.id || '';
    const catalogItem = Equipment.byId(catalogId);
    const equipped = new Set(Object.values(ch.equipped));
    const selectedItem = selection?.kind === 'slot' ? Equipment.byId(ch.equipped[selection.id])
      : selection?.kind === 'bag' ? Equipment.byId(selection.id) : null;
    const cells = Array.from({length:45},(_,i) =>
      `<span class="bag-cell" style="grid-column:${i%5+1};grid-row:${Math.floor(i/5)+1}"></span>`).join('');
    const bagSlots = Equipment.pack(ch).placements.filter(p => Math.floor(p.pos/45) === page).map(({id,pos,size}) => {
      const item = Equipment.byId(id), selected = selection?.kind === 'bag' && selection.id === id;
      return `<button class="inv-slot filled bag-piece ${selected ? 'selected' : ''} ${glowClass(ch,item)}" data-inv-bag="${id}"
        style="--item-color:${item.color};grid-column:${pos%5+1};grid-row:${Math.floor((pos%45)/5)+1} / span ${size}"
        aria-label="${itemName(ch,item)}" title="${itemName(ch,item)}">${itemIcon(item,item.slot)}${badge(ch,item)}${ch.itemCounts?.[id] > 1 ? '<span class="item-count">' + ch.itemCounts[id] + '×</span>' : ''}</button>`;
    }).join('');
    const bonuses = bonusText(ch.equipmentBonuses);
    return `<div class="world-heading inventory-heading"><div class="section-kicker">Postać i ekwipunek</div><h1>Ekwipunek</h1><p>Twoje wyposażenie i wszystko, co nosisz ze sobą.</p></div>
      <div class="inventory-layout">
        <section class="world-box inv-panel"><div class="box-title">Wyposażenie</div>
          <div class="inv-frame"><div class="inv-main-slots">${Equipment.mainSlots.map(slot => slotButton(ch,slot)).join('')}</div>
          <div class="inv-extra-label">Dodatkowe sloty</div><div class="inv-extra-slots">${Equipment.extraSlots.map(slot => slotButton(ch,slot)).join('')}</div></div>
        </section>
        <section class="world-box inv-panel"><div class="box-title">Torba postaci</div>
          <div class="inv-bag"><div class="inv-pages" role="tablist" aria-label="Strony torby">${['I','II'].map((n,i) =>
            `<button role="tab" aria-selected="${i === page}" class="${i === page ? 'active' : ''}" data-inv-page="${i}">${n}</button>`).join('')}</div>
          <div class="inv-bag-grid">${cells}${bagSlots}</div></div>
        </section>
        <section class="world-box inv-summary"><div class="box-title">Suma bonusów</div><div class="inv-summary-body">
          <div class="inv-bonus-list">${bonuses.length ? bonuses.map(b => `<span>${b}</span>`).join('') : '<span>Brak aktywnych bonusów</span>'}</div>
          <div class="inv-detail">${selectedItem ? `<h3>${itemName(ch,selectedItem)}</h3><p>${Equipment.slots[selectedItem.slot]} · Poziom ${selectedItem.level}</p>
            <p>${bonusText(Refinement.enhancedBonus(selectedItem,Refinement.level(ch,selectedItem.id))).join(' · ')}</p>
            ${selection.kind === 'slot' ? `<button class="secondary" data-unequip="${selectedItem.slot}">Zdejmij</button>`
              : `<button class="secondary" data-gear-equip="${selectedItem.id}" ${Equipment.allowed(ch,selectedItem) ? '' : 'disabled'}>Załóż</button>`}`
            : `<p>Wybierz przedmiot w torbie lub slot wyposażenia.</p>`}</div>
          <details class="inv-preview"><summary>Podgląd postaci 3D</summary><div class="profile-art equipment-model"><character-viewer model="${CharacterModels.get(ch.classId,ch.gender || 'male')}" gear="${gear(ch)}">${Art.portrait(c.id)}</character-viewer></div></details>
          <details class="inv-catalog" ${catalogOpen ? 'open' : ''}><summary>Katalog wyposażenia</summary>
            <p>Przeglądaj przedmioty na poziomy 1–120. Do torby dodasz przedmiot po osiągnięciu wymaganego poziomu.</p>
            <select id="inv-catalog-slot" aria-label="Rodzaj wyposażenia">${Object.entries(Equipment.slots).filter(([id]) => id !== 'hands').map(([id,label]) =>
              `<option value="${id}" ${catalogSlot === id ? 'selected' : ''}>${label}</option>`).join('')}</select>
            <select id="inv-catalog-select" aria-label="Przedmiot">${choices.map(i =>
              `<option value="${i.id}" ${catalogId === i.id ? 'selected' : ''}>${i.name}${i.slot === 'body' ? ' +' + (i.baseRank || 0) : ''} · Poziom ${i.level}${ch.level < i.level ? ' · Zablokowany' : ''}</option>`).join('')}</select>
            ${catalogItem ? `<p>${bonusText(catalogItem.bonus).join(' · ')}</p>` : ''}
            <button class="secondary" id="inv-catalog-add" ${!catalogItem || !Equipment.allowed(ch,catalogItem) || ch.bag.includes(catalogId) || !Equipment.hasRoom(ch,catalogItem) ? 'disabled' : ''}>${ch.bag.includes(catalogId) ? 'W torbie' : 'Dodaj do torby'}</button></details>
        </div></section>
      </div>`;
  }
  function bind(root,ch,onChange) {
    root.querySelectorAll('[data-inv-page]').forEach(b => b.onclick = () => { page = Number(b.dataset.invPage); selection = null; onChange(false); });
    root.querySelectorAll('[data-inv-slot]').forEach(b => b.onclick = () => { selection = {kind:'slot',id:b.dataset.invSlot}; onChange(false); });
    root.querySelectorAll('[data-inv-bag]').forEach(b => b.onclick = () => { selection = {kind:'bag',id:b.dataset.invBag}; onChange(false); });
    root.querySelectorAll('[data-gear-equip]').forEach(b => b.onclick = () => { if (Equipment.equip(ch,b.dataset.gearEquip)) { selection = {kind:'slot',id:Equipment.byId(b.dataset.gearEquip).slot}; onChange(true); } });
    root.querySelectorAll('[data-unequip]').forEach(b => b.onclick = () => { if (Equipment.unequip(ch,b.dataset.unequip)) { selection = null; onChange(true); } });
    const details = root.querySelector('.inv-catalog');
    if (details) details.ontoggle = () => { catalogOpen = details.open; };
    const slot = root.querySelector('#inv-catalog-slot');
    if (slot) slot.onchange = () => { catalogSlot = slot.value; catalogId = ''; catalogOpen = true; onChange(false); };
    const choice = root.querySelector('#inv-catalog-select');
    if (choice) choice.onchange = () => { catalogId = choice.value; catalogOpen = true; onChange(false); };
    const add = root.querySelector('#inv-catalog-add');
    if (add) add.onclick = () => {
      const id = root.querySelector('#inv-catalog-select').value;
      if (Equipment.add(ch,id)) { page = Math.floor((Equipment.pack(ch).placements.find(p => p.id === id)?.pos || 0)/45); onChange(true); }
    };
  }
  return { render, bind, gear, labels };
})();
