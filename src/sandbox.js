// Polecenia lokalnego trybu testowego.
const Sandbox = (() => {
  const mobs = {101:{name:'Bestia',hp:3},102:{name:'Strażnik',hp:5},201:{name:'Kamień',hp:8}};
  const modes = {mobs:'HUNT_MOBS',metins:'DESTROY_METINS',fishing:'FISHING'};
  function number(text,min,max) {
    const n = Number(text);
    return /^\d+$/.test(text || '') && Number.isSafeInteger(n) && n >= min && n <= max ? n : null;
  }
  function execute(ch,text,equipment,progression,idle) {
    const [command,...args] = text.trim().split(/\s+/);
    if (command === '/level') {
      const level = number(args[0],1,120);
      if (level === null) return 'Użycie: /level 1–120';
      ch.level = level; ch.exp = 0; ch.statusPoints = (level-1)*4; ch.skillPoints = level-1;
      progression.refreshVitals(ch,true); return 'Ustawiono poziom ' + level;
    }
    if (command === '/gold') {
      const gold = number(args[0],0,1000000000);
      if (gold === null) return 'Użycie: /gold ilość';
      ch.gold = gold; return 'Ustawiono złoto: ' + gold;
    }
    if (command === '/heal') { progression.refreshVitals(ch,true); return 'HP i MP odnowione.'; }
    if (command === '/mode') {
      if (!Object.hasOwn(modes,args[0])) return 'Użycie: /mode mobs|metins|fishing';
      idle.setMode(ch,modes[args[0]]); ch.paused = false; return 'Zmieniono aktywność.';
    }
    if (command === '/warp') {
      const map = number(args[0],1,999999);
      if (idle.maps().length) return map && idle.warp(ch,map) ? 'Przeniesiono na mapę ' + map : 'Nieznana mapa.';
      if (!map || map > 2) return 'Użycie: /warp 1|2';
      ch.city = 'M' + map; ch.x = 90; ch.y = 0; ch.target = null; delete ch.nextX; delete ch.spawned;
      return 'Przeniesiono do M' + map;
    }
    if (command === '/spawn') {
      const id = number(args[0],1,999999), mob = mobs[id];
      if (!mob) return 'Dostępne cele: 101, 102, 201.';
      ch.spawned = {id,x:Math.min(700,(ch.x || 90)+80),hp:mob.hp};
      ch.timer = 0; ch.paused = false; return 'Przywołano: ' + mob.name;
    }
    if (command === '/item') {
      const vnum = number(args[0],1,99999999), count = args[1] === undefined ? 1 : number(args[1],1,99);
      if (!vnum || !count) return 'Użycie: /item vnum [1–99]';
      const item = equipment.catalog.find((i,index) => (Number(i.number) || 900000+index) === vnum && !i.hidden);
      if (!item) return 'Nie znaleziono przedmiotu w katalogu.';
      if (!ch.bag.includes(item.id) && !equipment.hasRoom(ch,item)) return 'Torba jest pełna.';
      ch.itemCounts ||= {};
      const previous = ch.bag.includes(item.id) ? (ch.itemCounts[item.id] || 1) : 0;
      if (!ch.bag.includes(item.id)) ch.bag.push(item.id);
      if (!previous && item.baseRank) { ch.upgrades ||= {}; ch.upgrades[item.id] = item.baseRank; }
      ch.itemCounts[item.id] = previous + count;
      return 'Dodano: ' + item.name + ' × ' + count;
    }
    return 'Nieznana komenda. Wpisz /help.';
  }
  return { execute, mobs };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Sandbox;
