import { THREE } from '../assets/vendor.js';
import {
  CITY_BASE_Y,
  CENTRAL_PARK,
  CITY_LAKE,
  JUNGLE_MIN_X,
  JUNGLE_MAX_X,
  CITY_MIN_Z,
  CITY_MAX_Z,
  cityRiverCenterX,
  cityRiverHalfWidth,
  riverCenterX,
  riverHalfWidth,
  hash2,
} from './worldData.js';
import { applyLimbAnimation } from './limbAnim.js';

const ANIMAL_SPECS = [
  // Wildlife & Jungle Giants
  { name: 'asian_elephant', h: 3.1, spd: 1.5, hip: 0.45, amp: 0.36, biome: 'jungle' },
  { name: 'bengal_tiger', h: 1.15, spd: 2.8, hip: 0.46, amp: 0.50, biome: 'jungle' },
  { name: 'african_lion', h: 1.25, spd: 2.4, hip: 0.46, amp: 0.46, biome: 'jungle' },
  { name: 'bull_moose', h: 2.25, spd: 1.9, hip: 0.50, amp: 0.42, biome: 'wild' },
  { name: 'black_bear', h: 1.32, spd: 1.8, hip: 0.44, amp: 0.40, biome: 'wild' },
  { name: 'black_wolf', h: 0.92, spd: 3.0, hip: 0.48, amp: 0.52, biome: 'wild' },
  { name: 'arctic_fox', h: 0.58, spd: 2.6, hip: 0.46, amp: 0.52, biome: 'valley' },
  { name: 'axis_deer', h: 1.22, spd: 2.4, hip: 0.52, amp: 0.48, biome: 'all' },
  { name: 'black_tailed_deer', h: 1.18, spd: 2.3, hip: 0.52, amp: 0.48, biome: 'all' },
  { name: 'black_stallion_horse', h: 1.72, spd: 3.2, hip: 0.52, amp: 0.48, biome: 'all' },
  { name: 'brown_horse', h: 1.68, spd: 3.0, hip: 0.52, amp: 0.48, biome: 'all' },
  { name: 'belted_galloway_cow', h: 1.48, spd: 1.2, hip: 0.46, amp: 0.34, biome: 'valley' },
  { name: 'bighorn_sheep', h: 1.05, spd: 1.7, hip: 0.48, amp: 0.42, biome: 'valley' },
  { name: 'boer_goat', h: 0.88, spd: 1.8, hip: 0.48, amp: 0.44, biome: 'valley' },
  { name: 'golden_retriever_dog', h: 0.68, spd: 2.4, hip: 0.46, amp: 0.50, biome: 'park' },
  { name: 'black_tailed_jackrabbit', h: 0.44, spd: 2.6, hip: 0.45, amp: 0.52, biome: 'park' },
];

/**
 * Toggleable ultra-realistic 3D Wildlife & Animal system (v12).
 * Lazy-loads all 16 CC0 textured animal GLBs ONLY when ANIMALS is toggled ON in the Map menu.
 * Uses GPU vertex-shader diagonal-trot quadruped leg swing + head/breathing motion across:
 *   - Alpine Valley meadows, riverbanks & foothills
 *   - Metropolis Central Park & Emerald City Lake lawns
 *   - Dense Emerald Wildwood Jungle safari reserve (elephants, tigers, lions, moose, bears, wolves, deer!)
 * Strictly distance-culled beyond 250m * distMult for silky mobile FPS.
 */
