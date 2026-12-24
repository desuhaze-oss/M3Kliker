/* Katalog autorski. Wartości i wygląd można rozbudowywać niezależnie od zapisów. */
const Equipment = (() => {
  const refinement = typeof Refinement !== 'undefined' ? Refinement :
    (typeof module !== 'undefined' && module.exports ? require('./refinement.js') : null);
  const slots = {
    body: 'Zbroja', head: 'Hełm', feet: 'Buty', hands: 'Rękawice (starszy zapis)', shield: 'Tarcza',
    neck: 'Naszyjnik', ears: 'Kolczyki', wrist: 'Bransolety', waist: 'Pas',
    thief: 'Rękawica złodzieja', xp: 'Pierścień doświadczenia', charm: 'Talizman', luck: 'Pierścień szczęścia'
  };
  const names = {
    body: 'Pancerz', head: 'Hełm', feet: 'Nagolenniki', hands: 'Rękawice', shield: 'Tarcza',
    neck: 'Amulet', ears: 'Kolczyki', wrist: 'Bransolety', waist: 'Pas',
    thief: 'Rękawica złodzieja', xp: 'Pierścień doświadczenia', charm: 'Talizman', luck: 'Pierścień szczęścia'
  };
  const tiers = ['Wędrowca', 'Popiołu', 'Zmierzchu', 'Zorzy', 'Echa'];
  const colors = ['#90734b', '#a35439', '#625a99', '#488d87', '#c19b55'];
  const classes = ['warrior','assassin','knight','mystic'];
  const catalog = [];
  for (const [slot, name] of Object.entries(names)) {
    for (let tier = 0; tier < tiers.length; tier++) {
      for (const classId of slot === 'body' ? classes : [null]) {
        const classNames = { warrior: 'Straży', assassin: 'Cienia', knight: 'Run', mystic: 'Świtu' };
        const bonus = slot === 'body' ? { defense: 3 + tier * 4, maxHp: 10 + tier * 15 }
          : slot === 'head' ? { defense: 2 + tier * 2 }
          : slot === 'feet' ? { moveSpeed: 2 + tier * 2 }
          : slot === 'shield' ? { defense: 3 + tier * 3 }
          : slot === 'hands' ? { defense: 1 + tier, attackSpeed: 1 + tier }
          : slot === 'neck' ? { maxMp: 10 + tier * 12 }
          : slot === 'ears' ? { crit: 1 + tier }
          : slot === 'wrist' ? { attackSpeed: 2 + tier * 2 }
          : slot === 'waist' ? { maxHp: 12 + tier * 15 }
          : slot === 'thief' ? { dropRate: 5 + tier * 2 }
          : slot === 'xp' ? { expRate: 5 + tier * 2 }
          : slot === 'luck' ? { dropRate: 2 + tier * 2 }
          : { magicDefense: 2 + tier * 2 };
        catalog.push({ id: [slot, classId || 'all', tier].join('-'), slot,
          name: name + ' ' + (classId ? classNames[classId] + ' ' : '') + tiers[tier],
          classId, level: [1, 15, 35, 65, 100][tier], color: colors[tier], bonus });
      }
    }
  }
  const mainSlots = ['body','head','feet','shield','neck','ears','wrist','waist'];
  const extraSlots = ['thief','xp','charm','luck'];
  const imported = typeof IconCatalog !== 'undefined' ? IconCatalog :
    (typeof module !== 'undefined' && module.exports ? require('./icon-catalog.js') : []);
  const classNames = { warrior: 'Wojownika', assassin: 'Ninja', knight: 'Drakana', mystic: 'Maga' };
  const slotNames = { body:'Pancerz', head:'Hełm', feet:'Buty', shield:'Tarcza', waist:'Pas', ears:'Kolczyki', neck:'Naszyjnik' };
  for (const entry of imported) {
    const tier = Math.min(4, Math.floor((entry.level-1)/30));
    const bonus = entry.slot === 'body' ? { defense:3+tier*4, maxHp:10+tier*15 }
      : entry.slot === 'head' ? { defense:2+tier*2 }
      : entry.slot === 'shield' ? { defense:3+tier*3 }
      : entry.slot === 'feet' ? { moveSpeed:2+tier*2 }
      : entry.slot === 'waist' ? { maxHp:12+tier*15 }
      : entry.slot === 'ears' ? { crit:1+tier } : { maxMp:10+tier*12 };
    catalog.push({ ...entry, name:entry.name,
      color:'#90734b', bonus });
  }
  // Ikony zastępczych przedmiotów korzystają z odpowiedniej kategorii paczki.
  for (const item of catalog) {
    if (item.icon) continue;
    const slot = item.slot === 'xp' || item.slot === 'luck' ? 'ears' : item.slot === 'charm' ? 'neck' : item.slot === 'thief' ? 'waist' : item.slot;
    const matches = imported.filter(i => i.slot === slot && (!i.classId || i.classId === item.classId));
    if (matches.length) {
      const match = matches.reduce((a,b) => Math.abs(a.level-item.level) <= Math.abs(b.level-item.level) ? a : b);
      item.icon = match.icon;
      const named = imported.find(i => i.icon === match.icon);
      if (named && ['body','head','feet','shield','waist','neck','ears'].includes(item.slot)) {
        item.name = named.name;
        item.hidden = true;
      }
    }
  }
  const byId = id => catalog.find(item => item.id === id);
  const allowed = (ch, item) => Boolean(item && item.slot !== 'hands' && ch.level >= item.level &&
    (!item.classId || item.classId === ch.classId) && (!item.classIds || item.classIds.includes(ch.classId)));
  // Wyposażenie ochronne z item_proto dołączamy po wczytaniu danych świata.
  function importArmor(items) {
    const armorSlots = ['body','head','shield','wrist','feet','neck','ears'];
    const known = new Map(catalog.filter(i => armorSlots.includes(i.slot) && (i.id.startsWith('m2-') || i.id.startsWith('proto-'))).map(i =>
      [Number(i.number || i.id.match(/-(\d+)$/)?.[1]),i]));
    for (const raw of items) {
      const slot = armorSlots[raw.subtype];
      if (raw.type !== 2 || !slot || raw.level < 1 || raw.level > 99) continue;
      const classIds = classes.filter((_,index) => !(raw.antiflag & (1 << (index+2))));
      if (!classIds.length) continue;
      const rank = Number(raw.name.match(/\+([0-9])$/)?.[1] || 0);
      const name = raw.name.replace(/\s*\+[0-9]$/,'');
      const existing = known.get(raw.vnum);
      const bonus = {defense:Math.max(0,raw.value1 || 0)};
      const effects = {1:'maxHp',2:'maxMp',7:'attackSpeed',8:'moveSpeed'};
      for (let i=0;i<3;i++) {
        const key = effects[raw['applytype'+i]], value = raw['applyvalue'+i];
        if (key && value) bonus[key] = (bonus[key] || 0) + value;
      }
      if (existing) {
        Object.assign(existing,{number:String(raw.vnum),name,classIds,classId:classIds.length === 1 ? classIds[0] : null,baseRank:rank,bonus,
          size:Math.max(1,Math.min(3,raw.size || 2))});
        continue;
      }
      const item = {id:'proto-'+raw.vnum,number:String(raw.vnum),name,slot,
        classId:classIds.length === 1 ? classIds[0] : null,classIds,level:raw.level,
        color:'#90734b',bonus,baseRank:rank,size:Math.max(1,Math.min(3,raw.size || 2))};
      catalog.push(item); known.set(raw.vnum,item);
    }
  }
  function recalculate(ch) {
    const bonus = {};
    for (const [slot,id] of Object.entries(ch.equipped || {})) {
      const item = byId(id);
      if (!item || item.slot !== slot || !allowed(ch,item) || !ch.bag.includes(id)) {
        delete ch.equipped[slot];
        continue;
      }
      const values = refinement ? refinement.enhancedBonus(item,refinement.level(ch,id)) : item.bonus;
      for (const [key,value] of Object.entries(values)) bonus[key] = (bonus[key] || 0) + value;
    }
    ch.equipmentBonuses = bonus;
  }
  function initialize(ch) {
    if (ch.equipmentVersion === 2) return false;
    if (ch.equipmentVersion === 1) {
      if (ch.equipped) delete ch.equipped.hands;
      ch.equipmentVersion = 2;
      recalculate(ch);
      return true;
    }
    ch.bag = ['body-' + ch.classId + '-0','head-all-0','neck-all-0','feet-all-0'];
    ch.equipped = {};
    ch.equipmentVersion = 2;
    recalculate(ch);
    return true;
  }
  function equip(ch,id) {
    const item = byId(id);
    if (!allowed(ch,item) || !ch.bag.includes(id)) return false;
    const previous = ch.equipped[item.slot];
    ch.equipped[item.slot] = id;
    if (pack(ch).overflow.length) {
      if (previous) ch.equipped[item.slot] = previous; else delete ch.equipped[item.slot];
      return false;
    }
    recalculate(ch);
    return true;
  }
  function unequip(ch,slot) {
    if (!Object.hasOwn(ch.equipped,slot)) return false;
    const previous = ch.equipped[slot];
    delete ch.equipped[slot];
    if (pack(ch).overflow.length) { ch.equipped[slot] = previous; return false; }
    recalculate(ch);
    return true;
  }
  function add(ch,id) {
    const item = byId(id);
    if (!allowed(ch,item) || ch.bag.includes(id) || !hasRoom(ch,item)) return false;
    ch.bag.push(id);
    if (item.baseRank) { ch.upgrades ||= {}; ch.upgrades[id] = item.baseRank; }
    return true;
  }
  // Dwie strony po 45 pól. Przedmiot zajmuje pionowo 1–3 pola.
  function pack(ch) {
    const cells = Array(90).fill(false), placements = [], overflow = [];
    const worn = new Set(Object.values(ch.equipped || {}));
    for (const id of ch.bag || []) {
      if (worn.has(id)) continue;
      const item = byId(id);
      if (!item) continue;
      const size = Math.max(1,Math.min(3,item.size || (item.slot === 'body' ? 3 : item.slot === 'head' || item.slot === 'feet' ? 2 : 1)));
      let found = -1;
      for (let pos=0;pos<90;pos++) {
        const row = Math.floor((pos%45)/5);
        if (row + size > 9) continue;
        if (Array.from({length:size},(_,n) => pos+n*5).every(p => !cells[p])) { found = pos; break; }
      }
      if (found < 0) { overflow.push(id); continue; }
      for (let n=0;n<size;n++) cells[found+n*5] = true;
      placements.push({id,pos:found,size});
    }
    return {placements,overflow};
  }
  function hasRoom(ch,item) {
    return !pack({...ch,bag:[...ch.bag,item.id]}).overflow.length;
  }
  return { slots, mainSlots, extraSlots, catalog, byId, allowed, initialize, equip, unequip, add, recalculate, importArmor, pack, hasRoom };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Equipment;
