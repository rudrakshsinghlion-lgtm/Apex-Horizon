import { THREE } from '../assets/vendor.js';
import { CITY_BASE_Y, CITY_CURB_H, CITY_LAKE, hash2 } from './worldData.js';
import { applyLimbAnimation } from './limbAnim.js';

const WALK_MODELS = [
  'walking_pedestrian_man',
  'walking_pedestrian_woman',
  'businessman_with_briefcase',
  'woman_in_business_suit',
  'realistic_young_indian_man',
  'realistic_young_indian_woman',
  'realistic_young_man',
  'realistic_young_woman',
];

const SIT_MODELS = [
  'old_man_sitting_on_bench',
  'female_figure_sitting_pose',
  'man_reading_newspaper',
];

const WORK_MODELS = [
  'street_vendor_with_fruit_cart',
  'street_sweeper_worker',
  'shopkeeper_in_apron',
  'barista_character',
  'traffic_police_officer',
];

const ALL_NPC_MODELS = [...WALK_MODELS, ...SIT_MODELS, ...WORK_MODELS];

/**
 * Toggleable ultra-realistic Human NPC system for Horizon Metropolis (v12).
 * Lazy-loads the 16 CC0 textured human GLBs ONLY when HUMANS is toggled ON in the Map menu.
 * Walking NPCs use a GPU vertex-shader stride animation (moving legs/feet & opposite arm swing!).
 * Strictly distance-culled beyond 235m * distMult for silky mobile FPS.
 */
