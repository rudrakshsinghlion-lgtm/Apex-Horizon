import { THREE } from '../assets/vendor.js';
import {
  LODGE_POS,
  CAMP_POS,
  HARBOR_CX,
  HARBOR_Z,
  NORTH_BRIDGE_CX,
  NORTH_BRIDGE_Z,
  SUMMIT_POS,
  WINDMILL_POS,
  LIGHTHOUSE_POS,
  FORD_Z,
  FORD_CX,
  TUNNEL_WEST_PORTAL,
  TUNNEL_EAST_PORTAL,
  RAIL_Z,
  TRAIN_STATION_POS,
  RUNWAY_CENTER_X,
  RUNWAY_CENTER_Z,
  riverCenterX,
  riverHalfWidth,
} from './worldData.js';

export async function buildVegetation(scene, world, tex, colliders, grassRatio = 0.72) {
  const root = new THREE.Group();
  scene.add(root);

  const windTime = { value: 0 };

  function attachWind(mat, strength = 0.24, isLow = false, isTreeLeaf = false) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windTime;
      shader.uniforms.uWindStrength = { value: strength };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float uWindTime;
          uniform float uWindStrength;
          ${isTreeLeaf ? 'varying float vTreeDist;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float instSeed = 0.0;
          #ifdef USE_INSTANCING
            instSeed = instanceMatrix[3].x * 0.14 + instanceMatrix[3].z * 0.11;
          #endif
          float hFactor = ${isLow ? 'clamp(position.y / 0.55, 0.0, 1.0)' : 'clamp((position.y - 1.5) / 14.0, 0.0, 1.0)'};
          float gust = sin(uWindTime * ${isLow ? '2.4' : '1.35'} + instSeed + position.x * 0.42) * 0.65
                     + sin(uWindTime * ${isLow ? '4.0' : '2.6'} + instSeed * 1.7 + position.z * 0.52) * 0.35;
          transformed.x += gust * uWindStrength * hFactor * hFactor;
          transformed.z += gust * uWindStrength * 0.55 * hFactor * hFactor;
          ${isTreeLeaf ? `
          vec4 wpLeaf = modelMatrix * vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wpLeaf = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
          #endif
          vTreeDist = length(wpLeaf.xyz - cameraPosition);` : ''}`);
      if (isTreeLeaf) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nvarying float vTreeDist;`)
          .replace('#include <map_fragment>', `#include <map_fragment>
            // Boost mipmapped alpha coverage at distance so tree crowns & needles stay lush & visible far away!
            float distBoost = mix(1.0, 1.95, smoothstep(75.0, 420.0, vTreeDist));
            diffuseColor.a = clamp(diffuseColor.a * distBoost, 0.0, 1.0);`);
      }
    };
    mat.needsUpdate = true;
    return mat;
  }

  let seed = 918273;
  const rng = () => ((seed = (Math.imul(seed, 1664525) + 0x3c6ef35f) >>> 0) / 4294967296);

  // Far-visible branching ez-tree builders (anisotropy 8 + alphaTest 0.24 + distance alpha coverage boost!)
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
    if (barkMat.map) barkMat.map.anisotropy = 8;
    const leafMat = (Array.isArray(t.leavesMesh.material) ? t.leavesMesh.material[0] : t.leavesMesh.material).clone();
    if (leafMat.map) { leafMat.map.anisotropy = 8; }
    leafMat.alphaTest = 0.24; leafMat.transparent = false; leafMat.side = THREE.DoubleSide;
    leafMat.roughness = 0.80; leafMat.metalness = 0.01;
    attachWind(leafMat, preset.startsWith('Bush') ? 0.14 : 0.28, false, true);
    return { bGeo, lGeo, barkMat, leafMat };
  }

  const pineLarge = makeTree('Pine Large', 101, 0.85, (o) => {
    o.leaves.size *= 2.15; o.leaves.count = 10;
    o.branch.levels = 1; o.branch.children[0] = 24;
    o.branch.sections = { 0: 4, 1: 3, 2: 2, 3: 2 };
    o.branch.segments = { 0: 4, 1: 3, 2: 3, 3: 3 };
  });
  const pineMed = makeTree('Pine Medium', 207, 0.92, (o) => {
    o.leaves.size *= 2.1; o.leaves.count = 9;
    o.branch.levels = 1; o.branch.children[0] = 20;
    o.branch.sections = { 0: 4, 1: 3, 2: 2, 3: 2 };
    o.branch.segments = { 0: 4, 1: 3, 2: 3, 3: 3 };
  });
  const oakLarge = makeTree('Oak Large', 313, 0.78, (o) => {
    o.leaves.size *= 1.9; o.leaves.count = 8;
    o.branch.levels = 2; o.branch.children = { 0: 6, 1: 3, 2: 0 };
    o.branch.sections = { 0: 4, 1: 3, 2: 2, 3: 2 };
    o.branch.segments = { 0: 4, 1: 3, 2: 3, 3: 3 };
  });
  const aspenMed = makeTree('Aspen Medium', 419, 0.82, (o) => {
    o.leaves.size *= 1.85; o.leaves.count = 7;
    o.branch.levels = 2; o.branch.children = { 0: 6, 1: 2, 2: 0 };
    o.branch.sections = { 0: 4, 1: 3, 2: 2, 3: 2 };
    o.branch.segments = { 0: 4, 1: 3, 2: 3, 3: 3 };
  });
  aspenMed.barkMat.color.setHex(0xc4beb0);
  const bush1 = makeTree('Bush 1', 509, 0.72, (o) => {
    o.leaves.size *= 1.65; o.leaves.count = 7;
    o.branch.levels = 1; o.branch.children[0] = 5;
    o.branch.sections = { 0: 3, 1: 2, 2: 2, 3: 2 };
    o.branch.segments = { 0: 3, 1: 3, 2: 3, 3: 3 };
  });

  function isClearOfLandmarks(x, z, pad = 0) {
    if (world.isOnBridgeSpan(x, z) || world.isOnPierDeck(x, z)) return false;
    if (Math.hypot(x - LODGE_POS.x, z - LODGE_POS.z) < 42 + pad) return false;
    if (Math.hypot(x - (HARBOR_CX + 18), z - HARBOR_Z) < 62 + pad) return false;
    if (Math.hypot(x - LIGHTHOUSE_POS.x, z - LIGHTHOUSE_POS.z) < 26 + pad) return false;
    if (Math.hypot(x - CAMP_POS.x, z - CAMP_POS.z) < 26 + pad) return false;
    if (Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 34 + pad) return false;
    if (Math.hypot(x - WINDMILL_POS.x, z - WINDMILL_POS.z) < 24 + pad) return false;
    if (Math.abs(z - FORD_Z) < 20 && Math.abs(x - FORD_CX) < 55) return false;
    // Tunnel mouths & tunnel approach corridor
    if (x >= 550 && x <= 1740 && Math.abs(z - TUNNEL_WEST_PORTAL.z) < 24 + pad) return false;
    if (Math.hypot(x - TUNNEL_WEST_PORTAL.x, z - TUNNEL_WEST_PORTAL.z) < 34 + pad) return false;
    if (Math.hypot(x - TUNNEL_EAST_PORTAL.x, z - TUNNEL_EAST_PORTAL.z) < 38 + pad) return false;
    // Outer Alps Railway corridor, Station terrace & entire Airport runway/apron plateau!
    if (x >= 1620 && Math.abs(z - RAIL_Z) < 42 + pad) return false;
    if (Math.hypot(x - TRAIN_STATION_POS.x, z - TRAIN_STATION_POS.z) < 110 + pad) return false;
    if (x >= 1900 - pad && x <= 2980 + pad && z >= 150 - pad && z <= 485 + pad) return false;
    if (x >= 1520 && world.outerLoop.findClosest(x, z).dist < 17 + pad * 0.4) return false;
    return true;
  }

  // Distribute lush alpine forests across BOTH Emerald Lake valley & Outer Alps slopes!
  const buckets = { pineA: [], pineB: [], oakA: [], aspenA: [], bushA: [], snowPine: [] };
  for (let i = 0; i < 9500; i++) {
    const isOuter = i >= 6200;
    const x = isOuter ? (1660 + rng() * 1580) : ((rng() - 0.5) * 2080);
    const z = isOuter ? ((rng() - 0.5) * 2120) : ((rng() - 0.5) * 1980);
    const y = world.getTerrainHeight(x, z);
    if (y < 2.1 || y > 62) continue;
    if (!isClearOfLandmarks(x, z, 2)) continue;
    if (!isOuter) {
      if (world.highway.findClosest(x, z).dist < 17.5) continue;
      if (world.summitTrail.findClosest(x, z).dist < 11.5) continue;
      if (world.offroadTrail.findClosest(x, z).dist < 11.0) continue;
      if (world.harborSpur.findClosest(x, z).dist < 14.0) continue;
      if (world.tunnelApproach.findClosest(x, z).dist < 16.0) continue;
    }

    const sx = Math.abs(world.getTerrainHeight(x + 2.5, z) - y);
    const sz = Math.abs(world.getTerrainHeight(x, z + 2.5) - y);
    if (sx > 2.2 || sz > 2.2) continue;

    const sc = 0.80 + rng() * 0.82;
    const item = { x, y: y - 0.35, z, scale: sc, rot: rng() * Math.PI * 2 };
    const r = rng();

    if (y > 32) {
      if (buckets.snowPine.length < 220) buckets.snowPine.push({ ...item, scale: sc * 0.88 });
    } else if (y > 11.5 || isOuter) {
      if (r < 0.52 && buckets.pineA.length < 440) buckets.pineA.push(item);
      else if (r < 0.84 && buckets.pineB.length < 360) buckets.pineB.push(item);
      else if (buckets.oakA.length < 260) buckets.oakA.push(item);
    } else {
      if (r < 0.28 && buckets.pineA.length < 440) buckets.pineA.push(item);
      else if (r < 0.50 && buckets.oakA.length < 260) buckets.oakA.push(item);
      else if (r < 0.70 && buckets.aspenA.length < 200) buckets.aspenA.push(item);
      else if (buckets.bushA.length < 320) buckets.bushA.push({ ...item, scale: 0.82 + rng() * 0.72 });
    }
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  function addChunkedTrees(tree, list, kind, castShadow, registerCollider) {
    if (!list.length) return;
    const cells = new Map();
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const rx = (rng() - 0.5) * 0.04;
      const rz = (rng() - 0.5) * 0.04;
      let cr, cg, cb;
      if (kind === 'snowpine') {
        cr = 0.74 + rng() * 0.18; cg = 0.86 + rng() * 0.14; cb = 0.90 + rng() * 0.12;
      } else if (kind === 'pine') {
        const q = 0.62 + rng() * 0.34; cr = 0.72 * q; cg = 0.88 * q; cb = 0.70 * q;
      } else if (kind === 'aspen') {
        const gold = rng() < 0.45;
        cr = gold ? 1.05 : 0.80 + rng() * 0.14;
        cg = gold ? 0.80 : 0.90;
        cb = gold ? 0.34 : 0.64;
      } else {
        const q = 0.70 + rng() * 0.28; cr = 0.80 * q; cg = 0.90 * q; cb = 0.66 * q;
      }
      const key = `${Math.floor((it.x + 1200) / 480)},${Math.floor((it.z + 1200) / 460)}`;
      let arr = cells.get(key);
      if (!arr) { arr = []; cells.set(key, arr); }
      arr.push({ it, rx, rz, cr, cg, cb });

      if (registerCollider) {
        const trunkR = kind === 'oak' ? 0.68 * it.scale : 0.48 * it.scale;
        colliders.addCircle(it.x, it.z, trunkR, 0, it.y - 1, it.y + 16);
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

  // Load Poly Haven rock_07, rock_moss, dandelion, fern_02, shrub_sorrel_01, stork + real CC0 spruce_tree & grass_clump!
  const draco = new THREE.DRACOLoader();
  draco.setDecoderPath('./draco/');
  const gltf = new THREE.GLTFLoader();
  gltf.setDRACOLoader(draco);
  const loadGlb = (url) => new Promise((res, rej) => gltf.load(url, res, undefined, rej));
  const firstMesh = (sc) => { let found = null; sc.traverse((o) => { if (!found && o.isMesh) found = o; }); return found; };

  const [rockG, rockMossG, dandG, fernG, shrubG, storkG, spruceG, grassClumpG] = await Promise.all([
    loadGlb('./models/rock_07.glb'),
    loadGlb('./models/rock_moss.glb').catch(() => null),
    loadGlb('./models/dandelion.glb').catch(() => null),
    loadGlb('./models/fern_02.glb'),
    loadGlb('./models/shrub_sorrel_01.glb'),
    loadGlb('./models/stork.glb').catch(() => null),
    loadGlb('./models/spruce_tree.glb').catch(() => null),
    loadGlb('./models/grass_clump.glb').catch(() => null),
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
    for (let i = 0; i < 1600 && list.length < maxCount; i++) {
      const isOuter = i >= 1200;
      const x = isOuter ? (1680 + rng() * 1450) : ((rng() - 0.5) * 1950);
      const z = (rng() - 0.5) * 1850;
      const y = world.getTerrainHeight(x, z);
      if (y < -0.5 || !isClearOfLandmarks(x, z, 0)) continue;
      if (!isOuter && world.highway.findClosest(x, z).dist < 14.5) continue;
      if (!isOuter && world.summitTrail.findClosest(x, z).dist < 9.0) continue;
      if (!isOuter && world.offroadTrail.findClosest(x, z).dist < 9.0) continue;
      const sy = sMin + rng() * (sMax - sMin);
      const sx = sy * (1.2 + rng() * 0.65);
      const sz = sy * (1.05 + rng() * 0.55);
      list.push({ x, y: y - sy * 0.34, z, sx, sy, sz, rotY: rng() * Math.PI * 2, rotX: (rng() - 0.5) * 0.14 });
      colliders.addCircle(x, z, Math.max(sx, sz) * 0.44, 1, y - 2, y + sy + 1);
    }
    const cells = new Map();
    for (const q of list) {
      const key = `${Math.floor((q.x + 1200) / 520)},${Math.floor((q.z + 1200) / 480)}`;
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
  addInstancedBoulders(rockG, 115, 1.2, 3.0, 0xa6a198);
  addInstancedBoulders(rockMossG, 50, 1.2, 2.8, 0xd8dfd4);

  // Hero 3D Spruce Trees (real CC0 GLB) framing Tunnel Portals, Station Boulevard & Airport Perimeter!
  if (spruceG?.scene) {
    const sm = firstMesh(spruceG.scene);
    if (sm) {
      const sGeo = sm.geometry.clone();
      sGeo.computeBoundingBox();
      const sH = Math.max(0.1, sGeo.boundingBox.max.y - sGeo.boundingBox.min.y);
      const sScale = 12.5 / sH;
      sGeo.scale(sScale, sScale, sScale);
      sGeo.computeBoundingBox();
      sGeo.translate(0, -sGeo.boundingBox.min.y - 0.18, 0);
      const sOrigMat = Array.isArray(sm.material) ? sm.material[0] : sm.material;
      const sMat = sOrigMat.clone();
      if (sMat.map) sMat.map.anisotropy = 8;
      sMat.color.setHex(0x41663c);
      sMat.roughness = 0.96;
      sMat.metalness = 0.0;
      const heroSpruceSpots = [
        // West Tunnel Portal flanks
        [868, -42], [892, -46], [868, 12], [894, 18],
        // East Tunnel Portal exit framing
        [1630, -44], [1668, -48], [1632, 16], [1670, 20],
        // Alpine Central Station forecourt boulevard
        [2130, -142], [2280, -138], [2145, -268], [2295, -268],
        // Airport north boulevard
        [2160, 148], [2580, 148],
        // Inner spawn vista hero evergreens
        [NORTH_BRIDGE_CX - 118, NORTH_BRIDGE_Z - 26], [NORTH_BRIDGE_CX - 125, NORTH_BRIDGE_Z + 28],
      ];
      const spInst = new THREE.InstancedMesh(sGeo, sMat, heroSpruceSpots.length);
      spInst.castShadow = false; spInst.receiveShadow = true;
      for (let i = 0; i < heroSpruceSpots.length; i++) {
        const [x, z] = heroSpruceSpots[i];
        const y = world.getTerrainHeight(x, z);
        const sc = 0.88 + rng() * 0.42;
        dummy.position.set(x, y - 0.12, z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        spInst.setMatrixAt(i, dummy.matrix);
        colliders.addCircle(x, z, 0.72 * sc, 0, y - 1, y + 14 * sc);
      }
      spInst.instanceMatrix.needsUpdate = true;
      spInst.computeBoundingSphere();
      root.add(spInst);
    }
  }

  // Roadside Ferns, Shrubs & Real 3D Dandelion Wildflowers
  function addRoadsideClutter(glb, maxCount, scaleMul, alphaCut = 0.30, nearMin = 9.0, nearSpread = 16.0) {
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
    if (mat.map) mat.map.anisotropy = 8;
    attachWind(mat, 0.12, true, false);
    const list = [];
    for (let i = 0; i < 2000 && list.length < maxCount; i++) {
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
  addRoadsideClutter(fernG, 120, 1.35);
  addRoadsideClutter(shrubG, 120, 1.25);
  addRoadsideClutter(dandG, 48, 0.82, 0.28, 8.8, 18.0);

  // Real 3D Sculpted Grass Clumps (grass_clump.glb!) right along spawn, tunnel approach & station lawn!
  if (grassClumpG?.scene) {
    const gm = firstMesh(grassClumpG.scene);
    if (gm) {
      const gg = gm.geometry.clone();
      gg.computeBoundingBox();
      const sInv = 1.65 / Math.max(0.1, gg.boundingBox.max.x - gg.boundingBox.min.x);
      gg.scale(sInv, sInv, sInv);
      gg.computeBoundingBox();
      gg.translate(0, -gg.boundingBox.min.y - 0.24, 0);
      const gmOrig = Array.isArray(gm.material) ? gm.material[0] : gm.material;
      const gMat3d = gmOrig.clone();
      if (gMat3d.map) gMat3d.map.anisotropy = 8;
      gMat3d.roughness = 0.94;
      const spots = [];
      for (let i = 0; i < 8; i++) spots.push([NORTH_BRIDGE_CX - 150 + i * 5.2, NORTH_BRIDGE_Z + (i % 2 === 0 ? -11.5 : 11.5)]);
      for (let i = 0; i < 4; i++) spots.push([878 + i * 6.5, -15 + (i % 2 === 0 ? -12.5 : 12.5)]);
      for (let i = 0; i < 4; i++) spots.push([1620 + i * 8.0, -15 + (i % 2 === 0 ? -13.0 : 13.0)]);
      for (let i = 0; i < 4; i++) spots.push([2170 + i * 26, -133]);
      const hcInst = new THREE.InstancedMesh(gg, gMat3d, spots.length);
      hcInst.castShadow = false; hcInst.receiveShadow = true;
      for (let i = 0; i < spots.length; i++) {
        const [x, z] = spots[i];
        const y = world.getTerrainHeight(x, z);
        dummy.position.set(x, y - 0.08, z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        const sc = 0.88 + rng() * 0.55;
        dummy.scale.set(sc, sc * (0.78 + rng() * 0.35), sc);
        dummy.updateMatrix();
        hcInst.setMatrixAt(i, dummy.matrix);
      }
      hcInst.instanceMatrix.needsUpdate = true;
      hcInst.computeBoundingSphere();
      root.add(hcInst);
    }
  }

  // Ultra-Realistic Curved 2-Segment Arched 3D Grass Tufts (linear-space dark olive root -> sunlit emerald tip!)
  const bladeGeo = (() => {
    const pos = [], uv = [], idx = [], norms = [];
    const blades = 5; // 5 curving tapered 3D blades radiating organically from each root crown (20 tris/clump)
    const segs = 2;
    let base = 0;
    for (let b = 0; b < blades; b++) {
      const ang = (b / blades) * Math.PI * 2 + (b % 2) * 0.38;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const tx = -sa, tz = ca;
      const rootR = 0.05 + (b % 3) * 0.08;
      const h = 0.34 + ((b * 37) % 10) * 0.026;
      const arch = 0.16 + ((b * 19) % 7) * 0.032;
      const w0 = 0.08 + (b % 2) * 0.024;
      for (let s = 0; s <= segs; s++) {
        const t = s / segs;
        const y = h * t * (1.0 - 0.12 * t);
        const r = rootR + arch * t * t;
        const w = w0 * (1.0 - t * 0.90);
        const cx = ca * r, cz = sa * r;
        pos.push(cx - tx * w * 0.5, y, cz - tz * w * 0.5);
        pos.push(cx + tx * w * 0.5, y, cz + tz * w * 0.5);
        uv.push(0, t, 1, t);
        norms.push(ca * 0.25, 0.96, sa * 0.25, ca * 0.25, 0.96, sa * 0.25);
      }
      for (let s = 0; s < segs; s++) {
        const row = base + s * 2;
        idx.push(row, row + 1, row + 2, row + 1, row + 3, row + 2);
      }
      base += (segs + 1) * 2;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
    g.setIndex(idx);
    return g;
  })();

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.90,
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
        float wave = sin(uWindTime * 2.2 + wSeed) * 0.10 + sin(uWindTime * 3.9 + wSeed * 1.7) * 0.04;
        transformed.x += wave * uv.y * uv.y;
        transformed.z += wave * 0.58 * uv.y * uv.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vBladeT;\nvarying vec3 vGrassUpView;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        normal = normalize(mix(normal, vGrassUpView, 0.65));`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Linear-space dark-olive root AO -> natural sunlit alpine emerald tips (matches PBR turf!)
        diffuseColor.rgb *= mix(vec3(0.015, 0.036, 0.006), vec3(0.068, 0.145, 0.022), smoothstep(0.0, 0.94, vBladeT));`);
  };

  const grassTotal = 10200;
  const gCellsMap = new Map();
  for (let i = 0; i < grassTotal; i++) {
    let x, z;
    if (i < grassTotal * 0.72) {
      const s = world.highway.samples[Math.floor(rng() * world.highway.sampleCount)];
      const side = rng() < 0.5 ? -1 : 1;
      const d = 8.4 + Math.pow(rng(), 1.5) * 44;
      x = s.pt.x + s.right.x * side * d;
      z = s.pt.z + s.right.z * side * d;
    } else if (i < grassTotal * 0.88) {
      // Rich roadside grass around tunnel approach & Outer Alps loop!
      const s = world.outerLoop.samples[Math.floor(rng() * world.outerLoop.sampleCount)];
      const side = rng() < 0.5 ? -1 : 1;
      const d = 9.0 + Math.pow(rng(), 1.4) * 38;
      x = s.pt.x + s.right.x * side * d;
      z = s.pt.z + s.right.z * side * d;
    } else {
      x = (rng() - 0.5) * 1250;
      z = (rng() - 0.5) * 1150;
    }
    const y = world.getTerrainHeight(x, z);
    if (y < 1.2 || y > 28 || !isClearOfLandmarks(x, z, -5)) continue;
    if (x < 1520 && world.highway.findClosest(x, z).dist < 8.4) continue;
    const key = `${Math.floor((x + 1200) / 360)},${Math.floor((z + 1200) / 340)}`;
    let arr = gCellsMap.get(key);
    if (!arr) { arr = []; gCellsMap.set(key, arr); }
    const sc = 0.82 + rng() * 0.88;
    arr.push({ x, y: y - 0.04, z, ry: rng() * Math.PI * 2, sc, sy: sc * (0.72 + rng() * 0.58), a: rng() });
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
      const q = 0.72 + d.a * 0.34;
      color.setRGB(q * (0.88 + d.a * 0.14), q * (0.98 + d.a * 0.08), q * 0.68);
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

  // Soaring alpine storks above Emerald Lake & Outer Alps!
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
  };
}
