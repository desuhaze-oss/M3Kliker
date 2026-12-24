const assert = require('node:assert/strict');
const fs = require('node:fs');
const Equipment = require('../src/equipment.js');
const Models = require('../src/armor-models.js');
const files = require('../src/armor-model-files.js');
assert.equal(Models.resolve('warrior_male','m2-armor_warrior-11200',Equipment.catalog),'11200-male.glb');
assert.equal(Models.resolve('ninja_male','m2-armor_warrior-11200',Equipment.catalog),null);
assert.equal(Models.resolve('warrior_male','m2-armor_warrior-11210',Equipment.catalog),null);
assert.equal(Models.resolve('warrior_male','body-warrior-0',Equipment.catalog),'11200-male.glb');
for (const file of Object.values(files)) {
  const b = fs.readFileSync('assets/armor-characters/' + file);
  assert.equal(b.toString('ascii',0,4),'glTF');
  const doc = JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.ok(doc.skins.length && doc.images.length && doc.animations.length);
}
console.log('Modele zbroi: ' + Object.keys(files).length);
