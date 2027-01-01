import { THREE } from '../assets/vendor.js';
import {
  MIX_MIN_X,
  MIX_MAX_X,
  MIX_GATE_X,
  MIX_GATE_Z,
  MIX_COLS,
  MIX_ROWS,
  MIX_BIOME_GRID,
  MIX_ROAD_XS,
  MIX_ROAD_ZS,
  CITY_MIN_Z,
  CITY_MAX_Z,
  CITY_BASE_Y,
  hash2,
} from './worldData.js';
import { applyLimbAnimation } from './limbAnim.js';

/**
 * MIX LAND — Non-Sequential 4x3 Randomized All-Biome Mashup Realm (8000m x 6800m!)
 * Combines shuffled sectors of:
 *   dino, city, desert (bonus!), jungle, volcanic (bonus!), beach, sakura (bonus!), xmas, autumn (bonus!), alpine
 * All linked by a crisp 26m asphalt road grid with white curbs, yellow stripes & junction lanterns!
 * Every tree, lava pool, oasis, mesa, building, pyramid, and palace strictly clears the road corridors!
 * Zero new GLBs downloaded — reuses existing Draco GLBs + high-density InstancedMesh groves for silky 60fps!
 */
export function buildMixLand(scene, tex, colliders) {
  const root = new THREE.Group();
  scene.add(root);
  const totalW = MIX_MAX_X - MIX_MIN_X;
  const totalD = CITY_MAX_Z - CITY_MIN_Z;
  const cw = totalW / MIX_COLS; // 2000m
  const rh = totalD / MIX_ROWS; // ~2266.7m

  // Road clearance helper so zero props/lava/mesas/trees ever intrude on drivable roads!
  const clearOfRoads = (x, z, pad = 34) => {
    for (let i = 0; i < MIX_ROAD_XS.length; i++) {
      if (Math.abs(x - MIX_ROAD_XS[i]) < pad) return false;
    }
    for (let i = 0; i < MIX_ROAD_ZS.length; i++) {
      if (Math.abs(z - MIX_ROAD_ZS[i]) < pad) return false;
    }
    return true;
  };
  const nudgeOffRoads = (x, z, pad = 52) => {
    let nx = x, nz = z;
    for (let i = 0; i < MIX_ROAD_XS.length; i++) {
      const dx = nx - MIX_ROAD_XS[i];
      if (Math.abs(dx) < pad) nx = MIX_ROAD_XS[i] + (dx >= 0 ? pad : -pad);
    }
    for (let i = 0; i < MIX_ROAD_ZS.length; i++) {
      const dz = nz - MIX_ROAD_ZS[i];
      if (Math.abs(dz) < pad) nz = MIX_ROAD_ZS[i] + (dz >= 0 ? pad : -pad);
    }
    return [nx, nz];
  };

  // Procedural glowing molten magma CanvasTexture for realistic Volcanic lava craters (no flat discs!)
  function makeLavaTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
    g.addColorStop(0.0, '#fff3a1');
    g.addColorStop(0.28, '#ff7b1c');
    g.addColorStop(0.58, '#c22a0e');
    g.addColorStop(0.84, '#2a1614');
    g.addColorStop(1.0, 'rgba(32, 22, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Dark cooled basalt crust islands & glowing crack veins
    ctx.strokeStyle = 'rgba(255, 220, 110, 0.85)';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * 18, 128 + Math.sin(ang) * 18);
      ctx.lineTo(128 + Math.cos(ang + 0.18) * 58, 128 + Math.sin(ang + 0.18) * 58);
      ctx.lineTo(128 + Math.cos(ang - 0.12) * 98, 128 + Math.sin(ang - 0.12) * 98);
      ctx.stroke();
    }
    for (let i = 0; i < 18; i++) {
      const a = hash2(i, 7) * Math.PI * 2;
      const r = 34 + hash2(i, 13) * 68;
      ctx.fillStyle = 'rgba(28, 22, 22, 0.72)';
      ctx.beginPath();
      ctx.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 9 + (i % 5) * 3, 5 + (i % 3) * 2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const lavaTex = makeLavaTexture();
  const lavaPoolMat = new THREE.MeshBasicMaterial({ map: lavaTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const lagoonMat = new THREE.MeshStandardMaterial({ color: 0x0ea5c6, roughness: 0.12, metalness: 0.18, transparent: true, opacity: 0.88 });
  const lagoonEdgeMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.25, metalness: 0.08, transparent: true, opacity: 0.45 });

  // Authentic PBR Ground Materials per biome (vivid & true-to-life on BOTH ground and 3D top-view World Map!)
  const makeMat = (diffTex, norTex, rx, ry, hex, rough = 0.92) => {
    const d = diffTex.clone(); d.repeat.set(rx, ry); d.needsUpdate = true;
    const n = (norTex || diffTex).clone(); n.repeat.set(rx, ry); n.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: d, normalMap: n, color: hex, roughness: rough, metalness: 0.0 });
  };
  const BIOME_MATS = {
    xmas: makeMat(tex.snowDiff, tex.snowNor, 52, 58, 0xf2f8ff, 0.82),
    beach: makeMat(tex.sandDiff, tex.sandNor || tex.gravelNor, 52, 58, 0xf0d598, 0.90),
    desert: makeMat(tex.sandDiff, tex.sandNor || tex.gravelNor, 48, 54, 0xd8874b, 0.94),
    dino: makeMat(tex.grassGroundDiff, tex.grassGroundNor, 58, 64, 0x5c9142, 0.93),
    jungle: makeMat(tex.grassGroundDiff, tex.grassGroundNor, 58, 64, 0x265c29, 0.95),
    alpine: makeMat(tex.grassGroundDiff, tex.grassGroundNor, 58, 64, 0x4b7d42, 0.93),
    sakura: makeMat(tex.grassGroundDiff, tex.grassGroundNor, 58, 64, 0x76aa59, 0.91),
    autumn: makeMat(tex.grassGroundDiff, tex.grassGroundNor, 58, 64, 0x9c7233, 0.93),
    city: makeMat(tex.grassGroundDiff, tex.grassGroundNor, 58, 64, 0x4f7848, 0.92),
    volcanic: makeMat(tex.rockDiff || tex.stoneDiff, tex.rockNor || tex.stoneNor, 42, 46, 0x383133, 0.96),
  };

  // Helper to scatter instanced multi-tone tree groves strictly clear of roads!
  const scatterGrove = (x0, z0, count, seed, trunkHex, crownHexA, crownHexB, hBase = 9.0, cone = false, withStars = false) => {
    const trunkMat = new THREE.MeshStandardMaterial({ color: trunkHex, roughness: 0.92 });
    const matA = new THREE.MeshStandardMaterial({ color: crownHexA, roughness: 0.80 });
    const matB = new THREE.MeshStandardMaterial({ color: crownHexB, roughness: 0.80 });
    const tGeo = new THREE.CylinderGeometry(0.42, 0.72, hBase * 0.85, 6);
    const cGeo = cone ? new THREE.ConeGeometry(4.6, hBase * 1.45, 7) : new THREE.SphereGeometry(5.8, 7, 6);
    const pts = [];
    for (let k = 0; k < count * 2 && pts.length < count; k++) {
      const px = x0 + 95 + hash2(k * 7 + seed, seed * 3) * (cw - 190);
      const pz = z0 + 95 + hash2(k * 13 + seed, seed * 5) * (rh - 190);
      if (clearOfRoads(px, pz, 40)) pts.push([px, pz, 0.82 + hash2(k, seed) * 0.65]);
    }
    if (!pts.length) return;
    const trunks = new THREE.InstancedMesh(tGeo, trunkMat, pts.length);
    const crA = new THREE.InstancedMesh(cGeo, matA, pts.length);
    const crB = new THREE.InstancedMesh(cGeo, matB, pts.length);
    const starMat = withStars ? new THREE.MeshBasicMaterial({ color: 0xffe066 }) : null;
    const stars = withStars ? new THREE.InstancedMesh(new THREE.ConeGeometry(1.1, 2.2, 4), starMat, pts.length) : null;
    const tmp = new THREE.Object3D();
    for (let i = 0; i < pts.length; i++) {
      const [px, pz, sc] = pts[i];
      tmp.position.set(px, CITY_BASE_Y + hBase * 0.42 * sc, pz);
      tmp.rotation.set(0, i * 1.1, 0);
      tmp.scale.set(sc, sc, sc);
      tmp.updateMatrix(); trunks.setMatrixAt(i, tmp.matrix);
      if (cone) {
        tmp.position.set(px, CITY_BASE_Y + hBase * 1.12 * sc, pz);
        tmp.scale.set(sc * 1.12, sc, sc * 1.12);
        tmp.updateMatrix(); crA.setMatrixAt(i, tmp.matrix);
        tmp.position.set(px, CITY_BASE_Y + hBase * 1.62 * sc, pz);
        tmp.scale.set(sc * 0.78, sc * 0.78, sc * 0.78);
        tmp.updateMatrix(); crB.setMatrixAt(i, tmp.matrix);
        if (stars) {
          tmp.position.set(px, CITY_BASE_Y + hBase * 2.26 * sc, pz);
          tmp.scale.setScalar(sc * 0.85);
          tmp.updateMatrix(); stars.setMatrixAt(i, tmp.matrix);
        }
      } else {
        tmp.position.set(px, CITY_BASE_Y + hBase * 1.05 * sc, pz);
        tmp.scale.set(sc * 1.2, sc * 0.78, sc * 1.2);
        tmp.updateMatrix(); crA.setMatrixAt(i, tmp.matrix);
        tmp.position.set(px + 2.4 * sc, CITY_BASE_Y + hBase * 0.92 * sc, pz + 1.9 * sc);
        tmp.scale.set(sc * 0.82, sc * 0.62, sc * 0.82);
        tmp.updateMatrix(); crB.setMatrixAt(i, tmp.matrix);
      }
    }
    [trunks, crA, crB, stars].forEach((m) => { if (m) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); root.add(m); } });
  };

  // Build all 12 randomized biome terrain tiles + rich terrain landmarks!
  const sectorGeo = new THREE.PlaneGeometry(cw + 2, rh + 2);
  const basaltMat = new THREE.MeshStandardMaterial({ map: tex.rockDiff || tex.stoneDiff, color: 0x241f22, roughness: 0.94 });
  const mesaMat = new THREE.MeshStandardMaterial({ color: 0xc26c36, roughness: 0.94 });
  const mesaTopMat = new THREE.MeshStandardMaterial({ color: 0xa65428, roughness: 0.95 });
  const sectors = [];
  for (let r = 0; r < MIX_ROWS; r++) {
    for (let c = 0; c < MIX_COLS; c++) {
      const biome = MIX_BIOME_GRID[r][c];
      const x0 = MIX_MIN_X + c * cw;
      const z0 = CITY_MIN_Z + r * rh;
      const cx = x0 + cw * 0.5;
      const cz = z0 + rh * 0.5;
      const tile = new THREE.Mesh(sectorGeo, BIOME_MATS[biome] || BIOME_MATS.dino);
      tile.rotation.x = -Math.PI * 0.5;
      tile.position.set(cx, CITY_BASE_Y + 0.05, cz);
      tile.receiveShadow = true;
      root.add(tile);
      sectors.push({ col: c, row: r, biome, x0, z0, cx, cz, w: cw, d: rh });
      const seed = (r + 1) * 31 + (c + 1) * 17;

      if (biome === 'volcanic') {
        // Rich magma craters + jagged dark basalt crag clusters strictly clear of roads!
        const spots = [[x0 + 380, z0 + 460], [x0 + 1520, z0 + 520], [x0 + 460, z0 + 1680], [x0 + 1540, z0 + 1640], [x0 + 1320, z0 + 1080], [x0 + 680, z0 + 1120]];
        for (let k = 0; k < spots.length; k++) {
          const [lx, lz] = nudgeOffRoads(spots[k][0], spots[k][1], 165);
          const rad = 110 + (k % 3) * 32;
          const pool = new THREE.Mesh(new THREE.PlaneGeometry(rad * 2.1, rad * 2.1), lavaPoolMat);
          pool.rotation.x = -Math.PI * 0.5;
          pool.position.set(lx, CITY_BASE_Y + 0.14, lz);
          root.add(pool);
          // Clustered volcanic basalt rock formations around the crater edge!
          for (let j = 0; j < 4; j++) {
            const ang = (j / 4) * Math.PI * 2 + k * 0.7;
            const crag = new THREE.Mesh(new THREE.ConeGeometry(22 + j * 4, 42 + (k % 3) * 18 + j * 8, 6), basaltMat);
            crag.position.set(lx + Math.cos(ang) * (rad * 0.78), CITY_BASE_Y + 18, lz + Math.sin(ang) * (rad * 0.78));
            crag.rotation.set((j % 2 === 0 ? 0.08 : -0.06), ang, 0.05);
            root.add(crag);
          }
        }
      } else if (biome === 'sakura') {
        scatterGrove(x0, z0, 180, seed, 0x5c3c2e, 0xffa8c8, 0xf472b6, 9.5, false, false);
        // Tranquil petal pond clear of roads
        const [px, pz] = nudgeOffRoads(cx + 380, cz + 360, 190);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(118, 126, 0.18, 24), lagoonEdgeMat);
        rim.position.set(px, CITY_BASE_Y + 0.09, pz);
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(105, 105, 0.22, 24), lagoonMat);
        pond.position.set(px, CITY_BASE_Y + 0.10, pz);
        root.add(rim, pond);
      } else if (biome === 'autumn') {
        scatterGrove(x0, z0, 180, seed, 0x4e3627, 0xe88b1e, 0xc2410c, 10.2, false, false);
      } else if (biome === 'desert') {
        const spots = [[x0 + 360, z0 + 440], [x0 + 1560, z0 + 480], [x0 + 420, z0 + 1680], [x0 + 1580, z0 + 1660], [x0 + 1380, z0 + 980]];
        for (let k = 0; k < spots.length; k++) {
          const [mx, mz] = nudgeOffRoads(spots[k][0], spots[k][1], 140);
          const mesa = new THREE.Mesh(new THREE.CylinderGeometry(48 + k * 6, 86 + k * 9, 34 + k * 5, 8), mesaMat);
          mesa.position.set(mx, CITY_BASE_Y + 16 + k * 2, mz);
          const cap = new THREE.Mesh(new THREE.CylinderGeometry(44 + k * 6, 50 + k * 6, 3.2, 8), mesaTopMat);
          cap.position.set(mx, CITY_BASE_Y + 33 + k * 4.5, mz);
          root.add(mesa, cap);
        }
        // Desert turquoise oasis pond!
        const [ox, oz] = nudgeOffRoads(cx - 380, cz + 380, 180);
        const oasis = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 0.20, 24), lagoonMat);
        oasis.position.set(ox, CITY_BASE_Y + 0.10, oz);
        root.add(oasis);
      } else if (biome === 'beach') {
        // Turquoise lagoon cove inside Mix Land Beach sectors!
        const [lx, lz] = nudgeOffRoads(cx + 380, cz - 360, 210);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(168, 178, 0.18, 28), lagoonEdgeMat);
        rim.position.set(lx, CITY_BASE_Y + 0.09, lz);
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(148, 148, 0.22, 28), lagoonMat);
        pond.position.set(lx, CITY_BASE_Y + 0.10, lz);
        root.add(rim, pond);
      } else if (biome === 'jungle') {
        scatterGrove(x0, z0, 180, seed, 0x3b2a1c, 0x1d5f2d, 0x35823b, 11.2, false, false);
      } else if (biome === 'dino') {
        scatterGrove(x0, z0, 120, seed, 0x433020, 0x2d6e32, 0x4d8f3d, 10.5, false, false);
      } else if (biome === 'alpine') {
        scatterGrove(x0, z0, 160, seed, 0x463225, 0x1c4f31, 0x2c6b42, 10.8, true, false);
        const [lx, lz] = nudgeOffRoads(cx - 360, cz - 320, 190);
        const pond = new THREE.Mesh(new THREE.CylinderGeometry(132, 132, 0.20, 24), lagoonMat);
        pond.position.set(lx, CITY_BASE_Y + 0.10, lz);
        root.add(pond);
      } else if (biome === 'xmas') {
        scatterGrove(x0, z0, 88, seed, 0x4a3122, 0x185732, 0x247344, 10.2, true, true);
      } else if (biome === 'city') {
        // Lush city boulevard trees framing downtown quadrants!
        scatterGrove(x0, z0, 110, seed, 0x4c3728, 0x317037, 0x4f9446, 8.8, false, false);
        // Subtle paved downtown plaza pads strictly off the road intersection
        const plazaMat = new THREE.MeshStandardMaterial({ map: tex.tileDiff || tex.stoneDiff, color: 0xc2c8d0, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
        for (const [ox, oz] of [[-320, -320], [320, -320], [-320, 320], [320, 320]]) {
          const pad = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), plazaMat);
          pad.rotation.x = -Math.PI * 0.5;
          pad.position.set(cx + ox, CITY_BASE_Y + 0.08, cz + oz);
          pad.receiveShadow = true;
          root.add(pad);
        }
      }
    }
  }

  // === CONNECTED MULTI-BIOME ROAD NETWORK (3 E-W + 4 N-S crisp 26m asphalt boulevards with white curbs!) ===
  const rDiff = tex.cityAsphDiff.clone(); rDiff.repeat.set(1, 180); rDiff.needsUpdate = true;
  const roadMat = new THREE.MeshStandardMaterial({
    map: rDiff, normalMap: tex.cityAsphNor, color: 0x363c46, roughness: 0.88,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  for (const rz of MIX_ROAD_ZS) {
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(totalW, 26), roadMat);
    rd.rotation.x = -Math.PI * 0.5; rd.position.set(MIX_MIN_X + totalW * 0.5, CITY_BASE_Y + 0.11, rz);
    rd.receiveShadow = true; root.add(rd);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(totalW, 0.7), stripeMat);
    st.rotation.x = -Math.PI * 0.5; st.position.set(MIX_MIN_X + totalW * 0.5, CITY_BASE_Y + 0.135, rz);
    root.add(st);
    for (const s of [-12.2, 12.2]) {
      const ed = new THREE.Mesh(new THREE.PlaneGeometry(totalW, 0.55), edgeMat);
      ed.rotation.x = -Math.PI * 0.5; ed.position.set(MIX_MIN_X + totalW * 0.5, CITY_BASE_Y + 0.135, rz + s);
      root.add(ed);
    }
  }
  for (const rx of MIX_ROAD_XS) {
    const rd = new THREE.Mesh(new THREE.PlaneGeometry(25, totalD), roadMat);
    rd.rotation.x = -Math.PI * 0.5; rd.position.set(rx, CITY_BASE_Y + 0.105, 0);
    rd.receiveShadow = true; root.add(rd);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.7, totalD), stripeMat);
    st.rotation.x = -Math.PI * 0.5; st.position.set(rx, CITY_BASE_Y + 0.125, 0);
    root.add(st);
    for (const s of [-11.8, 11.8]) {
      const ed = new THREE.Mesh(new THREE.PlaneGeometry(0.55, totalD), edgeMat);
      ed.rotation.x = -Math.PI * 0.5; ed.position.set(rx + s, CITY_BASE_Y + 0.125, 0);
      root.add(ed);
    }
  }

  // Always-visible glowing multi-biome junction arches along spine road (z = 180)
  const jCols = [0x38bdf8, 0xf97316, 0x4ade80, 0xfacc15, 0xf472b6];
  const jGeo = new THREE.SphereGeometry(0.72, 8, 8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
  for (let i = 0; i < MIX_ROAD_XS.length; i++) {
    const jx = MIX_ROAD_XS[i];
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 11, 7), poleMat);
      p.position.set(jx, CITY_BASE_Y + 5.5, MIX_GATE_Z + s * 16.5);
      const orb = new THREE.Mesh(jGeo, new THREE.MeshBasicMaterial({ color: jCols[(i + (s > 0 ? 1 : 0)) % jCols.length] }));
      orb.position.set(jx, CITY_BASE_Y + 11.6, MIX_GATE_Z + s * 16.5);
      root.add(p, orb);
    }
  }

  // Streamed GLB Props & Animated Actors (reusing existing models cleanly!)
  const props = [];
  const actors = [];
  let forceOverview = false;

  async function loadAssets(gltfLoader) {
    const load = (path) => new Promise((res) => gltfLoader.load(`./models/${path}.glb`, res, undefined, () => res(null)));
    const manifest = {
      trex: 'dinos/tyrannosaurus_rex',
      trike: 'dinos/triceratops',
      brachi: 'dinos/brachiosaurus',
      zombie: 'zombies/realistic_zombie_man',
      mango: 'trees/mango_tree',
      palm: 'trees/coconut_palm_tree',
      banyan: 'trees/banyan_tree',
      xtree: 'xmas/decorated_christmas_tree',
      ftree: 'xmas/flocked_christmas_tree',
      snowman: 'xmas/classic_snowman',
      santa: 'xmas/santa_claus_figure',
      palace: 'xmas/winter_palace',
      chalet: 'xmas/mountain_chalet',
      pyramid: 'beach/egyptian_stone_pyramid',
      sphinx: 'beach/great_sphinx_statue',
      obelisk: 'beach/ancient_egyptian_obelisk',
      tower: 'city/glass_skyscraper_tower',
      office: 'city/modern_office_skyscraper',
      apt: 'city/modern_apartment_building',
      cafe: 'city/corner_cafe_building',
      fountain: 'city/stone_garden_fountain',
    };
    const keys = Object.keys(manifest);
    const loaded = await Promise.all(keys.map((k) => load(manifest[k])));
    const G = {}; keys.forEach((k, i) => { G[k] = loaded[i]; });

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
    const addProp = (glb, x, z, h, yaw = 0, d = 820, collR = 0, isMapHero = false, pad = 34) => {
      if (!glb || !glb.scene) return;
      const [px, pz] = nudgeOffRoads(x, z, pad);
      const g = new THREE.Group();
      const m = glb.scene.clone(true);
      normalize(m, h);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      g.position.set(px, CITY_BASE_Y + 0.08, pz);
      g.rotation.y = yaw;
      g.add(m);
      root.add(g);
      props.push({ g, x: px, z: pz, d2: d * d, isMapHero });
      if (collR > 0) colliders.addCircle(px, pz, collR, 0, CITY_BASE_Y, CITY_BASE_Y + h);
    };
    const addActor = (glb, x, z, h, mode, spd, rad, hip = 0.5) => {
      if (!glb || !glb.scene) return;
      const [px, pz] = nudgeOffRoads(x, z, rad + 26);
      const g = new THREE.Group();
      const m = glb.scene.clone(true);
      normalize(m, h);
      m.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      const anim = applyLimbAnimation(m, { mode, amp: mode === 'biped' ? 0.56 : 0.48, hipFrac: hip, cloneMaterial: true });
      g.position.set(px, CITY_BASE_Y + 0.08, pz);
      g.add(m);
      root.add(g);
      actors.push({ g, cx: px, cz: pz, x: px, z: pz, r: rad, ang: Math.random() * 6.28, spd, phase: Math.random() * 6.28, anim });
    };

    // Populate EVERY shuffled Mix Land sector richly according to its assigned biome (all clear of roads!)
    for (const sec of sectors) {
      const { biome, x0, z0, cx, cz, w, d } = sec;
      if (biome === 'dino') {
        for (let i = 0; i < 20; i++) {
          const px = i < 6 ? (MIX_GATE_X + 95 + i * 42) : (x0 + 160 + hash2(i, 3) * (w - 320));
          const pz = i < 6 ? (MIX_GATE_Z + (i % 2 === 0 ? -44 : 44)) : (z0 + 180 + hash2(i, 7) * (d - 360));
          addProp(i % 2 === 0 ? G.mango : G.banyan, px, pz, 13 + (i % 3) * 3, i, 780, 0, i < 8);
        }
        addActor(G.trex, MIX_GATE_X + 125, MIX_GATE_Z - 58, 7.8, 'biped', 3.4, 24, 0.46);
        addActor(G.trike, MIX_GATE_X + 185, MIX_GATE_Z + 58, 4.5, 'quad', 2.4, 20, 0.44);
        addActor(G.brachi, cx + 220, cz + 180, 15.0, 'quad', 1.8, 32, 0.45);
        for (let i = 0; i < 6; i++) addActor(G.zombie, MIX_GATE_X + 95 + i * 32, MIX_GATE_Z + (i % 2 === 0 ? -38 : 38), 1.9, 'biped', 1.4, 10, 0.5);
      } else if (biome === 'city') {
        // Dense 4-quadrant downtown skyline + central square fountain offset cleanly from intersection!
        addProp(G.fountain, cx + 200, cz - 200, 8.2, 0, 900, 5, true, 50);
        const cityList = [G.tower, G.office, G.apt, G.cafe];
        let idx = 0;
        for (const [qx, qz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          for (let j = 0; j < 7; j++) {
            const ox = qx * (160 + (j % 3) * 145);
            const oz = qz * (160 + Math.floor(j / 3) * 155);
            const h = j === 0 ? 78 : j === 1 ? 62 : 28 + (j % 4) * 14;
            addProp(cityList[(idx++) % cityList.length], cx + ox, cz + oz, h, j * 0.5, 1100, 6, true, 48);
          }
        }
      } else if (biome === 'desert') {
        for (let i = 0; i < 10; i++) addProp(G.obelisk, x0 + 180 + i * 175, cz + (i % 2 === 0 ? -115 : 125), 24, 0, 900, 2.5, true, 46);
        for (let i = 0; i < 18; i++) addProp(G.palm, x0 + 160 + hash2(i, 9) * (w - 320), z0 + 180 + hash2(i, 12) * (d - 360), 13, i, 700, 0, false, 36);
        addProp(G.pyramid, cx + 280, cz - 280, 68, 0, 1600, 14, true, 90);
      } else if (biome === 'beach') {
        addProp(G.pyramid, cx - 260, cz - 240, 62, 0.2, 1500, 14, true, 90);
        addProp(G.sphinx, cx + 240, cz + 260, 20, Math.PI, 1000, 6, true, 64);
        for (let i = 0; i < 22; i++) addProp(G.palm, x0 + 160 + hash2(i, 5) * (w - 320), z0 + 180 + hash2(i, 8) * (d - 360), 12 + (i % 3) * 2.5, i, 700, 0, false, 36);
      } else if (biome === 'xmas') {
        addProp(G.palace, cx + 240, cz - 240, 48, 0, 1400, 10, true, 84);
        for (let i = 0; i < 20; i++) addProp(i % 2 === 0 ? G.xtree : G.ftree, x0 + 160 + hash2(i, 11) * (w - 320), z0 + 180 + hash2(i, 15) * (d - 360), 14 + (i % 3) * 3, i, 780, 0, i < 10, 36);
        for (let i = 0; i < 8; i++) addProp(G.snowman, cx + 160 + (i - 4) * 44, cz + 145, 3.8, i, 520, 0, false, 38);
        for (let i = 0; i < 6; i++) addActor(G.santa, cx + 180 + (i - 3) * 42, cz - 148, 2.25, 'biped', 1.6, 12);
      } else if (biome === 'jungle') {
        for (let i = 0; i < 28; i++) addProp(i % 2 === 0 ? G.banyan : G.mango, x0 + 160 + hash2(i, 19) * (w - 320), z0 + 180 + hash2(i, 23) * (d - 360), 15 + (i % 3) * 4, i, 780, 0, i < 10, 38);
      } else if (biome === 'alpine') {
        addProp(G.chalet, cx + 210, cz + 210, 20, 0, 960, 4.5, true, 56);
        for (let i = 0; i < 20; i++) addProp(G.ftree, x0 + 160 + hash2(i, 21) * (w - 320), z0 + 180 + hash2(i, 25) * (d - 360), 15 + (i % 3) * 4, i, 720, 0, i < 8, 36);
      } else if (biome === 'sakura') {
        addProp(G.fountain, cx - 220, cz - 180, 8.2, 0, 900, 4.5, true, 50);
        addProp(G.chalet, cx - 290, cz + 240, 17, 0.3, 880, 4.5, true, 56);
      } else if (biome === 'autumn') {
        addProp(G.chalet, cx - 210, cz + 200, 18, 0.3, 920, 4.5, true, 56);
        addProp(G.obelisk, cx + 240, cz - 210, 22, 0, 880, 2, true, 48);
      }
    }
  }

  return {
    root,
    loadAssets,
    getStats: () => ({ sectors: sectors.length, props: props.length, actors: actors.length }),
    setMapOverviewMode(on, cx = 0, cz = 0, hw = 6000, hh = 6000, detailed = false) {
      forceOverview = !!on;
      if (forceOverview) {
        for (let i = 0; i < props.length; i++) {
          const p = props[i];
          const inView = Math.abs(p.x - cx) <= hw && Math.abs(p.z - cz) <= hh;
          p.g.visible = inView && (detailed || p.isMapHero);
        }
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          a.g.visible = detailed && Math.abs(a.x - cx) <= hw && Math.abs(a.z - cz) <= hh;
        }
      }
    },
    update(dt, time, camPos) {
      if (forceOverview || !camPos) return;
      const vx = camPos.x, vz = camPos.z;
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        p.g.visible = (p.x - vx) ** 2 + (p.z - vz) ** 2 < p.d2;
      }
      const actorD2 = 380 * 380;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const vis = (a.x - vx) ** 2 + (a.z - vz) ** 2 < actorD2;
        a.g.visible = vis;
        if (!vis) continue;
        a.ang += (a.spd / a.r) * dt;
        a.x = a.cx + Math.cos(a.ang) * a.r;
        a.z = a.cz + Math.sin(a.ang) * a.r;
        a.g.position.set(a.x, CITY_BASE_Y + 0.08, a.z);
        a.g.rotation.y = Math.atan2(-Math.sin(a.ang), Math.cos(a.ang));
        if (a.anim && a.anim.uniforms) {
          a.anim.uniforms.uWalkPhase.value = time * 4.2 + a.phase;
          a.anim.uniforms.uIdleTime.value = time + a.phase;
        }
      }
    },
  };
}
