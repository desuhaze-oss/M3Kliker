import * as THREE from 'three';

// Eksport BLEND zawiera atlas dopasowany do UV swojej siatki. Tekstury
// klienta mogą mieć inne wyspy UV, więc nie podmieniamy nimi tego atlasu.
export async function applyArmorSurface(model, appearance) {
  const owned = [], copies = new Map();
  const source = appearance?.material?.toLowerCase();
  const tint = appearance?.surface?.mode === 'tint' ? appearance.surface.color : [1,1,1];
  const color = new THREE.Color().setRGB(...tint);

  function prepare(material) {
    if (!material) return material;
    // Włosy mogą używać wycinania. Pozostawiamy ich materiał bez zmian.
    const name = (material.name || '').toLowerCase();
    if (/(^|[_.-])hair([_.-]|$)/i.test(name)) return material;
    if (copies.has(material)) return copies.get(material);
    const copy = material.clone();
    copy.transparent = false;
    copy.opacity = 1;
    copy.alphaTest = 0;
    copy.alphaHash = false;
    copy.alphaToCoverage = false;
    copy.alphaMap = null;
    copy.depthWrite = true;
    copy.depthTest = true;
    copy.side = THREE.DoubleSide;
    if (copy.isMeshPhysicalMaterial) copy.transmission = 0;
    if (copy.isMeshStandardMaterial) {
      // Starsze eksporty mają roughness=20 i domyślną metaliczność 1.
      if (!Number.isFinite(copy.roughness) || copy.roughness > 1 || copy.roughness < 0) {
        copy.roughness = .72;
        copy.metalness = .12;
        if (copy.isMeshPhysicalMaterial) copy.specularIntensity = .45;
      }
      if (source && (name === source || name.startsWith(source + '.'))) {
        // Mnożnik w przestrzeni liniowej zachowuje szczegóły bazowego atlasu.
        copy.color.multiply(color);
      }
    }
    copy.needsUpdate = true;
    copies.set(material,copy);
    owned.push(copy);
    return copy;
  }

  model.traverse(object => {
    if (!object.isMesh) return;
    object.material = Array.isArray(object.material)
      ? object.material.map(prepare) : prepare(object.material);
  });
  return {dispose() { owned.forEach(material => material.dispose()); }};
}
