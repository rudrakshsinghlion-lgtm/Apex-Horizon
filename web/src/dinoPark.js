import { THREE } from '../assets/vendor.js';
import {
  DINO_MIN_X,
  DINO_MAX_X,
  DINO_GATE_X,
  DINO_GATE_Z,
  BEACH_GATE_X,
  CITY_MIN_Z,
  CITY_MAX_Z,
  CITY_BASE_Y,
  hash2,
} from './worldData.js';
import { applyLimbAnimation } from './limbAnim.js';

const DINO_SPECS = [
  { name: 'tyrannosaurus_rex', h: 6.2, spd: 3.1, hip: 0.48, amp: 0.48, mode: 'biped' },
  { name: 'spinosaurus', h: 6.0, spd: 2.8, hip: 0.44, amp: 0.46, mode: 'biped' },
  { name: 'feathered_velociraptor', h: 2.3, spd: 4.8, hip: 0.48, amp: 0.56, mode: 'biped' },
  { name: 'brachiosaurus', h: 12.5, spd: 1.5, hip: 0.42, amp: 0.34, mode: 'quad' },
  { name: 'triceratops', h: 3.8, spd: 2.2, hip: 0.46, amp: 0.42, mode: 'quad' },
  { name: 'stegosaurus', h: 3.5, spd: 1.9, hip: 0.45, amp: 0.40, mode: 'quad' },
  { name: 'ankylosaurus', h: 2.6, spd: 1.7, hip: 0.44, amp: 0.38, mode: 'quad' },
  { name: 'parasaurolophus', h: 4.6, spd: 2.9, hip: 0.46, amp: 0.46, mode: 'quad' },
];

const ZOMBIE_SPECS = [
  { name: 'realistic_zombie_man', h: 1.92, spd: 1.35, hip: 0.50, amp: 0.56 },
  { name: 'zombie_woman_character', h: 1.82, spd: 1.25, hip: 0.50, amp: 0.54 },
  { name: 'zombie_office_worker', h: 1.90, spd: 1.45, hip: 0.50, amp: 0.56 },
  { name: 'shambling_zombie_character', h: 1.94, spd: 1.15, hip: 0.50, amp: 0.60 },
];

const TREE_SPECS = [
  { name: 'mango_tree', h: 11.5 },
  { name: 'banyan_tree', h: 13.5 },
  { name: 'banana_plant_tree', h: 5.8 },
  { name: 'jungle_rainforest_tree', h: 16.5 },
  { name: 'coconut_palm_tree', h: 14.0 },
  { name: 'dead_leafless_tree', h: 13.0 },
];

/**
 * Stormy Horror Dinosaur Park (7200m x 6800m — exact same size as Horizon City!)
 * Features real textured CC0 Dinosaurs & Zombies with GPU leg/arm animation,
 * Mango/Banyan/Banana/Rainforest/Palm/Spooky Dead trees, wet dark soil,
 * animated 3D falling rain streaks, dark storm fog override, and periodic lightning!
 */
