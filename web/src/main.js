import { THREE } from '../assets/vendor.js';
import {
  ZONE_NAMES,
  LODGE_POS,
  CAMP_POS,
  OFFROAD_POS,
  SUMMIT_POS,
  EASTPEAK_POS,
  WINDMILL_POS,
  HARBOR_CX,
  HARBOR_Z,
  NORTH_BRIDGE_CX,
  NORTH_BRIDGE_Z,
  SOUTH_BRIDGE_CX,
  SOUTH_BRIDGE_Z,
  FORD_CX,
  FORD_Z,
  GATE_X,
  GATE_Z,
  VALLEY_LIMIT_X,
  VALLEY_LIMIT_Z,
  CITY_MAX_X,
  JUNGLE_MIN_X,
  JUNGLE_MAX_X,
  JUNGLE_GATE_X,
  JUNGLE_GATE_Z,
  RUDRAKSH_WALL_X,
  RUDRAKSH_WALL_Z,
  DINO_MIN_X,
  DINO_MAX_X,
  DINO_GATE_X,
  DINO_GATE_Z,
  BEACH_MIN_X,
  BEACH_MAX_X,
  BEACH_GATE_X,
  BEACH_GATE_Z,
  BEACH_WATER_X,
  XMAS_MIN_X,
  XMAS_MAX_X,
  XMAS_GATE_X,
  XMAS_GATE_Z,
  MIX_MIN_X,
  MIX_MAX_X,
  MIX_GATE_X,
  MIX_GATE_Z,
  MIX_COLS,
  MIX_ROWS,
  MIX_BIOME_GRID,
  MIX_ROAD_XS,
  MIX_ROAD_ZS,
  PLAYABLE_LIMIT_X_MIN,
  PLAYABLE_LIMIT_X,
  PLAYABLE_LIMIT_Z,
  CITY_ROAD_XS,
  CITY_ROAD_ZS,
  CITY_SUB_XS,
  CITY_SUB_ZS,
  CITY_PLAZA_CX,
  CITY_PLAZA_CZ,
  CENTRAL_PARK,
  CITY_LAKE,
  CITY_BRIDGE_ZS,
  cityRiverCenterX,
  cityRiverHalfWidth,
  riverCenterX,
  riverHalfWidth,
  createWorldData,
  createColliderGrid,
} from './worldData.js';
import { VEHICLES, SKY_PRESETS, GFX_PRESETS } from './vehiclesData.js';
import { loadAllTextures } from './textures.js';
import { createSkySystem } from './skySystem.js';
import { buildWorld } from './worldBuilder.js';
import { buildJaaliAndGate } from './jaaliGate.js';
import { buildHorizonCity } from './cityBuilder.js';
import { buildDinoPark } from './dinoPark.js';
import { buildPyramidBeach } from './pyramidBeach.js';
import { buildChristmasLand } from './christmasLand.js';
import { buildMixLand } from './mixLand.js';
import { createPedestrianSystem } from './pedestrians.js';
import { createAnimalSystem } from './animals.js';
import { buildWatercraft } from './watercraft.js';
import { buildVegetation } from './vegetation.js';
import { createVehicleFactory } from './vehicles.js';
import { createParticleSystem } from './particles.js';
import { createAudioSystem } from './audio.js';
import { createNetClient } from './netClient.js';
import { initPwa } from './pwa.js';

const SURF_LABELS = ['ASPHALT', 'TIMBER', 'GRAVEL', 'GRASS', 'SAND', 'ROCK', 'SNOW', 'WATER'];

const LANDMARKS = [
  { name: 'GRAND BRIDGE', tag: 'START', x: NORTH_BRIDGE_CX - 135, z: NORTH_BRIDGE_Z, yaw: Math.PI * 0.5 },
  { name: 'EMERALD ALPINE LAKE', tag: 'LAKE', x: 65, z: 18, yaw: -Math.PI * 0.5 },
  { name: 'CLOUDCREST MTN CITY', tag: 'MTN CITY', x: SUMMIT_POS.x - 16, z: SUMMIT_POS.z + 32, yaw: -0.7 },
  { name: 'EASTPEAK RIDGE CITY', tag: 'MTN CITY', x: EASTPEAK_POS.x - 18, z: EASTPEAK_POS.z + 30, yaw: -0.5 },
  { name: 'GRAND CITY GATE', tag: 'GATE', x: GATE_X - 58, z: GATE_Z, yaw: Math.PI * 0.5 },
  { name: 'FOUNTAIN PLAZA', tag: 'CIVIC', x: CITY_PLAZA_CX - 54, z: CITY_PLAZA_CZ, yaw: Math.PI * 0.5 },
  { name: 'WATERFALL TERRACE', tag: 'PARK', x: CITY_LAKE.cx, z: CITY_LAKE.cz - CITY_LAKE.rz - 18, yaw: 0 },
  { name: 'CENTRAL PARK LAKE', tag: 'PARK', x: CITY_LAKE.cx, z: CITY_LAKE.cz + CITY_LAKE.rz + 135, yaw: 0 },
  { name: 'DOWNTOWN TOWERS', tag: 'CITY', x: 3560, z: 180, yaw: Math.PI * 0.5 },
  { name: 'OLD BAZAAR MARKET', tag: 'SHOPS', x: 2400, z: 1380, yaw: Math.PI * 0.5 },
  { name: 'BAYFRONT BRIDGE', tag: 'BRIDGE', x: 4920, z: 180, yaw: Math.PI * 0.5 },
  { name: 'TECH EXPRESSWAY', tag: 'FAST', x: 6460, z: 180, yaw: Math.PI * 0.5 },
  { name: 'GIANT JUNGLE GATE', tag: 'GATE', x: JUNGLE_GATE_X - 54, z: JUNGLE_GATE_Z, yaw: Math.PI * 0.5 },
  { name: 'EMERALD JUNGLE', tag: 'SAFARI', x: 9240, z: 180, yaw: Math.PI * 0.5 },
  { name: 'RUDRAKSH MONUMENT', tag: 'TRIBUTE', x: RUDRAKSH_WALL_X - 36, z: RUDRAKSH_WALL_Z - 26, yaw: Math.PI * 0.5 },
  { name: 'DINOSAUR PARK GATE', tag: 'GATE', x: DINO_GATE_X - 54, z: DINO_GATE_Z, yaw: Math.PI * 0.5 },
  { name: 'DINOSAUR LAND', tag: 'DINO', x: 13400, z: 180, yaw: Math.PI * 0.5 },
  { name: 'SUNSET BEACH GATE', tag: 'GATE', x: BEACH_GATE_X - 54, z: BEACH_GATE_Z, yaw: Math.PI * 0.5 },
  { name: 'PYRAMID BEACH & STUNTS', tag: 'GOA', x: 19450, z: 180, yaw: Math.PI * 0.5 },
  { name: 'BEACH STUNT ARENA', tag: 'STUNT', x: 20480, z: 320, yaw: Math.PI * 0.5 },
  { name: 'SWIMMABLE OCEAN', tag: 'SWIM', x: BEACH_WATER_X - 35, z: 180, yaw: Math.PI * 0.5 },
  { name: 'CHRISTMAS LAND GATE', tag: 'GATE', x: XMAS_GATE_X - 58, z: XMAS_GATE_Z, yaw: Math.PI * 0.5 },
  { name: 'CHRISTMAS WONDERLAND', tag: 'XMAS', x: 25310, z: 180, yaw: Math.PI * 0.5 },
  { name: 'ICE-SKATING RINK', tag: 'ICE', x: 27400, z: -65, yaw: 0 },
  { name: 'NORTH POLE PALACE', tag: 'PALACE', x: 30220, z: 180, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND GATE', tag: 'GATE', x: MIX_GATE_X - 58, z: MIX_GATE_Z, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND: DINO ZONE', tag: 'MIX', x: 34120, z: 180, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND: CITY CORE', tag: 'MIX', x: 36120, z: 180, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND: DESERT CANYON', tag: 'MIX', x: 38120, z: 180, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND: VOLCANO', tag: 'MIX', x: 34120, z: -1900, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND: SAKURA GROVE', tag: 'MIX', x: 38120, z: -1900, yaw: Math.PI * 0.5 },
  { name: 'MIX LAND: AUTUMN GROVE', tag: 'MIX', x: 36120, z: 1920, yaw: Math.PI * 0.5 },
  { name: 'EMERALD ESTATES', tag: 'NORTH', x: 2940, z: -2160, yaw: Math.PI * 0.5 },
  { name: 'HARBOR PIER & SHIPS', tag: 'LAKE', x: HARBOR_CX + 10, z: HARBOR_Z, yaw: -Math.PI * 0.5 },
  { name: 'ALPINE LODGE & FUEL', tag: 'CAFE', x: LODGE_POS.x + 2, z: LODGE_POS.z + 14, yaw: Math.PI * 0.5 },
  { name: 'REDWOOD OFF-ROAD PARK', tag: 'RALLY', x: OFFROAD_POS.x + 85, z: OFFROAD_POS.z - 20, yaw: Math.PI },
  { name: 'PINE RIDGE CAMPGROUND', tag: 'CAMP', x: CAMP_POS.x + 12, z: CAMP_POS.z + 14, yaw: 0.4 },
  { name: 'SHALLOW RIVER FORD', tag: 'SPLASH', x: FORD_CX - 55, z: FORD_Z, yaw: Math.PI * 0.5 },
  { name: 'SOUTH ARCH BRIDGE', tag: 'BRIDGE', x: SOUTH_BRIDGE_CX - 108, z: SOUTH_BRIDGE_Z, yaw: Math.PI * 0.5 },
  { name: 'WINDMILL RIDGE', tag: 'VIEW', x: WINDMILL_POS.x - 16, z: WINDMILL_POS.z + 18, yaw: -1.1 },
];

const canvas = document.getElementById('game-canvas');
const impactFlash = document.getElementById('impact-flash');
const loadingScreen = document.getElementById('loading-screen');
const loadingBar = document.getElementById('loading-bar');
const loadingStatus = document.getElementById('loading-status');
const hud = document.getElementById('hud');
const speedEl = document.getElementById('hud-speed');
const gearEl = document.getElementById('hud-gear');
const rpmArc = document.getElementById('hud-rpm-arc');
const zoneEl = document.getElementById('hud-zone');
const surfEl = document.getElementById('hud-surf');
const minimapCtx = document.getElementById('minimap').getContext('2d');
const mapViewport = document.getElementById('map-viewport');
const worldMapCanvas = document.getElementById('worldmap-canvas');
const worldMapCtx = worldMapCanvas.getContext('2d');
const worldMapClouds = document.getElementById('worldmap-clouds');
const worldMapCloudsCtx = worldMapClouds.getContext('2d');
const worldMapOverlay = document.getElementById('worldmap-overlay');
const worldMapOverlayCtx = worldMapOverlay.getContext('2d');
const mapZoomLabel = document.getElementById('map-zoom-label');
const npcToggleBtn = document.getElementById('btn-npc-toggle');
const npcDot = document.getElementById('npc-dot');
const lblNpc = document.getElementById('label-npc');
const animalToggleBtn = document.getElementById('btn-animal-toggle');
const animalDot = document.getElementById('animal-dot');
const lblAnimal = document.getElementById('label-animal');
const snowToggleBtn = document.getElementById('btn-snow-toggle');
const snowDot = document.getElementById('snow-dot');
const lblSnow = document.getElementById('label-snow');

const lblCam = document.getElementById('label-camera');
const lblTime = document.getElementById('label-time');
const lblCar = document.getElementById('label-car');
const tagCar = document.getElementById('tag-car');
const lblLights = document.getElementById('label-lights');
const lblGfx = document.getElementById('label-gfx');
const lblAudio = document.getElementById('label-audio');
const lblServer = document.getElementById('label-server');
const srvDot = document.getElementById('srv-dot');

