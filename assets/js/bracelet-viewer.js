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
  controls.autoRotateSpeed = 0.7;
  controls.minPolarAngle  = Math.PI * 0.05;   // allow near-top-down view of the face
  controls.maxPolarAngle  = Math.PI * 0.95;   // allow near-bottom-up view of the sensors
  controls.rotateSpeed    = 0.7;

  // Mobile detection — touch-only / coarse pointer / narrow viewport.
  // On mobile we disable auto-rotate so the WebGL render loop is event-driven
  // (only renders during user drag + damping). Saves significant battery and
  // dramatically reduces scroll-time GPU pressure that was causing scroll jank.
  const isMobile = window.matchMedia('(hover: none) and (pointer: coarse)').matches
                || window.innerWidth < 768;
  controls.autoRotate = !isMobile;

  // Render-loop state — declared up here so callbacks that fire before
  // step 11 (fit() calls requestRender, ResizeObserver fires immediately)
  // don't trip on the TDZ.
  let running   = true;    // tab visible
  let onScreen  = true;    // stage in viewport
  let scheduled = false;   // a rAF is queued

  // Pause auto-rotate during interaction; resume after 2.5s of idle (desktop only)
  let idleTimer = null;
  const onStart = () => {
    controls.autoRotate = false;
    if (idleTimer) clearTimeout(idleTimer);
    stage.classList.add('is-interacted');
    requestRender();
  };
  const onEnd = () => {
    if (idleTimer) clearTimeout(idleTimer);
    if (!isMobile) {
      idleTimer = setTimeout(() => { controls.autoRotate = true; requestRender(); }, 2500);
    }
  };
  controls.addEventListener('start', onStart);
  controls.addEventListener('end',   onEnd);

  // 9. Sizing — keep the canvas at the stage's actual rendered size.
  // After every resize we paint once unconditionally: on mobile (where
  // autoRotate is off) tick() would otherwise skip the render because
  // controls.update() returns false when nothing's moving, leaving the
  // canvas blank until first user touch.
  const fit = () => {
    const w = stage.clientWidth || 400;
    const h = stage.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(stage);

  // 10. Cross-fade the fallback out (CSS handles the opacity transition off
  //     the .is-ready class on the stage); reveal the rotate hint.
  stage.classList.add('is-ready');
  // Drop the fallback from the DOM after the fade so it can't intercept
  // pointer events or be re-rendered on resize.
  if (fallback) {
    setTimeout(() => { fallback.style.display = 'none'; }, 400);
  }

  // Auto-hide hint after 4 seconds even without interaction
  setTimeout(() => stage.classList.add('is-interacted'), 4000);

  // 11. Render-on-demand animation loop.
  //
  // The previous implementation called requestAnimationFrame every frame
  // forever, which kept the GPU busy even when:
  //   - the canvas was scrolled off-screen
  //   - nothing was actually moving (idle damping settled)
  //   - the user was on mobile with autoRotate disabled
  //
  // Now: we only run rAF while there's actual animation in progress
  // (autoRotate active, user dragging, or damping settling). The loop
  // self-perpetuates while OrbitControls.update() returns true (camera
  // moved); it dies when the scene is fully at rest. requestRender()
  // wakes it back up on user interaction or scroll-into-view.
  function tick() {
    scheduled = false;
    if (!running || !onScreen) return;
    const moved = controls.update();
    if (moved) renderer.render(scene, camera);
    if (controls.autoRotate || moved) {
      scheduled = true;
      requestAnimationFrame(tick);
    }
  }

  function requestRender() {
    if (!scheduled && running && onScreen) {
      scheduled = true;
      requestAnimationFrame(tick);
    }
  }

  // Pause when the stage scrolls out of viewport. This is the single
  // biggest fix for mobile scroll lag — without it the WebGL loop fights
  // the compositor for the GPU even while you're 5 sections below.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      onScreen = e.isIntersecting;
      if (onScreen) requestRender();
    }
  }, { threshold: 0 });
  io.observe(stage);

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) requestRender();
  });

  // Kick off the loop only if there's something to animate (autoRotate on).
  // On mobile (autoRotate off) the initial paint from fit() suffices and the
  // loop stays dormant until user interaction or scroll-into-view.
  if (controls.autoRotate) requestRender();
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
