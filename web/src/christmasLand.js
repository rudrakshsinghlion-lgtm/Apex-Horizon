import { THREE } from '../assets/vendor.js';
import {
  BEACH_WATER_X,
  XMAS_MIN_X,
  XMAS_MAX_X,
  XMAS_GATE_X,
  XMAS_GATE_Z,
  CITY_MIN_Z,
  CITY_MAX_Z,
  CITY_BASE_Y,
  SURF_SNOW,
  hash2,
} from './worldData.js';
import { applyLimbAnimation } from './limbAnim.js';

/**
 * Ultra-Decorated Christmas Land & North Pole Village (8000m x 6800m — BIGGER than Horizon City!)
 * Features:
 *   - Goa-to-Christmas-Land Ocean Causeway Bridge lined with glowing festive lampposts & banners
 *   - Seamless snow terrain using Poly Haven PBR snow textures
 *   - Persistent ENGRAVED DUAL TIRE TRACKS stamped directly into the snow behind every moving car!
 *   - 180+ real GLB Christmas & Snow-Covered Trees with ALL-SKY glowing fairy lights (bright in Day, Noon, Golden, Sunset & Night!)
 *   - 6 moving Reindeer-pulled Santa Sleigh/Trolley convoys (animated moving deer legs + spinning trolley wheels!)
 *   - 48 animated Santa Clauses & 36 animated Elves (GPU moving legs!)
 *   - 42 Snowmen, 18 animated Polar Bears, 2 Grand Winter Palaces, Frozen Ice-Skating Rink
 *   - 24 Alpine Chalets & Village Houses, 16 Gingerbread Houses, 14 Igloos, 28 Nutcrackers, 60 Gift Stacks, 50 Candy Canes, 45 Glowing Lampposts, Santa Mailboxes, Lanterns, Wreaths, Fairy-Light Street Arches & Northern Lights Aurora!
 *   - Toggleable ultra-realistic 3D Snowfall (1,200 swaying snowflakes in 1 draw call!)
 */
