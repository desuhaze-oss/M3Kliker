import { createArmorGlow } from './armor-glow.js';
import { applyArmorSurface } from './armor-surface.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// Osobna kopia szkieletu dla każdego podglądu.
const cache = new Map();
function loadModel(id, armorFile = null) {
  if (!CharacterModels.valid(id)) return Promise.reject(new Error('Nieznany model'));
  const key = armorFile || id + '.glb';
  if (cache.has(key)) {
    const existing = cache.get(key);
    cache.delete(key);
    cache.set(key, existing);
  }
  if (!cache.has(key)) {
    const url = armorFile
      ? new URL('../assets/armor-characters/' + armorFile, import.meta.url)
      : new URL('../assets/models/' + id + '.glb', import.meta.url);
    const promise = new GLTFLoader().loadAsync(url.href).catch(error => {
      cache.delete(key);
      throw error;
    });
    cache.set(key, promise);
    // Zachowujemy kilka ostatnich modeli, aby ograniczyć zużycie pamięci.
    if (cache.size > 4) cache.delete(cache.keys().next().value);
  }
  return cache.get(key);
}

class CharacterViewer extends HTMLElement {
  connectedCallback() {
    this.start().catch(error => {
      console.warn('Nie udało się wyświetlić modelu 3D.', error);
      if (this.isConnected) this.classList.add('model-failed');
    });
  }
  async start() {
    const modelId = this.getAttribute('model');
    let equipped = {};
    try { equipped = JSON.parse(this.getAttribute('gear') || '{}'); } catch {}
    const appearance = typeof ArmorModels !== 'undefined' && typeof Equipment !== 'undefined'
      ? ArmorModels.appearance(modelId, equipped.body, Equipment.catalog) : null;
    const armorFile = appearance?.file || null;
    const gltf = await loadModel(modelId, armorFile);
    if (!this.isConnected) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.domElement.setAttribute('aria-label', 'Interaktywny model postaci 3D');
    this.appendChild(renderer.domElement);
    const model = clone(gltf.scene);
    this.surface = await applyArmorSurface(model,appearance);
    if (!this.isConnected) { this.surface.dispose(); return; }
    model.updateMatrixWorld(true);
    model.traverse(object => { if (object.isSkinnedMesh) object.skeleton.update(); });
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 2.2 / Math.max(size.y, 0.01);
    const pivot = new THREE.Group();
    pivot.scale.setScalar(scale);
    pivot.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
    pivot.add(model);
    scene.add(pivot);
    scene.updateMatrixWorld(true);
    this.glow = appearance ? createArmorGlow(model,appearance.material,equipped.armorRank || 0,scene,appearance.epic) : null;
    if (appearance?.approximate) this.setAttribute('data-approximate-armor','true');
    scene.add(new THREE.HemisphereLight(0xffe6c6, 0x777e9d, 2.2));
    const key = new THREE.DirectionalLight(0xffe2b1, 3.2);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9cbcff, 2.4);
    rim.position.set(-3, 3, -4);
    scene.add(rim);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 48),
      new THREE.MeshStandardMaterial({ color: 0x373025, roughness: 0.95, transparent: true, opacity: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.015;
    scene.add(floor);
    this.floor = floor;
    camera.position.set(0, 1.35, 4.7);
    const controls = new OrbitControls(camera, renderer.domElement);
    this.controls = controls;
    controls.target.set(0, 1.1, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 7;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.update();
    const mixer = new THREE.AnimationMixer(model);
    this.mixer = mixer;
    this.model = model;
    const idle = gltf.animations.find(a => /idle|wait/i.test(a.name)) || gltf.animations[0];
    if (idle) mixer.clipAction(idle).play();
    const resize = () => {
      const width = Math.max(1, this.clientWidth), height = Math.max(1, this.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    this.observer = new ResizeObserver(resize);
    this.observer.observe(this);
    resize();
    this.classList.add('model-ready');
    let previous = 0;
    const animate = time => {
      if (!this.isConnected) return;
      const delta = previous ? Math.min((time - previous) / 1000, 0.05) : 0;
      previous = time;
      mixer.update(delta);
      this.glow?.update(time);
      controls.update();
      renderer.render(scene, camera);
      this.frame = requestAnimationFrame(animate);
    };
    this.frame = requestAnimationFrame(animate);
  }
  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.controls?.dispose();
    if (this.mixer && this.model) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.model);
    }
    this.glow?.dispose();
    this.surface?.dispose();
    this.querySelector('.armor-unavailable')?.remove();
    this.floor?.geometry.dispose();
    this.floor?.material.dispose();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer?.domElement.remove();
    this.classList.remove('model-ready');
  }
}
customElements.define('character-viewer', CharacterViewer);

