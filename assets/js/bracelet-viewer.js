// ================================================================
// BRACELET 3D VIEWER
// Premium product showcase using Three.js. Loads /assets/models/bracelet.glb,
// allows mouse-drag rotation, auto-rotates when idle, falls back gracefully to
// a static image when the model or WebGL isn't available.
//
// Usage from main.js:
//   const m = await import('/assets/js/bracelet-viewer.js');
//   m.initBraceletViewer('#bracelet-3d-stage');
// ================================================================
import * as THREE from 'three';
import { OrbitControls }    from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader }       from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader }      from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment }  from 'three/addons/environments/RoomEnvironment.js';

const MODEL_URL = '/assets/models/bracelet.glb?v=20260501d';

// DRACO decoder served from the same jsdelivr CDN as Three.js (CSP-allowed).
// The decoder spawns a Web Worker from a blob: URL, so production CSP must
// allow worker-src 'self' blob: — see _headers.
const DRACO_DECODER_PATH = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/';

export async function initBraceletViewer(stageSelector) {
  const stage = document.querySelector(stageSelector);
  if (!stage) return;
  if (stage.dataset.viewerReady === '1') return;        // idempotent

  const fallback = stage.querySelector('.hero-3d-fallback');
  const hint     = stage.querySelector('.hero-3d-hint');

  // 1. WebGL capability check
  if (!hasWebGL()) {
    console.info('[bracelet-viewer] WebGL not available — keeping fallback image.');
    return;
  }

  // 2. Try to load the .glb. If it's missing or fails, leave the fallback in place.
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_DECODER_PATH);
  loader.setDRACOLoader(draco);
  let gltf;
  try {
    gltf = await loader.loadAsync(MODEL_URL);
  } catch (err) {
    console.info(`[bracelet-viewer] Failed to load ${MODEL_URL}: ${err.message || err} — keeping fallback image.`);
    return;
  }

  stage.dataset.viewerReady = '1';

  // 3. Scene
  const scene = new THREE.Scene();
  // environment is set after pmrem is built (see step 5b)

  // 4. Renderer (transparent — let the page halo/background show through)
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace   = THREE.SRGBColorSpace;
  renderer.toneMapping        = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.4;
  renderer.domElement.classList.add('hero-3d-canvas');
  renderer.domElement.setAttribute('aria-label', 'NAJDA Smart Bracelet — drag to rotate');
  renderer.domElement.setAttribute('role', 'img');
  stage.appendChild(renderer.domElement);

  // 5. Camera — tilted slightly above so the watch face is visible by default
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 1.4, 3.2);

  // 5b. Environment map — gives PBR materials something to reflect.
  //     Without this, metal/glass look flat and dark. RoomEnvironment is a
  //     procedural studio HDRI built into Three.js (no external download).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // 6. Lighting — dark ocean theme: navy ambient, white key, cyan rim, warm amber fill
  const hemi = new THREE.HemisphereLight(0x4a90c2, 0x0a1628, 0.55);
  scene.add(hemi);

  const key  = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2.5, 3, 4);
  scene.add(key);

  const rim  = new THREE.DirectionalLight(0x00b4d8, 1.6);   // cyan rim — the "ocean glow"
  rim.position.set(-3, 1.5, -2.5);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0xf5a25d, 0.35);  // amber fill matches brand accent
  fill.position.set(-1.5, -1, 2);
  scene.add(fill);

  const ambient = new THREE.AmbientLight(0x223a55, 0.4);
  scene.add(ambient);

  // Apply the environment map now that the scene exists
  scene.environment = envTexture;

  // 7. Center, scale, and add the model
  const model = gltf.scene;
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const targetSize = 1.6;
  const scale = targetSize / maxDim;
  model.scale.setScalar(scale);
  model.position.sub(center.multiplyScalar(scale));

  // Tweak materials on every mesh so they react to the stylized lights
  model.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      obj.castShadow = false;
      obj.receiveShadow = false;
      // Slight metallic/roughness pop without completely overriding the asset's PBR
      if ('envMapIntensity' in obj.material) obj.material.envMapIntensity = 1.2;
    }
  });
  scene.add(model);

  // 8. Controls — drag to rotate, no pan/zoom (Apple-style restraint)
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping  = true;
  controls.dampingFactor  = 0.08;
  controls.enablePan      = false;
  controls.enableZoom     = false;
  controls.autoRotate     = true;
  controls.autoRotateSpeed = 0.7;
  controls.minPolarAngle  = Math.PI * 0.05;   // allow near-top-down view of the face
  controls.maxPolarAngle  = Math.PI * 0.95;   // allow near-bottom-up view of the sensors
  controls.rotateSpeed    = 0.7;

  // Pause auto-rotate during interaction; resume after 2.5s of idle
  let idleTimer = null;
  const onStart = () => {
    controls.autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
    stage.classList.add('is-interacted');
  };
  const onEnd = () => {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { controls.autoRotate = true; }, 2500);
  };
  controls.addEventListener('start', onStart);
  controls.addEventListener('end',   onEnd);

  // 9. Sizing — keep the canvas at the stage's actual rendered size
  const fit = () => {
    const w = stage.clientWidth || 400;
    const h = stage.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(stage);

  // 10. Hide the fallback image; reveal the rotate hint
  if (fallback) fallback.style.display = 'none';
  stage.classList.add('is-ready');

  // Auto-hide hint after 4 seconds even without interaction
  setTimeout(() => stage.classList.add('is-interacted'), 4000);

  // 11. Animate — render only while the page is visible (saves CPU)
  let running = true;
  const tick = () => {
    if (!running) return;
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  tick();

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) tick();
  });
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch (e) {
    return false;
  }
}