export function buildChristmasLand(scene, tex, colliders) {
  const root = new THREE.Group();
  scene.add(root);
  const w = XMAS_MAX_X - XMAS_MIN_X; // 8000m!
  const d = CITY_MAX_Z - CITY_MIN_Z; // 6800m!
  const cx = (XMAS_MIN_X + XMAS_MAX_X) * 0.5;
  const cz = (CITY_MIN_Z + CITY_MAX_Z) * 0.5;

  // === 1. GOA OCEAN CAUSEWAY BRIDGE (x = 22590 .. 25120, z = 180) ===
  const brLen = XMAS_GATE_X - (BEACH_WATER_X - 12);
  const brCx = (BEACH_WATER_X - 12 + XMAS_GATE_X) * 0.5;
  const brAsph = tex.cityAsphDiff.clone(); brAsph.repeat.set(1, 90); brAsph.needsUpdate = true;
  const brDeck = new THREE.Mesh(
    new THREE.BoxGeometry(brLen, 1.4, 25),
    new THREE.MeshStandardMaterial({ map: brAsph, color: 0x3f4752, roughness: 0.88 })
  );
  brDeck.position.set(brCx, CITY_BASE_Y - 0.15, XMAS_GATE_Z);
  brDeck.receiveShadow = true;
  root.add(brDeck);
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.78, roughness: 0.25 });
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(brLen, 1.2, 0.8), railMat);
    rail.position.set(brCx, CITY_BASE_Y + 0.95, XMAS_GATE_Z + s * 12.2);
    root.add(rail);
  }
  const brBulbCols = [0xff2e4c, 0xffe04a, 0x38bdf8, 0x4ade80];
  const brBulbGeo = new THREE.SphereGeometry(0.45, 7, 7);
  const brBulbMats = brBulbCols.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const brPostGeo = new THREE.CylinderGeometry(0.18, 0.24, 6.2, 6);
  const brPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });
  for (let bx = BEACH_WATER_X + 60; bx < XMAS_GATE_X - 40; bx += 90) {
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(brPostGeo, brPostMat);
      p.position.set(bx, CITY_BASE_Y + 3.5, XMAS_GATE_Z + s * 11.8);
      const b = new THREE.Mesh(brBulbGeo, brBulbMats[(Math.floor(bx / 90) + (s > 0 ? 1 : 0)) % brBulbMats.length]);
      b.position.set(bx, CITY_BASE_Y + 6.75, XMAS_GATE_Z + s * 11.8);
      root.add(p, b);
    }
  }

  // === 2. SNOW-BLANKETED CHRISTMAS LAND TERRAIN & ROADS ===
  const sDiff = tex.snowDiff.clone(); sDiff.repeat.set(280, 240); sDiff.needsUpdate = true;
  const sNor = tex.snowNor.clone(); sNor.repeat.set(280, 240); sNor.needsUpdate = true;
  const snowGroundMat = new THREE.MeshStandardMaterial({
    map: sDiff, normalMap: sNor, normalScale: new THREE.Vector2(1.0, 1.0),
    color: 0xeef5fc, roughness: 0.82, metalness: 0.02,
  });
  const snowSlab = new THREE.Mesh(new THREE.PlaneGeometry(w + 8, d + 8), snowGroundMat);
  snowSlab.rotation.x = -Math.PI * 0.5;
  snowSlab.position.set(cx, CITY_BASE_Y + 0.06, cz);
  snowSlab.receiveShadow = true;
  root.add(snowSlab);

  // Packed snowy cobblestone boulevard & village cross avenues
  const rdSnowDiff = tex.snowDiff.clone(); rdSnowDiff.repeat.set(4, 180); rdSnowDiff.needsUpdate = true;
  const snowRoadMat = new THREE.MeshStandardMaterial({
    map: rdSnowDiff, normalMap: tex.snowNor, color: 0xcbd9ea, roughness: 0.86,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const mainRd = new THREE.Mesh(new THREE.PlaneGeometry(w, 25), snowRoadMat);
  mainRd.rotation.x = -Math.PI * 0.5; mainRd.position.set(cx, CITY_BASE_Y + 0.10, XMAS_GATE_Z);
  mainRd.receiveShadow = true; root.add(mainRd);
  for (const rz of [-900, 1260]) {
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(w - 280, 21), snowRoadMat);
    cr.rotation.x = -Math.PI * 0.5; cr.position.set(cx, CITY_BASE_Y + 0.10, rz); cr.receiveShadow = true; root.add(cr);
  }
  for (const rx of [26600, 28200, 29800, 31400]) {
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(21, d - 280), snowRoadMat);
    cr.rotation.x = -Math.PI * 0.5; cr.position.set(rx, CITY_BASE_Y + 0.10, 0); cr.receiveShadow = true; root.add(cr);
  }

  // Sparkling Frozen Ice-Skating Rink right in the heart of Christmas Village!
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd, roughness: 0.08, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.06,
  });
  const iceRink = new THREE.Mesh(new THREE.CylinderGeometry(72, 72, 0.25, 36), iceMat);
  iceRink.position.set(27400, CITY_BASE_Y + 0.12, -160);
  root.add(iceRink);
  const iceRim = new THREE.Mesh(new THREE.CylinderGeometry(75, 76, 0.9, 36, 1, true), redMat);
  iceRim.position.set(27400, CITY_BASE_Y + 0.5, -160);
  root.add(iceRim);

  // === 3. ALL-SKY GLOWING FAIRY-LIGHT ARCHES OVER MAIN BOULEVARD ===
  // Uses MeshBasicMaterial so lights glow vibrantly in DAY, NOON, GOLDEN, SUNSET & NIGHT!
  const archBulbs = [];
  const archLightColors = [0xff2e4c, 0xffe04a, 0x38bdf8, 0x4ade80, 0xf472b6, 0xfb923c];
  const archMats = archLightColors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const archPillarGeo = new THREE.CylinderGeometry(0.32, 0.42, 13.5, 8);
  const archBulbGeo = new THREE.SphereGeometry(0.46, 7, 7);
  for (let ax = XMAS_GATE_X + 70; ax <= 31800; ax += 110) {
    if (ax > 29680 && ax < 29920) continue;
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(archPillarGeo, s > 0 ? redMat : railMat);
      p.position.set(ax, CITY_BASE_Y + 6.75, XMAS_GATE_Z + s * 14.5);
      root.add(p);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 29.4), goldMat);
    bar.position.set(ax, CITY_BASE_Y + 13.5, XMAS_GATE_Z);
    root.add(bar);
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const z = XMAS_GATE_Z - 14 + t * 28;
      const y = CITY_BASE_Y + 13.4 - Math.sin(t * Math.PI) * 1.9;
      archBulbs.push({ x: ax, y, z, c: (k + Math.floor(ax / 110)) % archMats.length });
    }
  }
  const archBulbInst = archMats.map((m) => {
    const cnt = archBulbs.filter((b) => archMats[b.c] === m).length;
    const im = new THREE.InstancedMesh(archBulbGeo, m, Math.max(1, cnt));
    return { im, idx: 0 };
  });
  const tmp = new THREE.Object3D();
  for (const ab of archBulbs) {
    const bucket = archBulbInst[ab.c];
    tmp.position.set(ab.x, ab.y, ab.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
    bucket.im.setMatrixAt(bucket.idx++, tmp.matrix);
  }
  archBulbInst.forEach((b) => { b.im.count = b.idx; b.im.instanceMatrix.needsUpdate = true; b.im.computeBoundingSphere(); root.add(b.im); });

  // === 4. SHIMMERING NORTHERN LIGHTS (AURORA BOREALIS) HIGH OVER CHRISTMAS LAND ===
  const auroraGroup = new THREE.Group();
  const auroraMats = [
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false }),
    new THREE.MeshBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }),
  ];
  const auroraRibbons = [];
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(1800, 145, 16, 1), auroraMats[i % 3]);
    r.position.set(26400 + i * 1100, 290 + (i % 3) * 40, -1400 + (i % 2) * 2600);
    r.rotation.y = (i % 2 === 0 ? 0.22 : -0.18);
    auroraGroup.add(r);
    auroraRibbons.push({ m: r, baseY: r.position.y, phase: i * 1.1 });
  }
  root.add(auroraGroup);

  // === 5. PERSISTENT ENGRAVED SNOW TIRE TRACKS (1-draw-call InstancedMesh ring buffer!) ===
  const TRACK_MAX = 720;
  const trackGeo = new THREE.PlaneGeometry(0.58, 1.68);
  trackGeo.rotateX(-Math.PI * 0.5);
  const trackMat = new THREE.MeshBasicMaterial({ color: 0x456385, transparent: true, opacity: 0.80, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const trackInst = new THREE.InstancedMesh(trackGeo, trackMat, TRACK_MAX);
  trackInst.frustumCulled = false;
  trackInst.renderOrder = 3;
  // Hide unused stamps underground initially
  tmp.position.set(0, -100, 0); tmp.scale.setScalar(0.001); tmp.updateMatrix();
  for (let i = 0; i < TRACK_MAX; i++) trackInst.setMatrixAt(i, tmp.matrix);
  trackInst.instanceMatrix.needsUpdate = true;
  root.add(trackInst);
  let trackPtr = 0;
  let lastTrackX = -99999, lastTrackZ = -99999;

  function stampSnowTracks(px, py, pz, yaw, halfW = 0.92, halfL = 1.32) {
    if (Math.hypot(px - lastTrackX, pz - lastTrackZ) < 1.15) return;
    lastTrackX = px; lastTrackZ = pz;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const y = Math.max(py + 0.05, CITY_BASE_Y + 0.16);
    for (const side of [-1, 1]) {
      tmp.position.set(px - fx * halfL + rx * side * halfW, y, pz - fz * halfL + rz * side * halfW);
      tmp.rotation.set(0, yaw, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      trackInst.setMatrixAt(trackPtr, tmp.matrix);
      trackPtr = (trackPtr + 1) % TRACK_MAX;
    }
    trackInst.instanceMatrix.needsUpdate = true;
  }

  // === 6. TOGGLEABLE ULTRA-REALISTIC 3D SNOWFALL (1,200 drifting snowflakes, 1 draw call!) ===
  let snowfallEnabled = false;
  const SNOW_N = 1200;
  const snowSeeds = new Float32Array(SNOW_N * 4);
  for (let i = 0; i < SNOW_N; i++) {
    snowSeeds[i * 4 + 0] = (Math.random() - 0.5) * 110; // x offset
    snowSeeds[i * 4 + 1] = Math.random() * 48;          // y seed
    snowSeeds[i * 4 + 2] = (Math.random() - 0.5) * 110; // z offset
    snowSeeds[i * 4 + 3] = 0.55 + Math.random() * 0.95; // flake scale / fall speed
  }
  const snowFlakeGeo = new THREE.SphereGeometry(0.11, 5, 5);
  const snowFlakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.90, depthWrite: false });
  const snowFlakes = new THREE.InstancedMesh(snowFlakeGeo, snowFlakeMat, SNOW_N);
  snowFlakes.frustumCulled = false;
  snowFlakes.visible = false;
  root.add(snowFlakes);

  // === 7. REAL GLB ASSETS (Trees + Lights, Santas, Elves, Reindeer+Trolley, Snowmen, Village, Palaces!) ===
  const streamedProps = [];
  const movingActors = [];  // Santas, Elves, Polar Bears
  const sleighConvoys = []; // Reindeer team + wheeled Santa Sleigh/Trolley!
  const treeGlowBulbs = []; // All-sky glowing tree ornaments (InstancedMesh!)
  const starToppers = [];   // Glowing golden stars atop every Christmas tree!
  const lampOrbs = [];      // Glowing Victorian street lamps!

  async function loadAssets(gltfLoader) {
    const load = (path) => new Promise((res) => gltfLoader.load(`./models/xmas/${path}.glb`, res, undefined, () => res(null)));
    const names = [
      'decorated_christmas_tree', 'flocked_christmas_tree', 'snow_covered_pine_tree', 'snow_covered_spruce_tree',
      'santa_claus_figure', 'christmas_elf_figure', 'reindeer', 'red_nosed_reindeer', 'wooden_santa_sleigh',
      'classic_snowman', 'snowman', 'christmas_village_house', 'mountain_chalet', 'iced_gingerbread_house',
      'winter_palace', 'snow_block_igloo', 'wooden_nutcracker_soldier', 'christmas_wreath',
      'stack_of_wrapped_presents', 'striped_candy_cane', 'victorian_street_lamp', 'santa_mailbox',
      'red_christmas_lantern', 'polar_bear',
    ];
    const loaded = await Promise.all(names.map(load));
    const G = {}; names.forEach((n, i) => { G[n] = loaded[i]; });

    const normalize = (obj, targetH) => {
      const box = new THREE.Box3().setFromObject(obj);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const sc = targetH / Math.max(0.05, sz.y);
      obj.scale.multiplyScalar(sc);
      obj.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(obj);
      const c2 = new THREE.Vector3(); b2.getCenter(c2);
      obj.position.set(-c2.x, -b2.min.y, -c2.z);
    };
    const addProp = (glb, x, z, h, yaw = 0, viewDist = 520, collR = 0, yOff = 0.06) => {
      if (!glb || !glb.scene) return null;
      const g = new THREE.Group();
      const m = glb.scene.clone(true);
      normalize(m, h);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      g.position.set(x, CITY_BASE_Y + yOff, z);
      g.rotation.y = yaw;
      g.add(m);
      root.add(g);
      streamedProps.push({ g, x, z, d2: viewDist * viewDist });
      if (collR > 0) colliders.addCircle(x, z, collR, 0, CITY_BASE_Y, CITY_BASE_Y + h);
      return g;
    };

    // --- 7A. 180 CHRISTMAS TREES WITH ALWAYS-GLOWING ALL-SKY FAIRY LIGHTS & GOLDEN STARS! ---
    const treeKeys = ['decorated_christmas_tree', 'flocked_christmas_tree', 'snow_covered_pine_tree', 'snow_covered_spruce_tree'];
    for (let i = 0; i < 180; i++) {
      const key = i < 60 ? treeKeys[i % 2] : treeKeys[i % 4];
      const glb = G[key];
      let tx, tz, th;
      if (i < 52) {
        // Grand lined showcase directly behind Christmas Land Gate & Village Blvd!
        tx = XMAS_GATE_X + 68 + Math.floor(i / 2) * 58 + (hash2(i, 3) - 0.5) * 14;
        tz = XMAS_GATE_Z + (i % 2 === 0 ? -1 : 1) * (24 + (i % 4 === 0 || i % 4 === 1 ? 0 : 22));
        th = 11.5 + (i % 3) * 3.8;
      } else {
        tx = XMAS_MIN_X + 120 + hash2(i * 17, 5) * (w - 240);
        tz = CITY_MIN_Z + 180 + hash2(i * 23, 11) * (d - 360);
        if (Math.abs(tz - XMAS_GATE_Z) < 28) tz += tz >= XMAS_GATE_Z ? 36 : -36;
        th = 10 + hash2(i, 9) * 11;
      }
      addProp(glb, tx, tz, th, hash2(tx, tz) * Math.PI * 2, 540, i < 52 ? 1.1 : 0);
      // Sparkling golden star topper visible in EVERY sky!
      starToppers.push({ x: tx, y: CITY_BASE_Y + th + 0.65, z: tz, s: th > 14 ? 1.25 : 0.92 });
      // Multi-color glowing ornaments spiraling around EVERY tree!
      if (i < 110) {
        const rings = i < 52 ? 16 : 9;
        for (let k = 0; k < rings; k++) {
          const frac = 0.18 + (k / rings) * 0.72;
          const r = (1.0 - frac * 0.85) * th * 0.24;
          const ang = k * 1.85 + i * 0.4;
          treeGlowBulbs.push({
            x: tx + Math.cos(ang) * r,
            y: CITY_BASE_Y + th * frac,
            z: tz + Math.sin(ang) * r,
            c: (k + i) % archLightColors.length,
          });
        }
      }
    }
    // Batch all tree stars & ornaments into tiny single-draw-call InstancedMeshes!
    const starGeo = new THREE.ConeGeometry(0.46, 1.05, 4);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffe45c });
    const starInst = new THREE.InstancedMesh(starGeo, starMat, Math.max(1, starToppers.length));
    const starInst2 = new THREE.InstancedMesh(starGeo, starMat, Math.max(1, starToppers.length));
    for (let i = 0; i < starToppers.length; i++) {
      const st = starToppers[i];
      tmp.position.set(st.x, st.y, st.z); tmp.rotation.set(0, Math.PI * 0.25, 0); tmp.scale.setScalar(st.s * 0.9); tmp.updateMatrix();
      starInst.setMatrixAt(i, tmp.matrix);
      tmp.position.set(st.x, st.y, st.z); tmp.rotation.set(Math.PI, Math.PI * 0.25, 0); tmp.scale.setScalar(st.s * 0.9); tmp.updateMatrix();
      starInst2.setMatrixAt(i, tmp.matrix);
    }
    starInst.instanceMatrix.needsUpdate = true; starInst.computeBoundingSphere(); root.add(starInst);
    starInst2.instanceMatrix.needsUpdate = true; starInst2.computeBoundingSphere(); root.add(starInst2);

    const tBulbGeo = new THREE.SphereGeometry(0.32, 6, 6);
    const tBulbBuckets = archLightColors.map((col) => {
      const list = treeGlowBulbs.filter((b) => archLightColors[b.c] === col);
      const im = new THREE.InstancedMesh(tBulbGeo, new THREE.MeshBasicMaterial({ color: col }), Math.max(1, list.length));
      list.forEach((pt, idx) => {
        tmp.position.set(pt.x, pt.y, pt.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix();
        im.setMatrixAt(idx, tmp.matrix);
      });
      im.count = list.length; im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); root.add(im);
      return im;
    });
    void tBulbBuckets;

    // --- 7B. GRAND WINTER PALACES, CHALETS, GINGERBREAD HOUSES, IGLOOS & VILLAGE ---
    addProp(G.winter_palace, 26350, -90, 44, Math.PI * 0.5, 1100, 12);
    addProp(G.winter_palace, 30400, 180, 56, -Math.PI * 0.5, 1200, 14);
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hx = XMAS_GATE_X + 160 + Math.floor(i / 2) * 320;
      const hz = XMAS_GATE_Z + side * (58 + (i % 3) * 18);
      addProp(i % 2 === 0 ? G.mountain_chalet : G.christmas_village_house, hx, hz, 16 + (i % 3) * 3.5, side > 0 ? Math.PI : 0, 620, 4.5);
    }
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      addProp(G.iced_gingerbread_house, XMAS_GATE_X + 210 + i * 240, XMAS_GATE_Z + side * 46, 10.5, side > 0 ? Math.PI : 0, 480, 3.0);
    }
    for (let i = 0; i < 14; i++) {
      addProp(G.snow_block_igloo, 25600 + i * 420, i % 2 === 0 ? -140 : 480, 6.2, hash2(i, 4) * 6.28, 460, 2.8);
    }

    // --- 7C. SNOWMEN, NUTCRACKERS, GIFTS, CANDY CANES, WREATHS, LAMPPOSTS, MAILBOXES, LANTERNS ---
    for (let i = 0; i < 42; i++) {
      const sx = i < 18 ? (XMAS_GATE_X + 85 + i * 48) : (XMAS_MIN_X + 200 + hash2(i * 19, 3) * (w - 400));
      const sz = i < 18 ? (XMAS_GATE_Z + (i % 2 === 0 ? -1 : 1) * 18.5) : (CITY_MIN_Z + 300 + hash2(i * 29, 7) * (d - 600));
      addProp(i % 2 === 0 ? G.classic_snowman : G.snowman, sx, sz, 3.6 + (i % 3) * 0.65, hash2(sx, sz) * 6.28, 420);
    }
    for (let i = 0; i < 28; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      addProp(G.wooden_nutcracker_soldier, XMAS_GATE_X + 95 + Math.floor(i / 2) * 85, XMAS_GATE_Z + side * 16.5, 5.2, side > 0 ? Math.PI : 0, 420);
    }
    for (let i = 0; i < 60; i++) {
      const gx = i < 28 ? (XMAS_GATE_X + 75 + i * 40) : (XMAS_MIN_X + 180 + hash2(i * 13, 17) * (w - 360));
      const gz = i < 28 ? (XMAS_GATE_Z + (i % 2 === 0 ? -1 : 1) * 20.5) : (XMAS_GATE_Z + (hash2(i, 8) - 0.5) * 1800);
      addProp(G.stack_of_wrapped_presents, gx, gz, 2.2 + (i % 3) * 0.6, hash2(gx, gz) * 6.28, 380);
    }
    for (let i = 0; i < 50; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      addProp(G.striped_candy_cane, XMAS_GATE_X + 58 + Math.floor(i / 2) * 92, XMAS_GATE_Z + side * 15.2, 4.6, side * 0.4, 420);
    }
    for (let i = 0; i < 45; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const lx = XMAS_GATE_X + 62 + Math.floor(i / 2) * 120;
      const lz = XMAS_GATE_Z + side * 17.5;
      addProp(G.victorian_street_lamp, lx, lz, 7.6, 0, 480);
      lampOrbs.push({ x: lx, y: CITY_BASE_Y + 7.2, z: lz });
    }
    const lOrbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.45, 7, 7), new THREE.MeshBasicMaterial({ color: 0xffefc2 }), Math.max(1, lampOrbs.length));
    lampOrbs.forEach((o, i) => { tmp.position.set(o.x, o.y, o.z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); lOrbInst.setMatrixAt(i, tmp.matrix); });
    lOrbInst.instanceMatrix.needsUpdate = true; lOrbInst.computeBoundingSphere(); root.add(lOrbInst);

    for (let i = 0; i < 20; i++) addProp(G.santa_mailbox, XMAS_GATE_X + 120 + i * 240, XMAS_GATE_Z - 19, 2.3, Math.PI * 0.5, 380);
    for (let i = 0; i < 30; i++) addProp(G.red_christmas_lantern, XMAS_GATE_X + 80 + i * 160, XMAS_GATE_Z + (i % 2 === 0 ? 19 : -19), 2.1, 0, 380);
    for (let i = 0; i < 18; i++) addProp(G.christmas_wreath, XMAS_GATE_X + 70 + i * 220, XMAS_GATE_Z, 2.8, Math.PI * 0.5, 440, 0, 11.4);

    // --- 7D. 48 ANIMATED SANTA CLAUSES + 36 ELVES + 18 POLAR BEARS (MOVING LEGS!) ---
    const spawnActor = (glb, x, z, h, mode, amp, spd, rad, hip = 0.5) => {
      if (!glb || !glb.scene) return;
      const g = new THREE.Group();
      const m = glb.scene.clone(true);
      normalize(m, h);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      const anim = applyLimbAnimation(m, { mode, amp, hipFrac: hip, cloneMaterial: true });
      g.position.set(x, CITY_BASE_Y + 0.08, z);
      g.add(m);
      root.add(g);
      movingActors.push({ g, cx: x, cz: z, x, z, r: rad, ang: Math.random() * 6.28, spd, phase: Math.random() * 6.28, anim });
    };
    for (let i = 0; i < 48; i++) {
      const ax = i < 18 ? (XMAS_GATE_X + 78 + i * 32) : (XMAS_MIN_X + 200 + hash2(i * 31, 7) * (w - 400));
      const az = i < 18 ? (XMAS_GATE_Z + (i % 2 === 0 ? -1 : 1) * (10 + (i % 3) * 5)) : (CITY_MIN_Z + 320 + hash2(i * 37, 13) * (d - 640));
      spawnActor(G.santa_claus_figure, ax, az, 2.25, 'biped', 0.58, 1.55 + (i % 3) * 0.25, 10 + (i % 4) * 5);
    }
    for (let i = 0; i < 36; i++) {
      const ax = i < 14 ? (XMAS_GATE_X + 95 + i * 38) : (XMAS_MIN_X + 240 + hash2(i * 41, 11) * (w - 480));
      const az = i < 14 ? (XMAS_GATE_Z + (i % 2 === 0 ? -1 : 1) * (12 + (i % 3) * 4)) : (CITY_MIN_Z + 320 + hash2(i * 43, 19) * (d - 640));
      spawnActor(G.christmas_elf_figure, ax, az, 1.65, 'biped', 0.62, 1.85, 8 + (i % 3) * 5);
    }
    for (let i = 0; i < 18; i++) {
      spawnActor(G.polar_bear, 25800 + i * 360, i % 2 === 0 ? -240 : 540, 2.4, 'quad', 0.45, 1.8, 22, 0.42);
    }

    // --- 7E. 6 MOVING REINDEER + WHEELED SANTA SLEIGH/TROLLEY CONVOYS! ---
    // Each convoy: wooden_santa_sleigh.glb on 4 SPINNING TROLLEY WHEELS + hitch shafts + 2 animated reindeer (moving legs!)
    const wheelRimGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.22, 14);
    wheelRimGeo.rotateZ(Math.PI * 0.5);
    const spokeGeo = new THREE.BoxGeometry(0.28, 1.24, 0.14);
    const harnessMat = new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.8 });
    const convoyPaths = [
      { cx: XMAS_GATE_X + 185, cz: XMAS_GATE_Z - 2, r: 0, lineX0: XMAS_GATE_X + 85, lineX1: 27400, spd: 8.5, dir: 1 },
      { cx: 26300, cz: XMAS_GATE_Z + 6, r: 0, lineX0: 25600, lineX1: 28800, spd: 9.2, dir: -1 },
      { cx: 27400, cz: -160, r: 86, spd: 9.0, dir: 1 }, // circling the sparkling Ice-Skating Rink!
      { cx: 28600, cz: 180, r: 0, lineX0: 27600, lineX1: 31000, spd: 8.8, dir: 1 },
      { cx: 29800, cz: 180, r: 120, spd: 8.6, dir: -1 },
      { cx: 30400, cz: 180, r: 165, spd: 9.5, dir: 1 },
    ];
    for (let c = 0; c < convoyPaths.length; c++) {
      const cp = convoyPaths[c];
      const rig = new THREE.Group();
      // Sleigh / Trolley mounted on 4 rotating golden-rimmed spoked wheels!
      const wheels = [];
      if (G.wooden_santa_sleigh && G.wooden_santa_sleigh.scene) {
        const sl = G.wooden_santa_sleigh.scene.clone(true);
        normalize(sl, 2.75);
        sl.position.y += 0.72; // raise cleanly onto trolley axles!
        rig.add(sl);
      }
      // Santa riding right inside the sleigh trolley!
      if (G.santa_claus_figure && G.santa_claus_figure.scene) {
        const driver = G.santa_claus_figure.scene.clone(true);
        normalize(driver, 2.0);
        driver.position.set(0, 1.35, -0.15);
        rig.add(driver);
      }
      for (const [wx, wz] of [[-1.18, 1.25], [1.18, 1.25], [-1.18, -1.25], [1.18, -1.25]]) {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.68, wz);
        const tire = new THREE.Mesh(wheelRimGeo, goldMat);
        const sp1 = new THREE.Mesh(spokeGeo, redMat);
        const sp2 = new THREE.Mesh(spokeGeo, redMat); sp2.rotation.x = Math.PI * 0.5;
        wg.add(tire, sp1, sp2);
        rig.add(wg);
        wheels.push(wg);
      }
      // Wooden hitch poles connecting trolley front to reindeer team
      for (const sx of [-0.72, 0.72]) {
        const pole = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 3.8), harnessMat);
        pole.position.set(sx, 1.05, 3.5); rig.add(pole);
      }
      // Team of 2 animated Reindeer pulling the trolley (Rudolph leads in front right with glowing red nose!)
      const deerAnims = [];
      for (let k = 0; k < 2; k++) {
        const src = (k === 1 ? G.red_nosed_reindeer : G.reindeer) || G.reindeer;
        if (!src || !src.scene) continue;
        const dm = src.scene.clone(true);
        normalize(dm, 2.15);
        const anim = applyLimbAnimation(dm, { mode: 'quad', hipFrac: 0.48, amp: 0.54, cloneMaterial: true });
        dm.position.set(k === 0 ? -0.92 : 0.92, 0, 5.2);
        rig.add(dm);
        deerAnims.push(anim);
        if (k === 1) {
          const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff1f3d }));
          nose.position.set(0.92, 1.72, 6.25);
          rig.add(nose);
        }
      }
      rig.position.set(cp.cx, CITY_BASE_Y + 0.10, cp.cz);
      root.add(rig);
      sleighConvoys.push({ rig, cp, wheels, deerAnims, t: cp.cx, ang: c * 1.1, spin: 0 });
    }
  }

  return {
    root,
    loadAssets,
    stampSnowTracks,
    isSnowfallEnabled: () => snowfallEnabled,
    setSnowfall(on) {
      snowfallEnabled = !!on;
      snowFlakes.visible = snowfallEnabled;
      return snowfallEnabled;
    },
    getStats: () => ({
      props: streamedProps.length,
      santasAndActors: movingActors.length,
      sleighConvoys: sleighConvoys.length,
      treeStars: starToppers.length,
      snowfall: snowfallEnabled,
    }),
    setMapOverviewMode(on, cx = 0, cz = 0, hw = 4000, hh = 4000) {
      if (!on) return;
      snowFlakes.visible = false;
      for (let i = 0; i < streamedProps.length; i++) {
        const p = streamedProps[i];
        p.g.visible = Math.abs(p.x - cx) <= hw && Math.abs(p.z - cz) <= hh;
      }
      for (let i = 0; i < movingActors.length; i++) {
        const a = movingActors[i];
        a.g.visible = Math.abs(a.x - cx) <= hw && Math.abs(a.z - cz) <= hh;
      }
      for (let i = 0; i < sleighConvoys.length; i++) {
        const s = sleighConvoys[i];
        s.rig.visible = Math.abs(s.rig.position.x - cx) <= hw && Math.abs(s.rig.position.z - cz) <= hh;
      }
    },
    update(dt, time, camPos, playerPos, playerSurf, playerYaw, playerSpeed) {
      // Animate Aurora Borealis northern lights drifting gently overhead!
      for (let i = 0; i < auroraRibbons.length; i++) {
        const a = auroraRibbons[i];
        a.m.position.y = a.baseY + Math.sin(time * 0.45 + a.phase) * 18;
        a.m.rotation.z = Math.sin(time * 0.25 + a.phase) * 0.06;
      }

      // Stamp engraved snow tire tracks behind any land vehicle driving on snow!
      if (playerPos && playerSurf === SURF_SNOW && playerPos.x >= XMAS_MIN_X - 4 && Math.abs(playerSpeed || 0) > 0.45) {
        stampSnowTracks(playerPos.x, playerPos.y, playerPos.z, playerYaw || 0);
      }

      // Ultra-realistic drifting 3D Snowfall (only visible when user toggles SNOWFALL ON!)
      snowFlakes.visible = snowfallEnabled && !!camPos;
      if (snowFlakes.visible) {
        const vx = camPos.x, vy = camPos.y, vz = camPos.z;
        for (let i = 0; i < SNOW_N; i++) {
          const sp = snowSeeds[i * 4 + 3];
          const sx = snowSeeds[i * 4 + 0] + Math.sin(time * (0.7 + sp * 0.4) + i) * 2.8;
          const sy = ((snowSeeds[i * 4 + 1] - time * (3.6 + sp * 2.8)) % 48 + 48) % 48 - 12;
          const sz = snowSeeds[i * 4 + 2] + Math.cos(time * (0.55 + sp * 0.35) + i * 0.7) * 2.4;
          tmp.position.set(vx + sx, vy + sy, vz + sz);
          tmp.rotation.set(0, 0, 0);
          tmp.scale.setScalar(sp);
          tmp.updateMatrix();
          snowFlakes.setMatrixAt(i, tmp.matrix);
        }
        snowFlakes.instanceMatrix.needsUpdate = true;
      }

      if (!camPos) return;
      const vx = camPos.x, vz = camPos.z;
      for (let i = 0; i < streamedProps.length; i++) {
        const p = streamedProps[i];
        p.g.visible = (p.x - vx) ** 2 + (p.z - vz) ** 2 < p.d2;
      }
      const actorD2 = 340 * 340;
      for (let i = 0; i < movingActors.length; i++) {
        const a = movingActors[i];
        const vis = (a.x - vx) ** 2 + (a.z - vz) ** 2 < actorD2;
        a.g.visible = vis;
        if (!vis) continue;
        a.ang += (a.spd / a.r) * dt;
        a.x = a.cx + Math.cos(a.ang) * a.r;
        a.z = a.cz + Math.sin(a.ang) * a.r;
        a.g.position.set(a.x, CITY_BASE_Y + 0.08, a.z);
        a.g.rotation.y = Math.atan2(-Math.sin(a.ang), Math.cos(a.ang));
        if (a.anim && a.anim.uniforms) {
          a.anim.uniforms.uWalkPhase.value = time * 4.4 + a.phase;
          a.anim.uniforms.uIdleTime.value = time + a.phase;
        }
      }
      // Update Reindeer + Wheeled Santa Sleigh Trolley convoys!
      for (let i = 0; i < sleighConvoys.length; i++) {
        const s = sleighConvoys[i];
        const cp = s.cp;
        let sx, sz, syaw;
        if (cp.r > 0) {
          s.ang += (cp.spd * cp.dir / cp.r) * dt;
          sx = cp.cx + Math.cos(s.ang) * cp.r;
          sz = cp.cz + Math.sin(s.ang) * cp.r;
          syaw = Math.atan2(-Math.sin(s.ang) * cp.dir, Math.cos(s.ang) * cp.dir);
        } else {
          s.t += cp.spd * cp.dir * dt;
          if (s.t > cp.lineX1) { s.t = cp.lineX1; cp.dir = -1; }
          if (s.t < cp.lineX0) { s.t = cp.lineX0; cp.dir = 1; }
          sx = s.t;
          sz = cp.cz;
          syaw = cp.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        }
        s.rig.visible = (sx - vx) ** 2 + (sz - vz) ** 2 < 680 * 680;
        if (!s.rig.visible) continue;
        s.rig.position.set(sx, CITY_BASE_Y + 0.10, sz);
        s.rig.rotation.y = syaw;
        s.spin += (cp.spd / 0.68) * dt;
        for (let w = 0; w < s.wheels.length; w++) s.wheels[w].rotation.x = s.spin;
        for (let d = 0; d < s.deerAnims.length; d++) {
          if (s.deerAnims[d].uniforms) {
            s.deerAnims[d].uniforms.uWalkPhase.value = time * 8.2 + d * 1.4;
            s.deerAnims[d].uniforms.uIdleTime.value = time;
          }
        }
      }
    },
  };
}
