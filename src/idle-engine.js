// Symulacja świata. Czas jest przekazywany przez wywołującego.
const IdleEngine = (() => {
  const progression = typeof module !== 'undefined' && module.exports ? require('./progression.js') : Progression;
  const areas = typeof module !== 'undefined' && module.exports ? require('./exp-areas.js') : ExpAreas;

const MODES = ['HUNT_MOBS', 'DESTROY_METINS', 'FISHING'];
const WORLD = { width: 900, waterX: 760, mobs: [180, 400, 610], stones: [300, 540, 680] };
let mapData = [], mobData = new Map(), itemData = new Map(), dropData = {}, spotCache = new Map();
function configure(maps, mobs, items = [], drops = {}) {
  mapData = maps || [];
  mobData = new Map((mobs || []).map(m => [m.vnum,m]));
  itemData = new Map(items.map(i => [i.vnum,i]));
  dropData = drops || {};
  spotCache = new Map();
}
function lootEntries(hero) {
  return Object.entries(hero.loot || {}).map(([key,count]) => ({
    name:key.startsWith('vnum:') ? itemData.get(Number(key.slice(5)))?.name || key : key, count
  }));
}
function maps() { return mapData.map(m => ({index:m.index,name:m.name})); }
function warp(hero, index) {
  if (!mapData.some(m => m.index === index)) return false;
  hero.mapIndex = index; hero.target = null; hero.timer = 0;
  delete hero.worldX; delete hero.worldY; delete hero.spawned; delete hero.nextX;
  delete hero.expArea; delete hero.nextSpot;
  hero.x = 90; hero.y = 0;
  if ([1,21,41].includes(index)) hero.city = 'M1';
  if ([3,23,43].includes(index)) hero.city = 'M2';
  return true;
}
function areaSpots(index, area) {
  if (!area) return [];
  return spotsFor({mapIndex:index}).filter(s => s.mob.type === 0 &&
    area.mobs.includes(s.vnum) && areas.contains(area,s.x,s.y));
}
function areaInfo(index,id) {
  const area = areas.byId(index,id);
  if (!area) return null;
  const spots = areaSpots(index,area), counts = new Map();
  for (const spot of spots) counts.set(spot.vnum,(counts.get(spot.vnum) || 0)+1);
  const mobs = area.mobs.filter(id => counts.has(id)).map(id => ({
    ...mobData.get(id), spawnCount:counts.get(id)
  }));
  return {...area,mobs,spawnCount:spots.length};
}
function mapTargets(index) {
  const found = new Map();
  for (const spot of spotsFor({mapIndex:index})) {
    if (![0,2].includes(spot.mob.type)) continue;
    const entry = found.get(spot.vnum);
    if (entry) entry.spawnCount++;
    else found.set(spot.vnum,{...spot.mob,spawnCount:1});
  }
  return [...found.values()].sort((a,b) => a.level-b.level || a.name.localeCompare(b.name,'pl'));
}
function possibleDrops(vnum) {
  const found = new Map();
  for (const group of dropData.mobDrops?.[vnum] || []) for (const entry of group.entries || []) {
    const item = itemData.get(entry.vnum);
    if (item && [2,3,14].includes(item.type)) found.set(item.vnum,{name:item.name,count:entry.count});
  }
  return [...found.values()];
}
function selectArea(hero,index,id) {
  const area = areas.byId(index,id);
  if (!area || !areaSpots(index,area).length || !warp(hero,index)) return false;
  hero.expArea = id;
  setMode(hero,'HUNT_MOBS');
  hero.paused = false;
  return true;
}
function activitySpots(hero) {
  const index = hero.mapIndex || (hero.city === 'M2' ? 3 : 1);
  const area = hero.mode === 'HUNT_MOBS' && areas.byId(index,hero.expArea);
  if (area) return areaSpots(index,area);
  const stone = hero.mode === 'DESTROY_METINS';
  return spotsFor(hero).filter(s => stone ? s.mob.type === 2 : s.mob.type === 0);
}
function spotsFor(hero) {
  const index = hero.mapIndex || (hero.city === 'M2' ? 3 : 1);
  if (spotCache.has(index)) return spotCache.get(index);
  const map = mapData.find(m => m.index === index);
  if (!map) return [];
  const grouped = (map.unresolved || []).filter(s => s.kind === 'g').flatMap(s => {
    const group = dropData.groups?.[s.vnum];
    if (group) return [group.leader,...group.members].filter(Number.isInteger).map(vnum => ({...s,vnum}));
    const nested = dropData.groupGroups?.[s.vnum];
    if (!nested) return [];
    return nested.members.flatMap(member => {
      const child = dropData.groups?.[member.id];
      return child ? [child.leader,...child.members].filter(Number.isInteger).map(vnum => ({...s,vnum})) : [];
    });
  });
  const maxX = Math.max(1,...map.spawns.map(s => s.x),...grouped.map(s => s.x));
  const spots = [...map.spawns,...grouped].flatMap(s => {
    const mob = mobData.get(s.vnum);
    return mob ? [{ ...s, mob, xScreen:40 + 640*s.x/maxX }] : [];
  });
  spotCache.set(index,spots);
  return spots;
}
function sceneSpots(hero) {
  const sorted = activitySpots(hero).sort((a,b) => Math.abs(a.xScreen-hero.x)-Math.abs(b.xScreen-hero.x));
  const visible = [], kinds = new Set();
  for (const unique of [true,false]) for (const spot of sorted) {
    if (visible.length >= 5) break;
    if (unique && kinds.has(spot.vnum)) continue;
    if (visible.some(s => Math.abs(s.xScreen-spot.xScreen) < 36)) continue;
    visible.push(spot); kinds.add(spot.vnum);
  }
  return visible;
}
function worldStep(hero, events) {
  const spots = activitySpots(hero);
  if (!spots.length) { hero.action = 'idle'; return; }
  if (!hero.target || !Number.isInteger(hero.target.spotIndex) || !spots[hero.target.spotIndex]) {
    const index = (hero.nextSpot || 0) % spots.length;
    const s = spots[index];
    hero.target = {spotIndex:index,x:s.xScreen,hp:Math.max(1,s.mob.hp)};
  }
  const target = hero.target, s = spots[target.spotIndex];
  if (Math.abs(target.x-hero.x) > 5) {
    hero.x += Math.sign(target.x-hero.x)*Math.min(20,Math.abs(target.x-hero.x));
    hero.action = 'walk'; return;
  }
  hero.worldX = s.x; hero.worldY = s.y;
  hero.action = 'strike'; hero.timer = (hero.timer || 0) + 1;
  if (hero.timer < 2) return;
  hero.timer = 0;
  const attack = progression.derived(hero).attackMin;
  target.hp -= Math.max(1,attack - s.mob.defense);
  if (target.hp > 0) return;
  const exp = Math.max(0,s.mob.exp);
  const gold = Math.max(0,Math.floor((s.mob.goldMin+s.mob.goldMax)/2));
  progression.gain(hero,exp); hero.gold += gold;
  events.push(s.mob.name + ' · +' + exp + ' EXP · +' + gold + ' złota');
  // Model prototypowy. Zachowujemy źródłowe wagi w drops.json do dalszego strojenia.
  for (const group of dropData.mobDrops?.[s.vnum] || []) {
    for (const entry of group.entries) {
      const chance = Math.min(1,entry.rate / (100 * Math.max(1,group.killDrop)));
      if (itemData.has(entry.vnum) && Math.random() < chance) {
        const key = 'vnum:' + entry.vnum;
        hero.loot[key] = (hero.loot[key] || 0) + entry.count;
        events.push('Łup · ' + itemData.get(entry.vnum).name + ' × ' + entry.count);
      }
    }
  }
  hero.nextSpot = target.spotIndex+1; hero.target = null;
}

function createHero() {
  const hero = { name:'Wędrowiec', classId:'warrior', level:1, exp:0, gold:0,
    stats:{ WIT:7, INT:3, 'SIŁ':8, 'ZRĘ':4 }, x:90, y:0, mode:'HUNT_MOBS',
    target:null, action:'idle', timer:0, loot:{}, tick:0 };
  progression.initialize(hero);
  return hero;
}

function setMode(hero, mode) {
  if (!MODES.includes(mode)) return false;
  hero.mode = mode;
  hero.target = null;
  delete hero.nextX;
  hero.timer = 0;
  hero.action = 'idle';
  return true;
}

// Jedno wywołanie odpowiada 250 ms czasu gry.
function step(hero, random = Math.random) {
  const events = [];
  if (!hero.mode) hero.mode = 'HUNT_MOBS';
  if (!hero.loot) hero.loot = {};
  hero.tick = (hero.tick || 0) + 1;
  let destination;
  if (hero.spawned) {
    destination = hero.spawned.x;
    if (Math.abs(destination-hero.x) > 5) {
      hero.x += Math.sign(destination-hero.x) * Math.min(20,Math.abs(destination-hero.x));
      hero.action = 'walk'; return events;
    }
    hero.action = 'strike'; hero.timer = (hero.timer || 0) + 1;
    if (hero.timer >= 2) {
      hero.timer = 0;
      if (--hero.spawned.hp <= 0) {
        progression.gain(hero,30); hero.gold += 8;
        events.push('Pokonano cel testowy ' + hero.spawned.id);
        delete hero.spawned;
      }
    }
    return events;
  }
  if (mapData.length && hero.mode !== 'FISHING') {
    worldStep(hero,events);
    return events;
  }
  if (hero.mode === 'FISHING') destination = WORLD.waterX;
  else {
    const spots = hero.mode === 'DESTROY_METINS' ? WORLD.stones : WORLD.mobs;
    if (!hero.target || !spots.includes(hero.target.x)) {
      const nearest = spots.reduce((a,b) => Math.abs(a-hero.x) < Math.abs(b-hero.x) ? a : b);
      const x = hero.nextX !== undefined && spots.includes(hero.nextX) ? hero.nextX : nearest;
      hero.target = { x, hp:hero.mode === 'DESTROY_METINS' ? 8 : 3 };
    }
    destination = hero.target.x;
  }
  if (Math.abs(destination-hero.x) > 5) {
    hero.x += Math.sign(destination-hero.x) * Math.min(20,Math.abs(destination-hero.x));
    hero.action = 'walk';
    return events;
  }
  hero.action = hero.mode === 'FISHING' ? 'fish' : 'strike';
  hero.timer++;
  if (hero.timer < (hero.mode === 'FISHING' ? 12 : 2)) return events;
  hero.timer = 0;
  if (hero.mode === 'FISHING') {
    const fish = random() < .15 ? 'Złota ryba' : random() < .5 ? 'Karaś' : 'Mandaryna';
    hero.loot[fish] = (hero.loot[fish] || 0) + 1;
    hero.action = 'catch';
    events.push('Złowiono: ' + fish);
  } else {
    hero.target.hp--;
    if (hero.target.hp <= 0) {
      const stone = hero.mode === 'DESTROY_METINS';
      const exp = stone ? 90 : 30, gold = stone ? 40 : 8;
      progression.gain(hero,exp);
      hero.gold += gold;
      const drop = stone ? 'Odłamek żywiołu' : 'Szkliwo bestii';
      hero.loot[drop] = (hero.loot[drop] || 0) + 1;
      events.push((stone ? 'Kamień rozbity' : 'Bestia pokonana') + ' · +' + exp + ' EXP · +' + gold + ' złota');
      hero.target = null;
      // Przejście do kolejnego miejsca zapobiega ciągłemu wybieraniu tego samego celu.
      const spots = stone ? WORLD.stones : WORLD.mobs;
      hero.nextX = spots[(spots.indexOf(destination)+1) % spots.length];
    }
  }
  return events;
}
return { createHero, setMode, step, MODES, WORLD, configure, maps, warp, sceneSpots, lootEntries, areaInfo, selectArea, mapTargets, possibleDrops };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = IdleEngine;