export function buildDinoPark(scene, tex, colliders, treeAssets = null) {
  const root = new THREE.Group();
  scene.add(root);
  const parkW = DINO_MAX_X - DINO_MIN_X;
  const parkD = CITY_MAX_Z - CITY_MIN_Z;
  const parkCx = (DINO_MIN_X + DINO_MAX_X) * 0.5;
  const parkCz = (CITY_MIN_Z + CITY_MAX_Z) * 0.5;

  // Lush realistic green grass ground across Dinosaur Land (rain removed!)
  const dDiff = tex.grassGroundDiff.clone(); dDiff.repeat.set(320, 260); dDiff.needsUpdate = true;
  const dNor = tex.grassGroundNor.clone(); dNor.repeat.set(320, 260); dNor.needsUpdate = true;
  const groundMat = new THREE.MeshStandardMaterial({
    map: dDiff, normalMap: dNor, normalScale: new THREE.Vector2(1.25, 1.25),
    color: 0x628e48, roughness: 0.94, metalness: 0.0,
  });
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(parkW + 4, parkD + 4), groundMat);
  slab.rotation.x = -Math.PI * 0.5;
  slab.position.set(parkCx, CITY_BASE_Y + 0.04, parkCz);
  slab.receiveShadow = true;
  root.add(slab);

  // Main straight spine road connecting Dino Gate -> Beach Gate (z = 180)
  const rDiff = tex.cityAsphDiff.clone(); rDiff.repeat.set(1, 180); rDiff.needsUpdate = true;
  const rNor = tex.cityAsphNor.clone(); rNor.repeat.set(2, 120); rNor.needsUpdate = true;
  const wetRoadMat = new THREE.MeshStandardMaterial({
    map: rDiff, normalMap: rNor, color: 0x262b30, roughness: 0.92, metalness: 0.0,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const spineRoad = new THREE.Mesh(new THREE.PlaneGeometry(23, parkD - 40), wetRoadMat);
  void spineRoad;
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(parkW, 23), wetRoadMat);
  mainRoad.rotation.x = -Math.PI * 0.5;
  mainRoad.position.set(parkCx, CITY_BASE_Y + 0.09, DINO_GATE_Z);
  mainRoad.receiveShadow = true;
  root.add(mainRoad);

  // Safari dirt cross-roads
  const trailMat = new THREE.MeshStandardMaterial({
    map: tex.gravelDiff, normalMap: tex.gravelNor, color: 0x5c4f3d, roughness: 0.55, metalness: 0.05,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  for (const tz of [-1000, 1200]) {
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(parkW - 400, 18), trailMat);
    tr.rotation.x = -Math.PI * 0.5; tr.position.set(parkCx, CITY_BASE_Y + 0.075, tz); tr.receiveShadow = true; root.add(tr);
  }
  for (const tx of [12600, 14400, 16200]) {
    const tr = new THREE.Mesh(new THREE.PlaneGeometry(18, parkD - 400), trailMat);
    tr.rotation.x = -Math.PI * 0.5; tr.position.set(tx, CITY_BASE_Y + 0.075, 0); tr.receiveShadow = true; root.add(tr);
  }

  // Eerie amber warning hazard beacon lamps along the main spine road
  const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.2, 6);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x22272e, metalness: 0.7, roughness: 0.4 });
  const warnMat = new THREE.MeshStandardMaterial({ color: 0xffd07a, emissive: 0xff6b1a, emissiveIntensity: 3.4, roughness: 0.2 });
  const bulbGeo = new THREE.SphereGeometry(0.42, 8, 8);
  const lampCount = Math.floor(parkW / 180) * 2;
  const pInst = new THREE.InstancedMesh(postGeo, lampMat, lampCount);
  const bInst = new THREE.InstancedMesh(bulbGeo, warnMat, lampCount);
  const tmp = new THREE.Object3D();
  let li = 0;
  for (let x = DINO_GATE_X + 120; x < BEACH_GATE_X - 100; x += 180) {
    for (const s of [-1, 1]) {
      if (li >= lampCount) break;
      tmp.position.set(x, CITY_BASE_Y + 3.1, DINO_GATE_Z + s * 14.5); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
      pInst.setMatrixAt(li, tmp.matrix);
      tmp.position.set(x, CITY_BASE_Y + 6.4, DINO_GATE_Z + s * 14.5); tmp.updateMatrix();
      bInst.setMatrixAt(li, tmp.matrix);
      li++;
    }
  }
  pInst.count = bInst.count = li;
  pInst.instanceMatrix.needsUpdate = true; bInst.instanceMatrix.needsUpdate = true;
  root.add(pInst, bInst);

  // Lush EzTree background jungle layer filling all 7200m x 6800m Dino Park densely
  if (treeAssets && treeAssets.oakLarge) {
    const tList = [treeAssets.oakLarge, treeAssets.pineMed, treeAssets.aspenMed];
    const tmpC = new THREE.Color();
    tList.forEach((asset, ti) => {
      if (!asset) return;
      const cnt = 260;
      const bI = new THREE.InstancedMesh(asset.bGeo, asset.barkMat, cnt);
      const lI = new THREE.InstancedMesh(asset.lGeo, asset.leafMat, cnt);
      let k = 0;
      for (let i = 0; i < cnt; i++) {
        const tx = DINO_MIN_X + 80 + hash2(i * 17 + ti, 3) * (parkW - 160);
        const tz = CITY_MIN_Z + 120 + hash2(i * 23 + ti, 9) * (parkD - 240);
        if (Math.abs(tz - DINO_GATE_Z) < 28) continue;
        const sc = 1.05 + hash2(tx, tz) * 0.85;
        tmp.position.set(tx, CITY_BASE_Y + 0.04, tz); tmp.rotation.set(0, hash2(tz, tx) * 6.28, 0); tmp.scale.setScalar(sc); tmp.updateMatrix();
        bI.setMatrixAt(k, tmp.matrix); lI.setMatrixAt(k, tmp.matrix);
        const q = 0.55 + hash2(i, ti) * 0.25;
        tmpC.setRGB(0.60 * q, 0.86 * q, 0.52 * q);
        lI.setColorAt(k, tmpC);
        k++;
      }
      bI.count = lI.count = k;
      bI.instanceMatrix.needsUpdate = true; lI.instanceMatrix.needsUpdate = true;
      if (lI.instanceColor) lI.instanceColor.needsUpdate = true;
      bI.computeBoundingSphere(); lI.computeBoundingSphere();
      root.add(bI, lI);
    });
  }

  // === STORMY 3D FALLING RAIN STREAKS (1-draw-call InstancedMesh — thicker & sharper than 1px lines!) ===
  const RAIN_N = 640;
  const rainSeeds = new Float32Array(RAIN_N * 3);
  for (let i = 0; i < RAIN_N; i++) {
    rainSeeds[i * 3 + 0] = (Math.random() - 0.5) * 90;
    rainSeeds[i * 3 + 1] = Math.random() * 44;
    rainSeeds[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = new THREE.BoxGeometry(0.055, 2.6, 0.055);
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xc8e1f5, transparent: true, opacity: 0.44, depthWrite: false });
  const rainLines = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_N);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  const rainDummy = new THREE.Object3D();
  rainDummy.rotation.set(0.06, 0, -0.14);
  root.add(rainLines);

  // Dark stormy horror sky dome wrapping camera seamlessly inside Dinosaur Park!
  const stormDomeMat = new THREE.MeshBasicMaterial({ color: 0x0f1920, side: THREE.BackSide, transparent: true, opacity: 0.0, depthWrite: false, fog: false });
  const stormDome = new THREE.Mesh(new THREE.SphereGeometry(480, 18, 12), stormDomeMat);
  stormDome.frustumCulled = false;
  stormDome.visible = false;
  root.add(stormDome);

  // Subtle lightning flash light overhead
  const lightningLight = new THREE.DirectionalLight(0xcbe6ff, 0);
  lightningLight.position.set(12000, 180, 0);
  scene.add(lightningLight);

  const actors = []; // Dinosaurs + Zombies (distance-culled, animated legs!)
  const glbTrees = []; // Diverse Mango/Banyan/Banana/Rainforest/Palm/Dead trees (distance-culled)
  const dinoDots = [];
  let loaded = false;
  let stormBlend = 0;
  let nextBoltTimer = 3.2;
  let boltFlash = 0;

  async function loadAssets(gltfLoader) {
    if (loaded) return;
    loaded = true;
    const load = (path) => new Promise((res, rej) => gltfLoader.load(path, res, undefined, rej)).catch(() => null);

    const [dinoGlbs, zombieGlbs, treeGlbs] = await Promise.all([
      Promise.all(DINO_SPECS.map((s) => load(`./models/dinos/${s.name}.glb`))),
      Promise.all(ZOMBIE_SPECS.map((s) => load(`./models/zombies/${s.name}.glb`))),
      Promise.all(TREE_SPECS.map((s) => load(`./models/trees/${s.name}.glb`))),
    ]);

    const normalize = (sceneObj, targetH) => {
      sceneObj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(sceneObj);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const sc = targetH / Math.max(0.05, sz.y);
      sceneObj.scale.multiplyScalar(sc);
      sceneObj.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(sceneObj);
      const c2 = new THREE.Vector3(); b2.getCenter(c2);
      sceneObj.position.set(-c2.x, -b2.min.y, -c2.z);
      return sc;
    };

    // Spawn 110 diverse real GLB trees (Mango, Banyan, Banana, Rainforest, Palm, Dead spooky trees!)
    // Rich showcase right inside the entrance (x = 10760..11350) + spread across whole 7200m park!
    for (let i = 0; i < 126; i++) {
      const ti = i % TREE_SPECS.length;
      const g = treeGlbs[ti];
      if (!g || !g.scene) continue;
      let tx, tz;
      if (i < 42) {
        // Dense lush entrance showcase visible immediately through Dino Park Gate!
        tx = DINO_GATE_X + 65 + (i % 14) * 38 + (hash2(i, 2) - 0.5) * 16;
        tz = DINO_GATE_Z + (i % 2 === 0 ? -1 : 1) * (24 + Math.floor(i / 14) * 26 + hash2(i, 7) * 12);
      } else {
        tx = DINO_MIN_X + 120 + hash2(i * 11, 5) * (parkW - 240);
        tz = CITY_MIN_Z + 180 + hash2(i * 19, 13) * (parkD - 360);
        if (Math.abs(tz - DINO_GATE_Z) < 26) tz += tz >= DINO_GATE_Z ? 32 : -32;
      }
      const holder = new THREE.Group();
      const m = g.scene.clone(true);
      const hVar = TREE_SPECS[ti].h * (0.86 + hash2(tx, tz) * 0.34);
      normalize(m, hVar);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      holder.position.set(tx, CITY_BASE_Y + 0.04, tz);
      holder.rotation.y = hash2(tz, tx) * Math.PI * 2;
      holder.add(m);
      root.add(holder);
      glbTrees.push({ g: holder, x: tx, z: tz });
      if (i < 42) colliders.addCircle(tx, tz, 0.85, 0, CITY_BASE_Y, CITY_BASE_Y + 12);
    }

    // Spawn 96 roaming animated 3D DINOSAURS (with GPU moving legs!)
    for (let i = 0; i < 96; i++) {
      const si = i % DINO_SPECS.length;
      const spec = DINO_SPECS[si];
      const g = dinoGlbs[si];
      if (!g || !g.scene) continue;
      let cx, cz;
      if (i < 20) {
        // Dramatic welcome herd right inside Dino Park Gate!
        cx = DINO_GATE_X + 95 + i * 24;
        cz = DINO_GATE_Z + (i % 2 === 0 ? -1 : 1) * (24 + (i % 5) * 14);
      } else if (i < 34) {
        // Mid-park landmark showcase right around (13400, 180)!
        cx = 13365 + (i - 20) * 16;
        cz = DINO_GATE_Z + (i % 2 === 0 ? -1 : 1) * (18 + (i % 3) * 12);
      } else {
        cx = DINO_MIN_X + 180 + hash2(i * 29, 7) * (parkW - 360);
        cz = CITY_MIN_Z + 260 + hash2(i * 37, 17) * (parkD - 520);
        if (Math.abs(cz - DINO_GATE_Z) < 20) cz += 26;
      }
      const holder = new THREE.Group();
      const m = g.scene.clone(true);
      normalize(m, spec.h * (0.9 + hash2(i, 3) * 0.25));
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      const anim = applyLimbAnimation(m, { mode: spec.mode, hipFrac: spec.hip, amp: spec.amp, cloneMaterial: true });
      holder.position.set(cx, CITY_BASE_Y + 0.05, cz);
      holder.add(m);
      root.add(holder);
      actors.push({
        g: holder, cx, cz, x: cx, z: cz,
        r: 18 + (i % 5) * 8, ang: hash2(i, 19) * Math.PI * 2,
        spd: spec.spd * (0.85 + hash2(i, 23) * 0.3),
        phase: Math.random() * 6.28, anim, isZombie: false,
      });
      dinoDots.push({ x: cx, z: cz, kind: 'dino' });
    }

    // Spawn 108 shambling animated 3D ZOMBIES (with GPU moving legs & eerie glow rim!)
    for (let i = 0; i < 108; i++) {
      const si = i % ZOMBIE_SPECS.length;
      const spec = ZOMBIE_SPECS[si];
      const g = zombieGlbs[si];
      if (!g || !g.scene) continue;
      let cx, cz;
      if (i < 24) {
        // Spooky horde visible right along the stormy entrance road!
        cx = DINO_GATE_X + 75 + i * 18;
        cz = DINO_GATE_Z + (i % 2 === 0 ? -1 : 1) * (13 + (i % 4) * 5.5);
      } else if (i < 42) {
        cx = 13365 + (i - 24) * 6;
        cz = DINO_GATE_Z + (i % 2 === 0 ? -1 : 1) * (12 + (i % 3) * 5.5);
      } else {
        cx = DINO_MIN_X + 160 + hash2(i * 41, 11) * (parkW - 320);
        cz = CITY_MIN_Z + 220 + hash2(i * 43, 29) * (parkD - 440);
      }
      const holder = new THREE.Group();
      const m = g.scene.clone(true);
      normalize(m, spec.h);
      m.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = false; o.receiveShadow = true;
          if (o.material && o.material.isMeshStandardMaterial) {
            o.material = o.material.clone();
            o.material.emissive = new THREE.Color(0x1f3a24);
            o.material.emissiveIntensity = 0.25;
          }
        }
      });
      const anim = applyLimbAnimation(m, { mode: 'biped', hipFrac: spec.hip, amp: spec.amp, cloneMaterial: false });
      holder.position.set(cx, CITY_BASE_Y + 0.05, cz);
      holder.add(m);
      root.add(holder);
      actors.push({
        g: holder, cx, cz, x: cx, z: cz,
        r: 9 + (i % 4) * 5, ang: hash2(i, 31) * Math.PI * 2,
        spd: spec.spd * (0.85 + hash2(i, 37) * 0.35),
        phase: Math.random() * 6.28, anim, isZombie: true,
      });
    }
  }

  return {
    root,
    loadAssets,
    getStormFactor: () => stormBlend,
    setStorm(v) { stormBlend = Math.max(0, Math.min(1, Number(v) || 0)); },
    getStats: () => ({ dinos: actors.filter((a) => !a.isZombie).length, zombies: actors.filter((a) => a.isZombie).length, trees: glbTrees.length }),
    setMapOverviewMode(on, cx = 0, cz = 0, hw = 4000, hh = 4000) {
      if (!on) return;
      for (let i = 0; i < glbTrees.length; i++) {
        const t = glbTrees[i];
        t.g.visible = Math.abs(t.x - cx) <= hw && Math.abs(t.z - cz) <= hh;
      }
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        a.g.visible = Math.abs(a.x - cx) <= hw && Math.abs(a.z - cz) <= hh;
      }
    },
    update(dt, time, camPos) {
      // Rain, lightning & dark storm dome removed per user request — clear lush Dinosaur Land!
      stormBlend = 0;
      rainLines.visible = false;
      stormDome.visible = false;
      lightningLight.intensity = 0;

      if (!camPos) return;
      const vx = camPos.x, vz = camPos.z;
      const treeD2 = 380 * 380;
      for (let i = 0; i < glbTrees.length; i++) {
        const t = glbTrees[i];
        t.g.visible = (t.x - vx) ** 2 + (t.z - vz) ** 2 < treeD2;
      }
      const actorD2 = 280 * 280;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const vis = (a.x - vx) ** 2 + (a.z - vz) ** 2 < actorD2;
        a.g.visible = vis;
        if (!vis) continue;
        a.ang += (a.spd / a.r) * dt;
        a.x = a.cx + Math.cos(a.ang) * a.r;
        a.z = a.cz + Math.sin(a.ang) * a.r;
        const yaw = Math.atan2(-Math.sin(a.ang), Math.cos(a.ang));
        a.g.position.set(a.x, CITY_BASE_Y + 0.05, a.z);
        a.g.rotation.y = yaw;
        if (a.anim && a.anim.uniforms) {
          a.anim.uniforms.uWalkPhase.value = time * (a.isZombie ? 3.2 : 4.2) + a.phase;
          a.anim.uniforms.uIdleTime.value = time + a.phase;
        }
      }
    },
  };
}
