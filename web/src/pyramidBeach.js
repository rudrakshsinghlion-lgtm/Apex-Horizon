import { THREE } from '../assets/vendor.js';
import {
  BEACH_MIN_X,
  BEACH_MAX_X,
  BEACH_GATE_X,
  BEACH_GATE_Z,
  BEACH_WATER_X,
  CITY_MIN_Z,
  CITY_MAX_Z,
  CITY_BASE_Y,
  STUNT_RAMPS,
  hash2,
} from './worldData.js';
import { createRealisticWaterMaterial } from './waterShader.js';

/**
 * Sunset Pyramid Beach & Mega Car Stunt Park (7200m x 6800m — exact same length as Horizon City!)
 * Features:
 *   - Golden sandy beach + huge swimmable crystal-clear turquoise ocean lagoon (Fresnel reflections!)
 *   - Giant Egyptian Pyramids of Giza, Stone Pyramid, Great Sphinx & Obelisks
 *   - Beach Resort Hotel, Lifeguard Towers, Beach Shacks, Umbrellas, Loungers, Sofas, Benches, Surfboards, Hammocks, Volleyball Nets, Tiki Torches, Coconut Palms
 *   - Interactive `seatAnchors` (benches, wicker sofas, loungers) so the playable Human can SIT & STAND!
 *   - Massive Car Stunt Park matching shared STUNT_RAMPS physics + 360° glowing stunt loops & boost rings!
 */
