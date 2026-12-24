const assert = require('node:assert/strict');
const E = require('../src/equipment.js');
const P = require('../src/progression.js');
const ch = { classId:'warrior', level:1, stats:{WIT:7,INT:3,SIŁ:8,ZRĘ:4} };
P.initialize(ch);
assert.equal(E.initialize(ch), true);
assert.equal(E.initialize(ch), false);
assert.equal(new Set(E.catalog.map(x => x.id)).size, E.catalog.length);
assert.equal(E.catalog.length, 214);
assert.equal(E.mainSlots.length, 8);
assert.equal(E.extraSlots.length, 4);
const hp = ch.maxHp, defense = P.derived(ch).defense;
assert.equal(E.equip(ch,'body-warrior-0'),true);
P.refreshVitals(ch);
assert.equal(ch.maxHp,hp+10);
assert.equal(P.derived(ch).defense,defense+3);
assert.equal(E.equip(ch,'body-assassin-0'),false);
assert.equal(E.add(ch,'body-warrior-1'),false);
assert.equal(E.add(ch,'head-all-0'),false);
assert.equal(E.unequip(ch,'body'),true);
P.refreshVitals(ch);
assert.equal(ch.maxHp,hp);
ch.level = 15;
assert.equal(E.add(ch,'body-warrior-1'),true);
assert.equal(E.equip(ch,'body-warrior-1'),true);
ch.classId = 'mystic';
E.recalculate(ch);
assert.equal(ch.equipped.body,undefined);
console.log('Ekwipunek: OK');

ch.classId = 'warrior';
assert.equal(E.add(ch,'xp-all-0'),true);
assert.equal(E.equip(ch,'xp-all-0'),true);
assert.equal(ch.equipmentBonuses.expRate,5);
const hero = { classId:'warrior', level:1, exp:0, stats:{WIT:7,INT:3,SIŁ:8,ZRĘ:4}, equipmentBonuses:{expRate:5} };
P.initialize(hero);
P.gain(hero,100);
assert.equal(hero.exp,105);

const fs = require('node:fs');
const icons = require('../src/icon-catalog.js');
assert.equal(icons.length,134);
assert.equal(icons.find(i => i.number === '11200').name,'Zbroja Nahan');
for (const item of icons) {
  assert.ok(item.name && item.level >= 1 && item.level <= 120);
  assert.ok(fs.existsSync(item.icon));
}
