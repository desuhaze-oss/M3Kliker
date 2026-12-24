import * as THREE from 'three';

// Poświata dotyczy materiału pancerza. Iskry i mgła są osobnymi elementami sceny.
export function createArmorGlow(model, source, rank, scene, epic = false) {
  if (!source || (rank < 4 && !epic)) return null;
  const strength = {value:[0,0,0,0,.07,.17,.34,.55,.72,1.05][rank] || 0};
  const tint = {value:new THREE.Color(rank === 7 ? 0x69cfff : rank === 8 ? 0xffc553 :
    rank >= 9 ? 0xff3120 : 0xe6f1ff)};
  const phase = {value:0}, materials = [];
  model.traverse(object => {
    if (!object.isMesh) return;
    const replace = material => {
      const name = material?.name?.toLowerCase() || '';
      if (!material?.isMeshStandardMaterial || !(name === source.toLowerCase() ||
          name.startsWith(source.toLowerCase() + '.'))) return material;
      const copy = material.clone();
      copy.onBeforeCompile = shader => {
        shader.uniforms.armorTint = tint;
        shader.uniforms.armorStrength = strength;
        shader.uniforms.armorPhase = phase;
        shader.fragmentShader = 'uniform vec3 armorTint;\nuniform float armorStrength;\nuniform float armorPhase;\n' +
          shader.fragmentShader.replace('#include <emissivemap_fragment>', `
            #include <emissivemap_fragment>
            float facing = clamp(dot(normalize(normal),normalize(vViewPosition)),0.0,1.0);
            float rim = pow(1.0-facing,2.4);
            vec3 lightDir = normalize(vec3(sin(armorPhase)*0.7,0.4,1.0));
            float shine = pow(max(dot(reflect(-normalize(vViewPosition),normalize(normal)),lightDir),0.0),28.0);
            totalEmissiveRadiance += armorTint * armorStrength *
              (0.25 + 0.06*sin(armorPhase*2.0)) * (rim + shine);
          `);
      };
      copy.customProgramCacheKey = () => 'vesperfall-armor-refine-v2';
      materials.push(copy);
      return copy;
    };
    object.material = Array.isArray(object.material) ? object.material.map(replace) : replace(object.material);
  });
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(255,255,255,1)');
  gradient.addColorStop(.22,'rgba(255,255,255,.75)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0,0,64,64);
  const soft = new THREE.CanvasTexture(canvas);
  const starCanvas = document.createElement('canvas');
  starCanvas.width = starCanvas.height = 64;
  const star = starCanvas.getContext('2d');
  star.drawImage(canvas,0,0);
  star.fillStyle = 'white'; star.beginPath();
  star.moveTo(32,1); star.lineTo(36,28); star.lineTo(63,32); star.lineTo(36,36);
  star.lineTo(32,63); star.lineTo(28,36); star.lineTo(1,32); star.lineTo(28,28); star.closePath(); star.fill();
  const starMap = new THREE.CanvasTexture(starCanvas);
  const count = rank === 7 ? 12 : rank === 8 ? 32 : rank >= 9 ? 72 : 0;
  let points = null, geometry = null, particleMat = null;
  if (count) {
    geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));
    geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(count*3),3));
    particleMat = new THREE.PointsMaterial({map:starMap, color:tint.value, vertexColors:true,
      size:rank === 7 ? .025 : rank === 8 ? .04 : .06, transparent:true,
      blending:THREE.AdditiveBlending, depthWrite:false});
    points = new THREE.Points(geometry,particleMat);
    points.frustumCulled = false; scene.add(points);
  }
  const mist = [], mistMat = epic ? new THREE.SpriteMaterial({map:soft,color:0x459cff,
    transparent:true,opacity:.10,blending:THREE.AdditiveBlending,depthWrite:false}) : null;
  if (mistMat) for (let i=0;i<16;i++) {
    const sprite = new THREE.Sprite(mistMat);
    sprite.scale.set(.32,.23,1); scene.add(sprite); mist.push(sprite);
  }
  function update(time) {
    const t = time * .001;
    phase.value = t * .8;
    if (points) {
      const p = geometry.attributes.position, c = geometry.attributes.color;
      for (let i=0;i<count;i++) {
        const life = (i/count + t*(.13 + (i%5)*.012)) % 1;
        const angle = i*2.39996 + t*.45;
        p.setXYZ(i,center.x + Math.cos(angle)*size.x*.42,
          bounds.min.y + (.15 + life*.72)*size.y,center.z + Math.sin(angle)*size.z*.5);
        const fade = Math.sin(life*Math.PI);
        c.setXYZ(i,fade,fade,fade);
      }
      p.needsUpdate = c.needsUpdate = true;
    }
    mist.forEach((sprite,i) => {
      const a = i*2.39996 + t*.18, life = (i/16+t*.055)%1;
      sprite.position.set(center.x + Math.cos(a)*size.x*.42,
        bounds.min.y + (.12+life*.72)*size.y,center.z + Math.sin(a)*size.z*.5);
    });
  }
  return {update, dispose() {
    points?.removeFromParent(); geometry?.dispose(); particleMat?.dispose();
    mist.forEach(s => s.removeFromParent()); mistMat?.dispose();
    soft.dispose(); starMap.dispose(); materials.forEach(m => m.dispose());
  }};
}