const creditsModal = document.getElementById('credits-modal');
const mapModal = document.getElementById('map-modal');
const serverModal = document.getElementById('server-modal');
const speedModal = document.getElementById('speed-modal');
const speedoBtn = document.getElementById('speedo-btn');
const hudLimBadge = document.getElementById('hud-lim-badge');
const speedLimVal = document.getElementById('speed-lim-val');
const speedLimSlider = document.getElementById('speed-lim-slider');
const droneAltGroup = document.getElementById('drone-alt-group');
const leftSteerGroup = document.getElementById('touch-left-controls');
const humanJoystick = document.getElementById('human-joystick');
const joystickKnob = document.getElementById('joystick-knob');
const sitBtn = document.getElementById('btn-sit');
const handbrakeBtn = document.getElementById('btn-handbrake');
const RUN_SVG = '<svg class="run-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fde68a" d="M13.5 5.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm-3.6 13.4 1-4.4 2.1 2v6h2v-7.5l-2.1-2 .6-3c1.3 1.5 3.3 2.5 5.5 2.5v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6a2 2 0 0 0-1.7-1c-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7-1.6 8.1-4.9-1-.4 2 7 .9z"/></svg>';
const serverUrlInput = document.getElementById('server-url-input');
const serverModalStatus = document.getElementById('server-modal-status');

function setProgress(pct, msg) {
  loadingBar.style.width = `${pct}%`;
  loadingStatus.textContent = msg;
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let gfxIdx = 2; // HIGH default (0=ULTRA HIGH, 1=ULTRA, 2=HIGH, 3=MED, 4=LOW, 5=ULTRA LOW)
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, GFX_PRESETS[gfxIdx].dprCap));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = GFX_PRESETS[gfxIdx].shadows !== false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = SKY_PRESETS[0].exposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 11500);

// Half-res UnrealBloomPass for silky-smooth SUNSET & NIGHT glow!
const composer = new THREE.EffectComposer(renderer);
composer.addPass(new THREE.RenderPass(scene, camera));
const bloomPass = new THREE.UnrealBloomPass(
  new THREE.Vector2(Math.max(1, Math.round(window.innerWidth * 0.5)), Math.max(1, Math.round(window.innerHeight * 0.5))),
  SKY_PRESETS[0].bloomStrength,
  0.22,
  SKY_PRESETS[0].bloomThreshold
);
composer.addPass(bloomPass);
composer.addPass(new THREE.OutputPass());

function damp(a, b, rate, dt) {
  return THREE.MathUtils.lerp(a, b, 1 - Math.exp(-rate * dt));
}

