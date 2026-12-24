const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../src/equipment.js');
const A = require('../src/armor-models.js');
const R = require('../src/refinement.js');
const manifest = require('../assets/data/armor-shapes.json');
const items = require('../assets/data/items.json').items;
const recipes = require('../assets/data/refine.json').refine;
E.importArmor(items);
A.configure(manifest);
R.configure(items,recipes);
const hwang = E.catalog.find(i => Number(i.number) === 11971 && i.slot === 'body');
assert.ok(hwang);
const appearance = A.appearance('warrior_male',hwang.id,E.catalog);
assert.equal(appearance.texture,'warrior_king01.png');
assert.equal(appearance.approximate,false);
const glbs = new Map();
let count = 0, approximate = 0;
for (const character of Object.values(manifest.characters)) {
  for (const shapeId of Object.values(character.items)) {
    const shape = character.shapes[shapeId];
    assert.ok(shape.file);
    if (!glbs.has(shape.file)) {
      const b = fs.readFileSync(path.join(__dirname,'../assets/armor-characters',shape.file));
      assert.equal(b.toString('ascii',0,4),'glTF');
      const json = JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
      glbs.set(shape.file,(json.materials || []).map(m => m.name?.toLowerCase()));
    }
    assert.ok(glbs.get(shape.file).some(n => n === shape.material || n?.startsWith(shape.material + '.')));
    if (shape.texture) {
      const png = fs.readFileSync(path.join(__dirname,'../assets/textures/armor',shape.texture));
      assert.equal(png.subarray(1,4).toString(),'PNG');
    }
    count++; if (shape.approximate) approximate++;
  }
}
const item = E.catalog.find(i => Number(i.number) === 11200 && i.slot === 'body');
const ch = {classId:'warrior',level:10,gold:10000,bag:[item.id],equipped:{},upgrades:{},loot:{}};
R.initialize(ch);
const quote = R.quote(ch,item,'smith');
assert.equal(quote.gold,600);
assert.equal(quote.chance,90);
assert.equal(R.attempt(ch,item.id,'smith',E,()=>0).rank,1);
assert.equal(R.quote(ch,item,'smith').gold,1200);
const packed = E.pack({bag:[item.id,'head-all-0','neck-all-0'],equipped:{}});
assert.equal(packed.placements[0].size,2);
assert.ok(packed.placements.every(p => p.pos < 90));
console.log('Pancerze:',count,'przypisań,',approximate,'przybliżonych');
