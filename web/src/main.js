import { THREE } from '../assets/vendor.js';
import {
  ZONE_NAMES,
  LODGE_POS,
  CAMP_POS,
  OFFROAD_POS,
  SUMMIT_POS,
  WINDMILL_POS,
  HARBOR_CX,
  HARBOR_Z,
  NORTH_BRIDGE_CX,
  NORTH_BRIDGE_Z,
  SOUTH_BRIDGE_CX,
  SOUTH_BRIDGE_Z,
  FORD_CX,
  FORD_Z,
  TUNNEL_WEST_PORTAL,
  TUNNEL_EAST_PORTAL,
  RAIL_Z,
  RAIL_START_X,
  RAIL_END_X,
  TRAIN_STATION_POS,
  RUNWAY_CENTER_X,
  RUNWAY_CENTER_Z,
  RUNWAY_LEN,
  RUNWAY_W,
  riverCenterX,
  riverHalfWidth,
  createWorldData,
  createColliderGrid,
} from './worldData.js';
import { VEHICLES, SKY_PRESETS, GFX_PRESETS } from './vehiclesData.js';
import { loadAllTextures } from './textures.js';
import { createSkySystem } from './skySystem.js';
import { buildWorld } from './worldBuilder.js';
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
  { name: 'GRAND STONE TUNNEL', tag: 'TUNNEL', x: TUNNEL_WEST_PORTAL.x - 42, z: TUNNEL_WEST_PORTAL.z, yaw: Math.PI * 0.5 },
  { name: 'TUNNEL INTERIOR', tag: 'ARCH', x: 1240, z: TUNNEL_WEST_PORTAL.z, y: 8.15, yaw: Math.PI * 0.5 },
  { name: 'ALPINE CENTRAL STATION', tag: 'TRAIN', x: TRAIN_STATION_POS.x, z: RAIL_Z + 52, yaw: Math.PI },
  { name: 'ALPINE INTL AIRPORT', tag: 'AIRPORT', x: RUNWAY_CENTER_X, z: 266, yaw: 0 },
  { name: 'RUNWAY 09 / 27', tag: '400 KM/H', x: RUNWAY_CENTER_X - 360, z: RUNWAY_CENTER_Z, yaw: Math.PI * 0.5 },
  { name: 'HARBOR PIER & SHIPS', tag: 'LAKE', x: HARBOR_CX + 10, z: HARBOR_Z, yaw: -Math.PI * 0.5 },
  { name: 'SNOWY SUMMIT DECK', tag: '4X4 PEAK', x: SUMMIT_POS.x + 8, z: SUMMIT_POS.z + 18, yaw: -Math.PI * 0.7 },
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
const worldMapCanvas = document.getElementById('worldmap-canvas');
const worldMapCtx = worldMapCanvas.getContext('2d');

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
const handbrakeBtn = document.getElementById('btn-handbrake');
const serverUrlInput = document.getElementById('server-url-input');
const serverModalStatus = document.getElementById('server-modal-status');

function setProgress(pct, msg) {
  loadingBar.style.width = `${pct}%`;
  loadingStatus.textContent = msg;
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
let gfxIdx = 1; // HIGH default
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, GFX_PRESETS[gfxIdx].dprCap));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = SKY_PRESETS[0].exposure;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.25, 4600);

function damp(a, b, rate, dt) {
  return THREE.MathUtils.lerp(a, b, 1 - Math.exp(-rate * dt));
}