export function buildPyramidBeach(scene, tex, sky, colliders) {
  const root = new THREE.Group();
  scene.add(root);
  const sandW = BEACH_WATER_X - BEACH_MIN_X; // 4680m wide golden sand!
  const oceanW = BEACH_MAX_X - BEACH_WATER_X; // 2520m wide turquoise ocean!
  const depth = CITY_MAX_Z - CITY_MIN_Z; // 6800m deep!

  // === 1. GOLDEN SANDY BEACH + WET SHORELINE + SWIMMABLE TURQUOISE OCEAN ===
  const sDiff = tex.sandDiff.clone(); sDiff.repeat.set(220, 260); sDiff.needsUpdate = true;
  const sNor = (tex.sandNor || tex.gravelNor).clone(); sNor.repeat.set(220, 260); sNor.needsUpdate = true;
  const sandMat = new THREE.MeshStandardMaterial({
    map: sDiff, normalMap: sNor, normalScale: new THREE.Vector2(1.0, 1.0),
    color: 0xeed49f, roughness: 0.90, metalness: 0.0,
  });
  const sandMesh = new THREE.Mesh(new THREE.PlaneGeometry(sandW + 8, depth + 4), sandMat);
  sandMesh.rotation.x = -Math.PI * 0.5;
  sandMesh.position.set(BEACH_MIN_X + sandW * 0.5, CITY_BASE_Y + 0.04, 0);
  sandMesh.receiveShadow = true;
  root.add(sandMesh);

  // Submerged sandy ocean floor sloping gently beneath turquoise waves
  const seaFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(oceanW + 40, depth + 4),
    new THREE.MeshStandardMaterial({ color: 0x0b93b5, roughness: 0.92, metalness: 0.0 })
  );
  seaFloor.rotation.x = -Math.PI * 0.5;
  seaFloor.position.set(BEACH_WATER_X + oceanW * 0.5, CITY_BASE_Y - 2.3, 0);
  root.add(seaFloor);

  // Wet darker sand & foamy surf line right along the shoreline!
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.55, depthWrite: false });
  const foamStrip = new THREE.Mesh(new THREE.PlaneGeometry(24, depth), foamMat);
  foamStrip.rotation.x = -Math.PI * 0.5;
  foamStrip.position.set(BEACH_WATER_X + 2, CITY_BASE_Y + 0.14, 0);
  root.add(foamStrip);

  const oceanWater = createRealisticWaterMaterial(sky, {
    shallowColor: 0x1ee2f5, deepColor: 0x0369a1, waveScale: 0.045, foamStrength: 0.48,
  });
  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(oceanW + 10, depth + 4), oceanWater.material);
  oceanMesh.rotation.x = -Math.PI * 0.5;
  oceanMesh.position.set(BEACH_WATER_X + oceanW * 0.5, CITY_BASE_Y + 0.10, 0);
  oceanMesh.renderOrder = 2;
  root.add(oceanMesh);

  // Coastal Asphalt Boulevard + Cross Roads
  const bAsphD = tex.cityAsphDiff.clone(); bAsphD.repeat.set(1, 140); bAsphD.needsUpdate = true;
  const bRoadMat = new THREE.MeshStandardMaterial({
    map: bAsphD, normalMap: tex.cityAsphNor, color: 0x5c636d, roughness: 0.90,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const mainBlvd = new THREE.Mesh(new THREE.PlaneGeometry(sandW, 25), bRoadMat);
  mainBlvd.rotation.x = -Math.PI * 0.5; mainBlvd.position.set(BEACH_MIN_X + sandW * 0.5, CITY_BASE_Y + 0.09, BEACH_GATE_Z);
  mainBlvd.receiveShadow = true; root.add(mainBlvd);
  for (const bx of [19600, 21200]) {
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(22, depth - 320), bRoadMat);
    cr.rotation.x = -Math.PI * 0.5; cr.position.set(bx, CITY_BASE_Y + 0.085, 0); cr.receiveShadow = true; root.add(cr);
  }
  for (const bz of [-780, 780]) {
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(sandW - 240, 20), bRoadMat);
    cr.rotation.x = -Math.PI * 0.5; cr.position.set(BEACH_MIN_X + sandW * 0.5, CITY_BASE_Y + 0.085, bz); cr.receiveShadow = true; root.add(cr);
  }

  // Timber Beach Boardwalk promenade right along the turquoise water!
  const deckMat = new THREE.MeshStandardMaterial({ map: tex.teakDiff, normalMap: tex.teakNor, color: 0xd8b88c, roughness: 0.78 });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(16, 0.35, 2200), deckMat);
  boardwalk.position.set(BEACH_WATER_X - 42, CITY_BASE_Y + 0.16, 180);
  boardwalk.receiveShadow = true; root.add(boardwalk);

  // === 2. MEGA CAR STUNT PARK (matching STUNT_RAMPS physics identically!) ===
  const rampSideMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.35 });
  const rampDeckMat = new THREE.MeshStandardMaterial({ map: tex.cityAsphDiff, color: 0x323b49, roughness: 0.72, metalness: 0.18 });
  const neonCyanMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 2.2, roughness: 0.2 });
  const neonGoldMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 2.4, roughness: 0.2 });
  const neonPinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, emissive: 0xec4899, emissiveIntensity: 2.2, roughness: 0.2 });

  for (let i = 0; i < STUNT_RAMPS.length; i++) {
    const r = STUNT_RAMPS[i];
    if (r.type === 'deck') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(r.len, 0.8, r.w), rampDeckMat);
      top.position.set(r.x, CITY_BASE_Y + r.h - 0.35, r.z); top.receiveShadow = true;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(r.len, 0.9, 0.45), rampSideMat);
      railL.position.set(r.x, CITY_BASE_Y + r.h + 0.4, r.z - r.w * 0.5 + 0.2);
      const railR = railL.clone(); railR.position.z = r.z + r.w * 0.5 - 0.2;
      root.add(top, railL, railR);
      // Solid support columns
      for (const ox of [-r.len * 0.4, 0, r.len * 0.4]) {
        for (const oz of [-r.w * 0.38, r.w * 0.38]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, r.h, 8), rampSideMat);
          col.position.set(r.x + ox, CITY_BASE_Y + r.h * 0.5, r.z + oz); root.add(col);
        }
      }
      continue;
    }
    // Extruded exact curved wedge matching sampleStuntRampY(u*u*0.45 + u*0.55)!
    const hl = r.len * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hl, 0);
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const u = r.dir > 0 ? t : (1 - t);
      shape.lineTo(-hl + t * r.len, r.h * (u * u * 0.45 + u * 0.55));
    }
    shape.lineTo(hl, 0);
    shape.closePath();
    const wGeo = new THREE.ExtrudeGeometry(shape, { depth: r.w, bevelEnabled: false });
    wGeo.translate(0, 0, -r.w * 0.5);
    const wedge = new THREE.Mesh(wGeo, rampDeckMat);
    wedge.position.set(r.x, CITY_BASE_Y + 0.08, r.z);
    wedge.receiveShadow = true;
    root.add(wedge);

    // Bright racing stripes along ramp sides
    const edgeL = new THREE.Mesh(new THREE.BoxGeometry(r.len * 0.92, 0.45, 0.45), i % 2 === 0 ? neonGoldMat : neonCyanMat);
    const slopeAng = Math.atan2(r.h, r.len) * (r.dir > 0 ? 1 : -1);
    edgeL.position.set(r.x, CITY_BASE_Y + r.h * 0.52, r.z - r.w * 0.5);
    edgeL.rotation.z = slopeAng;
    const edgeR = edgeL.clone(); edgeR.position.z = r.z + r.w * 0.5;
    root.add(edgeL, edgeR);
  }

  // Giant Glowing Stunt Arches / Boost Rings along the Stunt Strip (using ExtrudeGeometry — vendor.js safe!)
  function makeRingArchGeo(rOuter, rInner, depth) {
    const sh = new THREE.Shape();
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      if (k === 0) sh.moveTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
      else sh.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
    }
    sh.closePath();
    const hole = new THREE.Shape();
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      if (k === 0) hole.moveTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
      else hole.lineTo(Math.cos(a) * rInner, Math.sin(a) * rInner);
    }
    hole.closePath();
    sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth * 0.5);
    return g;
  }
  const boostRingGeo = makeRingArchGeo(10.5, 9.2, 1.8);
  const megaLoopGeo = makeRingArchGeo(26.0, 22.8, 12.0);
  const ringMats = [neonCyanMat, neonGoldMat, neonPinkMat];
  for (let i = 0; i < 14; i++) {
    const rx = 18360 + i * 310;
    const rz = i % 2 === 0 ? 120 : 240;
    const ring = new THREE.Mesh(boostRingGeo, ringMats[i % 3]);
    ring.rotation.y = Math.PI * 0.5;
    ring.position.set(rx, CITY_BASE_Y + 13.5, rz);
    root.add(ring);
  }
  // 4 Monumental 360° Stunt Loop-de-Loop Sculptures framing the Pyramid Beach Arena!
  for (const [lx, lz] of [[19100, 120], [20380, 120], [20000, -780], [20500, 780]]) {
    const loop = new THREE.Mesh(megaLoopGeo, rampDeckMat);
    loop.position.set(lx, CITY_BASE_Y + 24.5, lz);
    const rim = new THREE.Mesh(makeRingArchGeo(26.4, 25.4, 1.2), neonGoldMat);
    rim.position.set(lx, CITY_BASE_Y + 24.5, lz + 6.0);
    const rim2 = rim.clone(); rim2.position.z = lz - 6.0;
    root.add(loop, rim, rim2);
  }

  // === 3. REAL CC0 GLB PYRAMIDS, SPHINX, OBELISKS, RESORTS, BEACH PROPS & SITTABLES! ===
  const seatAnchors = []; // { x, y, z, yaw, label } for Human SIT/STAND!
  const streamedProps = [];

  async function loadAssets(gltfLoader) {
    const load = (name) => new Promise((res, rej) => gltfLoader.load(`./models/beach/${name}.glb`, res, undefined, rej)).catch(() => null);
    const palmLoad = new Promise((res, rej) => gltfLoader.load('./models/trees/coconut_palm_tree.glb', res, undefined, rej)).catch(() => null);
    const names = [
      'pyramids_of_giza', 'egyptian_stone_pyramid', 'great_sphinx_statue', 'ancient_egyptian_obelisk',
      'lifeguard_tower', 'beach_shack', 'luxury_beach_resort_hotel', 'wooden_sun_lounger',
      'wicker_patio_sofa', 'cantilever_patio_umbrella', 'garden_hammock_with_stand',
      'shortboard_surfboard', 'volleyball_net', 'bamboo_tiki_torch',
    ];
    const [glbs, palmG] = await Promise.all([Promise.all(names.map(load)), palmLoad]);
    const cache = {};
    names.forEach((n, i) => { if (glbs[i]?.scene) cache[n] = glbs[i].scene; });

    const place = (tpl, x, z, targetH, ry = 0, addCol = false, colR = 4, cullDist = 1400) => {
      if (!tpl) return null;
      const m = tpl.clone(true);
      m.updateMatrixWorld(true);
      let box = new THREE.Box3().setFromObject(m);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const sc = targetH / Math.max(0.05, sz.y);
      m.scale.multiplyScalar(sc);
      m.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(m);
      const ctr = new THREE.Vector3(); box.getCenter(ctr);
      const g = new THREE.Group();
      m.position.set(-ctr.x, -box.min.y, -ctr.z);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      g.position.set(x, CITY_BASE_Y + 0.06, z);
      g.rotation.y = ry;
      g.add(m);
      root.add(g);
      streamedProps.push({ g, x, z, d2: cullDist * cullDist });
      if (addCol) colliders.addCircle(x, z, colR, 1, CITY_BASE_Y, CITY_BASE_Y + targetH);
      return g;
    };

    // Monumental Pyramids of Giza, Egyptian Stone Pyramids, Great Sphinx & Obelisks!
    place(cache.pyramids_of_giza, 19850, -340, 125, 0.15, true, 90, 4200);
    place(cache.egyptian_stone_pyramid, 19450, 560, 108, 0, true, 65, 3800);
    place(cache.egyptian_stone_pyramid, 20750, -520, 92, 0.35, true, 54, 3600);
    place(cache.egyptian_stone_pyramid, 21100, 620, 82, -0.25, true, 48, 3400);
    place(cache.great_sphinx_statue, 19160, -140, 32, Math.PI * 0.5, true, 16, 2800);
    place(cache.great_sphinx_statue, 20320, 440, 28, -Math.PI * 0.5, true, 14, 2600);
    for (const [ox, oz] of [[18680, 120], [18680, 240], [19320, -200], [19320, 380], [21850, -120], [21850, 440]]) {
      place(cache.ancient_egyptian_obelisk, ox, oz, 34, 0, true, 3.2, 2200);
    }

    // Luxury Beachfront Resort Hotels, Shacks & Lifeguard Towers
    for (const rz of [-520, -160, 520, 920]) {
      place(cache.luxury_beach_resort_hotel, 22220, rz, 42, -Math.PI * 0.5, true, 24, 2400);
    }
    for (let z = -980; z <= 1340; z += 360) {
      place(cache.lifeguard_tower, BEACH_WATER_X - 96, z, 9.5, -Math.PI * 0.5, true, 3.0, 900);
      place(cache.beach_shack, BEACH_WATER_X - 185, z + 120, 6.2, -Math.PI * 0.5, true, 4.5, 950);
      place(cache.volleyball_net, BEACH_WATER_X - 66, z - 80, 2.8, 0, false, 1, 700);
    }

    // Dense Beach Seating Clusters (Wicker Sofas, Sun Loungers, Benches, Umbrellas, Hammocks, Surfboards, Tiki Torches!)
    for (let z = -880; z <= 1220; z += 95) {
      const sx = BEACH_WATER_X - 38;
      // Wicker Patio Sofa on boardwalk (sittable!)
      place(cache.wicker_patio_sofa, sx, z, 1.05, Math.PI * 0.5, false, 1.0, 600);
      seatAnchors.push({ x: sx, y: CITY_BASE_Y + 0.14, z, yaw: Math.PI * 0.5, label: 'SIT SOFA' });

      // Sun Lounger pair + Umbrella on golden sand (sittable!)
      const lx = BEACH_WATER_X - 78;
      place(cache.wooden_sun_lounger, lx, z + 12, 0.85, Math.PI * 0.5, false, 1.0, 600);
      seatAnchors.push({ x: lx, y: CITY_BASE_Y + 0.08, z: z + 12, yaw: Math.PI * 0.5, label: 'LOUNGE' });
      place(cache.cantilever_patio_umbrella, lx - 3.5, z + 12, 3.6, 0, false, 0.5, 650);
      place(cache.shortboard_surfboard, lx + 7.5, z + 16, 2.4, 0.35, false, 0.4, 520);
      place(cache.bamboo_tiki_torch, sx + 5.5, z + 18, 2.2, 0, false, 0.25, 520);
      if (Math.abs(z) % 190 === 0) {
        place(cache.garden_hammock_with_stand, BEACH_WATER_X - 118, z - 10, 1.9, Math.PI * 0.5, false, 1.2, 650);
      }
    }

    // Also place a welcome beachfront sofa + bench lounge RIGHT inside Sunset Beach Gate so users can immediately test sitting!
    for (const [wx, wz, yaw, lbl] of [
      [BEACH_GATE_X + 72, BEACH_GATE_Z - 26, 0, 'SIT SOFA'],
      [BEACH_GATE_X + 86, BEACH_GATE_Z - 26, 0, 'SIT BENCH'],
      [BEACH_GATE_X + 72, BEACH_GATE_Z + 26, Math.PI, 'SIT SOFA'],
    ]) {
      place(cache.wicker_patio_sofa, wx, wz, 1.08, yaw, false, 1.0, 900);
      place(cache.cantilever_patio_umbrella, wx + 4, wz, 3.8, 0, false, 0.5, 900);
      place(cache.shortboard_surfboard, wx - 4, wz, 2.4, 0.25, false, 0.4, 900);
      seatAnchors.push({ x: wx, y: CITY_BASE_Y + 0.08, z: wz, yaw, label: lbl });
    }

    // Coconut Palm Trees lining the entire Sunset Beach boulevard & shoreline!
    if (palmG?.scene) {
      for (let x = BEACH_GATE_X + 90; x < BEACH_WATER_X - 60; x += 95) {
        for (const s of [-1, 1]) {
          place(palmG.scene, x, BEACH_GATE_Z + s * 22, 13.5 + hash2(x, s) * 4.5, hash2(x, s + 3) * 6.28, false, 0.7, 900);
        }
      }
      for (let z = -1200; z <= 1400; z += 85) {
        place(palmG.scene, BEACH_WATER_X - 108 - hash2(z, 2) * 35, z, 14 + hash2(z, 9) * 5, hash2(z, 5) * 6.28, false, 0.7, 850);
      }
    }
  }

  return {
    root,
    loadAssets,
    getSeatAnchors: () => seatAnchors,
    findNearestSeat(px, pz, maxD = 4.6) {
      let best = null, bd = maxD;
      for (let i = 0; i < seatAnchors.length; i++) {
        const s = seatAnchors[i];
        const d = Math.hypot(px - s.x, pz - s.z);
        if (d < bd) { bd = d; best = s; }
      }
      return best;
    },
    setMapOverviewMode(on, cx = 0, cz = 0, hw = 4000, hh = 4000) {
      if (!on) return;
      for (let i = 0; i < streamedProps.length; i++) {
        const p = streamedProps[i];
        p.g.visible = Math.abs(p.x - cx) <= hw && Math.abs(p.z - cz) <= hh;
      }
    },
    update(dt, time, preset, camPos) {
      const sunDir = sky ? sky.getSunDirection() : null;
      oceanWater.update(time, preset, sunDir);
      foamStrip.position.x = BEACH_WATER_X + 2 + Math.sin(time * 1.4) * 3.5;
      foamMat.opacity = 0.42 + 0.18 * Math.sin(time * 2.1);

      if (!camPos) return;
      const vx = camPos.x, vz = camPos.z;
      for (let i = 0; i < streamedProps.length; i++) {
        const p = streamedProps[i];
        p.g.visible = (p.x - vx) ** 2 + (p.z - vz) ** 2 < p.d2;
      }
    },
  };
}
