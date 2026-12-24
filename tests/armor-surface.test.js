const assert = require('node:assert/strict');

(async () => {
  const THREE = await import('three');
  const {applyArmorSurface} = await import('../src/armor-surface.js');
  const atlas = new THREE.Texture();
  const armor = new THREE.MeshPhysicalMaterial({
    name:'armor', map:atlas, transparent:true, alphaTest:.5, opacity:.3, depthWrite:false
  });
  armor.roughness = 20;
  const hair = new THREE.MeshStandardMaterial({name:'hair_1_1',transparent:true});
  const scene = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BufferGeometry(),armor);
  const head = new THREE.Mesh(new THREE.BufferGeometry(),hair);
  scene.add(body,head);
  const result = await applyArmorSurface(scene,{
    material:'armor', texture:'unrelated.png', surface:{mode:'tint',color:[.8,1,1.2]}
  });
  assert.notEqual(body.material,armor);
  assert.equal(body.material.map,atlas);
  assert.equal(body.material.transparent,false);
  assert.equal(body.material.alphaTest,0);
  assert.equal(body.material.depthWrite,true);
  assert.equal(body.material.side,THREE.DoubleSide);
  assert.equal(body.material.roughness,.72);
  assert.equal(head.material,hair);
  assert.equal(armor.transparent,true);
  result.dispose();
  console.log('Materiały pancerzy: OK');
})().catch(error => { console.error(error); process.exitCode = 1; });
