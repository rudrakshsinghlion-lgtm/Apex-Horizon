import { THREE } from '../assets/vendor.js';
import {
  LODGE_POS,
  CAMP_POS,
  HARBOR_CX,
  HARBOR_Z,
  SUMMIT_POS,
  WINDMILL_POS,
  LIGHTHOUSE_POS,
  FORD_Z,
  FORD_CX,
  riverCenterX,
  riverHalfWidth,
} from './worldData.js';

export async function buildVegetation(scene, world, tex, colliders, grassRatio = 0.72) {
  const root = new THREE.Group();
  scene.add(root);

  const windTime = { value: 0 };

  function attachWind(mat, strength = 0.24, isLow = false) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTime;
      shader.uniforms.uWindStrength = { value: strength };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float uWindTime;
          uniform float uWindStrength;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float instSeed = 0.0;
          #ifdef USE_INSTANCING
            instSeed = instanceMatrix[3].x * 0.14 + instanceMatrix[3].z * 0.11;
          #endif
          float hFactor = ${isLow ? 'clamp(position.y / 0.55, 0.0, 1.0)' : 'clamp((position.y - 1.5) / 14.0, 0.0, 1.0)'};
          float gust = sin(uWindTime * ${isLow ? '2.4' : '1.35'} + instSeed + position.x * 0.42) * 0.65
                     + sin(uWindTime * ${isLow ? '4.0' : '2.6'} + instSeed * 1.7 + position.z * 0.52) * 0.35;
          transformed.x += gust * uWindStrength * hFactor * hFactor;
          transformed.z += gust * uWindStrength * 0.55 * hFactor * hFactor;`);
    };
    mat.needsUpdate = true;
    return mat;
  }

  let seed = 918273;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 0x3c6ef35f) >>> 0) / 4294967296);

  // Lean, lush ez-tree builders (zero accidental levels:2 Pine explosion!)
  function makeTree(preset, tSeed, scale, tweak) {
    const t = new THREE.EzTree();
    t.loadPreset(preset);
    t.options.seed = tSeed;
    if (tweak) tweak(t.options);
    t.generate();
    const bGeo = t.branchesMesh.geometry.clone();
    const lGeo = t.leavesMesh.geometry.clone();
    if (scale !== 1) { bGeo.scale(scale, scale, scale); lGeo.scale(scale, scale, scale); }
    const barkMat = (Array.isArray(t.branchesMesh.material) ? t.branchesMesh.material[0] : t.branchesMesh.material).clone();
    barkMat.roughness = 0.94; barkMat.metalness = 0.01;
    const leafMat = (Array.isArray(t.leavesMesh.material) ? t.leavesMesh.material[0] : t.leavesMesh.material).clone();
    leafMat.alphaTest = 0.42; leafMat.transparent = false; leafMat.side = THREE.DoubleSide;
    leafMat.roughness = 0.78; leafMat.metalness = 0.01;
    attachWind(leafMat, preset.startsWith('Bush') ? 0.14 : 0.28, false);
    return { bGeo, lGeo, barkMat, leafMat };
  }

  const pineLarge = makeTree('Pine Large', 101, 0.85, (o) => {
    o.leaves.size *= 2.05; o.leaves.count = 11;
    o.branch.levels = 1; o.branch.children[0] = 28;
    o.branch.sections = { 0: 6, 1: 4, 2: 3, 3: 2 };
    o.branch.segments = { 0: 5, 1: 3, 2: 3, 3: 3 };
  });
  const pineMed = makeTree('Pine Medium', 207, 0.92, (o) => {
    o.leaves.size *= 2.0; o.leaves.count = 10;
    o.branch.levels = 1; o.branch.children[0] = 24;
    o.branch.sections = { 0: 5, 1: 4, 2: 3, 3: 2 };
    o.branch.segments = { 0: 5, 1: 3, 2: 3, 3: 3 };
  });
  const oakLarge = makeTree('Oak Large', 313, 0.78, (o) => {
    o.leaves.size *= 1.82; o.leaves.count = 9;
    o.branch.levels = 2; o.branch.children = { 0: 7, 1: 3, 2: 0 };
    o.branch.sections = { 0: 5, 1: 4, 2: 3, 3: 2 };
    o.branch.segments = { 0: 5, 1: 3, 2: 3, 3: 3 };
  });
  const aspenMed = makeTree('Aspen Medium', 419, 0.82, (o) => {
    o.leaves.size *= 1.75; o.leaves.count = 8;
    o.branch.levels = 2; o.branch.children = { 0: 7, 1: 2, 2: 0 };
    o.branch.sections = { 0: 5, 1: 4, 2: 3, 3: 2 };
    o.branch.segments = { 0: 5, 1: 3, 2: 3, 3: 3 };
  });
  aspenMed.barkMat.color.setHex(0xc4beb0);
  const bush1 = makeTree('Bush 1', 509, 0.72, (o) => {
    o.leaves.size *= 1.6; o.leaves.count = 8;
    o.branch.levels = 1; o.branch.children[0] = 5;
    o.branch.sections = { 0: 4, 1: 3, 2: 2, 3: 2 };
    o.branch.segments = { 0: 4, 1: 3, 2: 3, 3: 3 };
  });

  function isClearOfLandmarks(x, z, pad = 0) {
    if (x > 1065 - pad) return false;
    if (world.gateRoad && world.gateRoad.findClosest(x, z).dist < 18 + pad) return false;
    if (Math.hypot(x - 1120, z - 180) < 65 + pad) return false;
    if (world.isOnBridgeSpan(x, z) || world.isOnPierDeck(x, z)) return false;
    if (Math.hypot(x - LODGE_POS.x, z - LODGE_POS.z) < 42 + pad) return false;
    if (Math.hypot(x - (HARBOR_CX + 18), z - HARBOR_Z) < 62 + pad) return false;
    if (Math.hypot(x - LIGHTHOUSE_POS.x, z - LIGHTHOUSE_POS.z) < 26 + pad) return false;
    if (Math.hypot(x - CAMP_POS.x, z - CAMP_POS.z) < 26 + pad) return false;
    if (Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 34 + pad) return false;
    if (Math.hypot(x - WINDMILL_POS.x, z - WINDMILL_POS.z) < 24 + pad) return false;
    if (Math.abs(z - FORD_Z) < 20 && Math.abs(x - FORD_CX) < 55) return false;
    return true;
  }

  // Distribute lush alpine forests across the 2x expanded valley (and register SOLID trunk colliders!)
  const buckets = { pineA: [], pineB: [], oakA: [], aspenA: [], bushA: [], snowPine: [] };
  for (let i = 0; i < 6500; i++) {
    const x = (rng() - 0.5) * 2080;
    const z = (rng() - 0.5) * 1980;
    const y = world.getTerrainHeight(x, z);
    if (y < 2.1 || y > 62) continue;
    if (!isClearOfLandmarks(x, z, 2)) continue;
    if (world.highway.findClosest(x, z).dist < 17.5) continue;
    if (world.summitTrail.findClosest(x, z).dist < 11.5) continue;
    if (world.offroadTrail.findClosest(x, z).dist < 11.0) continue;
    if (world.harborSpur.findClosest(x, z).dist < 14.0) continue;

    const sx = Math.abs(world.getTerrainHeight(x + 2.5, z) - y);
    const sz = Math.abs(world.getTerrainHeight(x, z + 2.5) - y);
    if (sx > 2.2 || sz > 2.2) continue;

    const sc = 0.78 + rng() * 0.78;
    const item = { x, y: y - 0.35, z, scale: sc, rot: rng() * Math.PI * 2 };
    const r = rng();

    if (y > 32) {
      if (buckets.snowPine.length < 150) buckets.snowPine.push({ ...item, scale: sc * 0.85 });
    } else if (y > 11.5) {
      if (r < 0.52 && buckets.pineA.length < 280) buckets.pineA.push(item);
      else if (buckets.pineB.length < 240) buckets.pineB.push(item);
    } else {
      if (r < 0.28 && buckets.pineA.length < 280) buckets.pineA.push(item);
      else if (r < 0.50 && buckets.oakA.length < 190) buckets.oakA.push(item);
      else if (r < 0.70 && buckets.aspenA.length < 160) buckets.aspenA.push(item);
      else if (buckets.bushA.length < 260) buckets.bushA.push({ ...item, scale: 0.82 + rng() * 0.72 });
    }
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Spatially chunk trees into ~420m cells for super fast frustum culling + shadow culling!
  function addChunkedTrees(tree, list, kind, castShadow, registerCollider) {
    if (!list.length) return;
    const cells = new Map();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const rx = (rng() - 0.5) * 0.04;
      const rz = (rng() - 0.5) * 0.04;
      let cr, cg, cb;
      if (kind === 'snowpine') {
        cr = 0.76 + rng() * 0.20; cg = 0.88 + rng() * 0.14; cb = 0.92 + rng() * 0.12;
      } else if (kind === 'pine') {
        const q = 0.68 + rng() * 0.34; cr = 0.76 * q; cg = 0.92 * q; cb = 0.74 * q;
      } else if (kind === 'aspen') {
        const gold = rng() < 0.45;
        cr = gold ? 1.08 : 0.84 + rng() * 0.14;
        cg = gold ? 0.84 : 0.94;
        cb = gold ? 0.38 : 0.68;
      } else {
        const q = 0.74 + rng() * 0.30; cr = 0.84 * q; cg = 0.94 * q; cb = 0.70 * q;
      }
      const key = `${Math.floor((it.x + 1100) / 440)},${Math.floor((it.z + 1100) / 420)}`;
      let arr = cells.get(key);
      if (!arr) { arr = []; cells.set(key, arr); }
      arr.push({ it, rx, rz, cr, cg, cb });

      // SOLID tree trunk collider so car NEVER drives through tree trunks!
      if (registerCollider) {
        const trunkR = kind === 'oak' ? 0.68 * it.scale : 0.48 * it.scale;
        colliders.addCircle(it.x, it.z, trunkR, 0 /* wood */, it.y - 1, it.y + 16);
      }
    }
    for (const arr of cells.values()) {
      const bInst = new THREE.InstancedMesh(tree.bGeo, tree.barkMat, arr.length);
      const lInst = new THREE.InstancedMesh(tree.lGeo, tree.leafMat, arr.length);
      bInst.castShadow = castShadow; bInst.receiveShadow = true;
      lInst.castShadow = castShadow; lInst.receiveShadow = true;
      for (let i = 0; i < arr.length; i++) {
        const d = arr[i];
        dummy.position.set(d.it.x, d.it.y, d.it.z);
        dummy.rotation.set(d.rx, d.it.rot, d.rz);
        dummy.scale.setScalar(d.it.scale);
        dummy.updateMatrix();
        bInst.setMatrixAt(i, dummy.matrix);
        lInst.setMatrixAt(i, dummy.matrix);
        color.setRGB(d.cr, d.cg, d.cb);
        lInst.setColorAt(i, color);
      }
      bInst.instanceMatrix.needsUpdate = true;
      lInst.instanceMatrix.needsUpdate = true;
      if (lInst.instanceColor) lInst.instanceColor.needsUpdate = true;
      bInst.computeBoundingSphere();
      lInst.computeBoundingSphere();
      root.add(bInst, lInst);
    }
  }

  addChunkedTrees(pineLarge, buckets.pineA, 'pine', true, true);
  addChunkedTrees(pineMed, buckets.pineB, 'pine', true, true);
  addChunkedTrees(oakLarge, buckets.oakA, 'oak', true, true);
  addChunkedTrees(aspenMed, buckets.aspenA, 'aspen', true, true);
  addChunkedTrees(pineMed, buckets.snowPine, 'snowpine', false, true);
  addChunkedTrees(bush1, buckets.bushA, 'oak', false, false);

  // Load Poly Haven rock_07, rock_moss, dandelion, fern_02, shrub_sorrel_01, and soaring stork GLBs
  const draco = new THREE.DRACOLoader();
  draco.setDecoderPath('./draco/');
  const gltf = new THREE.GLTFLoader();
  gltf.setDRACOLoader(draco);
  const loadGlb = (url) => new Promise((res, rej) => gltf.load(url, res, undefined, rej));
  const firstMesh = (sc) => { let found = null; sc.traverse((o) => { if (!found && o.isMesh) found = o; }); return found; };

  const [rockG, rockMossG, dandG, fernG, shrubG, storkG] = await Promise.all([
    loadGlb('./models/rock_07.glb'),
    loadGlb('./models/rock_moss.glb').catch(() => null),
    loadGlb('./models/dandelion.glb').catch(() => null),
    loadGlb('./models/fern_02.glb'),
    loadGlb('./models/shrub_sorrel_01.glb'),
    loadGlb('./models/stork.glb').catch(() => null),
  ]);

  function addInstancedBoulders(glb, maxCount, sMin, sMax, fallbackColor) {
    if (!glb || !glb.scene) return;
    const rockMesh = firstMesh(glb.scene);
    if (!rockMesh) return;
    const rGeo = rockMesh.geometry.clone();
    rGeo.computeBoundingBox();
    const sInv = 1 / Math.max(0.1, rGeo.boundingBox.max.x - rGeo.boundingBox.min.x);
    rGeo.scale(sInv, sInv, sInv);
    const origMat = Array.isArray(rockMesh.material) ? rockMesh.material[0] : rockMesh.material;
    const rMat = new THREE.MeshStandardMaterial({
      map: (origMat && origMat.map) || tex.rockDiff,
      normalMap: (origMat && origMat.normalMap) || tex.rockNor,
      roughness: 0.94,
      metalness: 0.0,
      color: fallbackColor,
    });
    const list = [];
    for (let i = 0; i < 1200 && list.length < maxCount; i++) {
      const x = (rng() - 0.5) * 1950;
      const z = (rng() - 0.5) * 1850;
      const y = world.getTerrainHeight(x, z);
      if (y < -0.5 || !isClearOfLandmarks(x, z, 0)) continue;
      if (world.highway.findClosest(x, z).dist < 14.5) continue;
      if (world.summitTrail.findClosest(x, z).dist < 9.0) continue;
      if (world.offroadTrail.findClosest(x, z).dist < 9.0) continue;
      const sy = sMin + rng() * (sMax - sMin);
      const sx = sy * (1.2 + rng() * 0.65);
      const sz = sy * (1.05 + rng() * 0.55);
      list.push({ x, y: y - sy * 0.34, z, sx, sy, sz, rotY: rng() * Math.PI * 2, rotX: (rng() - 0.5) * 0.14 });
      colliders.addCircle(x, z, Math.max(sx, sz) * 0.44, 1 /* rock */, y - 2, y + sy + 1);
    }
    const cells = new Map();
    for (const q of list) {
      const key = `${Math.floor((q.x + 1100) / 480)},${Math.floor((q.z + 1100) / 460)}`;
      let arr = cells.get(key);
      if (!arr) { arr = []; cells.set(key, arr); }
      arr.push(q);
    }
    for (const arr of cells.values()) {
      const inst = new THREE.InstancedMesh(rGeo, rMat, arr.length);
      inst.castShadow = true; inst.receiveShadow = true;
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        dummy.position.set(q.x, q.y, q.z);
        dummy.rotation.set(q.rotX, q.rotY, 0);
        dummy.scale.set(q.sx, q.sy, q.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        const sh = 0.78 + rng() * 0.24;
        color.setRGB(sh, sh * 0.99, sh * 0.96);
        inst.setColorAt(i, color);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    }
  }
  addInstancedBoulders(rockG, 95, 1.2, 3.0, 0xa6a198);
  addInstancedBoulders(rockMossG, 42, 1.2, 2.8, 0xd8dfd4);

  // Roadside Ferns, Shrubs & Real 3D Dandelion Wildflowers
  function addRoadsideClutter(glb, maxCount, scaleMul, alphaCut = 0.36, nearMin = 9.0, nearSpread = 16.0) {
    if (!glb || !glb.scene) return;
    const m = firstMesh(glb.scene);
    if (!m) return;
    const geo = m.geometry.clone();
    geo.computeBoundingBox();
    const sInv = scaleMul / Math.max(0.1, geo.boundingBox.max.x - geo.boundingBox.min.x);
    geo.scale(sInv, sInv, sInv);
    geo.computeBoundingBox();
    geo.translate(0, -geo.boundingBox.min.y, 0);
    const origMat = Array.isArray(m.material) ? m.material[0] : m.material;
    const mat = origMat.clone();
    mat.alphaTest = alphaCut; mat.side = THREE.DoubleSide; mat.roughness = 0.80;
    attachWind(mat, 0.12, true);
    const list = [];
    for (let i = 0; i < 1800 && list.length < maxCount; i++) {
      const s = world.highway.samples[Math.floor(rng() * world.highway.sampleCount)];
      const side = rng() < 0.5 ? -1 : 1;
      const dist = nearMin + rng() * nearSpread;
      const x = s.pt.x + s.right.x * side * dist;
      const z = s.pt.z + s.right.z * side * dist;
      const y = world.getTerrainHeight(x, z);
      if (y < 1.2 || y > 26 || !isClearOfLandmarks(x, z, -4)) continue;
      if (world.highway.findClosest(x, z).dist < 8.6) continue;
      list.push({ x, y: y - 0.06, z, scale: 0.78 + rng() * 0.82, rot: rng() * Math.PI * 2 });
    }
    const cells = new Map();
    for (const q of list) {
      const key = `${Math.floor((q.x + 1100) / 480)},${Math.floor((q.z + 1100) / 460)}`;
      let arr = cells.get(key);
      if (!arr) { arr = []; cells.set(key, arr); }
      arr.push(q);
    }
    for (const arr of cells.values()) {
      const inst = new THREE.InstancedMesh(geo, mat, arr.length);
      inst.receiveShadow = true;
      for (let i = 0; i < arr.length; i++) {
        const q = arr[i];
        dummy.position.set(q.x, q.y, q.z);
        dummy.rotation.set(0, q.rot, 0);
        dummy.scale.setScalar(q.scale);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      root.add(inst);
    }
  }
  addRoadsideClutter(fernG, 140, 1.35);
  addRoadsideClutter(shrubG, 140, 1.25);
  addRoadsideClutter(dandG, 64, 0.82, 0.30, 8.8, 18.0);

  // Ultra-Realistic Photo-Textured Grass Tufts (lean 3-plane crossed clump cards — 6 tris/clump, Poly Haven grass_medium_01!)
  const bladeGeo = (() => {
    const pos = [], uv = [], idx = [];
    const planes = 3;
    const w = 1.05;
    const h = 0.58;
    let base = 0;
    for (let p = 0; p < planes; p++) {
      const a = (p / planes) * Math.PI + (p === 1 ? 0.14 : 0);
      const ca = Math.cos(a), sa = Math.sin(a);
      const nx = -sa, nz = ca;
      const lean = 0.06;
      pos.push(
        -ca * w * 0.5, 0, -sa * w * 0.5,
         ca * w * 0.5, 0,  sa * w * 0.5,
        -ca * w * 0.56 + nx * lean, h, -sa * w * 0.56 + nz * lean,
         ca * w * 0.56 + nx * lean, h,  sa * w * 0.56 + nz * lean
      );
      uv.push(0, 0, 1, 0, 0, 1, 1, 1);
      idx.push(base + 0, base + 1, base + 2, base + 1, base + 3, base + 2);
      base += 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    // Point vertex normals upward so sunlit meadows shade smoothly like real grass fields!
    const norms = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) { norms[i] = 0; norms[i + 1] = 1; norms[i + 2] = 0; }
    g.setAttribute('normal', new THREE.BufferAttribute(norms, 3));
    return g;
  })();

  const grassMat = new THREE.MeshStandardMaterial({
    map: tex.grassTuftMap,
    alphaTest: 0.28,
    transparent: false,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uWindTime;\nvarying float vBladeT;\nvarying vec3 vGrassUpView;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vBladeT = uv.y;
        vGrassUpView = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float wSeed = 0.0;
        #ifdef USE_INSTANCING
          wSeed = instanceMatrix[3].x * 0.11 + instanceMatrix[3].z * 0.09;
        #endif
        float wave = sin(uWindTime * 2.1 + wSeed) * 0.11 + sin(uWindTime * 3.8 + wSeed * 1.7) * 0.045;
        transformed.x += wave * uv.y * uv.y;
        transformed.z += wave * 0.58 * uv.y * uv.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vBladeT;\nvarying vec3 vGrassUpView;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        // Force upward sky-facing normal on BOTH front & back faces so crossed grass cards never turn pitch black!
        normal = normalize(vGrassUpView);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Natural root AO + sunlit emerald tips matching terrain turf
        diffuseColor.rgb *= mix(vec3(0.66, 0.78, 0.48), vec3(1.16, 1.24, 0.88), smoothstep(0.0, 0.88, vBladeT));`);
  };

  const grassTotal = 12500;
  const gCellsMap = new Map();
  for (let i = 0; i < grassTotal; i++) {
    let x, z;
    if (i < grassTotal * 0.88) {
      const s = world.highway.samples[Math.floor(rng() * world.highway.sampleCount)];
      const side = rng() < 0.5 ? -1 : 1;
      const d = 8.4 + Math.pow(rng(), 1.55) * 44;
      x = s.pt.x + s.right.x * side * d;
      z = s.pt.z + s.right.z * side * d;
    } else {
      x = (rng() - 0.5) * 1250;
      z = (rng() - 0.5) * 1150;
    }
    const y = world.getTerrainHeight(x, z);
    if (y < 1.2 || y > 28 || !isClearOfLandmarks(x, z, -5)) continue;
    if (world.highway.findClosest(x, z).dist < 8.4) continue;
    const key = `${Math.floor((x + 1100) / 360)},${Math.floor((z + 1100) / 340)}`;
    let arr = gCellsMap.get(key);
    if (!arr) { arr = []; gCellsMap.set(key, arr); }
    const sc = 0.84 + rng() * 0.95;
    arr.push({ x, y: y - 0.05, z, ry: rng() * Math.PI * 2, sc, sy: sc * (0.72 + rng() * 0.65), a: rng() });
  }
  const grassMeshes = [];
  for (const arr of gCellsMap.values()) {
    const inst = new THREE.InstancedMesh(bladeGeo, grassMat, arr.length);
    inst.receiveShadow = false;
    for (let i = 0; i < arr.length; i++) {
      const d = arr[i];
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, d.ry, 0);
      dummy.scale.set(d.sc, d.sy, d.sc);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      // Warm sunlit alpine meadow tint variation harmonizing with ground terrain
      const q = 0.88 + d.a * 0.28;
      color.setRGB(q * (0.90 + d.a * 0.12), q * (1.02 + d.a * 0.08), q * 0.72);
      inst.setColorAt(i, color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
    grassMeshes.push({ mesh: inst, tot: arr.length });
  }
  function setGrassRatio(ratio) {
    const r = Math.max(0.2, Math.min(1, ratio));
    for (const gm of grassMeshes) gm.mesh.count = Math.min(gm.tot, Math.round(gm.tot * r));
  }
  setGrassRatio(grassRatio);

  // Subtle meadow wildflower specks complementing real 3D dandelion GLBs!
  const flGeo = new THREE.SphereGeometry(0.14, 5, 4);
  const flMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
  const flCount = 650;
  const flInst = new THREE.InstancedMesh(flGeo, flMat, flCount);
  let fi = 0;
  const flPalette = [0xfef08a, 0xffffff, 0xc4b5fd, 0xfda4af, 0xfdba74];
  for (let i = 0; i < 1400 && fi < flCount; i++) {
    const s = world.highway.samples[Math.floor(rng() * world.highway.sampleCount)];
    const side = rng() < 0.5 ? -1 : 1;
    const d = 9.0 + rng() * 28;
    const x = s.pt.x + s.right.x * side * d;
    const z = s.pt.z + s.right.z * side * d;
    const y = world.getTerrainHeight(x, z);
    if (y < 2.2 || y > 22 || !isClearOfLandmarks(x, z, -5)) continue;
    dummy.position.set(x, y + 0.14 + rng() * 0.16, z);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.scale.set(0.75 + rng() * 0.8, 0.65 + rng() * 0.5, 0.75 + rng() * 0.8);
    dummy.updateMatrix();
    flInst.setMatrixAt(fi, dummy.matrix);
    color.setHex(flPalette[Math.floor(rng() * flPalette.length)]);
    flInst.setColorAt(fi, color);
    fi++;
  }
  flInst.count = fi;
  flInst.instanceMatrix.needsUpdate = true;
  if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;
  flInst.computeBoundingSphere();
  root.add(flInst);

  // Soaring alpine storks above the widened valley & Emerald Lake!
  const birds = [];
  if (storkG && storkG.scene) {
    for (let i = 0; i < 9; i++) {
      const bird = storkG.scene.clone(true);
      bird.scale.setScalar(0.036 + rng() * 0.012);
      bird.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.roughness = 0.85; } });
      const mixer = new THREE.AnimationMixer(bird);
      if (storkG.animations && storkG.animations.length > 0) {
        const act = mixer.clipAction(storkG.animations[0]);
        act.timeScale = 0.75 + rng() * 0.35;
        act.play();
      }
      root.add(bird);
      birds.push({
        root: bird,
        mixer,
        radius: 90 + i * 32,
        speed: 0.09 + rng() * 0.04,
        alt: 46 + i * 8,
        phase: i * 0.9,
        cx: i % 2 === 0 ? -40 : 120,
        cz: -180 + i * 65,
      });
    }
  }

  if (globalThis.__ezP && globalThis.__ezP.length) {
    await Promise.all(globalThis.__ezP);
  }

  return {
    update(dt, time) {
      windTime.value = time;
      for (const b of birds) {
        b.mixer.update(dt);
        const a = time * b.speed + b.phase;
        b.root.position.set(b.cx + Math.cos(a) * b.radius, b.alt + Math.sin(time * 0.4 + b.phase) * 4.5, b.cz + Math.sin(a) * b.radius);
        b.root.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a));
        b.root.rotation.z = -0.18;
      }
    },
    setGrassRatio,
    treeAssets: { oakLarge, aspenMed, pineLarge, pineMed, bush1 },
  };
}
