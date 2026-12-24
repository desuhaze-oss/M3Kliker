const assert = require('node:assert/strict');
const Areas = require('../src/exp-areas.js');
const Idle = require('../src/idle-engine.js');
Idle.configure(require('../assets/data/maps.json').maps,
  require('../assets/data/mobs.json').mobs,require('../assets/data/items.json').items,
  require('../assets/data/drops.json'));

for (const kingdom of Object.values(Areas.kingdoms)) {
  for (const area of kingdom.areas) {
    const info = Idle.areaInfo(kingdom.mapIndex,area.id);
    assert.ok(info.spawnCount > 0,area.name);
    assert.ok(info.mobs.length > 1,area.name);
    const hero = Idle.createHero();
    assert.equal(Idle.selectArea(hero,kingdom.mapIndex,area.id),true);
    assert.equal(hero.expArea,area.id);
    assert.equal(hero.mapIndex,kingdom.mapIndex);
    assert.equal(hero.mode,'HUNT_MOBS');
    for (const spot of Idle.sceneSpots(hero)) {
      assert.ok(Areas.contains(area,spot.x,spot.y));
      assert.ok(area.mobs.includes(spot.vnum));
    }
    for (let i=0;i<20;i++) Idle.step(hero);
    assert.equal(Idle.warp(hero,3),true);
    assert.equal(hero.expArea,undefined);
  }
}
assert.equal(Idle.selectArea(Idle.createHero(),1,'missing'),false);
console.log('Obszary M1: OK');