export function createPedestrianSystem(scene, gltfLoader, anchors = {}) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const cache = new Map();
  let loadingPromise = null;
  let enabled = false;
  let built = false;
  let distMult = 1.0;

  const walkers = [];
  const staticHumans = [];

  async function ensureLoaded() {
    if (built) return;
    if (loadingPromise) return loadingPromise;
    loadingPromise = (async () => {
      await Promise.all(ALL_NPC_MODELS.map(async (name) => {
        try {
          const gltf = await new Promise((res, rej) =>
            gltfLoader.load(`./models/npcs/${name}.glb`, res, undefined, rej)
          );
          const sc = gltf.scene;
          sc.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = false;
            o.receiveShadow = true;
            if (o.material && o.material.isMeshStandardMaterial) {
              o.material.envMapIntensity = 0.82;
              o.material.roughness = Math.max(0.45, o.material.roughness || 0.72);
            }
          });
          sc.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(sc);
          const sz = new THREE.Vector3(); box.getSize(sz);
          const ctr = new THREE.Vector3(); box.getCenter(ctr);
          cache.set(name, { scene: sc, size: sz, center: ctr, minY: box.min.y });
        } catch (e) {
          console.warn('NPC model skipped:', name, e);
        }
      }));
      populate();
      built = true;
    })();
    return loadingPromise;
  }

  // Group walkers into 3 phase-offset shader groups per model so legs & arms genuinely stride
  // with varied cadence while sharing GPU materials (ultra-fast draw calls!).
  const walkerAnimUniforms = [];
  const animTplCache = new Map();
  function getAnimatedTemplate(name, slotIdx) {
    const key = `${name}:${slotIdx}`;
    if (animTplCache.has(key)) return animTplCache.get(key);
    const base = cache.get(name);
    if (!base) return null;
    const cloned = base.scene.clone(true);
    const anim = applyLimbAnimation(cloned, { mode: 'biped', amp: 0.56, hipFrac: 0.50, shoulderFrac: 0.77, armXFrac: 0.42, cloneMaterial: true });
    if (anim.uniforms) walkerAnimUniforms.push({ uniforms: anim.uniforms, phaseOff: slotIdx * 2.094 });
    const entry = { scene: cloned, size: base.size, center: base.center, minY: base.minY };
    animTplCache.set(key, entry);
    return entry;
  }

  function makeHumanClone(name, targetH, walkSlot = -1) {
    const tpl = walkSlot >= 0 ? getAnimatedTemplate(name, walkSlot) : cache.get(name);
    if (!tpl) return null;
    const g = new THREE.Group();
    const m = tpl.scene.clone(true);
    const s = targetH / Math.max(0.1, tpl.size.y);
    m.scale.set(s, s, s);
    m.position.set(-tpl.center.x * s, -tpl.minY * s, -tpl.center.z * s);
    g.add(m);
    return { group: g, mesh: m };
  }

  function populate() {
    const benchList = anchors.benches || [];
    const workList = anchors.workers || [];
    const walkSegs = anchors.walkSegments || [];
    const baseY = CITY_BASE_Y + CITY_CURB_H;

    // 1. SITTING HUMANS ON PARK, WATERFALL, LAKE, RIVER & BOULEVARD BENCHES (~110+)
    const sitLimit = Math.min(benchList.length, 130);
    for (let i = 0; i < sitLimit; i++) {
      const b = benchList[i];
      if (hash2(b.x * 0.3, b.z * 0.3) > 0.78) continue;
      const modelName = SIT_MODELS[i % SIT_MODELS.length];
      const h = modelName === 'old_man_sitting_on_bench' ? 1.42 : (modelName === 'female_figure_sitting_pose' ? 1.28 : 1.72);
      const clone = makeHumanClone(modelName, h);
      if (!clone) continue;
      const g = clone.group;
      const isBenchPair = modelName === 'old_man_sitting_on_bench';
      const yOff = modelName === 'female_figure_sitting_pose' ? 0.30 : 0.0;
      g.position.set(b.x, baseY + yOff, b.z + (isBenchPair ? 0.0 : 0.12));
      g.rotation.y = b.ry + (isBenchPair ? 0 : 0.05);
      g.visible = false;
      root.add(g);
      staticHumans.push({
        g, x: b.x, z: b.z, baseY: baseY + yOff, baseRy: g.rotation.y,
        phase: hash2(b.x, b.z) * Math.PI * 2, mode: 'sit',
      });
    }

    // 2. WORKING HUMANS ACROSS EVERY DISTRICT (~140+)
    const workLimit = Math.min(workList.length, 150);
    for (let i = 0; i < workLimit; i++) {
      const w = workList[i];
      const modelName = w.model || WORK_MODELS[i % WORK_MODELS.length];
      const h = modelName === 'street_vendor_with_fruit_cart' ? 1.92 : (1.68 + hash2(w.x, w.z) * 0.16);
      const clone = makeHumanClone(modelName, h);
      if (!clone) continue;
      const g = clone.group;
      const wy = w.park ? CITY_BASE_Y + 0.08 : baseY;
      g.position.set(w.x, wy, w.z);
      g.rotation.y = w.ry || 0;
      g.visible = false;
      root.add(g);
      staticHumans.push({
        g, x: w.x, z: w.z, baseY: wy, baseRy: w.ry || 0,
        phase: hash2(w.z, w.x) * Math.PI * 2,
        mode: modelName === 'street_sweeper_worker' ? 'sweep' : (modelName === 'traffic_police_officer' ? 'police' : 'work'),
      });
    }

    // 3. WALKING PEDESTRIANS ON EVERY AVENUE, BOULEVARD, PARK, WATERFALL & RIVERBANK (~440+!)
    const walkTarget = Math.min(walkSegs.length, 480);
    for (let i = 0; i < walkTarget; i++) {
      const seg = walkSegs[i];
      const modelName = WALK_MODELS[i % WALK_MODELS.length];
      const h = 1.66 + hash2(i, 7) * 0.20;
      const clone = makeHumanClone(modelName, h, i % 3);
      if (!clone) continue;
      const g = clone.group;
      const wy = seg.park ? CITY_BASE_Y + 0.08 : baseY;
      const t0 = hash2(seg.ax + i, seg.az);
      // Slight lateral offset so people pass naturally without overlapping
      const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
      const len = Math.max(4, Math.hypot(dx, dz));
      const nx = -dz / len, nz = dx / len;
      const laneOff = ((i % 3) - 1) * 0.85;
      const ax = seg.ax + nx * laneOff, az = seg.az + nz * laneOff;
      const bx = seg.bx + nx * laneOff, bz = seg.bz + nz * laneOff;
      g.position.set(ax + (bx - ax) * t0, wy, az + (bz - az) * t0);
      g.visible = false;
      root.add(g);
      walkers.push({
        g, ax, az, bx, bz, baseY: wy,
        t: t0, dir: i % 2 === 0 ? 1 : -1,
        speed: 1.35 + hash2(i * 3, 19) * 0.85,
        len, phase: hash2(i, 41) * Math.PI * 2,
        x: ax + (bx - ax) * t0, z: az + (bz - az) * t0,
      });
    }

    // Scenic strolling crowd around Central Park Fountain & Waterfall Terrace!
    const hubs = [
      [CITY_LAKE.cx, CITY_LAKE.cz + CITY_LAKE.rz + 85, 10],
      [CITY_LAKE.cx, CITY_LAKE.cz - CITY_LAKE.rz + 4, 8],
    ];
    for (const [hx, hz, count] of hubs) {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const rad = 16 + (i % 3) * 6;
        const px = hx + Math.cos(ang) * rad;
        const pz = hz + Math.sin(ang) * rad;
        const modelName = i % 3 === 0 ? 'man_reading_newspaper' : WALK_MODELS[i % WALK_MODELS.length];
        const clone = makeHumanClone(modelName, 1.72);
        if (!clone) continue;
        const g = clone.group;
        g.position.set(px, CITY_BASE_Y + 0.08, pz);
        g.rotation.y = Math.atan2(hx - px, hz - pz);
        g.visible = false;
        root.add(g);
        staticHumans.push({ g, x: px, z: pz, baseY: CITY_BASE_Y + 0.08, baseRy: g.rotation.y, phase: i * 1.1, mode: 'work' });
      }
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
    getStats: () => ({ enabled, loaded: built, walkers: walkers.length, seatedAndWorkers: staticHumans.length, total: walkers.length + staticHumans.length }),
    // Provide live nearby human positions for subtle bustling dots on the GPS minimap!
    getNearbyDots(px, pz, maxDist = 420) {
      if (!enabled || !built) return null;
      const d2 = maxDist * maxDist;
      const out = [];
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        if ((w.x - px) ** 2 + (w.z - pz) ** 2 < d2) out.push(w);
      }
      for (let i = 0; i < staticHumans.length; i++) {
        const s = staticHumans[i];
        if ((s.x - px) ** 2 + (s.z - pz) ** 2 < d2) out.push(s);
      }
      return out;
    },
    update(dt, time, camPos) {
      if (!enabled || !built || !camPos) return;
      const cx = camPos.x, cz = camPos.z;
      const cullD = 235 * distMult;
      const maxD2 = cullD * cullD;

      // Drive GPU leg/arm stride phase on all walking NPC material slots!
      for (let i = 0; i < walkerAnimUniforms.length; i++) {
        const wu = walkerAnimUniforms[i];
        wu.uniforms.uWalkPhase.value = time * 5.2 + wu.phaseOff;
        wu.uniforms.uIdleTime.value = time + wu.phaseOff;
      }

      // Advance ALL walkers continuously across the whole city so they are genuinely moving everywhere you visit!
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        w.t += (w.speed * dt / w.len) * w.dir;
        if (w.t >= 1) { w.t = 1; w.dir = -1; }
        else if (w.t <= 0) { w.t = 0; w.dir = 1; }
        const x = w.ax + (w.bx - w.ax) * w.t;
        const z = w.az + (w.bz - w.az) * w.t;
        w.x = x; w.z = z;
        const d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
        if (d2 > maxD2) { if (w.g.visible) w.g.visible = false; continue; }
        w.g.visible = true;
        const bob = Math.abs(Math.sin(time * 5.2 + w.phase)) * 0.048;
        w.g.position.set(x, w.baseY + bob, z);
        const vx = (w.bx - w.ax) * w.dir;
        const vz = (w.bz - w.az) * w.dir;
        w.g.rotation.set(0, Math.atan2(vx, vz), 0);
      }

      for (let i = 0; i < staticHumans.length; i++) {
        const s = staticHumans[i];
        const d2 = (s.x - cx) * (s.x - cx) + (s.z - cz) * (s.z - cz);
        if (d2 > maxD2) { if (s.g.visible) s.g.visible = false; continue; }
        s.g.visible = true;
        if (s.mode === 'sit') {
          s.g.rotation.y = s.baseRy + Math.sin(time * 0.8 + s.phase) * 0.06;
        } else if (s.mode === 'sweep') {
          s.g.rotation.y = s.baseRy + Math.sin(time * 2.6 + s.phase) * 0.28;
          s.g.rotation.x = 0.04 + Math.sin(time * 2.6 + s.phase) * 0.04;
        } else if (s.mode === 'police') {
          s.g.rotation.y = s.baseRy + Math.sin(time * 1.4 + s.phase) * 0.35;
        } else {
          s.g.rotation.y = s.baseRy + Math.sin(time * 1.0 + s.phase) * 0.14;
          s.g.position.y = s.baseY + Math.sin(time * 2.1 + s.phase) * 0.012;
        }
      }
    },
  };
}