(async function boot() {
  initPwa();
  setProgress(12, 'Loading ultra-realistic PBR sandstone, pavers, wood & snow...');
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = await loadAllTextures(maxAniso);

  setProgress(26, 'Baking HDRI sky & atmospheric reflections...');
  const sky = createSkySystem(renderer, scene);
  await sky.applyPreset(0);
  sky.setShadowMapSize(GFX_PRESETS[gfxIdx].shadowSize);

  setProgress(38, 'Building alpine valley, Horizon Metropolis, Dino Park & Pyramid Beach...');
  const worldData = createWorldData();
  const colliders = createColliderGrid(48);
  const worldView = buildWorld(scene, tex, sky, worldData, colliders);
  const jaaliGate = buildJaaliAndGate(scene, tex, worldData, colliders);

  setProgress(52, 'Growing realistic branching EzTree forests & rock colliders...');
  const vegetation = await buildVegetation(scene, worldData, tex, colliders, GFX_PRESETS[gfxIdx].grassRatio);
  worldView.upgradeMountainTrees(vegetation.treeAssets && vegetation.treeAssets.pineMed);
  const cityView = buildHorizonCity(scene, tex, worldData, colliders, maxAniso, vegetation.treeAssets, sky, worldView.mountainCanopySpots);
  const dinoPark = buildDinoPark(scene, tex, colliders, vegetation.treeAssets);
  const pyramidBeach = buildPyramidBeach(scene, tex, sky, colliders);
  const christmasLand = buildChristmasLand(scene, tex, colliders);
  const mixLand = buildMixLand(scene, tex, colliders);

  setProgress(70, 'Loading Monumental Gates, Realms & Mix Land...');
  const sharedDraco = new THREE.DRACOLoader();
  sharedDraco.setDecoderPath('./draco/');
  const sharedGltf = new THREE.GLTFLoader();
  sharedGltf.setDRACOLoader(sharedDraco);

  const pedestrians = createPedestrianSystem(scene, sharedGltf, cityView.pedestrianAnchors);
  const animals = createAnimalSystem(scene, sharedGltf, worldData);

  const vehFactory = createVehicleFactory(scene, tex);
  await Promise.all([
    vehFactory.preload(),
    worldView.loadProps(),
    jaaliGate.loadGateModel(sharedGltf),
    cityView.loadCityModels(sharedGltf),
    dinoPark.loadAssets(sharedGltf),
    pyramidBeach.loadAssets(sharedGltf),
    christmasLand.loadAssets(sharedGltf),
    mixLand.loadAssets(sharedGltf),
  ]);
  const watercraft = buildWatercraft(scene, tex, worldData, vehFactory);
  const traffic = vehFactory.createTrafficRenderer(42);
  const particles = createParticleSystem(scene, tex);
  const audio = createAudioSystem();

  let skyIdx = 0;
  let lightsMode = 'AUTO';
  let carIdx = 0;
  let camModeIdx = 0;
  const CAM_MODES = ['CHASE', 'FAR', 'HOOD', 'ORBIT'];
  let orbitYaw = 0.55;
  let orbitPitch = 0.22;
  let dragging = false;
  const dragPrev = { x: 0, y: 0 };

  let lastIsHumanUI = null;
  let nearSeat = null;
  let lastSitVisible = false;
  let lastSeatedState = false;
  const playerVehicles = new Map();
  const seenIds = new Set();
  function ensureVehicle(id, idx, isMe) {
    const wrapped = ((idx % VEHICLES.length) + VEHICLES.length) % VEHICLES.length;
    const existing = playerVehicles.get(id);
    if (existing && existing.carIdx === wrapped) return existing.veh;
    if (existing) scene.remove(existing.veh.root);
    const spec = VEHICLES[wrapped];
    const veh = vehFactory.createPlayerVehicle(spec, isMe);
    scene.add(veh.root);
    playerVehicles.set(id, { veh, carIdx: wrapped });
    if (isMe) {
      carIdx = wrapped;
      lblCar.textContent = spec.name;
      const isDrone = spec.model === 'drone';
      const isBoat = spec.model === 'boat';
      const isShip = spec.model === 'ship';
      const isHuman = spec.model === 'human';
      tagCar.textContent = isHuman ? 'WALK' : isDrone ? 'MODE' : isShip ? 'SHIP' : isBoat ? 'BOAT' : 'CAR';
      droneAltGroup.classList.toggle('hidden-el', !isDrone);
      handbrakeBtn.classList.toggle('hidden-el', isDrone || isBoat || isShip);
      if (isHuman !== lastIsHumanUI) {
        lastIsHumanUI = isHuman;
        leftSteerGroup.classList.toggle('hidden-el', isHuman);
        humanJoystick.classList.toggle('hidden-el', !isHuman);
        handbrakeBtn.innerHTML = isHuman ? RUN_SVG : 'DRIFT';
        handbrakeBtn.setAttribute('aria-label', isHuman ? 'Run' : 'Drift');
        if (!isHuman) sitBtn.classList.add('hidden-el');
      }
    }
    return veh;
  }

  let speedLimitKmh = 400;
  let camShake = 0;
  let flashTimer = 0;
  const camTarget = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  const camPosSmooth = new THREE.Vector3(NORTH_BRIDGE_CX - 146, 9.0, NORTH_BRIDGE_Z);
  const camLookSmooth = new THREE.Vector3(NORTH_BRIDGE_CX - 126, 6.0, NORTH_BRIDGE_Z);
  const playerPos = new THREE.Vector3(NORTH_BRIDGE_CX - 138, 6.0, NORTH_BRIDGE_Z);
  let lastFov = 58;

  const net = createNetClient({
    onStatus(status, mode, url, rtt, msg) {
      srvDot.className = 'srv-dot';
      if (status === 'connected') {
        srvDot.classList.add('on');
        if (mode === 'local') {
          lblServer.textContent = '120HZ';
          serverModalStatus.textContent = 'Built-in 120Hz physics active — offline ready.';
        } else {
          lblServer.textContent = rtt == null ? 'ON' : `${rtt}ms`;
          serverModalStatus.textContent = `Connected to ${url}`;
        }
      } else if (status === 'connecting') {
        srvDot.classList.add('wait');
        lblServer.textContent = '...';
        serverModalStatus.textContent = msg || 'Connecting...';
      } else {
        lblServer.textContent = 'OFF';
        serverModalStatus.textContent = msg || `Disconnected (${url})`;
      }
    },
    onWelcome() {
      serverModal.classList.add('hidden');
      net.sendColliders(colliders.list);
      net.sendAction('car', { idx: carIdx });
      net.sendAction('speedLimit', { kmh: speedLimitKmh });
    },
    onEvent(ev) {
      if (ev.type === 'collision') {
        audio.playCollision(ev.m, ev.i);
        particles.spawnImpact(ev.x, ev.y, ev.z, ev.m, ev.i);
        if (ev.m !== 3) {
          camShake = Math.min(1.0, camShake + ev.i * 0.85);
          if (ev.i > 0.25) {
            flashTimer = 0.14;
            impactFlash.style.opacity = String(Math.min(0.85, ev.i * 0.9));
          }
        }
      } else if (ev.type === 'skid') {
        const pv = playerVehicles.get(net.getPlayerId());
        const hw = pv ? pv.veh.halfWidth : 1.0;
        particles.spawnSkidPair(ev.x - Math.sin(ev.yaw) * 1.3, ev.y, ev.z - Math.cos(ev.yaw) * 1.3, ev.yaw, hw * 0.82);
      }
    },
  });
  serverUrlInput.value = net.getServerUrl();
  net.startDefault();

  // Controls
  const keys = new Set();
  const touch = { left: false, right: false, gas: false, brake: false, drift: false, up: false, down: false, jx: 0, jz: 0 };
  let audioBootQueued = false;
  function deferAudioInit() {
    if (audioBootQueued) return;
    audioBootQueued = true;
    setTimeout(() => { try { audio.init(); } catch { /* ignore */ } }, 0);
  }
  function syncInput(force = false) {
    net.sendInput({
      left: keys.has('KeyA') || keys.has('ArrowLeft') || touch.left,
      right: keys.has('KeyD') || keys.has('ArrowRight') || touch.right,
      gas: keys.has('KeyW') || keys.has('ArrowUp') || touch.gas,
      brake: keys.has('KeyS') || keys.has('ArrowDown') || touch.brake,
      drift: keys.has('Space') || touch.drift,
      up: keys.has('KeyE') || keys.has('ShiftLeft') || touch.up,
      down: keys.has('KeyQ') || keys.has('ControlLeft') || touch.down,
      jx: touch.jx,
      jz: touch.jz,
    }, force);
  }
  function setJoystickVisual(jx, jz) {
    const maxR = Math.max(20, (humanJoystick.clientWidth || 112) * 0.30);
    joystickKnob.style.transform = `translate3d(${(jx * maxR).toFixed(1)}px, ${(-jz * maxR).toFixed(1)}px, 0)`;
    humanJoystick.classList.toggle('active', Math.hypot(jx, jz) > 0.08);
  }
  function applyJoystickClient(clientX, clientY) {
    const rect = humanJoystick.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(24, rect.width * 0.36);
    let dx = (clientX - cx) / maxR;
    let dy = -(clientY - cy) / maxR; // screen up => +jz forward
    const mag = Math.hypot(dx, dy);
    if (mag > 1) { dx /= mag; dy /= mag; }
    touch.jx = mag < 0.08 ? 0 : dx;
    touch.jz = mag < 0.08 ? 0 : dy;
    setJoystickVisual(touch.jx, touch.jz);
    syncInput(true);
  }
  function resetJoystick() {
    touch.jx = 0; touch.jz = 0;
    setJoystickVisual(0, 0);
    syncInput(true);
  }
  let joyTouchId = null;
  let joyPtrId = null;
  humanJoystick.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (joyTouchId === null && e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
      applyJoystickClient(t.clientX, t.clientY);
      deferAudioInit();
    }
  }, { passive: false });
  humanJoystick.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) { applyJoystickClient(t.clientX, t.clientY); break; }
    }
  }, { passive: false });
  const endJoyTouch = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) { joyTouchId = null; resetJoystick(); break; }
    }
  };
  humanJoystick.addEventListener('touchend', endJoyTouch, { passive: false });
  humanJoystick.addEventListener('touchcancel', endJoyTouch, { passive: false });
  humanJoystick.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    joyPtrId = e.pointerId;
    try { humanJoystick.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    applyJoystickClient(e.clientX, e.clientY);
    deferAudioInit();
  });
  humanJoystick.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.pointerId !== joyPtrId) return;
    applyJoystickClient(e.clientX, e.clientY);
  });
  const endJoyPtr = (e) => {
    if (e.pointerType === 'touch' || e.pointerId !== joyPtrId) return;
    joyPtrId = null;
    resetJoystick();
  };
  humanJoystick.addEventListener('pointerup', endJoyPtr);
  humanJoystick.addEventListener('pointercancel', endJoyPtr);
  function triggerSitToggle() {
    if (lastSeatedState) {
      net.sendAction('stand');
    } else if (nearSeat) {
      net.sendAction('sit', { x: nearSeat.x, y: nearSeat.y, z: nearSeat.z, yaw: nearSeat.yaw });
    }
  }
  sitBtn.addEventListener('click', (e) => { e.stopPropagation(); triggerSitToggle(); });
  function bindTouch(el, prop) {
    if (!el) return;
    const activeTouches = new Set();
    const activePointers = new Set();
    let mouseDown = false;
    const update = (force = true) => {
      const on = activeTouches.size > 0 || activePointers.size > 0 || mouseDown;
      if (touch[prop] !== on) {
        touch[prop] = on;
        el.classList.toggle('active', on);
      }
      syncInput(force);
    };
    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) activeTouches.add(t.identifier);
      update(true);
      deferAudioInit();
    }, { passive: false });
    const touchEnd = (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) activeTouches.delete(t.identifier);
      update(true);
    };
    el.addEventListener('touchend', touchEnd, { passive: false });
    el.addEventListener('touchcancel', touchEnd, { passive: false });
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return; // Already handled with zero delay by touchstart!
      e.preventDefault();
      activePointers.add(e.pointerId);
      update(true);
      deferAudioInit();
    });
    const ptrUp = (e) => {
      if (e.pointerType === 'touch') return;
      activePointers.delete(e.pointerId);
      update(true);
    };
    el.addEventListener('pointerup', ptrUp);
    el.addEventListener('pointercancel', ptrUp);
    el.addEventListener('pointerleave', ptrUp);
    el.addEventListener('mousedown', (e) => { if (e.button === 0) { mouseDown = true; update(true); deferAudioInit(); } });
    window.addEventListener('mouseup', () => { if (mouseDown) { mouseDown = false; update(true); } });
  }
  bindTouch(document.getElementById('btn-steer-left'), 'left');
  bindTouch(document.getElementById('btn-steer-right'), 'right');
  bindTouch(document.getElementById('btn-gas'), 'gas');
  bindTouch(document.getElementById('btn-brake'), 'brake');
  bindTouch(handbrakeBtn, 'drift');
  bindTouch(document.getElementById('btn-alt-up'), 'up');
  bindTouch(document.getElementById('btn-alt-down'), 'down');

  canvas.addEventListener('pointerdown', (e) => { audio.init(); dragging = true; dragPrev.x = e.clientX; dragPrev.y = e.clientY; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragPrev.x;
    const dy = e.clientY - dragPrev.y;
    dragPrev.x = e.clientX; dragPrev.y = e.clientY;
    if (CAM_MODES[camModeIdx] === 'ORBIT') {
      orbitYaw -= dx * 0.008;
      orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.006, 0.04, 0.95);
    }
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  const cycleCam = () => { camModeIdx = (camModeIdx + 1) % CAM_MODES.length; lblCam.textContent = CAM_MODES[camModeIdx]; };
  const cycleSky = async () => {
    skyIdx = (skyIdx + 1) % SKY_PRESETS.length;
    const p = await sky.applyPreset(skyIdx);
    lblTime.textContent = p.label;
    bloomPass.strength = p.bloomStrength;
    bloomPass.threshold = p.bloomThreshold;
  };
  const cycleCar = () => { carIdx = (carIdx + 1) % VEHICLES.length; net.sendAction('car', { idx: carIdx }); };
  const cycleLights = () => { lightsMode = lightsMode === 'AUTO' ? 'ON' : lightsMode === 'ON' ? 'OFF' : 'AUTO'; lblLights.textContent = lightsMode; };
  const cycleGfx = () => {
    gfxIdx = (gfxIdx + 1) % GFX_PRESETS.length;
    const g = GFX_PRESETS[gfxIdx];
    lblGfx.textContent = g.label;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, g.dprCap));
    renderer.shadowMap.enabled = g.shadows !== false;
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.resolution.set(Math.max(1, Math.round(window.innerWidth * 0.5)), Math.max(1, Math.round(window.innerHeight * 0.5)));
    sky.setShadowMapSize(g.shadowSize);
    vegetation.setGrassRatio(g.grassRatio);
    cityView.setDistMult(g.distMult || 1.0);
    pedestrians.setDistMult(g.distMult || 1.0);
    animals.setDistMult(g.distMult || 1.0);
  };
  const toggleAudio = () => { audio.init(); lblAudio.textContent = audio.setEnabled(!audio.isEnabled()) ? 'ON' : 'OFF'; };
  const resetCar = () => net.sendAction('reset');

  // Interactive World Map & Fast Travel
  const landmarkListEl = document.getElementById('landmark-list');
  for (const lm of LANDMARKS) {
    const btn = document.createElement('button');
    btn.className = 'landmark-btn';
    btn.innerHTML = `<span>${lm.name}</span><span class="landmark-tag">${lm.tag}</span>`;
    btn.addEventListener('click', () => {
      net.sendAction('teleport', { x: lm.x, z: lm.z, yaw: lm.yaw });
      mapModal.classList.add('hidden');
    });
    landmarkListEl.appendChild(btn);
  }
  // Human NPC Toggle (lazy-loads 16 realistic human 3D models on first enable!)
  async function setHumansEnabled(on) {
    npcToggleBtn.classList.add('loading');
    lblNpc.textContent = on ? 'LOADING...' : 'HUMANS: OFF';
    npcDot.className = on ? 'srv-dot wait' : 'srv-dot';
    const active = await pedestrians.setEnabled(on);
    npcToggleBtn.classList.remove('loading');
    npcToggleBtn.classList.toggle('on', active);
    npcDot.className = active ? 'srv-dot on' : 'srv-dot';
    lblNpc.textContent = active ? 'HUMANS: ON' : 'HUMANS: OFF';
    return active;
  }
  npcToggleBtn.addEventListener('click', () => { setHumansEnabled(!pedestrians.isEnabled()); });

  // Wildlife Animal Toggle (lazy-loads 16 realistic 3D animals on first enable!)
  async function setAnimalsEnabled(on) {
    animalToggleBtn.classList.add('loading');
    lblAnimal.textContent = on ? 'LOADING...' : 'ANIMALS: OFF';
    animalDot.className = on ? 'srv-dot wait' : 'srv-dot';
    const active = await animals.setEnabled(on);
    animalToggleBtn.classList.remove('loading');
    animalToggleBtn.classList.toggle('on', active);
    animalDot.className = active ? 'srv-dot on' : 'srv-dot';
    lblAnimal.textContent = active ? 'ANIMALS: ON' : 'ANIMALS: OFF';
    return active;
  }
  animalToggleBtn.addEventListener('click', () => { setAnimalsEnabled(!animals.isEnabled()); });

  // Snowfall toggle inside Map & Menu (ultra-realistic 3D drifting snow in Christmas Land!)
  function setSnowfallEnabled(on) {
    const active = christmasLand.setSnowfall(on);
    snowToggleBtn.classList.toggle('on', active);
    snowDot.className = active ? 'srv-dot on' : 'srv-dot';
    lblSnow.textContent = active ? 'SNOW: ON' : 'SNOW: OFF';
    return active;
  }
  snowToggleBtn.addEventListener('click', () => { setSnowfallEnabled(!christmasLand.isSnowfallEnabled()); });

  // High-quality looping Jingle Bells BGM — starts automatically inside Christmas Land and loops continuously!
  const jingleBgm = new Audio('./assets/jingle_bells.mp3');
  jingleBgm.loop = true;
  jingleBgm.preload = 'auto';
  jingleBgm.volume = 0.56;
  let jingleWantPlay = false;
  function updateJingleBgm(inXmas) {
    const shouldPlay = inXmas && audio.isEnabled();
    if (shouldPlay && (!jingleWantPlay || jingleBgm.paused)) {
      jingleWantPlay = true;
      jingleBgm.play().catch(() => { /* unlocked on next user interaction */ });
    } else if (!shouldPlay && jingleWantPlay) {
      jingleWantPlay = false;
      jingleBgm.pause();
    }
  }
  window.addEventListener('pointerdown', () => {
    if (jingleWantPlay && jingleBgm.paused) jingleBgm.play().catch(() => {});
  }, { passive: true });

  // Interactive Satellite World Map state (real top-down 3D render + cloud-blur zoom!)
  const mapCam = new THREE.PerspectiveCamera(26, 920 / 680, 60, 110000);
  let mapZoom = 1.0; // 1.0 = full 7-zone world under soft clouds, 2.0..24.0 = crystal-clear street/roof 3D top view
  let mapCenterX = 19900;
  let mapCenterZ = 0;
  let mapDirty = true;
  let mapCloudsT = 0;
  let mapDragging = false;
  let mapMoved = false;
  const mapDragStart = { x: 0, y: 0, cx: 0, cz: 0 };
  const activeMapPointers = new Map();
  let pinchStartDist = 0;
  let pinchStartZoom = 1.0;

  const openMap = () => {
    mapDirty = true;
    renderSatelliteMap();
    drawMapClouds();
    drawWorldMap();
    mapModal.classList.remove('hidden');
  };

  function getMapVisibleSpan() {
    // At zoom=1.0, fit full 7-zone world (-1120..41120) with generous side margins!
    const baseSpanW = (PLAYABLE_LIMIT_X - PLAYABLE_LIMIT_X_MIN) + 5200;
    const spanW = baseSpanW / mapZoom;
    const spanH = spanW * (680 / 920);
    return { spanW, spanH };
  }
  function clampMapCenter() {
    mapCenterX = Math.max(PLAYABLE_LIMIT_X_MIN - 200, Math.min(PLAYABLE_LIMIT_X + 200, mapCenterX));
    mapCenterZ = Math.max(-PLAYABLE_LIMIT_Z - 200, Math.min(PLAYABLE_LIMIT_Z + 200, mapCenterZ));
  }
  function setMapZoom(nextZoom, cx = mapCenterX, cz = mapCenterZ) {
    mapZoom = Math.max(1.0, Math.min(24.0, nextZoom));
    mapCenterX = cx; mapCenterZ = cz;
    clampMapCenter();
    mapZoomLabel.textContent = `${mapZoom.toFixed(1)}×`;
    mapDirty = true;
    if (!mapModal.classList.contains('hidden')) {
      renderSatelliteMap();
      drawMapClouds();
      drawWorldMap();
    }
  }
  const mapZoomControls = document.getElementById('map-zoom-controls');
  if (mapZoomControls) {
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click'].forEach((ev) => {
      mapZoomControls.addEventListener(ev, (e) => e.stopPropagation());
    });
  }
  document.getElementById('btn-map-zoom-in').addEventListener('click', (e) => { e.stopPropagation(); setMapZoom(mapZoom * 1.45); });
  document.getElementById('btn-map-zoom-out').addEventListener('click', (e) => { e.stopPropagation(); setMapZoom(mapZoom / 1.45); });
  document.getElementById('btn-map-zoom-reset').addEventListener('click', (e) => { e.stopPropagation(); setMapZoom(1.0, 19900, 0); });

  mapViewport.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.24 : 0.81;
    setMapZoom(mapZoom * factor);
  }, { passive: false });

  mapViewport.addEventListener('pointerdown', (e) => {
    mapViewport.setPointerCapture(e.pointerId);
    activeMapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeMapPointers.size === 1) {
      mapDragging = true; mapMoved = false;
      mapDragStart.x = e.clientX; mapDragStart.y = e.clientY;
      mapDragStart.cx = mapCenterX; mapDragStart.cz = mapCenterZ;
    } else if (activeMapPointers.size === 2) {
      const pts = [...activeMapPointers.values()];
      pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartZoom = mapZoom;
    }
  });
  mapViewport.addEventListener('pointermove', (e) => {
    if (!activeMapPointers.has(e.pointerId)) return;
    activeMapPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeMapPointers.size === 2) {
      const pts = [...activeMapPointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartDist > 10) setMapZoom(pinchStartZoom * (d / pinchStartDist));
      mapMoved = true;
      return;
    }
    if (!mapDragging) return;
    const dx = e.clientX - mapDragStart.x;
    const dy = e.clientY - mapDragStart.y;
    if (Math.hypot(dx, dy) > 6) mapMoved = true;
    const rect = mapViewport.getBoundingClientRect();
    const { spanW, spanH } = getMapVisibleSpan();
    mapCenterX = mapDragStart.cx - (dx / rect.width) * spanW;
    mapCenterZ = mapDragStart.cz - (dy / rect.height) * spanH;
    clampMapCenter();
    mapDirty = true;
    renderSatelliteMap();
    drawWorldMap();
  });
  const endMapPtr = (e) => {
    if (activeMapPointers.size === 1 && mapDragging && !mapMoved) {
      // Tap directly on the satellite map to fast-travel straight to that location!
      const rect = mapViewport.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const { spanW, spanH } = getMapVisibleSpan();
      const tx = Math.max(PLAYABLE_LIMIT_X_MIN + 40, Math.min(PLAYABLE_LIMIT_X - 40, mapCenterX + nx * spanW));
      const tz = Math.max(-PLAYABLE_LIMIT_Z + 40, Math.min(PLAYABLE_LIMIT_Z - 40, mapCenterZ + ny * spanH));
      net.sendAction('teleport', { x: tx, z: tz, yaw: 0 });
      mapModal.classList.add('hidden');
    }
    activeMapPointers.delete(e.pointerId);
    if (activeMapPointers.size === 0) mapDragging = false;
  };
  mapViewport.addEventListener('pointerup', endMapPtr);
  mapViewport.addEventListener('pointercancel', endMapPtr);

  // Max Speed Limiter Modal (tap Speedometer!)
  function applySpeedLimit(kmh) {
    speedLimitKmh = Math.max(40, Math.min(400, Math.round(kmh)));
    speedLimSlider.value = String(speedLimitKmh);
    speedLimVal.textContent = String(speedLimitKmh);
    hudLimBadge.textContent = speedLimitKmh >= 400 ? 'MAX 400' : `LIM ${speedLimitKmh}`;
    speedoBtn.classList.toggle('limited', speedLimitKmh < 400);
    document.querySelectorAll('.speed-preset-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.kmh) === speedLimitKmh);
    });
    net.sendAction('speedLimit', { kmh: speedLimitKmh });
  }
  speedoBtn.addEventListener('click', () => {
    speedLimSlider.value = String(speedLimitKmh);
    speedLimVal.textContent = String(speedLimitKmh);
    speedModal.classList.remove('hidden');
  });
  speedLimSlider.addEventListener('input', () => { speedLimVal.textContent = speedLimSlider.value; });
  document.querySelectorAll('.speed-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = Number(btn.dataset.kmh);
      speedLimSlider.value = String(v);
      speedLimVal.textContent = String(v);
      applySpeedLimit(v);
    });
  });
  document.getElementById('btn-apply-speed').addEventListener('click', () => {
    applySpeedLimit(Number(speedLimSlider.value));
    speedModal.classList.add('hidden');
  });
  document.getElementById('btn-close-speed').addEventListener('click', () => speedModal.classList.add('hidden'));
  speedModal.addEventListener('click', (e) => { if (e.target === speedModal) speedModal.classList.add('hidden'); });

  document.getElementById('btn-camera').addEventListener('click', cycleCam);
  document.getElementById('btn-time').addEventListener('click', cycleSky);
  document.getElementById('btn-car').addEventListener('click', cycleCar);
  document.getElementById('btn-lights').addEventListener('click', cycleLights);
  document.getElementById('btn-gfx').addEventListener('click', cycleGfx);
  document.getElementById('btn-audio').addEventListener('click', toggleAudio);
  document.getElementById('btn-reset').addEventListener('click', resetCar);
  document.getElementById('btn-map').addEventListener('click', openMap);
  document.getElementById('minimap-btn').addEventListener('click', openMap);
  document.getElementById('btn-close-map').addEventListener('click', () => mapModal.classList.add('hidden'));
  mapModal.addEventListener('click', (e) => { if (e.target === mapModal) mapModal.classList.add('hidden'); });
  document.getElementById('btn-credits').addEventListener('click', () => creditsModal.classList.remove('hidden'));
  document.getElementById('btn-close-credits').addEventListener('click', () => creditsModal.classList.add('hidden'));
  creditsModal.addEventListener('click', (e) => { if (e.target === creditsModal) creditsModal.classList.add('hidden'); });
  document.getElementById('btn-server').addEventListener('click', () => { serverUrlInput.value = net.getServerUrl(); serverModal.classList.remove('hidden'); });
  document.getElementById('btn-close-server').addEventListener('click', () => serverModal.classList.add('hidden'));
  serverModal.addEventListener('click', (e) => { if (e.target === serverModal) serverModal.classList.add('hidden'); });
  document.getElementById('btn-use-local').addEventListener('click', () => { net.useLocalServer(); serverModal.classList.add('hidden'); });
  document.getElementById('btn-preset-emu').addEventListener('click', () => { serverUrlInput.value = 'ws://10.0.2.2:8080'; });
  document.getElementById('btn-preset-local').addEventListener('click', () => { serverUrlInput.value = 'ws://127.0.0.1:8080'; });
  document.getElementById('btn-server-connect').addEventListener('click', () => { const u = serverUrlInput.value.trim(); if (u) net.connect(u); });

  window.addEventListener('keydown', (e) => {
    if (document.activeElement === serverUrlInput) return;
    audio.init();
    keys.add(e.code);
    syncInput();
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyT') cycleSky();
    if (e.code === 'KeyV') cycleCar();
    if (e.code === 'KeyL') cycleLights();
    if (e.code === 'KeyG') cycleGfx();
    if (e.code === 'KeyM') toggleAudio();
    if (e.code === 'KeyR') resetCar();
    if (e.code === 'KeyN') openMap();
    if (e.code === 'KeyF') triggerSitToggle();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); syncInput(); });

  // Pre-rendered ultra-crisp static world atlas (5-Zone World: Valley + City + Jungle + Dino Park + Pyramid Beach!)
  const MAP_X0 = PLAYABLE_LIMIT_X_MIN - 240;
  const MAP_X1 = PLAYABLE_LIMIT_X + 240;
  const MAP_Z0 = -PLAYABLE_LIMIT_Z - 240;
  const MAP_Z1 = PLAYABLE_LIMIT_Z + 240;
  const MAP_W = MAP_X1 - MAP_X0;
  const MAP_H = MAP_Z1 - MAP_Z0;
  const ATLAS_W = 2048;
  const ATLAS_H = 560;
  const atlasCoord = (x, z, w = ATLAS_W, h = ATLAS_H) => [
    ((x - MAP_X0) / MAP_W) * w,
    ((z - MAP_Z0) / MAP_H) * h,
  ];
  function renderStaticMapBg(w, h, withLabels = false) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const m = c.getContext('2d');
    m.fillStyle = '#09111e'; m.fillRect(0, 0, w, h);

    // Shaded regions: Valley, Metropolis, Emerald Jungle, Stormy Dino Park, Golden Beach & Turquoise Ocean!
    const [vx0, vy0] = atlasCoord(PLAYABLE_LIMIT_X_MIN, -VALLEY_LIMIT_Z, w, h);
    const [vx1, vy1] = atlasCoord(VALLEY_LIMIT_X, VALLEY_LIMIT_Z, w, h);
    const [cx0, cy0] = atlasCoord(VALLEY_LIMIT_X, -PLAYABLE_LIMIT_Z, w, h);
    const [cx1, cy1] = atlasCoord(CITY_MAX_X, PLAYABLE_LIMIT_Z, w, h);
    const [jx0, jy0] = atlasCoord(JUNGLE_MIN_X, -PLAYABLE_LIMIT_Z, w, h);
    const [jx1, jy1] = atlasCoord(JUNGLE_MAX_X, PLAYABLE_LIMIT_Z, w, h);
    const [dx0, dy0] = atlasCoord(DINO_MIN_X, -PLAYABLE_LIMIT_Z, w, h);
    const [dx1, dy1] = atlasCoord(DINO_MAX_X, PLAYABLE_LIMIT_Z, w, h);
    const [bx0, by0] = atlasCoord(BEACH_MIN_X, -PLAYABLE_LIMIT_Z, w, h);
    const [bx1, by1] = atlasCoord(BEACH_WATER_X, PLAYABLE_LIMIT_Z, w, h);
    const [ox0, oy0] = atlasCoord(BEACH_WATER_X, -PLAYABLE_LIMIT_Z, w, h);
    const [ox1, oy1] = atlasCoord(BEACH_MAX_X, PLAYABLE_LIMIT_Z, w, h);
    const [xm0, ym0] = atlasCoord(XMAS_MIN_X, -PLAYABLE_LIMIT_Z, w, h);
    const [xm1, ym1] = atlasCoord(XMAS_MAX_X, PLAYABLE_LIMIT_Z, w, h);
    const [mx0, my0] = atlasCoord(MIX_MIN_X, -PLAYABLE_LIMIT_Z, w, h);
    const [mx1, my1] = atlasCoord(MIX_MAX_X, PLAYABLE_LIMIT_Z, w, h);
    m.fillStyle = 'rgba(22, 54, 48, 0.85)';
    m.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    m.fillStyle = 'rgba(30, 38, 56, 0.94)';
    m.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    m.fillStyle = 'rgba(22, 74, 38, 0.92)';
    m.fillRect(jx0, jy0, jx1 - jx0, jy1 - jy0);
    m.fillStyle = 'rgba(54, 102, 52, 0.94)';
    m.fillRect(dx0, dy0, dx1 - dx0, dy1 - dy0);
    m.fillStyle = 'rgba(218, 182, 112, 0.88)';
    m.fillRect(bx0, by0, bx1 - bx0, by1 - by0);
    m.fillStyle = 'rgba(18, 152, 186, 0.88)';
    m.fillRect(ox0, oy0, ox1 - ox0, oy1 - oy0);
    m.fillStyle = 'rgba(224, 240, 255, 0.94)';
    m.fillRect(xm0, ym0, xm1 - xm0, ym1 - ym0);

    // Non-sequential 4x3 Mix Land biome patchwork!
    const MIX_PAL = {
      volcanic: 'rgba(66, 52, 56, 0.94)',
      beach: 'rgba(218, 182, 112, 0.90)',
      sakura: 'rgba(244, 168, 200, 0.88)',
      xmas: 'rgba(224, 240, 255, 0.94)',
      dino: 'rgba(54, 102, 52, 0.94)',
      city: 'rgba(51, 65, 85, 0.94)',
      desert: 'rgba(212, 138, 84, 0.92)',
      jungle: 'rgba(22, 86, 44, 0.92)',
      autumn: 'rgba(196, 112, 42, 0.90)',
      alpine: 'rgba(72, 126, 98, 0.90)',
    };
    const mixCellW = (MIX_MAX_X - MIX_MIN_X) / MIX_COLS;
    const mixCellH = (PLAYABLE_LIMIT_Z * 2) / MIX_ROWS;
    for (let r = 0; r < MIX_ROWS; r++) {
      for (let col = 0; col < MIX_COLS; col++) {
        const b = MIX_BIOME_GRID[r][col];
        const [sx0, sy0] = atlasCoord(MIX_MIN_X + col * mixCellW, -PLAYABLE_LIMIT_Z + r * mixCellH, w, h);
        const [sx1, sy1] = atlasCoord(MIX_MIN_X + (col + 1) * mixCellW, -PLAYABLE_LIMIT_Z + (r + 1) * mixCellH, w, h);
        m.fillStyle = MIX_PAL[b] || 'rgba(72, 92, 112, 0.9)';
        m.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
      }
    }

    // Metropolis Central Park green oasis!
    const [px0, py0] = atlasCoord(CENTRAL_PARK.x0, CENTRAL_PARK.z0, w, h);
    const [px1, py1] = atlasCoord(CENTRAL_PARK.x1, CENTRAL_PARK.z1, w, h);
    m.fillStyle = 'rgba(34, 118, 62, 0.82)';
    m.fillRect(px0, py0, px1 - px0, py1 - py0);

    // Alpine River & Emerald Lake
    m.fillStyle = 'rgba(28, 162, 210, 0.78)';
    m.beginPath();
    for (let z = -1040; z <= 1040; z += 40) {
      const [x, y] = atlasCoord(riverCenterX(z) - riverHalfWidth(z), z, w, h);
      if (z === -1040) m.moveTo(x, y); else m.lineTo(x, y);
    }
    for (let z = 1040; z >= -1040; z -= 40) {
      const [x, y] = atlasCoord(riverCenterX(z) + riverHalfWidth(z), z, w, h);
      m.lineTo(x, y);
    }
    m.closePath(); m.fill();

    // Horizon Grand River cutting North-South through East Metropolis!
    m.beginPath();
    for (let z = -PLAYABLE_LIMIT_Z; z <= PLAYABLE_LIMIT_Z; z += 120) {
      const [x, y] = atlasCoord(cityRiverCenterX(z) - cityRiverHalfWidth(z), z, w, h);
      if (z === -PLAYABLE_LIMIT_Z) m.moveTo(x, y); else m.lineTo(x, y);
    }
    for (let z = PLAYABLE_LIMIT_Z; z >= -PLAYABLE_LIMIT_Z; z -= 120) {
      const [x, y] = atlasCoord(cityRiverCenterX(z) + cityRiverHalfWidth(z), z, w, h);
      m.lineTo(x, y);
    }
    m.closePath(); m.fill();

    // Central City Lake!
    const [lx, ly] = atlasCoord(CITY_LAKE.cx, CITY_LAKE.cz, w, h);
    const lrx = (CITY_LAKE.rx / MAP_W) * w;
    const lry = (CITY_LAKE.rz / MAP_H) * h;
    m.beginPath(); m.ellipse(lx, ly, lrx, lry, 0, 0, Math.PI * 2); m.fill();

    // Metropolis Multi-Tier Boulevard Grid + Secondary Mid-Block Streets
    m.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    m.lineWidth = Math.max(0.8, w * 0.0014);
    for (const sz of CITY_SUB_ZS) {
      const [x0, y0] = atlasCoord(CITY_ROAD_XS[0], sz, w, h);
      const [x1, y1] = atlasCoord(CITY_ROAD_XS[CITY_ROAD_XS.length - 1], sz, w, h);
      m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke();
    }
    for (const sx of CITY_SUB_XS) {
      const isParkSplit = sx > CENTRAL_PARK.x0 + 14 && sx < CENTRAL_PARK.x1 - 14;
      const segs = isParkSplit ? [[CITY_ROAD_ZS[0], CENTRAL_PARK.z0], [CENTRAL_PARK.z1, CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1]]] : [[CITY_ROAD_ZS[0], CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1]]];
      for (const [z0, z1] of segs) {
        const [x0, y0] = atlasCoord(sx, z0, w, h);
        const [x1, y1] = atlasCoord(sx, z1, w, h);
        m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke();
      }
    }
    m.strokeStyle = 'rgba(203, 213, 225, 0.78)';
    m.lineWidth = Math.max(1.2, w * 0.0026);
    for (const rz of CITY_ROAD_ZS) {
      const [x0, y0] = atlasCoord(rz === GATE_Z ? GATE_X : CITY_ROAD_XS[0], rz, w, h);
      const [x1, y1] = atlasCoord(rz === JUNGLE_GATE_Z ? JUNGLE_GATE_X : CITY_ROAD_XS[CITY_ROAD_XS.length - 1], rz, w, h);
      m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke();
    }
    for (const rx of CITY_ROAD_XS) {
      const isParkSplit = rx > CENTRAL_PARK.x0 + 14 && rx < CENTRAL_PARK.x1 - 14;
      const segs = isParkSplit ? [[CITY_ROAD_ZS[0], CENTRAL_PARK.z0], [CENTRAL_PARK.z1, CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1]]] : [[CITY_ROAD_ZS[0], CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1]]];
      for (const [z0, z1] of segs) {
        const [x0, y0] = atlasCoord(rx, z0, w, h);
        const [x1, y1] = atlasCoord(rx, z1, w, h);
        m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke();
      }
    }

    // Highlight 5 Cable-Stay River Bridges!
    m.strokeStyle = '#f59e0b';
    m.lineWidth = Math.max(2.2, w * 0.0042);
    for (const bz of CITY_BRIDGE_ZS) {
      const rx = cityRiverCenterX(bz), rw = cityRiverHalfWidth(bz) + 46;
      const [x0, y0] = atlasCoord(rx - rw, bz, w, h);
      const [x1, y1] = atlasCoord(rx + rw, bz, w, h);
      m.beginPath(); m.moveTo(x0, y0); m.lineTo(x1, y1); m.stroke();
    }

    // Fountain Roundabout
    const [fx, fy] = atlasCoord(CITY_PLAZA_CX, CITY_PLAZA_CZ, w, h);
    m.strokeStyle = '#38bdf8'; m.lineWidth = Math.max(1.5, w * 0.003);
    m.beginPath(); m.arc(fx, fy, Math.max(3, w * 0.006), 0, Math.PI * 2); m.stroke();

    // Alpine Highway Loop & Grand Gate Approach Road
    m.strokeStyle = 'rgba(241, 245, 249, 0.9)';
    m.lineWidth = Math.max(1.4, w * 0.0028);
    m.beginPath();
    for (let i = 0; i < worldData.highway.sampleCount; i += 6) {
      const p = worldData.highway.samples[i].pt;
      const [x, y] = atlasCoord(p.x, p.z, w, h);
      if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
    }
    m.closePath(); m.stroke();
    m.strokeStyle = '#fbbf24';
    m.lineWidth = Math.max(1.8, w * 0.0034);
    m.beginPath();
    for (let i = 0; i < worldData.gateRoad.sampleCount; i += 2) {
      const p = worldData.gateRoad.samples[i].pt;
      const [x, y] = atlasCoord(p.x, p.z, w, h);
      if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
    }
    m.stroke();

    // Paved Mountain City Highways (Cloudcrest & Eastpeak!)
    m.strokeStyle = 'rgba(241, 245, 249, 0.85)';
    m.lineWidth = Math.max(1.2, w * 0.0022);
    for (const spl of [worldData.summitTrail, worldData.eastPeakRoad].filter(Boolean)) {
      m.beginPath();
      for (let i = 0; i < spl.sampleCount; i += 3) {
        const p = spl.samples[i].pt;
        const [x, y] = atlasCoord(p.x, p.z, w, h);
        if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
      }
      m.stroke();
    }

    // Gravel Trails + Winding Emerald Jungle Safari Trail!
    m.strokeStyle = 'rgba(217, 169, 98, 0.78)';
    m.lineWidth = Math.max(1.0, w * 0.002);
    for (const spl of [worldData.offroadTrail, worldData.harborSpur, worldData.jungleTrail].filter(Boolean)) {
      m.beginPath();
      for (let i = 0; i < spl.sampleCount; i += 3) {
        const p = spl.samples[i].pt;
        const [x, y] = atlasCoord(p.x, p.z, w, h);
        if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
      }
      if (spl.closed) m.closePath();
      m.stroke();
    }

    // Dino Park & Pyramid Beach Spine Highway + Beach Cross Roads
    m.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    m.lineWidth = Math.max(1.4, w * 0.0024);
    const [sp0x, sp0y] = atlasCoord(DINO_MIN_X, DINO_GATE_Z, w, h);
    const [sp1x, sp1y] = atlasCoord(BEACH_WATER_X, BEACH_GATE_Z, w, h);
    m.beginPath(); m.moveTo(sp0x, sp0y); m.lineTo(sp1x, sp1y); m.stroke();
    for (const dx of [12500, 14300, 16100, 19600, 21200]) {
      const [rx0, ry0] = atlasCoord(dx, -2600, w, h);
      const [rx1, ry1] = atlasCoord(dx, 2600, w, h);
      m.beginPath(); m.moveTo(rx0, ry0); m.lineTo(rx1, ry1); m.stroke();
    }

    // Jaali Boundary Walls + Dividing Walls + ALL 6 Grand Gate markers!
    m.strokeStyle = '#d9a441';
    m.lineWidth = Math.max(1.8, w * 0.003);
    m.strokeRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    m.strokeRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    m.strokeRect(jx0, jy0, jx1 - jx0, jy1 - jy0);
    m.strokeRect(dx0, dy0, dx1 - dx0, dy1 - dy0);
    m.strokeRect(bx0, by0, ox1 - bx0, oy1 - by0);
    for (const [gxW, gzW] of [[GATE_X, GATE_Z], [JUNGLE_GATE_X, JUNGLE_GATE_Z], [DINO_GATE_X, DINO_GATE_Z], [BEACH_GATE_X, BEACH_GATE_Z], [XMAS_GATE_X, XMAS_GATE_Z], [MIX_GATE_X, MIX_GATE_Z]]) {
      const [gx, gy] = atlasCoord(gxW, gzW, w, h);
      m.fillStyle = '#f97316';
      m.fillRect(gx - Math.max(3, w * 0.004), gy - Math.max(4, h * 0.008), Math.max(6, w * 0.008), Math.max(8, h * 0.016));
    }
    const [cxr0, cyr0] = atlasCoord(BEACH_WATER_X, XMAS_GATE_Z, w, h);
    const [cxr1, cyr1] = atlasCoord(MIX_MAX_X, XMAS_GATE_Z, w, h);
    m.strokeStyle = 'rgba(100, 116, 139, 0.85)'; m.lineWidth = Math.max(1.4, w * 0.0022);
    m.beginPath(); m.moveTo(cxr0, cyr0); m.lineTo(cxr1, cyr1); m.stroke();
    // Connected Mix Land asphalt road grid!
    m.strokeStyle = 'rgba(203, 213, 225, 0.78)';
    m.lineWidth = Math.max(1.2, w * 0.0020);
    for (const mz of MIX_ROAD_ZS) {
      const [rx0, ry0] = atlasCoord(MIX_MIN_X, mz, w, h);
      const [rx1, ry1] = atlasCoord(MIX_MAX_X, mz, w, h);
      m.beginPath(); m.moveTo(rx0, ry0); m.lineTo(rx1, ry1); m.stroke();
    }
    for (const mxr of MIX_ROAD_XS) {
      const [rx0, ry0] = atlasCoord(mxr, -PLAYABLE_LIMIT_Z + 120, w, h);
      const [rx1, ry1] = atlasCoord(mxr, PLAYABLE_LIMIT_Z - 120, w, h);
      m.beginPath(); m.moveTo(rx0, ry0); m.lineTo(rx1, ry1); m.stroke();
    }
    m.strokeStyle = '#d9a441'; m.lineWidth = Math.max(1.6, w * 0.0025);
    m.strokeRect(xm0, ym0, xm1 - xm0, ym1 - ym0);
    m.strokeRect(mx0, my0, mx1 - mx0, my1 - my0);

    // Landmark pins
    for (const lm of LANDMARKS) {
      const [x, y] = atlasCoord(lm.x, lm.z, w, h);
      m.fillStyle = lm.tag === 'GATE' ? '#f97316' : lm.tag === 'SAFARI' ? '#a3e635' : lm.tag === 'DINO' ? '#2dd4bf' : lm.tag === 'XMAS' || lm.tag === 'ICE' || lm.tag === 'PALACE' ? '#ef4444' : lm.tag === 'MIX' ? '#e879f9' : lm.tag === 'GOA' || lm.tag === 'STUNT' ? '#facc15' : lm.tag === 'SWIM' || lm.tag === 'LAKE' ? '#22d3ee' : lm.tag === 'TRIBUTE' ? '#fb7185' : lm.tag === 'PARK' ? '#4ade80' : '#38bdf8';
      m.beginPath(); m.arc(x, y, Math.max(2.6, w * 0.0042), 0, Math.PI * 2); m.fill();
    }

    // Crisp District Labels on Full World Map!
    if (withLabels) {
      const labels = [
        ['ALPINE VALLEY', 0, -520, '#e2e8f0'],
        ['GATE', GATE_X, GATE_Z - 140, '#fbbf24'],
        ['CENTRAL PARK', CITY_LAKE.cx, CITY_LAKE.cz + 60, '#bbf7d0'],
        ['DOWNTOWN', 3600, 480, '#bae6fd'],
        ['OLD BAZAAR', 2580, 1650, '#fde68a'],
        ['EMERALD ESTATES', 3000, -2420, '#bbf7d0'],
        ['GRAND RIVER', 5260, -680, '#7dd3fc'],
        ['TECH EXPRESSWAY', 6780, -320, '#e2e8f0'],
        ['JUNGLE GATE', JUNGLE_GATE_X, JUNGLE_GATE_Z - 140, '#fbbf24'],
        ['EMERALD JUNGLE', 9520, -320, '#bbf7d0'],
        ['DINO LAND', 14300, -320, '#5eead4'],
        ['GOA BEACH', 20200, -320, '#fde047'],
        ['OCEAN', 23800, 0, '#67e8f9'],
        ['CHRISTMAS LAND', 29100, -320, '#ef4444'],
        ['MIX LAND', 37120, -320, '#e879f9'],
      ];
      m.font = 'bold 11px sans-serif';
      m.textAlign = 'center';
      for (const [txt, wx, wz, col] of labels) {
        const [lx2, ly2] = atlasCoord(wx, wz, w, h);
        m.fillStyle = 'rgba(0,0,0,0.62)';
        m.fillText(txt, lx2 + 1, ly2 + 1);
        m.fillStyle = col;
        m.fillText(txt, lx2, ly2);
      }
    }
    return c;
  }

  const mmAtlas = renderStaticMapBg(ATLAS_W, ATLAS_H, false);

  // Soft volumetric cloud puff texture data for the zoomed-out satellite blur canopy
  const CLOUD_PUFFS = [];
  for (let i = 0; i < 36; i++) {
    CLOUD_PUFFS.push({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41 + 17) % 100) / 100,
      r: 0.14 + ((i * 29) % 100) / 420,
      a: 0.24 + ((i * 19) % 100) / 360,
      spd: 0.008 + ((i * 13) % 10) * 0.0018,
    });
  }

  function drawMapClouds() {
    const W = worldMapClouds.width, H = worldMapClouds.height;
    worldMapCloudsCtx.clearRect(0, 0, W, H);
    // Smoothly fade cloud cover & blur from 1.0x (soft wispy clouds) down to 1.95x+ (100% razor-sharp real 3D textures!)
    const clearT = Math.max(0, Math.min(1, (mapZoom - 1.0) / 0.95));
    const cloudOpacity = Math.max(0.0, (1.0 - clearT) * 0.48);
    const blurPx = Math.max(0.0, (1.0 - clearT) * 1.6);
    worldMapCanvas.style.filter = blurPx > 0.08 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
    worldMapClouds.style.opacity = cloudOpacity.toFixed(2);
    if (cloudOpacity <= 0.02) return;

    worldMapCloudsCtx.fillStyle = 'rgba(218, 232, 248, 0.08)';
    worldMapCloudsCtx.fillRect(0, 0, W, H);
    for (let i = 0; i < CLOUD_PUFFS.length; i++) {
      const p = CLOUD_PUFFS[i];
      const cx = ((p.x + mapCloudsT * p.spd) % 1.35 - 0.175) * W;
      const cy = p.y * H;
      const rad = p.r * W;
      const g = worldMapCloudsCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      g.addColorStop(0, `rgba(244, 248, 255, ${(p.a * 0.92).toFixed(2)})`);
      g.addColorStop(0.55, `rgba(226, 236, 250, ${(p.a * 0.45).toFixed(2)})`);
      g.addColorStop(1, 'rgba(215, 228, 245, 0)');
      worldMapCloudsCtx.fillStyle = g;
      worldMapCloudsCtx.beginPath();
      worldMapCloudsCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      worldMapCloudsCtx.fill();
    }
  }

  // Real Top-Down 3D Satellite Capture from the actual game scene (full native 920x680 Google-Earth-style view!)
  function renderSatelliteMap() {
    if (!mapDirty) return;
    mapDirty = false;
    const { spanW, spanH } = getMapVisibleSpan();
    const fovRad = THREE.MathUtils.degToRad(mapCam.fov);
    const alt = Math.max(260, (spanH * 0.5) / Math.tan(fovRad * 0.5));
    const hw = spanW * 0.65;
    const hh = spanH * 0.65;
    mapCam.position.set(mapCenterX, alt, mapCenterZ + 0.01);
    mapCam.up.set(0, 0, -1); // North (-Z) stays UP on map!
    mapCam.lookAt(mapCenterX, 0, mapCenterZ);
    mapCam.updateMatrixWorld(true);

    const prevFog = scene.fog ? scene.fog.density : 0;
    const prevSize = new THREE.Vector2();
    renderer.getSize(prevSize);
    const prevDpr = renderer.getPixelRatio();
    const prevShadow = renderer.shadowMap.autoUpdate;

    // Only stream overview geometry for realms overlapping the visible map viewport (silky fast + ultra-detailed when zoomed!)
    const xMin = mapCenterX - hw, xMax = mapCenterX + hw;
    const isZoomed = mapZoom >= 1.8;
    const rw = isZoomed ? 920 : 680;
    const rh = isZoomed ? 680 : 502;
    const showCity = xMax >= VALLEY_LIMIT_X - 400 && xMin <= CITY_MAX_X + 400 && mapZoom >= 1.5;
    const showDino = xMax >= DINO_MIN_X - 400 && xMin <= DINO_MAX_X + 400 && mapZoom >= 1.8;
    const showBeach = xMax >= BEACH_MIN_X - 400 && xMin <= BEACH_MAX_X + 400 && mapZoom >= 1.8;
    const showXmas = xMax >= XMAS_MIN_X - 400 && xMin <= XMAS_MAX_X + 400 && mapZoom >= 1.8;
    const showMix = xMax >= MIX_MIN_X - 400 && xMin <= MIX_MAX_X + 400;

    // Minimal atmospheric haze during satellite capture so ground textures, roads & trees are vivid & crisp!
    if (scene.fog) scene.fog.density = mapZoom >= 1.6 ? 0.000001 : 0.000003;
    const prevStorm = dinoPark.getStormFactor();
    dinoPark.setStorm(0);
    dinoPark.update(0.016, elapsed, null, null, null);
    if (showCity) cityView.setMapOverviewMode(true);
    if (showDino) dinoPark.setMapOverviewMode(true, mapCenterX, mapCenterZ, hw, hh);
    if (showBeach) pyramidBeach.setMapOverviewMode(true, mapCenterX, mapCenterZ, hw, hh);
    if (showXmas) christmasLand.setMapOverviewMode(true, mapCenterX, mapCenterZ, hw, hh);
    if (showMix) mixLand.setMapOverviewMode(true, mapCenterX, mapCenterZ, hw, hh, isZoomed);
    renderer.shadowMap.autoUpdate = false;
    renderer.setPixelRatio(1);
    renderer.setSize(rw, rh, false);
    renderer.render(scene, mapCam);
    worldMapCtx.clearRect(0, 0, 920, 680);
    worldMapCtx.drawImage(renderer.domElement, 0, 0, 920, 680);

    // Restore live game renderer & streaming state immediately
    dinoPark.setStorm(prevStorm);
    if (scene.fog) scene.fog.density = prevFog;
    if (showCity) cityView.setMapOverviewMode(false);
    if (showDino) dinoPark.setMapOverviewMode(false);
    if (showBeach) pyramidBeach.setMapOverviewMode(false);
    if (showXmas) christmasLand.setMapOverviewMode(false);
    if (showMix) mixLand.setMapOverviewMode(false);
    renderer.shadowMap.autoUpdate = prevShadow;
    renderer.setPixelRatio(prevDpr);
    renderer.setSize(prevSize.x, prevSize.y);
  }

  // Live Player-Centered Scrolling GPS Minimap!
  function drawMinimap(players, myId, npcs) {
    const S = 144;
    const viewSpanM = 2000;
    const srcW = (viewSpanM / MAP_W) * ATLAS_W;
    const srcH = (viewSpanM / MAP_H) * ATLAS_H;
    const [ax, ay] = atlasCoord(playerPos.x, playerPos.z, ATLAS_W, ATLAS_H);
    const sx = Math.max(0, Math.min(ATLAS_W - srcW, ax - srcW * 0.5));
    const sy = Math.max(0, Math.min(ATLAS_H - srcH, ay - srcH * 0.5));

    minimapCtx.fillStyle = '#09111e';
    minimapCtx.fillRect(0, 0, S, S);
    minimapCtx.drawImage(mmAtlas, sx, sy, srcW, srcH, 0, 0, S, S);

    const toMm = (wx, wz) => {
      const [px, py] = atlasCoord(wx, wz, ATLAS_W, ATLAS_H);
      return [((px - sx) / srcW) * S, ((py - sy) / srcH) * S];
    };
    const hDots = pedestrians.getNearbyDots(playerPos.x, playerPos.z, 900);
    if (hDots && hDots.length) {
      minimapCtx.fillStyle = '#4ade80';
      for (let i = 0; i < hDots.length; i += 2) {
        const [x, y] = toMm(hDots[i].x, hDots[i].z);
        if (x < -2 || x > S + 2 || y < -2 || y > S + 2) continue;
        minimapCtx.fillRect(x - 1, y - 1, 2, 2);
      }
    }
    const aDots = animals.getNearbyDots(playerPos.x, playerPos.z, 1100);
    if (aDots && aDots.length) {
      minimapCtx.fillStyle = '#fbbf24';
      for (let i = 0; i < aDots.length; i++) {
        const [x, y] = toMm(aDots[i].x, aDots[i].z);
        if (x < -2 || x > S + 2 || y < -2 || y > S + 2) continue;
        minimapCtx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
    }
    if (npcs) {
      minimapCtx.fillStyle = '#38bdf8';
      for (let i = 0; i < npcs.length; i++) {
        const [x, y] = toMm(npcs[i].x, npcs[i].z);
        if (x < -4 || x > S + 4 || y < -4 || y > S + 4) continue;
        minimapCtx.beginPath(); minimapCtx.arc(x, y, 2.2, 0, Math.PI * 2); minimapCtx.fill();
      }
    }
    if (players) {
      for (const p of players) {
        const [x, y] = toMm(p.x, p.z);
        minimapCtx.save();
        minimapCtx.translate(x, y);
        minimapCtx.rotate(-p.yaw + Math.PI);
        minimapCtx.fillStyle = p.id === myId ? '#fb7185' : '#a3e635';
        minimapCtx.beginPath(); minimapCtx.moveTo(0, -6.5); minimapCtx.lineTo(4.5, 4.8); minimapCtx.lineTo(-4.5, 4.8); minimapCtx.closePath(); minimapCtx.fill();
        minimapCtx.restore();
      }
    }
  }

  function drawWorldMap() {
    const W = 920, H = 680;
    const { spanW, spanH } = getMapVisibleSpan();
    const toOv = (wx, wz) => [((wx - mapCenterX) / spanW + 0.5) * W, ((wz - mapCenterZ) / spanH + 0.5) * H];
    worldMapOverlayCtx.clearRect(0, 0, W, H);

    // Subtle crisp district labels positioned directly over real satellite landmarks
    const labels = mapZoom >= 2.2 ? [
      ['ALPINE VALLEY', 0, 460, '#e2e8f0'],
      ['CLOUDCREST CITY', SUMMIT_POS.x, SUMMIT_POS.z - 120, '#fde68a'],
      ['EASTPEAK CITY', EASTPEAK_POS.x, EASTPEAK_POS.z - 110, '#fde68a'],
      ['GRAND GATE', GATE_X, GATE_Z - 180, '#fbbf24'],
      ['CENTRAL PARK', CITY_LAKE.cx, CITY_LAKE.cz + 60, '#bbf7d0'],
      ['DOWNTOWN', 3600, 480, '#bae6fd'],
      ['OLD BAZAAR', 2580, 1650, '#fde68a'],
      ['EMERALD ESTATES', 3000, -2420, '#bbf7d0'],
      ['GRAND RIVER', 5260, -680, '#7dd3fc'],
      ['TECH EXPRESSWAY', 6780, -320, '#e2e8f0'],
      ['JUNGLE GATE', JUNGLE_GATE_X, JUNGLE_GATE_Z - 200, '#fbbf24'],
      ['EMERALD JUNGLE', 9380, -320, '#bbf7d0'],
      ['RUDRAKSH WALL', RUDRAKSH_WALL_X - 80, RUDRAKSH_WALL_Z - 260, '#fda4af'],
      ['DINO GATE', DINO_GATE_X, DINO_GATE_Z - 220, '#fbbf24'],
      ['DINOSAUR PARK', 14300, -480, '#5eead4'],
      ['BEACH GATE', BEACH_GATE_X, BEACH_GATE_Z - 220, '#fbbf24'],
      ['PYRAMID BEACH', 20200, -480, '#fde047'],
      ['STUNT ARENA', 20480, 740, '#f9a8d4'],
      ['BEACH OCEAN', 23800, 0, '#67e8f9'],
      ['XMAS GATE', XMAS_GATE_X, XMAS_GATE_Z - 240, '#fbbf24'],
      ['CHRISTMAS LAND', 28400, -480, '#f87171'],
      ['NORTH POLE', 30600, 620, '#bae6fd'],
      ['MIX GATE', MIX_GATE_X, MIX_GATE_Z - 240, '#fbbf24'],
    ] : mapZoom >= 1.45 ? [
      ['ALPINE VALLEY', 0, -520, '#e2e8f0'],
      ['HORIZON CITY', 4600, -820, '#bae6fd'],
      ['EMERALD JUNGLE', 9520, -680, '#bbf7d0'],
      ['DINOSAUR LAND', 14300, -680, '#5eead4'],
      ['GOA BEACH', 20200, -680, '#fde047'],
      ['OCEAN', 23800, -180, '#67e8f9'],
      ['CHRISTMAS LAND', 29000, -680, '#fca5a5'],
      ['MIX LAND', 37120, -680, '#f0abfc'],
    ] : [
      ['VALLEY', 0, -900, '#e2e8f0'],
      ['CITY', 4600, -1100, '#bae6fd'],
      ['JUNGLE', 9480, -900, '#bbf7d0'],
      ['DINO', 14300, -900, '#5eead4'],
      ['GOA', 20200, -900, '#fde047'],
      ['XMAS', 29000, -900, '#fca5a5'],
      ['MIX LAND', 37120, -900, '#f0abfc'],
    ];
    if (mapZoom >= 2.2) {
      const mCellW = (MIX_MAX_X - MIX_MIN_X) / MIX_COLS;
      const mCellH = (PLAYABLE_LIMIT_Z * 2) / MIX_ROWS;
      const BIOME_LABELS = {
        volcanic: ['VOLCANIC', '#fb923c'],
        beach: ['BEACH', '#fde047'],
        sakura: ['SAKURA', '#f9a8d4'],
        xmas: ['SNOW / XMAS', '#bae6fd'],
        dino: ['DINO', '#5eead4'],
        city: ['CITY', '#cbd5e1'],
        desert: ['DESERT', '#fdba74'],
        jungle: ['JUNGLE', '#86efac'],
        autumn: ['AUTUMN', '#fbbf24'],
        alpine: ['ALPINE', '#a7f3d0'],
      };
      for (let r = 0; r < MIX_ROWS; r++) {
        for (let col = 0; col < MIX_COLS; col++) {
          const info = BIOME_LABELS[MIX_BIOME_GRID[r][col]];
          if (!info) continue;
          const bx = MIX_MIN_X + (col + 0.5) * mCellW;
          const bz = -PLAYABLE_LIMIT_Z + (r + 0.5) * mCellH;
          labels.push([info[0], bx, bz, info[1]]);
        }
      }
    }
    worldMapOverlayCtx.font = mapZoom >= 1.45 ? '900 16px sans-serif' : '900 13px sans-serif';
    worldMapOverlayCtx.textAlign = 'center';
    for (const [txt, wx, wz, col] of labels) {
      const [lx, ly] = toOv(wx, wz);
      if (lx < -80 || lx > W + 80 || ly < -30 || ly > H + 30) continue;
      worldMapOverlayCtx.fillStyle = 'rgba(0,0,0,0.72)';
      worldMapOverlayCtx.fillText(txt, lx + 1.5, ly + 1.5);
      worldMapOverlayCtx.fillStyle = col;
      worldMapOverlayCtx.fillText(txt, lx, ly);
    }

    // Landmark pins
    for (const lm of LANDMARKS) {
      const [lx, ly] = toOv(lm.x, lm.z);
      if (lx < -12 || lx > W + 12 || ly < -12 || ly > H + 12) continue;
      worldMapOverlayCtx.fillStyle = lm.tag === 'GATE' ? '#f59e0b' : lm.tag === 'SAFARI' ? '#a3e635' : lm.tag === 'DINO' ? '#2dd4bf' : lm.tag === 'XMAS' || lm.tag === 'ICE' || lm.tag === 'PALACE' ? '#ef4444' : lm.tag === 'MIX' ? '#e879f9' : lm.tag === 'GOA' || lm.tag === 'BEACH' || lm.tag === 'STUNT' ? '#facc15' : lm.tag === 'SWIM' || lm.tag === 'LAKE' ? '#22d3ee' : lm.tag === 'TRIBUTE' ? '#fb7185' : lm.tag === 'PARK' ? '#4ade80' : '#38bdf8';
      worldMapOverlayCtx.beginPath(); worldMapOverlayCtx.arc(lx, ly, mapZoom >= 1.45 ? 5.5 : 4.2, 0, Math.PI * 2); worldMapOverlayCtx.fill();
      worldMapOverlayCtx.strokeStyle = 'rgba(10,15,26,0.9)'; worldMapOverlayCtx.lineWidth = 2; worldMapOverlayCtx.stroke();
    }

    // Live player beacon
    const [px, py] = toOv(playerPos.x, playerPos.z);
    if (px > -20 && px < W + 20 && py > -20 && py < H + 20) {
      worldMapOverlayCtx.fillStyle = 'rgba(251,113,133,0.34)';
      worldMapOverlayCtx.beginPath(); worldMapOverlayCtx.arc(px, py, 16, 0, Math.PI * 2); worldMapOverlayCtx.fill();
      worldMapOverlayCtx.fillStyle = '#fb7185';
      worldMapOverlayCtx.beginPath(); worldMapOverlayCtx.arc(px, py, 8.5, 0, Math.PI * 2); worldMapOverlayCtx.fill();
      worldMapOverlayCtx.strokeStyle = '#ffffff'; worldMapOverlayCtx.lineWidth = 3; worldMapOverlayCtx.stroke();
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloomPass.resolution.set(Math.max(1, Math.round(window.innerWidth * 0.5)), Math.max(1, Math.round(window.innerHeight * 0.5)));
  });

  let customCam = null;
  let paused = false;
  let lastSpeed = -1;
  let lastGear = '';
  let lastZone = '';
  let lastSurf = -1;
  let lastRpmStr = '';
  let lastTs = performance.now();
  let elapsed = 0;
  let frame = 0;
  const fpsBuf = new Float32Array(60);
  let fpsPtr = 0;
  let fpsPrev = performance.now();

  document.addEventListener('visibilitychange', () => { if (!document.hidden) lastTs = performance.now(); });

  function tick(dt, nowMs) {
    const preset = sky.getPreset();
    const snap = net.getInterpolatedState(nowMs);
    let me = null;

    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0) impactFlash.style.opacity = '0';
    }
    camShake = Math.max(0, camShake - dt * 2.8);

    if (snap) {
      seenIds.clear();
      const headOn = lightsMode === 'ON' || (lightsMode === 'AUTO' && preset.isNight);
      for (const p of snap.players) {
        seenIds.add(p.id);
        const isMe = p.id === snap.myId;
        const v = ensureVehicle(p.id, p.c, isMe);
        v.root.position.set(p.x, p.y, p.z);
        v.root.rotation.set(p.p, p.yaw, p.r, 'YXZ');
        v.setBrakeLights(p.bk);
        v.setHeadlights(isMe ? headOn : preset.isNight);
        v.applyVisualState(p.ws, p.st, p.br, p.bp, p.gr === 'SIT');
        if (isMe) me = p;

        if ((p.dr || p.du || p.sn || p.wa) && Math.random() < 0.78) {
          const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
          const pSpec = VEHICLES[p.c] || VEHICLES[0];
          const sternOff = pSpec.model === 'ship' ? 13.5 : pSpec.model === 'boat' ? pSpec.length * 0.48 : 1.45;
          const mode = p.wa ? 'water' : p.sn ? 'snow' : p.du ? 'dust' : 'smoke';
          particles.spawnPlume(
            p.x - fx * sternOff + (Math.random() - 0.5) * (pSpec.model === 'ship' ? 3.8 : 1.35),
            p.y,
            p.z - fz * sternOff + (Math.random() - 0.5) * (pSpec.model === 'ship' ? 3.8 : 1.35),
            fx * p.fwd,
            fz * p.fwd,
            mode
          );
        }
      }
      for (const [id, entry] of playerVehicles) {
        if (!seenIds.has(id)) { scene.remove(entry.veh.root); playerVehicles.delete(id); }
      }
      traffic.applyStates(snap.npcs, preset.isNight, playerPos.x, playerPos.z);

      if (me) {
        playerPos.set(me.x, me.y, me.z);
        if (me.spd !== lastSpeed) { speedEl.textContent = me.spd; lastSpeed = me.spd; }
        if (me.gr !== lastGear) { gearEl.textContent = me.gr; lastGear = me.gr; }
        const ro = (231 * (1 - me.rpm)).toFixed(1);
        if (ro !== lastRpmStr) { rpmArc.style.strokeDashoffset = ro; lastRpmStr = ro; }
        const spec = VEHICLES[me.c] || VEHICLES[0];
        const zName = spec.model === 'drone' ? 'AERIAL DRONE VIEW' : (spec.model === 'boat' || spec.model === 'ship') ? 'EMERALD ALPINE LAKE' : (ZONE_NAMES[me.zc] || ZONE_NAMES[0]);
        if (zName !== lastZone) { zoneEl.textContent = zName; lastZone = zName; }
        const sTag = spec.model === 'drone' ? -2 : spec.model === 'ship' ? -3 : spec.model === 'boat' ? 7 : me.sf;
        if (sTag !== lastSurf) { surfEl.textContent = sTag === -2 ? 'AIR' : sTag === -3 ? 'SAIL' : (SURF_LABELS[sTag] || 'ASPHALT'); lastSurf = sTag; }
        if (spec.model === 'human') {
          const isSeated = me.gr === 'SIT';
          nearSeat = isSeated ? null : pyramidBeach.findNearestSeat(me.x, me.z, 5.2);
          const showSit = isSeated || !!nearSeat;
          if (showSit !== lastSitVisible || isSeated !== lastSeatedState) {
            lastSitVisible = showSit;
            lastSeatedState = isSeated;
            sitBtn.classList.toggle('hidden-el', !showSit);
            sitBtn.classList.toggle('seated', isSeated);
            sitBtn.textContent = isSeated ? 'STAND' : (nearSeat ? nearSeat.label : 'SIT');
          }
        } else if (lastSitVisible || lastSeatedState) {
          lastSitVisible = false; lastSeatedState = false; nearSeat = null;
          sitBtn.classList.add('hidden-el');
        }
        const gasOn = (keys.has('KeyW') || keys.has('ArrowUp') || touch.gas) ? 1 : 0;
        audio.update(me.rpm, gasOn, me.sl / 10, Math.abs(me.fwd) / spec.topSpeed, me.sf, me.gr, spec.soundType);
      }
      if (frame % 4 === 0) drawMinimap(snap.players, snap.myId, snap.npcs);
    }

    // Update camera BEFORE streaming/culling updates so buildings, trees, NPCs & animals NEVER lag on teleport!
    if (customCam) {
      camera.position.copy(customCam.p);
      camera.lookAt(customCam.t);
    } else if (me) {
      const mode = CAM_MODES[camModeIdx];
      const fx = Math.sin(me.yaw);
      const fz = Math.cos(me.yaw);
      const spdT = Math.min(1, Math.abs(me.fwd) / 68);
      const entry = playerVehicles.get(me.id);
      const spec = entry ? entry.veh.spec : VEHICLES[0];
      const hoodH = spec.hoodHeight || 0.85;
      const modelType = spec.model || 'ferrari';
      const isOff = modelType === 'glb_static';
      const isBoat = modelType === 'boat';
      const isShip = modelType === 'ship';
      const isDrone = modelType === 'drone';
      const isHuman = modelType === 'human';

      if (mode === 'CHASE' || mode === 'FAR') {
        const baseD = spec.camDist ?? (isShip ? 42.0 : isBoat ? 14.5 : isDrone ? 4.4 : isHuman ? 4.5 : isOff ? 8.2 : 6.5);
        const baseH = spec.camHeight ?? (isShip ? 15.5 : isBoat ? 4.6 : isDrone ? 1.75 : isHuman ? 2.05 : isOff ? 3.0 : 2.15);
        const dist = (mode === 'FAR' ? baseD * 1.48 : baseD) + spdT * (isShip ? 2.5 : isDrone ? 1.2 : isHuman ? 0.5 : 1.5);
        const height = (mode === 'FAR' ? baseH * 1.38 : baseH) + spdT * (isHuman ? 0.1 : 0.35);
        const lookFwd = isShip ? 10.0 : isBoat ? 6.0 : isDrone ? 5.2 : isHuman ? 2.8 : 4.6;
        const lookY = isShip ? 4.6 : isBoat ? 1.4 : isDrone ? -0.45 : isHuman ? 1.32 : isOff ? 1.45 : 1.05;
        camGoal.set(me.x - fx * dist, me.y + height, me.z - fz * dist);
        camTarget.set(me.x + fx * lookFwd, me.y + lookY, me.z + fz * lookFwd);
        if (camGoal.y < me.cy) camGoal.y = me.cy;
        const f = damp(camera.fov, (isDrone ? 58 : isShip ? 58 : isHuman ? 54 : 56) + spdT * (isShip ? 5 : isHuman ? 4 : 14), 7, dt);
        if (Math.abs(f - lastFov) > 0.04) { camera.fov = f; camera.updateProjectionMatrix(); lastFov = f; }
        camPosSmooth.lerp(camGoal, 1 - Math.exp(-10 * dt));
        camLookSmooth.lerp(camTarget, 1 - Math.exp(-14 * dt));
        camera.position.copy(camPosSmooth);
        if (camShake > 0.01) {
          camera.position.x += (Math.random() - 0.5) * camShake * 0.55;
          camera.position.y += (Math.random() - 0.5) * camShake * 0.45;
        }
        camera.lookAt(camLookSmooth);
      } else if (mode === 'HOOD') {
        const fwdOff = isDrone ? 0.45 : isShip ? 3.2 : isBoat ? 1.1 : isHuman ? 0.25 : 0.58;
        const yOff = isDrone ? -0.14 : isShip ? hoodH + 1.8 : isHuman ? 1.62 : hoodH + 0.48;
        camGoal.set(me.x + fx * fwdOff, me.y + yOff, me.z + fz * fwdOff);
        camTarget.set(me.x + fx * (isShip ? 42 : 28), me.y + (isDrone ? -5.0 : isShip ? hoodH + 0.6 : isHuman ? 1.56 : hoodH + 0.15), me.z + fz * (isShip ? 42 : 28));
        const f = damp(camera.fov, (isDrone ? 74 : 66) + spdT * 10, 7, dt);
        if (Math.abs(f - lastFov) > 0.04) { camera.fov = f; camera.updateProjectionMatrix(); lastFov = f; }
        camera.position.copy(camGoal);
        camera.lookAt(camTarget);
      } else {
        if (!dragging) orbitYaw += dt * 0.22;
        const orbR = spec.camDist ? spec.camDist * 1.02 : (isShip ? 40.0 : isBoat ? 14.5 : isDrone ? 3.4 : isHuman ? 4.2 : isOff ? 8.6 : 7.6);
        camera.position.set(
          me.x + Math.sin(me.yaw + orbitYaw) * Math.cos(orbitPitch) * orbR,
          me.y + Math.sin(orbitPitch) * orbR + (isDrone ? 0.4 : isShip ? 4.2 : isHuman ? 1.1 : 1.05),
          me.z + Math.cos(me.yaw + orbitYaw) * Math.cos(orbitPitch) * orbR
        );
        camera.lookAt(me.x, me.y + (isDrone ? 0.0 : isShip ? 4.0 : isHuman ? 1.2 : 0.95), me.z);
      }
    }

    worldView.update(dt, elapsed, preset, camera.position);
    jaaliGate.update(preset, playerPos, dt, snap ? snap.gates : null);
    cityView.update(dt, elapsed, preset, camera.position);
    if (scene.fog) {
      scene.fog.color.setHex(preset.fogColor);
      scene.fog.density = preset.fogDensity;
    }
    dinoPark.update(dt, elapsed, camera.position, playerPos, scene.fog);
    pyramidBeach.update(dt, elapsed, preset, camera.position);
    christmasLand.update(dt, elapsed, camera.position, playerPos, me ? me.sf : 0, me ? me.yaw : 0, me ? me.fwd : 0);
    mixLand.update(dt, elapsed, camera.position);
    updateJingleBgm(playerPos.x >= XMAS_MIN_X - 40);
    pedestrians.update(dt, elapsed, camera.position);
    animals.update(dt, elapsed, camera.position);
    watercraft.update(dt, elapsed, preset);
    vegetation.update(dt, elapsed);
    sky.update(elapsed, playerPos);
    particles.update(dt, elapsed, playerPos, preset.isNight);
    if (!mapModal.classList.contains('hidden') && mapZoom < 2.2) {
      mapCloudsT += dt;
      if (frame % 3 === 0) drawMapClouds();
    }

    if (GFX_PRESETS[gfxIdx].bloom && preset.bloomStrength > 0.001) composer.render();
    else renderer.render(scene, camera);
    frame++;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (paused || document.hidden) return;
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) * 0.001));
    lastTs = now;
    elapsed += dt;
    syncInput();
    tick(dt, now);
    fpsBuf[fpsPtr] = now - fpsPrev;
    fpsPrev = now;
    fpsPtr = (fpsPtr + 1) % 60;
  }

  // Debug & verification API
  window.__apexDebug = {
    ready: true,
    setPaused(v) { paused = v; },
    showSplash(show) {
      loadingScreen.style.display = show ? 'flex' : 'none';
      loadingScreen.classList.toggle('fade-out', !show);
      hud.classList.toggle('hidden', show);
    },
    setCamera(px, py, pz, tx, ty, tz) { customCam = { p: new THREE.Vector3(px, py, pz), t: new THREE.Vector3(tx, ty, tz) }; },
    clearCamera() { customCam = null; },
    setCar(idx) { carIdx = idx % VEHICLES.length; net.sendAction('car', { idx: carIdx }); },
    setGfx(idx) { gfxIdx = (idx - 1 + GFX_PRESETS.length) % GFX_PRESETS.length; cycleGfx(); return GFX_PRESETS[gfxIdx].label; },
    getGfxPresets: () => GFX_PRESETS.map((g, i) => ({ i, id: g.id, label: g.label })),
    getVehicles: () => VEHICLES.map((v, i) => ({ i, id: v.id, name: v.name, model: v.model, rotY: v.rotY || 0 })),
    setSpeedLimit(kmh) { applySpeedLimit(kmh); },
    openSpeedModal(show) { speedModal.classList.toggle('hidden', !show); },
    openMap(show) { if (show) openMap(); else mapModal.classList.add('hidden'); },
    setMapZoom(z, cx, cz) { setMapZoom(z, cx, cz); },
    async setHumansEnabled(on) { return setHumansEnabled(on); },
    getHumansStats: () => pedestrians.getStats(),
    async setAnimalsEnabled(on) { return setAnimalsEnabled(on); },
    getAnimalsStats: () => animals.getStats(),
    getGateState: () => jaaliGate.getGateState(),
    getDinoStats: () => dinoPark.getStats(),
    getStormFactor: () => dinoPark.getStormFactor(),
    setStorm(v) { dinoPark.setStorm(v); },
    getXmasStats: () => christmasLand.getStats(),
    getMixStats: () => mixLand.getStats(),
    setSnowfall: (on) => setSnowfallEnabled(on),
    getBgmState: () => ({ wantPlay: jingleWantPlay, paused: jingleBgm.paused, loop: jingleBgm.loop, src: jingleBgm.getAttribute('src') }),
    stampSnowTrackTest(x, z, yaw = Math.PI * 0.5) {
      for (let i = 0; i < 16; i++) {
        christmasLand.stampSnowTracks(x + Math.sin(yaw) * i * 1.6, 4.31, z + Math.cos(yaw) * i * 1.6, yaw);
      }
    },
    getSeatCount: () => pyramidBeach.getSeatAnchors().length,
    getFirstSeat: (labelSub = '') => {
      const arr = pyramidBeach.getSeatAnchors();
      if (!labelSub) return arr[0] || null;
      return arr.find((s) => (s.label || '').toUpperCase().includes(labelSub.toUpperCase())) || arr[0] || null;
    },
    sitNearest() {
      const s = pyramidBeach.findNearestSeat(playerPos.x, playerPos.z, 12);
      if (s) { net.sendAction('sit', { x: s.x, y: s.y, z: s.z, yaw: s.yaw }); return s; }
      return null;
    },
    getJoystickVisible: () => !humanJoystick.classList.contains('hidden-el'),
    setJoystick(jx, jz) {
      touch.jx = THREE.MathUtils.clamp(Number(jx) || 0, -1, 1);
      touch.jz = THREE.MathUtils.clamp(Number(jz) || 0, -1, 1);
      setJoystickVisual(touch.jx, touch.jz);
      syncInput(true);
    },
    teleport(x, z, yaw = 0) { net.sendAction('teleport', { x, z, yaw }); },
    async setSky(idx) {
      skyIdx = idx % SKY_PRESETS.length;
      const p = await sky.applyPreset(skyIdx);
      lblTime.textContent = p.label;
      bloomPass.strength = p.bloomStrength;
      bloomPass.threshold = p.bloomThreshold;
      mapDirty = true;
    },
    renderFrame(snapCam = false, dt = 0.016) {
      if (snapCam) {
        const st = net.getInterpolatedState(performance.now());
        const me = st?.players.find((p) => p.id === st.myId);
        if (me) {
          const fx = Math.sin(me.yaw), fz = Math.cos(me.yaw);
          const entry = playerVehicles.get(me.id);
          const spec = entry ? entry.veh.spec : VEHICLES[0];
          const mt = spec.model || 'ferrari';
          const isShip = mt === 'ship';
          const isBoat = mt === 'boat';
          const isDrone = mt === 'drone';
          const isHuman = mt === 'human';
          const isOff = mt === 'glb_static';
          const d = spec.camDist ?? (isShip ? 44.0 : isBoat ? 17.5 : isDrone ? 3.1 : isHuman ? 4.5 : isOff ? 8.2 : 6.5);
          const h = spec.camHeight ?? (isShip ? 16.5 : isBoat ? 5.8 : isDrone ? 1.08 : isHuman ? 2.05 : isOff ? 3.0 : 2.15);
          const lookFwd = isShip ? 10.0 : isBoat ? 6.0 : isDrone ? 5.2 : isHuman ? 2.8 : 4.6;
          const lookY = isShip ? 4.6 : isBoat ? 1.4 : isDrone ? -0.45 : isHuman ? 1.32 : isOff ? 1.45 : 1.05;
          camPosSmooth.set(me.x - fx * d, Math.max(me.y + h, me.cy), me.z - fz * d);
          camLookSmooth.set(me.x + fx * lookFwd, me.y + lookY, me.z + fz * lookFwd);
          camera.fov = isDrone ? 58 : isShip ? 58 : isHuman ? 54 : 56; camera.updateProjectionMatrix();
        }
      }
      frame = 0;
      tick(dt, performance.now());
    },
    getPos() {
      const st = net.getInterpolatedState(performance.now());
      const me = st?.players.find((p) => p.id === st.myId);
      return me ? { x: me.x, y: me.y, z: me.z, yaw: me.yaw, spd: me.spd, gr: me.gr, sf: me.sf } : null;
    },
    getCollidersCount: () => colliders.list.length,
    getPerf() {
      let sum = 0, cnt = 0;
      for (let i = 0; i < 60; i++) if (fpsBuf[i] > 0 && fpsBuf[i] < 500) { sum += fpsBuf[i]; cnt++; }
      const ms = cnt ? sum / cnt : 0;
      return {
        fps: ms ? +(1000 / ms).toFixed(1) : 0,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        colliders: colliders.list.length,
        sky: sky.getPreset().label,
        car: lblCar.textContent,
        gfx: GFX_PRESETS[gfxIdx].label,
      };
    },
  };

  setProgress(100, 'Ready to explore!');
  setTimeout(() => {
    loadingScreen.classList.add('fade-out');
    hud.classList.remove('hidden');
    setTimeout(() => { loadingScreen.style.display = 'none'; }, 550);
  }, 650);
  requestAnimationFrame(loop);
})().catch((e) => {
  console.error('Apex Horizon init failed:', e);
  loadingStatus.textContent = `Load error: ${e.message}`;
});
