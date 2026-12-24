// Jedna postać lokalna. Kopia przeglądarki działa również bez backendu.
const app = document.querySelector('#app');
const saveKey = 'vesperfall.singleplayer.v1';
let state = null, saveTimer, pending = Promise.resolve(), backend = false;
const current = () => state;
const escapeHTML = value => String(value).replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist() {
  state.savedAt = Date.now();
  try { localStorage.setItem(saveKey,JSON.stringify(state)); }
  catch (error) { console.warn('Kopia przeglądarki niedostępna:',error.message); }
  if (backend) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const body = JSON.stringify(state);
      pending = pending.catch(() => {}).then(async () => {
        const response = await fetch('/api/profile',{method:'PUT',headers:{'Content-Type':'application/json'},body});
        if (!response.ok) throw new Error('Zapis serwera nieudany');
        const result = await response.json();
        document.querySelector('#storage-status').textContent = result.storage === 'mariadb' ? 'MARIADB · ZAPIS' : 'JSON · ZAPIS';
      }).catch(error => {
        document.querySelector('#storage-status').textContent = 'KOPIA PRZEGLĄDARKI';
        console.warn(error.message);
      });
    },400);
  }
  return true;
}
function makeProfile() {
  const c = Classes[0];
  return { kingdom:'north', chat:[], idleLog:[], character:{
    nickname:'GameCoreTop', classId:c.id, gender:'male', city:'M1',
    stats:{...c.stats}, skills:[...c.skills], level:1, exp:0, gold:0,
    mode:'HUNT_MOBS', x:90, y:0, loot:{}, tick:0, playTime:0
  }};
}
async function boot() {
  let local = null, response = null;
  try { local = JSON.parse(localStorage.getItem(saveKey)); } catch {}
  try {
    const request = await fetch('/api/profile');
    if (request.ok && request.headers.get('content-type')?.includes('application/json')) {
      response = await request.json(); backend = true;
    }
  } catch {}
  const serverSnapshot = response?.snapshot;
  state = local && (!serverSnapshot || (local.savedAt || 0) > (serverSnapshot.savedAt || 0))
    ? local : serverSnapshot || makeProfile();
  if (!state.character) state = makeProfile();
  if (!response?.snapshot && response?.seed && !local) {
    const row = response.seed, ch = state.character;
    ch.nickname = row.name; ch.classId = Classes.some(c => c.id === row.job) ? row.job : 'warrior';
    ch.level = Number(row.level); ch.exp = Number(row.exp); ch.gold = Number(row.gold);
    ch.stats = { 'SIŁ':row.st, WIT:row.ht, 'ZRĘ':row.dx, INT:row.iq };
    ch.x = row.x; ch.y = row.y; ch.city = row.map_index === 2 ? 'M2' : 'M1';
  }
  const ch = state.character, c = Classes.find(item => item.id === ch.classId) || Classes[0];
  try {
    const response = await fetch('/assets/data/armor-shapes.json');
    if (response.ok) ArmorModels.configure(await response.json());
  } catch (error) { console.warn('Brak indeksu pancerzy MSM:',error.message); }
  try {
    const [maps,mobs,items,drops,refine] = await Promise.all(['/assets/data/maps.json','/assets/data/mobs.json',
      '/assets/data/items.json','/assets/data/drops.json','/assets/data/refine.json']
      .map(url => fetch(url).then(response => { if (!response.ok) throw new Error('Brak danych świata'); return response.json(); })));
    IdleEngine.configure(maps.maps,mobs.mobs,items.items,drops);
    Equipment.importArmor(items.items);
    Refinement.configure(items.items,refine.refine);
  } catch (error) { console.warn('Używam demonstracyjnych spotów:',error.message); }
  state.chat ||= []; state.idleLog ||= [];
  Progression.initialize(ch,c.stats); SkillTree.initialize(ch);
  Refinement.initialize(ch); Equipment.initialize(ch); Equipment.recalculate(ch);
  Progression.refreshVitals(ch, !ch.hp);
  ch.x ??= 90; ch.y ??= 0; ch.mode ||= 'HUNT_MOBS'; ch.loot ||= {}; ch.timer ||= 0;
  document.querySelector('#storage-status').textContent = backend ? 'SINGLEPLAYER' : 'KOPIA PRZEGLĄDARKI';
  document.querySelector('#brand').onclick = event => { event.preventDefault(); World.go('city'); };
  World.render(); persist();
  setInterval(() => {
    const events = ch.paused ? [] : IdleEngine.step(ch);
    if (events.length) state.idleLog = [...events, ...state.idleLog].slice(0,40);
    if (!ch.paused && ch.tick % 4 === 0) { ch.playTime = (ch.playTime || 0) + 1; World.refreshIdle(); }
    if (!ch.paused && ch.tick % 20 === 0) persist();
  },250);
  window.addEventListener('pagehide', () => {
    try { localStorage.setItem(saveKey,JSON.stringify(state)); } catch {}
    if (backend) fetch('/api/profile',{method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(state),keepalive:true}).catch(() => {});
  });
}
document.addEventListener('DOMContentLoaded',boot);
