import * as THREE from 'three';

// Zastępcze elementy podglądu. Docelowe siatki GLB mogą zastąpić te kształty.
export function attachEquipment(model, equipped, catalog) {
  const resources = [];
  model.updateWorldMatrix(true, true);
  const bones = [];
  model.traverse(o => { if (o.isBone) bones.push(o); });
  const find = suffix => bones.find(b => b.name.replace(/[^a-z0-9]/gi,'').toLowerCase().endsWith(suffix));
  const position = b => b.getWorldPosition(new THREE.Vector3());
  function place(boneName, item, shape, offset, scale) {
    const bone = find(boneName);
    if (!bone) return;
    const geometry = shape === 'ring' ? new THREE.TorusGeometry(1, .10, 8, 32)
      : new THREE.SphereGeometry(1, 16, 12);
    const material = new THREE.MeshStandardMaterial({ color: item.color, metalness: .55, roughness: .38 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position(bone)).add(new THREE.Vector3(...offset));
    mesh.scale.set(...scale);
    if (shape === 'ring') mesh.rotation.x = Math.PI / 2;
    mesh.updateMatrixWorld(true);
    bone.attach(mesh);
    resources.push({ mesh, geometry, material });
  }
  for (const [slot,id] of Object.entries(equipped || {})) {
    const item = catalog.find(x => x.id === id);
    if (!item || item.slot !== slot) continue;
    if (slot === 'body') {
      place('spine2',item,'solid',[0,-.08,.055],[.245,.32,.15]);
      for (const side of ['l','r']) place(side+'upperarm',item,'solid',[0,0,0],[.15,.12,.15]);
    } else if (slot === 'head') {
      place('head',item,'solid',[0,.12,-.025],[.16,.13,.16]);
    } else if (slot === 'feet') {
      for (const side of ['l','r']) place(side+'foot',item,'solid',[0,0,.045],[.105,.10,.20]);
    } else if (slot === 'hands' || slot === 'wrist') {
      for (const side of ['l','r']) place(side+(slot === 'hands' ? 'hand' : 'forearm'),item,'solid',[0,0,0],slot === 'hands' ? [.10,.075,.09] : [.08,.085,.085]);
    } else if (slot === 'waist') {
      place('pelvis',item,'ring',[0,.05,0],[.24,.15,.20]);
    } else if (slot === 'neck') {
      place('neck',item,'ring',[0,-.045,0],[.115,.11,.115]);
    } else if (slot === 'ears') {
      place('head',item,'solid',[.145,0,0],[.025,.045,.025]);
      place('head',item,'solid',[-.145,0,0],[.025,.045,.025]);
    } else if (slot === 'charm') {
      place('spine2',item,'solid',[0,.08,.17],[.055,.075,.035]);
    }
  }
  return () => resources.forEach(({mesh,geometry,material}) => {
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
  });
}