export function createAnimalSystem(scene, gltfLoader, world) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const cache = new Map();
  const animUniforms = [];
  let loadingPromise = null;
  let enabled = false;
  let built = false;
  let distMult = 1.0;

  const animals = [];

  async function ensureLoaded() {
    if (built) return;
    if (loadingPromise) return loadingPromise;
    loadingPromise = (async () => {
      await Promise.all(ANIMAL_SPECS.map(async (sp) => {
        try {
          const gltf = await new Promise((res, rej) =>
            gltfLoader.load(`./models/animals/${sp.name}.glb`, res, undefined, rej)
          );
          const sc = gltf.scene;
          sc.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = false;
            o.receiveShadow = true;
            if (o.material && o.material.isMeshStandardMaterial) {
              o.material.envMapIntensity = 0.78;
              o.material.roughness = Math.max(0.55, o.material.roughness || 0.80);
            }
          });
          sc.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sc);
          const sz = new THREE.Vector3(); box.getSize(sz);
          const ctr = new THREE.Vector3(); box.getCenter(ctr);
          cache.set(sp.name, { scene: sc, size: sz, center: ctr, minY: box.min.y, spec: sp });
        } catch (e) {
          console.warn('Animal model skipped:', sp.name, e);
        }
      }));
      populate();
      built = true;
    })();
    return loadingPromise;
  }

  const slotTemplates = new Map();
  function getAnimalTemplate(name, slotIdx) {
    const key = `${name}:${slotIdx}`;
    if (slotTemplates.has(key)) return slotTemplates.get(key);
    const base = cache.get(name);
    if (!base) return null;
    const cloned = base.scene.clone(true);
    const anim = applyLimbAnimation(cloned, {
      mode: 'quad',
      amp: base.spec.amp,
      hipFrac: base.spec.hip,
      cloneMaterial: true,
    });
    if (anim.uniforms) animUniforms.push({ uniforms: anim.uniforms, phaseOff: slotIdx * 2.094 + hash2(name.length, slotIdx) * 3.1 });
    const entry = { scene: cloned, size: base.size, center: base.center, minY: base.minY, spec: base.spec };
    slotTemplates.set(key, entry);
    return entry;
  }

  function spawnOne(name, x, z, y, roamR, idx) {
    const tpl = getAnimalTemplate(name, idx % 3);
    if (!tpl) return;
    const g = new THREE.Group();
    const m = tpl.scene.clone(true);
    const targetH = tpl.spec.h * (0.90 + hash2(x, z) * 0.22);
    const s = targetH / Math.max(0.1, tpl.size.y);
    m.scale.set(s, s, s);
    m.position.set(-tpl.center.x * s, -tpl.minY * s, -tpl.center.z * s);
    g.add(m);
    g.position.set(x, y, z);
    g.visible = false;
    root.add(g);

    const a0 = hash2(z, x) * Math.PI * 2;
    const r = Math.max(8, roamR);
    animals.push({
      g,
      name,
      cx: x,
      cz: z,
      tx: x + Math.cos(a0) * r,
      tz: z + Math.sin(a0) * r,
      x,
      z,
      baseY: y,
      speed: tpl.spec.spd * (0.78 + hash2(x * 0.1, z * 0.1) * 0.44),
      phase: hash2(idx, 17) * Math.PI * 2,
      roamR: r,
      isValley: x < 1100,
    });
  }

  function pickBiome(list) {
    return ANIMAL_SPECS.filter((s) => list.includes(s.biome)).map((s) => s.name);
  }

  function populate() {
    const junglePool = pickBiome(['jungle', 'wild', 'all']);
    const valleyPool = pickBiome(['valley', 'wild', 'all', 'park']);
    const parkPool = ['axis_deer', 'black_tailed_deer', 'golden_retriever_dog', 'black_tailed_jackrabbit', 'brown_horse', 'black_stallion_horse'];

    // 1. EMERALD WILDWOOD JUNGLE SAFARI (~140 wild animals right along the trail + deep reserve!)
    let idx = 0;
    // Hero welcome herd right inside Giant Jungle Gate & along jungleTrail!
    const showcase = [
      ['asian_elephant', 8490, 152], ['asian_elephant', 8515, 212],
      ['bengal_tiger', 8455, 206], ['african_lion', 8545, 160],
      ['axis_deer', 8440, 148], ['black_stallion_horse', 8580, 198],
      ['bull_moose', 8620, 142], ['brown_horse', 8655, 175],
      ['black_bear', 8705, 126], ['black_wolf', 8690, 210],
    ];
    for (const [name, sx, sz] of showcase) {
      spawnOne(name, sx, sz, CITY_BASE_Y + 0.06, 16, idx++);
    }
    if (world.jungleTrail) {
      const jt = world.jungleTrail;
      for (let i = 0; i < 64; i++) {
        const s = jt.samples[(i * 2 + 12) % jt.sampleCount];
        const side = i % 2 === 0 ? -1 : 1;
        const off = 11 + hash2(i, 7) * 42;
        const name = junglePool[i % junglePool.length];
        spawnOne(name, s.pt.x + s.right.x * side * off, s.pt.z + s.right.z * side * off, CITY_BASE_Y + 0.06, 20, idx++);
      }
    }
    for (let i = 0; i < 66; i++) {
      const x = JUNGLE_MIN_X + 120 + hash2(i * 13, 29) * 1950;
      const z = -1500 + hash2(i * 19, 43) * 3200;
      const name = junglePool[i % junglePool.length];
      spawnOne(name, x, z, CITY_BASE_Y + 0.06, 26 + hash2(i, 7) * 34, idx++);
    }

    // 2. ALPINE VALLEY MEADOWS, LAKE SHORES & FOOTHILLS (~90 animals!)
    for (let i = 0; i < 160 && idx < 220; i++) {
      const x = -880 + hash2(i * 23, 11) * 1840;
      const z = -880 + hash2(i * 31, 17) * 1760;
      if (Math.abs(x - riverCenterX(z)) < riverHalfWidth(z) + 18) continue;
      const y = world.getTerrainHeight(x, z);
      if (y < 1.2 || y > 36) continue;
      const name = valleyPool[idx % valleyPool.length];
      spawnOne(name, x, z, y, 22 + hash2(i, 13) * 28, idx++);
    }

    // 3. METROPOLIS CENTRAL PARK & RIVERBANK GREENBELTS (~55 animals!)
    for (let i = 0; i < 60; i++) {
      const px = CENTRAL_PARK.x0 + 60 + hash2(i * 7, 53) * (CENTRAL_PARK.x1 - CENTRAL_PARK.x0 - 120);
      const pz = CENTRAL_PARK.z0 + 60 + hash2(i * 11, 59) * (CENTRAL_PARK.z1 - CENTRAL_PARK.z0 - 120);
      const dx = (px - CITY_LAKE.cx) / (CITY_LAKE.rx + 46);
      const dz = (pz - CITY_LAKE.cz) / (CITY_LAKE.rz + 46);
      if (dx * dx + dz * dz < 1.0) continue;
      spawnOne(parkPool[i % parkPool.length], px, pz, CITY_BASE_Y + 0.08, 20 + hash2(i, 23) * 22, idx++);
    }
    for (let z = CITY_MIN_Z + 220; z <= CITY_MAX_Z - 220; z += 360) {
      const rx = cityRiverCenterX(z), rw = cityRiverHalfWidth(z);
      spawnOne('axis_deer', rx - rw - 42, z, CITY_BASE_Y + 0.08, 16, idx++);
      spawnOne('golden_retriever_dog', rx + rw + 42, z + 40, CITY_BASE_Y + 0.08, 14, idx++);
    }
  }

  return {
    root,
    isEnabled: () => enabled,
    setDistMult(m) { distMult = Math.max(0.45, Math.min(2.0, m || 1.0)); },
    async setEnabled(on) {
      enabled = !!on;
      if (enabled) {
        await ensureLoaded();
        root.visible = true;
      } else {
        root.visible = false;
      }
      return enabled;
    },
    getStats: () => ({ enabled, loaded: built, total: animals.length }),
    getNearbyDots(px, pz, maxDist = 1100) {
      if (!enabled || !built) return null;
      const d2 = maxDist * maxDist;
      const out = [];
      for (let i = 0; i < animals.length; i++) {
        const a = animals[i];
        if ((a.x - px) ** 2 + (a.z - pz) ** 2 < d2) out.push(a);
      }
      return out;
    },
    update(dt, time, camPos) {
      if (!enabled || !built || !camPos) return;
      const cx = camPos.x, cz = camPos.z;
      const cullD = 250 * distMult;
      const maxD2 = cullD * cullD;

      for (let i = 0; i < animUniforms.length; i++) {
        const u = animUniforms[i];
        u.uniforms.uWalkPhase.value = time * 5.6 + u.phaseOff;
        u.uniforms.uIdleTime.value = time + u.phaseOff;
      }

      for (let i = 0; i < animals.length; i++) {
        const a = animals[i];
        const dx = a.tx - a.x;
        const dz = a.tz - a.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.2) {
          const ang = hash2(time * 0.3 + i, a.x) * Math.PI * 2;
          a.tx = a.cx + Math.cos(ang) * a.roamR;
          a.tz = a.cz + Math.sin(ang) * a.roamR;
        } else {
          const step = Math.min(d, a.speed * dt);
          a.x += (dx / d) * step;
          a.z += (dz / d) * step;
        }
        const d2 = (a.x - cx) ** 2 + (a.z - cz) ** 2;
        if (d2 > maxD2) { if (a.g.visible) a.g.visible = false; continue; }
        a.g.visible = true;
        const y = a.isValley ? Math.max(0.4, world.getTerrainHeight(a.x, a.z)) : a.baseY;
        const hop = Math.abs(Math.sin(time * 5.6 + a.phase)) * (a.name.includes('rabbit') ? 0.14 : 0.045);
        a.g.position.set(a.x, y + hop, a.z);
        a.g.rotation.set(0, Math.atan2(dx, dz), 0);
      }
    },
  };
}
