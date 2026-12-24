const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Models = require('../src/models.js');
for (const classId of ['warrior','assassin','knight','mystic']) {
  for (const gender of ['male','female']) {
    const id = Models.get(classId, gender);
    assert.ok(Models.valid(id));
    const data = fs.readFileSync(path.join(__dirname, '..', 'assets', 'models', id + '.glb'));
    assert.equal(data.toString('ascii', 0, 4), 'glTF');
    assert.equal(data.readUInt32LE(4), 2);
    const length = data.readUInt32LE(12);
    const gltf = JSON.parse(data.subarray(20, 20 + length).toString('utf8'));
    assert.ok(gltf.meshes.length > 0, id + ' brak siatek');
    assert.ok(gltf.skins.length > 0, id + ' brak szkieletu');
    assert.ok(gltf.animations.length > 0, id + ' brak animacji');
    assert.ok(gltf.images.length > 0, id + ' brak tekstur');
  }
}
assert.equal(Models.get('unknown', 'male'), null);
console.log('Sprawdzono 8 modeli GLB.');
