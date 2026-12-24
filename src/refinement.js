/* Ulepszanie wyposażenia. Reguły i koszty Vesperfall można zmieniać tutaj. */
const Refinement = (() => {
  const max = 9;
  const chances = [100,95,85,75,65,55,45,35,25];
  const methods = {
    smith: { name:'Kowal', material:'spark', failure:'destroy' },
    spark: { name:'Bodziec', material:'spark', failure:'downgrade' },
    stone: { name:'Magiczny kamień', material:'stone', failure:'keep' },
    blessing: { name:'Zwój błogosławieństwa', material:'blessing', failure:'downgrade' }
  };
  let prototypes = new Map(), recipes = new Map();
  function configure(items,refine) {
    prototypes = new Map(items.map(item => [item.vnum,item]));
    recipes = new Map(refine.map(recipe => [recipe.id,recipe]));
  }
  function materialName(vnum) { return prototypes.get(Number(vnum))?.name || 'Przedmiot ' + vnum; }
  function currentProto(item,rank) {
    let raw = prototypes.get(Number(item.number));
    for (let n=item.baseRank || 0;raw && n<rank;n++) {
      if (!raw.refined_vnum || raw.refined_vnum === raw.vnum) return null;
      raw = prototypes.get(raw.refined_vnum);
    }
    return raw;
  }
  function canAfford(ch,q) {
    if (!q || (ch.gold || 0) < q.gold) return false;
    if (q.ingredients) return q.ingredients.every(m => (ch.loot?.['vnum:' + m.vnum] || 0) >= m.count);
    return (ch.materials?.[q.material] || 0) >= q.quantity;
  }
  function initialize(ch) {
    if (ch.refinementVersion === 1) {
      ch.materials = ch.materials || { spark:3, stone:1 };
      let changed = false;
      for (const [key,value] of Object.entries({blessing:3, armorFragment:5})) {
        if (!Number.isInteger(ch.materials[key])) { ch.materials[key] = value; changed = true; }
      }
      return changed;
    }
    ch.upgrades = ch.upgrades || {};
    ch.materials = ch.materials || { spark:3, stone:1, blessing:3, armorFragment:5 };
    ch.gold = Number.isSafeInteger(ch.gold) ? Math.max(0,ch.gold) : 0;
    ch.refinementVersion = 1;
    return true;
  }
  function level(ch,id) {
    const n = ch.upgrades?.[id];
    return Number.isInteger(n) && n >= 0 && n <= max ? n : 0;
  }
  function enhancedBonus(item,rank) {
    if (prototypes.get(Number(item.number))?.type === 2) {
      const raw = currentProto(item,rank);
      if (raw) {
        const bonus = {defense:Math.max(0,raw.value1 || 0)};
        const effects = {1:'maxHp',2:'maxMp',7:'attackSpeed',8:'moveSpeed'};
        for (let i=0;i<3;i++) {
          const key = effects[raw['applytype'+i]], value = raw['applyvalue'+i];
          if (key && value) bonus[key] = (bonus[key] || 0) + value;
        }
        return bonus;
      }
    }
    rank = Math.max(0,rank - (item.baseRank || 0));
    if (!rank) return { ...item.bonus };
    return Object.fromEntries(Object.entries(item.bonus).map(([key,value]) =>
      [key, value + Math.max(1,Math.round(value * rank * .12))]));
  }
  function quote(ch,item,method) {
    if (!item || !Object.hasOwn(methods,method)) return null;
    // Zwój jest osobną metodą dla zbroi. Bodziec pozostaje metodą prototypową pozostałych slotów.
    const imported = prototypes.get(Number(item.number))?.type === 2;
    if (!imported && (item.slot === 'body' && method === 'spark' || item.slot !== 'body' && method === 'blessing')) return null;
    const rank = level(ch,item.id), rule = methods[method];
    if (rank >= max) return null;
    if (imported) {
      const raw = currentProto(item,rank), recipe = recipes.get(raw?.refine_set);
      if (!recipe || !raw.refined_vnum || raw.refined_vnum === raw.vnum) return null;
      if (!['smith','blessing','stone'].includes(method)) return null;
      const ingredients = new Map();
      for (const m of recipe.materials || []) ingredients.set(m.vnum,(ingredients.get(m.vnum) || 0) + m.count);
      const scroll = method === 'blessing' ? 25040 : method === 'stone' ? 25041 : 0;
      if (scroll) ingredients.set(scroll,(ingredients.get(scroll) || 0) + 1);
      return {rank,next:rank+1,chance:recipe.chance,gold:recipe.cost,failure:rule.failure,
        ingredients:[...ingredients].map(([vnum,count]) => ({vnum,count}))};
    }
    // Receptura prototypowa zbroi. Wartości można zastąpić recepturą konkretnego przedmiotu.
    const armorSmith = item.slot === 'body' && method === 'smith';
    return { rank, next:rank+1, chance:chances[rank],
      material:armorSmith ? 'armorFragment' : rule.material,
      quantity:armorSmith ? (rank < 4 ? 0 : 1 + Math.floor((rank-4)/2)) : 1, gold:method === 'smith' ? (item.level + 1) * 100 * (rank + 1) : 0,
      failure:rule.failure };
  }
  function attempt(ch,id,method,equipment,random = Math.random) {
    const item = equipment.byId(id), q = quote(ch,item,method);
    if (!q || !ch.bag.includes(id) || !equipment.allowed(ch,item)) return { ok:false, reason:'Nie można ulepszyć przedmiotu.' };
    if (!canAfford(ch,q))
      return { ok:false, reason:'Brakuje złota lub materiałów.' };
    const roll = random();
    if (!Number.isFinite(roll) || roll < 0 || roll >= 1) return { ok:false, reason:'Niepoprawne losowanie.' };
    ch.gold -= q.gold;
    if (q.ingredients) {
      for (const m of q.ingredients) {
        const key = 'vnum:' + m.vnum;
        ch.loot[key] -= m.count;
        if (!ch.loot[key]) delete ch.loot[key];
      }
    } else if (q.quantity) ch.materials[q.material] -= q.quantity;
    if (roll * 100 < q.chance) {
      ch.upgrades[id] = q.next;
      equipment.recalculate(ch);
      return { ok:true, success:true, rank:q.next };
    }
    if (q.failure === 'destroy') {
      ch.bag = ch.bag.filter(x => x !== id);
      delete ch.upgrades[id];
      if (ch.equipped[item.slot] === id) delete ch.equipped[item.slot];
    } else if (q.failure === 'downgrade') ch.upgrades[id] = Math.max(0,q.rank-1);
    equipment.recalculate(ch);
    return { ok:true, success:false, failure:q.failure, rank:level(ch,id) };
  }
  function testSupplies(ch) {
    ch.gold = Math.min(Number.MAX_SAFE_INTEGER,ch.gold + 100000);
    ch.materials.spark += 20;
    ch.materials.stone += 5;
    ch.materials.blessing = (ch.materials.blessing || 0) + 10;
    ch.materials.armorFragment = (ch.materials.armorFragment || 0) + 30;
  }
  return { max, methods, initialize, level, enhancedBonus, quote, attempt, testSupplies, configure, canAfford, materialName };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Refinement;