(async function boot() {
  initPwa();
  setProgress(14, 'Loading ultra-realistic PBR wood, rock & snow...');
  const tex = await loadAllTextures(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  setProgress(30, 'Baking HDRI sky & atmospheric reflections...');
  const sky = createSkySystem(renderer, scene);
  await sky.applyPreset(0);
  sky.setShadowMapSize(GFX_PRESETS[gfxIdx].shadowSize);

  setProgress(48, 'Building 2x expanded valley, lake, bridges & harbor...');
  const worldData = createWorldData();
  const colliders = createColliderGrid(48);
  const worldView = buildWorld(scene, tex, sky, worldData, colliders);

  setProgress(62, 'Growing alpine forests, wildflowers & rock colliders...');
  const vegetation = await buildVegetation(scene, worldData, tex, colliders, GFX_PRESETS[gfxIdx].grassRatio);

  setProgress(82, 'Loading Land Cruiser, Baja Truck, Jeep, Tall Ship, Yacht & Drone...');
  const vehFactory = createVehicleFactory(scene, tex);
  await vehFactory.preload();
  await worldView.loadProps();
  const watercraft = buildWatercraft(scene, tex, worldData, vehFactory);
  const traffic = vehFactory.createTrafficRenderer(14);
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
      tagCar.textContent = isDrone ? 'MODE' : isShip ? 'SHIP' : isBoat ? 'BOAT' : 'CAR';
      droneAltGroup.classList.toggle('hidden-el', !isDrone);
      handbrakeBtn.classList.toggle('hidden-el', isDrone || isBoat || isShip);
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
  const touch = { left: false, right: false, gas: false, brake: false, drift: false, up: false, down: false };
  function syncInput() {
    net.sendInput({
      left: keys.has('KeyA') || keys.has('ArrowLeft') || touch.left,
      right: keys.has('KeyD') || keys.has('ArrowRight') || touch.right,
      gas: keys.has('KeyW') || keys.has('ArrowUp') || touch.gas,
      brake: keys.has('KeyS') || keys.has('ArrowDown') || touch.brake,
      drift: keys.has('Space') || touch.drift,
      up: keys.has('KeyE') || keys.has('ShiftLeft') || touch.up,
      down: keys.has('KeyQ') || keys.has('ControlLeft') || touch.down,
    });
  }
  function bindTouch(el, prop) {
    const activeIds = new Set();
    const update = () => {
      const on = activeIds.size > 0;
      touch[prop] = on;
      el.classList.toggle('active', on);
      syncInput();
    };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); audio.init(); el.setPointerCapture(e.pointerId); activeIds.add(e.pointerId); update(); });
    const up = (e) => { activeIds.delete(e.pointerId); update(); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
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
  };
  const cycleCar = () => { carIdx = (carIdx + 1) % VEHICLES.length; net.sendAction('car', { idx: carIdx }); };
  const cycleLights = () => { lightsMode = lightsMode === 'AUTO' ? 'ON' : lightsMode === 'ON' ? 'OFF' : 'AUTO'; lblLights.textContent = lightsMode; };
  const cycleGfx = () => {
    gfxIdx = (gfxIdx + 1) % GFX_PRESETS.length;
    const g = GFX_PRESETS[gfxIdx];
    lblGfx.textContent = g.label;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, g.dprCap));
    renderer.setSize(window.innerWidth, window.innerHeight);
    sky.setShadowMapSize(g.shadowSize);
    vegetation.setGrassRatio(g.grassRatio);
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
      const act = { x: lm.x, z: lm.z, yaw: lm.yaw };
      if (Number.isFinite(lm.y)) act.y = lm.y;
      net.sendAction('teleport', act);
      mapModal.classList.add('hidden');
    });
    landmarkListEl.appendChild(btn);
  }
  const openMap = () => { drawWorldMap(); mapModal.classList.remove('hidden'); };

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
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); syncInput(); });

  // Pre-rendered static minimap background canvas (Emerald Valley + Grand Stone Tunnel + Outer Alps + Rail + Airport!)
  const mapCoord = (x, z, size = 144) => [((x + 1180) / 4680) * size, size * 0.5 + (z / 4680) * size];
  function renderStaticMapBg(size) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const m = c.getContext('2d');
    m.fillStyle = '#0a1220'; m.fillRect(0, 0, size, size);

    // Subtle Outer Alps valley tint region east of x=1520
    const [ox0, oy0] = mapCoord(1520, -1100, size);
    const [ox1, oy1] = mapCoord(3460, 1100, size);
    m.fillStyle = 'rgba(30, 52, 42, 0.52)';
    m.fillRect(ox0, oy0, ox1 - ox0, oy1 - oy0);

    // Divider mountain ridge hint along x = 1520
    m.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    m.lineWidth = Math.max(1.5, size * 0.012);
    m.beginPath(); m.moveTo(ox0, 0); m.lineTo(ox0, size); m.stroke();

    // Draw river & widened Emerald Alpine Lake
    m.fillStyle = 'rgba(34, 152, 198, 0.56)';
    m.beginPath();
    for (let z = -1020; z <= 1020; z += 40) {
      const [x, y] = mapCoord(riverCenterX(z) - riverHalfWidth(z), z, size);
      if (z === -1020) m.moveTo(x, y); else m.lineTo(x, y);
    }
    for (let z = 1020; z >= -1020; z -= 40) {
      const [x, y] = mapCoord(riverCenterX(z) + riverHalfWidth(z), z, size);
      m.lineTo(x, y);
    }
    m.closePath(); m.fill();

    // Draw Runway 09/27 tarmac bar
    const [rx0, ry0] = mapCoord(RUNWAY_CENTER_X - RUNWAY_LEN * 0.5, RUNWAY_CENTER_Z - RUNWAY_W * 0.6, size);
    const [rx1, ry1] = mapCoord(RUNWAY_CENTER_X + RUNWAY_LEN * 0.5, RUNWAY_CENTER_Z + RUNWAY_W * 0.6, size);
    m.fillStyle = '#334155';
    m.fillRect(rx0, ry0, Math.max(2, rx1 - rx0), Math.max(3, ry1 - ry0));
    m.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    m.lineWidth = 1;
    m.beginPath(); m.moveTo(rx0 + 2, (ry0 + ry1) * 0.5); m.lineTo(rx1 - 2, (ry0 + ry1) * 0.5); m.stroke();

    // Draw Alpine Express Railway line (dashed steel white/gray)
    const [rlx0, rly0] = mapCoord(RAIL_START_X, RAIL_Z, size);
    const [rlx1, rly1] = mapCoord(RAIL_END_X, RAIL_Z, size);
    m.save();
    m.strokeStyle = '#93c5fd';
    m.lineWidth = Math.max(1.5, size * 0.011);
    m.setLineDash([Math.max(3, size * 0.016), Math.max(2, size * 0.010)]);
    m.beginPath(); m.moveTo(rlx0, rly0); m.lineTo(rlx1, rly1); m.stroke();
    m.restore();

    // Draw Highway & Outer Alps paved loop
    m.strokeStyle = 'rgba(226, 232, 240, 0.82)';
    m.lineWidth = Math.max(1.6, size * 0.014);
    for (const spl of [worldData.highway, worldData.tunnelApproach, worldData.outerPortalSpur, worldData.outerLoop]) {
      m.beginPath();
      for (let i = 0; i < spl.sampleCount; i += (spl.sampleCount > 200 ? 6 : 3)) {
        const p = spl.samples[i].pt;
        const [x, y] = mapCoord(p.x, p.z, size);
        if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
      }
      if (spl.closed) m.closePath();
      m.stroke();
    }

    // Draw Grand Stone Tunnel (amber dashed)
    const [tx0, ty0] = mapCoord(TUNNEL_WEST_PORTAL.x, TUNNEL_WEST_PORTAL.z, size);
    const [tx1, ty1] = mapCoord(TUNNEL_EAST_PORTAL.x, TUNNEL_EAST_PORTAL.z, size);
    m.save();
    m.strokeStyle = '#fb923c';
    m.lineWidth = Math.max(2.2, size * 0.018);
    m.setLineDash([Math.max(3, size * 0.018), Math.max(2, size * 0.010)]);
    m.beginPath(); m.moveTo(tx0, ty0); m.lineTo(tx1, ty1); m.stroke();
    m.restore();

    // Draw Gravel Summit & Off-Road trails
    m.strokeStyle = 'rgba(217, 169, 98, 0.72)';
    m.lineWidth = Math.max(1.2, size * 0.010);
    for (const spl of [worldData.summitTrail, worldData.offroadTrail, worldData.harborSpur]) {
      m.beginPath();
      for (let i = 0; i < spl.sampleCount; i += 3) {
        const p = spl.samples[i].pt;
        const [x, y] = mapCoord(p.x, p.z, size);
        if (i === 0) m.moveTo(x, y); else m.lineTo(x, y);
      }
      if (spl.closed) m.closePath();
      m.stroke();
    }

    // Highlight bridges
    m.strokeStyle = '#f59e0b'; m.lineWidth = Math.max(2.0, size * 0.016);
    for (const [cx, half, z] of [[NORTH_BRIDGE_CX, 84, NORTH_BRIDGE_Z], [SOUTH_BRIDGE_CX, 84, SOUTH_BRIDGE_Z]]) {
      const [x1, y1] = mapCoord(cx - half, z, size);
      const [x2, y2] = mapCoord(cx + half, z, size);
      m.beginPath(); m.moveTo(x1, y1); m.lineTo(x2, y2); m.stroke();
    }

    // Landmark pins
    for (const lm of LANDMARKS) {
      const [x, y] = mapCoord(lm.x, lm.z, size);
      m.fillStyle = lm.tag === 'LAKE' ? '#38bdf8' : lm.tag === '4X4 PEAK' ? '#f8fafc' : lm.tag === 'TRAIN' ? '#60a5fa' : lm.tag === 'AIRPORT' || lm.tag === '400 KM/H' ? '#c084fc' : lm.tag === 'TUNNEL' || lm.tag === 'ARCH' ? '#fb923c' : '#fbbf24';
      m.beginPath(); m.arc(x, y, Math.max(2.0, size * 0.014), 0, Math.PI * 2); m.fill();
    }
    return c;
  }

  const mmBg = renderStaticMapBg(144);
  const wmBg = renderStaticMapBg(320);

  function drawMinimap(players, myId, npcs) {
    minimapCtx.clearRect(0, 0, 144, 144);
    minimapCtx.drawImage(mmBg, 0, 0);
    if (npcs) {
      minimapCtx.fillStyle = '#38bdf8';
      for (let i = 0; i < npcs.length; i++) {
        const [x, y] = mapCoord(npcs[i].x, npcs[i].z, 144);
        minimapCtx.beginPath(); minimapCtx.arc(x, y, 1.8, 0, Math.PI * 2); minimapCtx.fill();
      }
    }
    if (players) {
      for (const p of players) {
        const [x, y] = mapCoord(p.x, p.z, 144);
        minimapCtx.save();
        minimapCtx.translate(x, y);
        minimapCtx.rotate(-p.yaw + Math.PI);
        minimapCtx.fillStyle = p.id === myId ? '#fb7185' : '#a3e635';
        minimapCtx.beginPath(); minimapCtx.moveTo(0, -5.5); minimapCtx.lineTo(3.8, 4.0); minimapCtx.lineTo(-3.8, 4.0); minimapCtx.closePath(); minimapCtx.fill();
        minimapCtx.restore();
      }
    }
  }

  function drawWorldMap() {
    worldMapCtx.clearRect(0, 0, 320, 320);
    worldMapCtx.drawImage(wmBg, 0, 0);
    worldMapCtx.font = 'bold 9px sans-serif';
    worldMapCtx.textAlign = 'center';
    const shortLabels = {
      'GRAND STONE TUNNEL': 'TUNNEL',
      'TUNNEL INTERIOR': '',
      'ALPINE CENTRAL STATION': 'STATION',
      'ALPINE INTL AIRPORT': 'AIRPORT',
      'RUNWAY 09 / 27': 'RWY 09/27',
    };
    for (const lm of LANDMARKS) {
      const label = lm.name in shortLabels ? shortLabels[lm.name] : lm.name.split(' ')[0];
      if (!label) continue;
      const [x, y] = mapCoord(lm.x, lm.z, 320);
      worldMapCtx.fillStyle = '#f8fafc';
      const yOff = lm.tag === '400 KM/H' ? 14 : lm.tag === 'AIRPORT' ? -10 : -6;
      worldMapCtx.fillText(label, x, y + yOff);
    }
    const [px, py] = mapCoord(playerPos.x, playerPos.z, 320);
    worldMapCtx.fillStyle = '#fb7185';
    worldMapCtx.beginPath(); worldMapCtx.arc(px, py, 5.5, 0, Math.PI * 2); worldMapCtx.fill();
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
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
        v.applyVisualState(p.ws, p.st, p.br, p.bp);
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
        const gasOn = (keys.has('KeyW') || keys.has('ArrowUp') || touch.gas) ? 1 : 0;
        audio.update(me.rpm, gasOn, me.sl / 10, Math.abs(me.fwd) / spec.topSpeed, me.sf, me.gr, spec.soundType);
      }
      if (frame % 4 === 0) drawMinimap(snap.players, snap.myId, snap.npcs);
    }

    worldView.update(dt, elapsed, preset, camera.position);
    watercraft.update(dt, elapsed, preset);
    vegetation.update(dt, elapsed);
    sky.update(elapsed, playerPos);
    particles.update(dt, elapsed, playerPos, preset.isNight);

    // Camera tracking + smooth collision shake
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

      if (mode === 'CHASE' || mode === 'FAR') {
        const baseD = spec.camDist ?? (isShip ? 42.0 : isBoat ? 14.5 : isDrone ? 4.4 : isOff ? 8.2 : 6.5);
        const baseH = spec.camHeight ?? (isShip ? 15.5 : isBoat ? 4.6 : isDrone ? 1.75 : isOff ? 3.0 : 2.15);
        const dist = (mode === 'FAR' ? baseD * 1.48 : baseD) + spdT * (isShip ? 2.5 : isDrone ? 1.2 : 1.5);
        const height = (mode === 'FAR' ? baseH * 1.38 : baseH) + spdT * 0.35;
        const lookFwd = isShip ? 10.0 : isBoat ? 6.0 : isDrone ? 5.2 : 4.6;
        const lookY = isShip ? 4.6 : isBoat ? 1.4 : isDrone ? -0.45 : isOff ? 1.45 : 1.05;
        camGoal.set(me.x - fx * dist, me.y + height, me.z - fz * dist);
        camTarget.set(me.x + fx * lookFwd, me.y + lookY, me.z + fz * lookFwd);
        if (camGoal.y < me.cy) camGoal.y = me.cy;
        if (me.cm !== undefined && camGoal.y > me.cm) camGoal.y = me.cm;
        const f = damp(camera.fov, (isDrone ? 58 : isShip ? 58 : 56) + spdT * (isShip ? 5 : 14), 7, dt);
        if (Math.abs(f - lastFov) > 0.04) { camera.fov = f; camera.updateProjectionMatrix(); lastFov = f; }
        camPosSmooth.lerp(camGoal, 1 - Math.exp(-10 * dt));
        camLookSmooth.lerp(camTarget, 1 - Math.exp(-14 * dt));
        if (me.cm !== undefined && camPosSmooth.y > me.cm) camPosSmooth.y = me.cm;
        camera.position.copy(camPosSmooth);
        if (camShake > 0.01) {
          camera.position.x += (Math.random() - 0.5) * camShake * 0.55;
          camera.position.y += (Math.random() - 0.5) * camShake * 0.45;
        }
        camera.lookAt(camLookSmooth);
      } else if (mode === 'HOOD') {
        const fwdOff = isDrone ? 0.45 : isShip ? 3.2 : isBoat ? 1.1 : 0.58;
        const yOff = isDrone ? -0.14 : isShip ? hoodH + 1.8 : hoodH + 0.48;
        camGoal.set(me.x + fx * fwdOff, me.y + yOff, me.z + fz * fwdOff);
        camTarget.set(me.x + fx * (isShip ? 42 : 28), me.y + (isDrone ? -5.0 : isShip ? hoodH + 0.6 : hoodH + 0.15), me.z + fz * (isShip ? 42 : 28));
        const f = damp(camera.fov, (isDrone ? 74 : 66) + spdT * 10, 7, dt);
        if (Math.abs(f - lastFov) > 0.04) { camera.fov = f; camera.updateProjectionMatrix(); lastFov = f; }
        camera.position.copy(camGoal);
        camera.lookAt(camTarget);
      } else {
        if (!dragging) orbitYaw += dt * 0.22;
        const orbR = spec.camDist ? spec.camDist * 1.02 : (isShip ? 40.0 : isBoat ? 14.5 : isDrone ? 3.4 : isOff ? 8.6 : 7.6);
        let oy = me.y + Math.sin(orbitPitch) * orbR + (isDrone ? 0.4 : isShip ? 4.2 : 1.05);
        if (me.cm !== undefined && oy > me.cm) oy = me.cm;
        camera.position.set(
          me.x + Math.sin(me.yaw + orbitYaw) * Math.cos(orbitPitch) * orbR,
          oy,
          me.z + Math.cos(me.yaw + orbitYaw) * Math.cos(orbitPitch) * orbR
        );
        camera.lookAt(me.x, me.y + (isDrone ? 0.0 : isShip ? 4.0 : 0.95), me.z);
      }
    }

    renderer.render(scene, camera);
    frame++;
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (paused || document.hidden) return;
    const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) * 0.001));
    lastTs = now;
    elapsed += dt;
    if (frame % 2 === 0) syncInput();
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
    getVehicles: () => VEHICLES.map((v, i) => ({ i, id: v.id, name: v.name, model: v.model, rotY: v.rotY || 0 })),
    setSpeedLimit(kmh) { applySpeedLimit(kmh); },
    openSpeedModal(show) { speedModal.classList.toggle('hidden', !show); },
    openMapModal(show) { if (show) drawWorldMap(); mapModal.classList.toggle('hidden', !show); },
    teleport(x, z, yaw = 0, y = undefined) {
      const act = { x, z, yaw };
      if (Number.isFinite(y)) act.y = y;
      net.sendAction('teleport', act);
    },
    async setSky(idx) {
      skyIdx = idx % SKY_PRESETS.length;
      const p = await sky.applyPreset(skyIdx);
      lblTime.textContent = p.label;
    },
    renderFrame(snapCam = false) {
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
          const isOff = mt === 'glb_static';
          const d = spec.camDist ?? (isShip ? 44.0 : isBoat ? 17.5 : isDrone ? 3.1 : isOff ? 8.2 : 6.5);
          const h = spec.camHeight ?? (isShip ? 16.5 : isBoat ? 5.8 : isDrone ? 1.08 : isOff ? 3.0 : 2.15);
          const lookFwd = isShip ? 10.0 : isBoat ? 6.0 : isDrone ? 5.2 : 4.6;
          const lookY = isShip ? 4.6 : isBoat ? 1.4 : isDrone ? -0.45 : isOff ? 1.45 : 1.05;
          let cy = Math.max(me.y + h, me.cy);
          if (me.cm !== undefined && cy > me.cm) cy = me.cm;
          camPosSmooth.set(me.x - fx * d, cy, me.z - fz * d);
          camLookSmooth.set(me.x + fx * lookFwd, me.y + lookY, me.z + fz * lookFwd);
          camera.fov = isDrone ? 58 : isShip ? 58 : 56; camera.updateProjectionMatrix();
        }
      }
      frame = 0;
      tick(0.016, performance.now());
    },
    advanceAnim(sec) {
      elapsed += sec;
      worldView.update(sec, elapsed, sky.getPreset(), camera.position);
    },
    getPos() {
      const st = net.getInterpolatedState(performance.now());
      const me = st?.players.find((p) => p.id === st.myId);
      return me ? { x: me.x, y: me.y, z: me.z, yaw: me.yaw, spd: me.spd, gr: me.gr, sf: me.sf, zc: me.zc, zone: ZONE_NAMES[me.zc] } : null;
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
