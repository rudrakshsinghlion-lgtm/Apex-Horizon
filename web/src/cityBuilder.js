import { THREE } from '../assets/vendor.js';
import {
  CITY_MIN_X,
  CITY_MAX_X,
  CITY_MIN_Z,
  CITY_MAX_Z,
  CITY_BASE_Y,
  CITY_ROAD_XS,
  CITY_ROAD_ZS,
  CITY_SUB_ROAD_HALF,
  CITY_SUB_XS,
  CITY_SUB_ZS,
  CITY_ROAD_HALF,
  CITY_SIDEWALK_W,
  CITY_CURB_H,
  CITY_PLAZA_CX,
  CITY_PLAZA_CZ,
  CITY_PLAZA_OUTER_R,
  CITY_PLAZA_INNER_R,
  CENTRAL_PARK,
  CITY_LAKE,
  CITY_BRIDGE_ZS,
  JUNGLE_MIN_X,
  JUNGLE_MAX_X,
  JUNGLE_GATE_X,
  JUNGLE_GATE_Z,
  cityRiverCenterX,
  cityRiverHalfWidth,
  cityBridgeDeckY,
  GATE_X,
  GATE_Z,
  hash2,
} from './worldData.js';
import { createRealisticWaterMaterial } from './waterShader.js';

// High-res matte dark urban asphalt boulevard texture (4 lanes + double amber center + subtle wear)
function makeCityRoadTexture(diffImg, aniso = 8) {
  const W = 512, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (diffImg) ctx.drawImage(diffImg, 0, 0, W, H);
  else { ctx.fillStyle = '#242830'; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(10, 13, 18, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(5, 7, 11, 0.30)';
  for (const fx of [0.22, 0.38, 0.62, 0.78]) ctx.fillRect(W * fx - 14, 0, 28, H);
  ctx.fillStyle = 'rgba(235, 240, 246, 0.90)';
  ctx.fillRect(14, 0, 8, H);
  ctx.fillRect(W - 22, 0, 8, H);
  ctx.fillStyle = 'rgba(245, 185, 50, 0.95)';
  ctx.fillRect(W / 2 - 11, 0, 7, H);
  ctx.fillRect(W / 2 + 4, 0, 7, H);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.80)';
  for (let y = 16; y < H; y += 96) {
    ctx.fillRect(W * 0.25 - 3, y, 6, 48);
    ctx.fillRect(W * 0.75 - 3, y, 6, 48);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, aniso);
  return t;
}

// High-relief architectural facade generator: diffuse + matched emissive night windows + ENGRAVED bump/normal depth!
function makeFacadeSet(kind, seedOffset = 0, aniso = 4) {
  const W = 512, H = 512;
  const dc = document.createElement('canvas'); dc.width = W; dc.height = H;
  const d = dc.getContext('2d');
  const ec = document.createElement('canvas'); ec.width = W; ec.height = H;
  const e = ec.getContext('2d');
  const hc = document.createElement('canvas'); hc.width = W; hc.height = H;
  const h = hc.getContext('2d');

  e.fillStyle = '#000000'; e.fillRect(0, 0, W, H);
  h.fillStyle = '#b8b8b8'; h.fillRect(0, 0, W, H);

  let wall, trim, winDay, winColors, cols, rows, padX, padY, litChance;
  if (kind === 'glass') {
    wall = '#213a54'; trim = '#132232'; winDay = '#4d87b4';
    winColors = ['#fff2c4', '#cce6ff', '#ffdca0', '#9ad4ff'];
    cols = 8; rows = 16; padX = 6; padY = 5; litChance = 0.38;
  } else if (kind === 'limestone') {
    wall = '#cbbda4'; trim = '#a1927a'; winDay = '#233447';
    winColors = ['#ffe5a6', '#ffd07d', '#fff4d6'];
    cols = 6; rows = 12; padX = 11; padY = 8; litChance = 0.32;
  } else if (kind === 'brick') {
    wall = '#945743'; trim = '#6f3e2e'; winDay = '#223140';
    winColors = ['#ffdf98', '#ffc970', '#fff0ca'];
    cols = 6; rows = 10; padX = 12; padY = 9; litChance = 0.36;
  } else {
    wall = '#464f5c'; trim = '#2f3742'; winDay = '#365a78';
    winColors = ['#e0f2fe', '#ffe8a8', '#fde68a', '#bae6fd'];
    cols = 7; rows = 14; padX = 8; padY = 7; litChance = 0.34;
  }

  d.fillStyle = wall; d.fillRect(0, 0, W, H);
  // Subtle masonry ashlar joints & vertical pilasters (engraved depth!)
  const cw = W / cols, ch = H / rows;
  for (let c = 0; c <= cols; c++) {
    const px = c * cw;
    d.fillStyle = trim; d.fillRect(px - 3, 0, 6, H);
    h.fillStyle = '#efefef'; h.fillRect(px - 3, 0, 6, H); // raised pilaster
  }
  for (let r = 0; r < rows; r++) {
    const ry = r * ch;
    // Engraved cornice stringcourse between floors
    d.fillStyle = trim; d.fillRect(0, ry, W, 6);
    h.fillStyle = '#f8f8f8'; h.fillRect(0, ry, W, 5);
    d.fillStyle = 'rgba(0,0,0,0.22)'; d.fillRect(0, ry + 5, W, 3);
    h.fillStyle = '#606060'; h.fillRect(0, ry + 5, W, 3);

    for (let c = 0; c < cols; c++) {
      const n = hash2(c * 13 + seedOffset, r * 29 + seedOffset * 3);
      const wx = c * cw + padX;
      const wy = ry + padY + 4;
      const ww = cw - padX * 2;
      const wh = ch - padY * 1.65;

      // Recessed stone/concrete window reveal & sill
      d.fillStyle = trim; d.fillRect(wx - 3, wy - 3, ww + 6, wh + 8);
      h.fillStyle = '#e8e8e8'; h.fillRect(wx - 3, wy + wh + 1, ww + 6, 4); // protruding sill
      h.fillStyle = '#202020'; h.fillRect(wx, wy, ww, wh); // deeply recessed glass pane

      // Daytime sky reflection inside window
      d.fillStyle = winDay; d.fillRect(wx, wy, ww, wh);
      d.fillStyle = `rgba(215, 238, 255, ${(0.12 + n * 0.30)})`;
      d.fillRect(wx, wy, ww, wh * 0.44);
      // Center mullion
      d.fillStyle = 'rgba(18,22,28,0.60)';
      d.fillRect(wx + ww * 0.5 - 1.5, wy, 3, wh);
      d.fillRect(wx, wy + wh * 0.56, ww, 2);

      if (n < litChance) {
        const wc = winColors[Math.floor(hash2(c + 5, r + 9) * winColors.length)];
        e.fillStyle = wc; e.fillRect(wx + 2, wy + 2, ww - 4, wh - 4);
      }
    }
  }
  // Carved ground-floor lobby arcade
  d.fillStyle = 'rgba(18, 22, 28, 0.55)';
  d.fillRect(0, H - ch * 1.35, W, ch * 1.35);

  const map = new THREE.CanvasTexture(dc);
  map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(4, aniso);

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.wrapS = THREE.RepeatWrapping; emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(hc);
  bumpMap.wrapS = THREE.RepeatWrapping; bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap, bumpMap };
}

export function buildHorizonCity(scene, tex, world, colliders, maxAniso = 8, treeAssets = null, sky = null, extraCanopySpots = null) {
  const root = new THREE.Group();
  scene.add(root);

  const tmp = new THREE.Object3D();
  const color = new THREE.Color();
  const cityW = CITY_MAX_X - CITY_MIN_X; // 7200m
  const cityD = CITY_MAX_Z - CITY_MIN_Z; // 6800m
  const cityCx = (CITY_MIN_X + CITY_MAX_X) * 0.5;
  const cityCz = (CITY_MIN_Z + CITY_MAX_Z) * 0.5;

  // === 1. SHARED PBR MATERIALS (bright sunlit tones — ZERO black land patches!) ===
  const cityGrassD = tex.grassGroundDiff.clone(); cityGrassD.repeat.set(320, 220); cityGrassD.needsUpdate = true;
  const cityGrassN = tex.grassGroundNor.clone(); cityGrassN.repeat.set(320, 220); cityGrassN.needsUpdate = true;
  const groundMat = new THREE.MeshStandardMaterial({
    map: cityGrassD, normalMap: cityGrassN, normalScale: new THREE.Vector2(0.7, 0.7),
    color: 0x67944b, roughness: 0.94, metalness: 0.0,
  });

  const roadTex = makeCityRoadTexture(tex.cityAsphDiff.image, maxAniso);
  const makeRoadMat = (repY) => {
    const m = roadTex.clone(); m.repeat.set(1, repY); m.needsUpdate = true;
    const n = tex.cityAsphNor.clone(); n.repeat.set(2, repY * 0.6); n.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map: m, normalMap: n, normalScale: new THREE.Vector2(0.55, 0.55),
      color: 0x76808d, roughness: 0.92, metalness: 0.01,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
  };
  const interAsphD = tex.cityAsphDiff.clone(); interAsphD.repeat.set(2, 2); interAsphD.needsUpdate = true;
  const interAsphMat = new THREE.MeshStandardMaterial({
    map: interAsphD, normalMap: tex.cityAsphNor, normalScale: new THREE.Vector2(0.5, 0.5),
    color: 0x525a66, roughness: 0.92, metalness: 0.01,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const parkingAsphD = tex.cityAsphDiff.clone(); parkingAsphD.repeat.set(8, 8); parkingAsphD.needsUpdate = true;
  const parkingMat = new THREE.MeshStandardMaterial({
    map: parkingAsphD, color: 0x5d6673, roughness: 0.90, metalness: 0.01,
  });
  const makePaverMat = (rx, ry) => {
    const d = tex.paversDiff.clone(); d.repeat.set(rx, ry); d.needsUpdate = true;
    const n = tex.paversNor.clone(); n.repeat.set(rx, ry); n.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      map: d, normalMap: n, normalScale: new THREE.Vector2(1.15, 1.15),
      color: 0xc8c2b7, roughness: 0.88, metalness: 0.02,
    });
  };
  // Seamless ultra-realistic Poly Haven lush grass footpaths (zero grid/paver lines!)
  const makeEngravedGrassMat = (rx, ry) => {
    const d = tex.grassGroundDiff.clone(); d.repeat.set(rx, ry); d.needsUpdate = true;
    const n = tex.grassGroundNor.clone(); n.repeat.set(rx, ry); n.needsUpdate = true;
    const r = tex.grassGroundRough ? tex.grassGroundRough.clone() : null;
    if (r) { r.repeat.set(rx, ry); r.needsUpdate = true; }
    return new THREE.MeshStandardMaterial({
      map: d, normalMap: n, normalScale: new THREE.Vector2(1.15, 1.15),
      ...(r ? { roughnessMap: r } : {}),
      color: 0x62a846, roughness: 0.92, metalness: 0.0,
    });
  };
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c2, roughness: 0.85, metalness: 0.04 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.36 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.32 });
  const plazaD = tex.plazaDiff.clone(); plazaD.repeat.set(14, 14); plazaD.needsUpdate = true;
  const plazaN = tex.plazaNor.clone(); plazaN.repeat.set(14, 14); plazaN.needsUpdate = true;
  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaD, normalMap: plazaN, normalScale: new THREE.Vector2(1.25, 1.25), roughness: 0.86, metalness: 0.03,
  });

  // Poly Haven engraved/chiseled stone PBR material for podium bases, parapets & embankments!
  const engStoneD = (tex.engravedStoneDiff || tex.sandstoneDiff).clone(); engStoneD.repeat.set(3, 1.5); engStoneD.needsUpdate = true;
  const engStoneN = (tex.engravedStoneNor || tex.sandstoneNor).clone(); engStoneN.repeat.set(3, 1.5); engStoneN.needsUpdate = true;
  const engravedPodiumMat = new THREE.MeshStandardMaterial({
    map: engStoneD, normalMap: engStoneN, normalScale: new THREE.Vector2(1.45, 1.45),
    color: 0xd4cab8, roughness: 0.88, metalness: 0.04,
  });

  const zebraMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f6, roughness: 0.78, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7dc, emissive: 0xffd27a, emissiveIntensity: 1.2, roughness: 0.15,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: engStoneD, normalMap: engStoneN, normalScale: new THREE.Vector2(0.8, 0.8),
    color: 0x626c7a, roughness: 0.85, metalness: 0.08,
  });
  const parkLawnD = tex.leafyDiff ? tex.leafyDiff.clone() : tex.grassDiff.clone();
  parkLawnD.repeat.set(36, 36); parkLawnD.needsUpdate = true;
  const parkLawnMat = new THREE.MeshStandardMaterial({
    map: parkLawnD, color: 0x629642, roughness: 0.92,
  });

  // Ultra-realistic Fresnel reflective water shaders (Grand River, Emerald City Lake, Twin Fountains!)
  const riverWater = createRealisticWaterMaterial(sky, {
    shallowColor: 0x1e849c, deepColor: 0x093048,
    flowDir: new THREE.Vector2(0, -1), waveScale: 0.10,
    foamEdge: false, isLake: false, cityLights: true, transparent: true,
  });
  const lakeWater = createRealisticWaterMaterial(sky, {
    shallowColor: 0x20948e, deepColor: 0x093848,
    flowDir: new THREE.Vector2(0.25, 0.18), waveScale: 0.13,
    foamEdge: true, isLake: true, cityLights: true, transparent: true,
  });
  lakeWater.uniforms.uCenter.value.set(CITY_LAKE.cx, CITY_LAKE.cz);
  lakeWater.uniforms.uRadii.value.set(CITY_LAKE.rx, CITY_LAKE.rz);
  const fountainWater = createRealisticWaterMaterial(sky, {
    shallowColor: 0x38b6cf, deepColor: 0x0d5c78,
    flowDir: new THREE.Vector2(0, 0), waveScale: 0.45,
    foamEdge: false, isFountain: true, cityLights: false, transparent: true,
  });
  const waterShaders = [riverWater, lakeWater, fountainWater];

  // Multi-tier sculpted relief tower materials (fallback for distant skyline blocks!)
  const facades = [
    makeFacadeSet('glass', 1, maxAniso),
    makeFacadeSet('limestone', 2, maxAniso),
    makeFacadeSet('brick', 3, maxAniso),
    makeFacadeSet('modern', 4, maxAniso),
  ];
  const procTowerMats = facades.map((f, idx) => new THREE.MeshStandardMaterial({
    map: f.map,
    bumpMap: f.bumpMap,
    bumpScale: idx === 0 ? 0.42 : 0.85,
    emissiveMap: f.emissiveMap,
    emissive: new THREE.Color(idx === 0 ? 0xc2e0ff : 0xffd898),
    emissiveIntensity: 0.0,
    roughness: idx === 0 ? 0.22 : 0.72,
    metalness: idx === 0 ? 0.56 : 0.08,
    envMapIntensity: idx === 0 ? 1.50 : 0.88,
  }));
  const glassEmissiveMats = [...procTowerMats];

  // === 2. BASE GROUND SLAB (strictly east of CITY_MIN_X=1120 — NEVER overlaps Emerald Alpine Lake!) ===
  const totalEastW = (JUNGLE_MAX_X + 1800) - CITY_MIN_X;
  const totalEastCx = CITY_MIN_X + totalEastW * 0.5;
  const baseSlab = new THREE.Mesh(new THREE.PlaneGeometry(totalEastW, cityD + 3800), groundMat);
  baseSlab.rotation.x = -Math.PI * 0.5;
  baseSlab.position.set(totalEastCx, CITY_BASE_Y, cityCz);
  baseSlab.receiveShadow = true;
  root.add(baseSlab);

  const hillGeo = new THREE.SphereGeometry(920, 18, 12);
  const hillD = tex.grassGroundDiff.clone(); hillD.repeat.set(14, 14); hillD.needsUpdate = true;
  const hillMat = new THREE.MeshStandardMaterial({ map: hillD, color: 0x3b6c2e, roughness: 0.96, metalness: 0.0 });
  const hillSpots = [
    [9800, -4600, 1.4], [7600, -4550, 1.4], [4800, -4600, 1.35], [2200, -4550, 1.25],
    [9800, 4600, 1.45], [7600, 4550, 1.45], [4800, 4600, 1.35], [2200, 4550, 1.25],
  ];
  const borderHills = [];
  for (const [hx, hz, hs] of hillSpots) {
    const h = new THREE.Mesh(hillGeo, hillMat);
    h.position.set(hx, CITY_BASE_Y - 35, hz);
    h.scale.set(hs * 1.45, hs * 0.28, hs * 1.15);
    root.add(h);
    borderHills.push(h);
  }

  // === 3. HORIZON GRAND RIVER (real reflective Fresnel water!) ===
  const rivSegs = 68;
  const rPos = [], rUv = [], rIdx = [];
  for (let i = 0; i <= rivSegs; i++) {
    const z = CITY_MIN_Z - 400 + (i / rivSegs) * (cityD + 800);
    const rx = cityRiverCenterX(z);
    const rw = cityRiverHalfWidth(z);
    rPos.push(rx - rw, CITY_BASE_Y + 0.42, z, rx + rw, CITY_BASE_Y + 0.42, z);
    rUv.push(0, i * 0.4, 1, i * 0.4);
  }
  for (let i = 0; i < rivSegs; i++) {
    const a = i * 2;
    rIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  rGeo.setIndex(rIdx);
  rGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(rGeo, riverWater.material);
  riverMesh.renderOrder = 2;
  riverMesh.frustumCulled = false;
  root.add(riverMesh);

  // Interlocking PBR tile riverbank promenade embankments along both river sides
  const embPos = [], embUv = [], embIdx = [];
  for (let i = 0; i <= rivSegs; i++) {
    const z = CITY_MIN_Z - 400 + (i / rivSegs) * (cityD + 800);
    const rx = cityRiverCenterX(z);
    const rw = cityRiverHalfWidth(z);
    embPos.push(rx - rw - 28, CITY_BASE_Y + 0.58, z, rx - rw + 2, CITY_BASE_Y + 0.28, z);
    embPos.push(rx + rw - 2, CITY_BASE_Y + 0.28, z, rx + rw + 28, CITY_BASE_Y + 0.58, z);
    embUv.push(0, i * 2.4, 1.4, i * 2.4, 0, i * 2.4, 1.4, i * 2.4);
  }
  for (let i = 0; i < rivSegs; i++) {
    const b = i * 4;
    embIdx.push(b, b + 4, b + 1, b + 1, b + 4, b + 5);
    embIdx.push(b + 2, b + 6, b + 3, b + 3, b + 6, b + 7);
  }
  const embGeo = new THREE.BufferGeometry();
  embGeo.setAttribute('position', new THREE.Float32BufferAttribute(embPos, 3));
  embGeo.setAttribute('uv', new THREE.Float32BufferAttribute(embUv, 2));
  embGeo.setIndex(embIdx);
  embGeo.computeVertexNormals();
  const bankTileD = tex.paversDiff.clone(); bankTileD.repeat.set(1, 2); bankTileD.needsUpdate = true;
  const bankTileN = tex.paversNor.clone(); bankTileN.repeat.set(1, 2); bankTileN.needsUpdate = true;
  const bankTileMat = new THREE.MeshStandardMaterial({
    map: bankTileD, normalMap: bankTileN, normalScale: new THREE.Vector2(1.25, 1.25),
    color: 0xc2bcb0, roughness: 0.88, metalness: 0.03,
  });
  root.add(new THREE.Mesh(embGeo, bankTileMat));

  // === 4. METROPOLIS CENTRAL PARK, INTERLOCKING TILE PROMENADE, WATERFALL TERRACE & EMERALD LAKE ===
  const parkW = CENTRAL_PARK.x1 - CENTRAL_PARK.x0 - 24;
  const parkD = CENTRAL_PARK.z1 - CENTRAL_PARK.z0 - 24;
  const parkSlab = new THREE.Mesh(new THREE.BoxGeometry(parkW, 0.16, parkD), parkLawnMat);
  parkSlab.position.set((CENTRAL_PARK.x0 + CENTRAL_PARK.x1) * 0.5, CITY_BASE_Y + 0.08, (CENTRAL_PARK.z0 + CENTRAL_PARK.z1) * 0.5);
  parkSlab.receiveShadow = true;
  root.add(parkSlab);

  // Full interlocking PBR tile promenade wrapping Emerald City Lake!
  const lakeRimShape = new THREE.Shape();
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const x = Math.cos(a) * (CITY_LAKE.rx + 42);
    const y = Math.sin(a) * (CITY_LAKE.rz + 42);
    if (k === 0) lakeRimShape.moveTo(x, y); else lakeRimShape.lineTo(x, y);
  }
  lakeRimShape.closePath();
  const lakeRimHole = new THREE.Shape();
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * Math.PI * 2;
    const x = Math.cos(a) * (CITY_LAKE.rx - 2);
    const y = Math.sin(a) * (CITY_LAKE.rz - 2);
    if (k === 0) lakeRimHole.moveTo(x, y); else lakeRimHole.lineTo(x, y);
  }
  lakeRimHole.closePath();
  lakeRimShape.holes.push(lakeRimHole);
  const lakeRimGeo = new THREE.ExtrudeGeometry(lakeRimShape, { depth: 0.42, bevelEnabled: false });
  lakeRimGeo.rotateX(-Math.PI * 0.5);
  const lakeTileD = tex.paversDiff.clone(); lakeTileD.repeat.set(0.18, 0.18); lakeTileD.needsUpdate = true;
  const lakeTileN = tex.paversNor.clone(); lakeTileN.repeat.set(0.18, 0.18); lakeTileN.needsUpdate = true;
  const lakeTileMat = new THREE.MeshStandardMaterial({
    map: lakeTileD, normalMap: lakeTileN, normalScale: new THREE.Vector2(1.25, 1.25),
    color: 0xc8c2b6, roughness: 0.86, metalness: 0.03,
  });
  const lakeRim = new THREE.Mesh(lakeRimGeo, lakeTileMat);
  lakeRim.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.16, CITY_LAKE.cz);
  lakeRim.receiveShadow = true;
  root.add(lakeRim);

  // Inner carved engraved-stone coping border right at the water edge
  const copingGeo = new THREE.ExtrudeGeometry(lakeRimShape, { depth: 0.12, bevelEnabled: false });
  copingGeo.rotateX(-Math.PI * 0.5);
  const coping = new THREE.Mesh(copingGeo, engravedPodiumMat);
  coping.scale.set(0.92, 1, 0.93);
  coping.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.52, CITY_LAKE.cz);
  root.add(coping);

  const lakePlane = new THREE.PlaneGeometry(CITY_LAKE.rx * 2.1, CITY_LAKE.rz * 2.1, 32, 32);
  lakePlane.rotateX(-Math.PI * 0.5);
  const lakeMesh = new THREE.Mesh(lakePlane, lakeWater.material);
  lakeMesh.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.46, CITY_LAKE.cz);
  lakeMesh.renderOrder = 2;
  lakeMesh.frustumCulled = false;
  root.add(lakeMesh);

  // === ICONIC TIERED ENGRAVED STONE WATERFALL TERRACE (North Shore of Emerald City Lake!) ===
  const wfZ = CITY_LAKE.cz - CITY_LAKE.rz - 48;
  const wfUniforms = { uTime: { value: 0 } };
  const wfMat = new THREE.ShaderMaterial({
    uniforms: wfUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
      void main() {
        vec2 uv1 = vec2(vUv.x * 12.0, vUv.y * 3.5 + uTime * 2.6);
        vec2 uv2 = vec2(vUv.x * 24.0 + 3.1, vUv.y * 6.0 + uTime * 4.1);
        float streak = vn(uv1) * 0.62 + vn(uv2) * 0.38;
        float foam = smoothstep(0.32, 0.85, streak);
        float splash = (1.0 - smoothstep(0.0, 0.28, vUv.y)) * 0.65;
        vec3 col = mix(vec3(0.14, 0.56, 0.74), vec3(0.92, 0.97, 1.0), clamp(foam * 0.85 + splash, 0.0, 1.0));
        float alpha = clamp(0.62 + foam * 0.32 + splash * 0.25, 0.0, 0.94);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const wfGroup = new THREE.Group();
  // Interlocking-tile viewing terrace plaza right around the waterfall base (dry above lake water!)
  const wfTileD = tex.paversDiff.clone(); wfTileD.repeat.set(16, 12); wfTileD.needsUpdate = true;
  const wfTileN = tex.paversNor.clone(); wfTileN.repeat.set(16, 12); wfTileN.needsUpdate = true;
  const wfTileMat = new THREE.MeshStandardMaterial({
    map: wfTileD, normalMap: wfTileN, normalScale: new THREE.Vector2(1.3, 1.3),
    color: 0xd0c9bc, roughness: 0.86, metalness: 0.03,
  });
  const wfDeck = new THREE.Mesh(new THREE.BoxGeometry(176, 0.44, 108), wfTileMat);
  wfDeck.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.30, wfZ + 2);
  wfDeck.receiveShadow = true;
  wfGroup.add(wfDeck);
  // 3 stepped engraved stone cliff tiers + cascading animated water curtains
  const tierDefs = [
    [122, 11, 34, CITY_BASE_Y + 5.5, wfZ - 28],
    [94, 18, 24, CITY_BASE_Y + 9.0, wfZ - 38],
    [62, 26, 18, CITY_BASE_Y + 13.0, wfZ - 46],
  ];
  for (const [tw, th, td, ty, tz] of tierDefs) {
    const cliff = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), engravedPodiumMat);
    cliff.position.set(CITY_LAKE.cx, ty, tz);
    cliff.receiveShadow = true;
    wfGroup.add(cliff);
  }
  for (const [ox, ww, wh, wy, wz] of [
    [-28, 18, 11.5, CITY_BASE_Y + 5.9, wfZ - 10.6],
    [0, 26, 26.2, CITY_BASE_Y + 13.2, wfZ - 25.5],
    [28, 18, 11.5, CITY_BASE_Y + 5.9, wfZ - 10.6],
  ]) {
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), wfMat);
    sheet.position.set(CITY_LAKE.cx + ox, wy, wz);
    sheet.rotation.x = -0.10;
    sheet.renderOrder = 3;
    wfGroup.add(sheet);
  }
  // Sparkling foam splash basin connecting the waterfall directly to Emerald City Lake!
  const wfBasin = new THREE.Mesh(new THREE.PlaneGeometry(82, 20), lakeWater.material);
  wfBasin.rotation.x = -Math.PI * 0.5;
  wfBasin.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.55, wfZ + 1);
  wfBasin.renderOrder = 2;
  wfGroup.add(wfBasin);
  root.add(wfGroup);
  colliders.addBox(CITY_LAKE.cx, wfZ - 34, 62, 22, 0, 1, CITY_BASE_Y, CITY_BASE_Y + 26);

  // Interlocking brick fountain promenade plaza south of the lake + tiled connecting avenues across Central Park!
  const pPlaza = new THREE.Mesh(new THREE.CylinderGeometry(42, 44, 0.28, 36), plazaMat);
  pPlaza.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.14, CITY_LAKE.cz + CITY_LAKE.rz + 85);
  pPlaza.receiveShadow = true;
  root.add(pPlaza);
  const parkPathMat = makePaverMat(12, 3.2);
  const parkWalkCross = makePaverMat(3.2, 16);
  for (const px of [CITY_LAKE.cx - 340, CITY_LAKE.cx + 340]) {
    const wp = new THREE.Mesh(new THREE.BoxGeometry(16, 0.24, parkD - 40), parkWalkCross);
    wp.position.set(px, CITY_BASE_Y + 0.14, (CENTRAL_PARK.z0 + CENTRAL_PARK.z1) * 0.5);
    wp.receiveShadow = true;
    root.add(wp);
  }
  const wpSouth = new THREE.Mesh(new THREE.BoxGeometry(parkW - 40, 0.24, 16), parkPathMat);
  wpSouth.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.14, CITY_LAKE.cz + CITY_LAKE.rz + 85);
  wpSouth.receiveShadow = true;
  root.add(wpSouth);
  const wpNorth = new THREE.Mesh(new THREE.BoxGeometry(parkW - 40, 0.24, 16), parkPathMat);
  wpNorth.position.set(CITY_LAKE.cx, CITY_BASE_Y + 0.14, wfZ - 58);
  wpNorth.receiveShadow = true;
  root.add(wpNorth);

  // === 5. MULTI-TIER 4-LANE BOULEVARD ROAD NETWORK + CLEAN INTERSECTION-SAFE FOOTPATHS ===
  const roadMinX = CITY_ROAD_XS[0];
  const roadMaxX = CITY_ROAD_XS[CITY_ROAD_XS.length - 1];
  const roadMinZ = CITY_ROAD_ZS[0];
  const roadMaxZ = CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1];
  const swMatLong = makeEngravedGrassMat(38, 1.6);
  const swMatCross = makeEngravedGrassMat(1.6, 38);

  const walkSegments = [];
  for (const rz of CITY_ROAD_ZS) {
    const xStart = rz === GATE_Z ? GATE_X : roadMinX - CITY_ROAD_HALF;
    const xEnd = rz === JUNGLE_GATE_Z ? JUNGLE_GATE_X : roadMaxX + CITY_ROAD_HALF;
    const len = xEnd - xStart;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CITY_ROAD_HALF * 2, len), makeRoadMat(Math.max(6, Math.round(len / 34))));
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.rotation.z = Math.PI * 0.5;
    mesh.position.set((xStart + xEnd) * 0.5, CITY_BASE_Y + 0.08, rz);
    mesh.receiveShadow = true;
    root.add(mesh);

    for (let ix = 0; ix < CITY_ROAD_XS.length - 1; ix++) {
      const s0 = CITY_ROAD_XS[ix] + CITY_ROAD_HALF;
      const s1 = CITY_ROAD_XS[ix + 1] - CITY_ROAD_HALF;
      const segLen = s1 - s0;
      const cx = (s0 + s1) * 0.5;
      if (Math.abs(cx - cityRiverCenterX(rz)) < cityRiverHalfWidth(rz) + 30) continue;
      for (const s of [-1, 1]) {
        const swZ = rz + s * (CITY_ROAD_HALF + CITY_SIDEWALK_W * 0.5);
        const fp = new THREE.Mesh(new THREE.BoxGeometry(segLen, CITY_CURB_H, CITY_SIDEWALK_W), swMatLong);
        fp.position.set(cx, CITY_BASE_Y + CITY_CURB_H * 0.5, swZ);
        fp.receiveShadow = true;
        root.add(fp);
        walkSegments.push({ ax: s0 + 14, az: swZ, bx: s1 - 14, bz: swZ, park: false });
      }
    }
  }
  for (const rx of CITY_ROAD_XS) {
    const isParkSplit = rx > CENTRAL_PARK.x0 + 14 && rx < CENTRAL_PARK.x1 - 14;
    const spans = isParkSplit
      ? [[roadMinZ - CITY_ROAD_HALF, CENTRAL_PARK.z0], [CENTRAL_PARK.z1, roadMaxZ + CITY_ROAD_HALF]]
      : [[roadMinZ - CITY_ROAD_HALF, roadMaxZ + CITY_ROAD_HALF]];
    for (const [zStart, zEnd] of spans) {
      const len = zEnd - zStart;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(CITY_ROAD_HALF * 2, len), makeRoadMat(Math.max(6, Math.round(len / 34))));
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.position.set(rx, CITY_BASE_Y + 0.08, (zStart + zEnd) * 0.5);
      mesh.receiveShadow = true;
      root.add(mesh);
    }
    for (let iz = 0; iz < CITY_ROAD_ZS.length - 1; iz++) {
      const s0 = CITY_ROAD_ZS[iz] + CITY_ROAD_HALF;
      const s1 = CITY_ROAD_ZS[iz + 1] - CITY_ROAD_HALF;
      const cz = (s0 + s1) * 0.5;
      if (isParkSplit && cz > CENTRAL_PARK.z0 && cz < CENTRAL_PARK.z1) continue;
      for (const s of [-1, 1]) {
        const swX = rx + s * (CITY_ROAD_HALF + CITY_SIDEWALK_W * 0.5);
        const fp = new THREE.Mesh(new THREE.BoxGeometry(CITY_SIDEWALK_W, CITY_CURB_H, s1 - s0), swMatCross);
        fp.position.set(swX, CITY_BASE_Y + CITY_CURB_H * 0.5, cz);
        fp.receiveShadow = true;
        root.add(fp);
        walkSegments.push({ ax: swX, az: s0 + 14, bx: swX, bz: s1 - 14, park: false });
      }
    }
  }

  // Secondary mid-block tree-lined streets (CITY_SUB_XS / CITY_SUB_ZS) connecting all blocks!
  const subRoadMatLong = makeRoadMat(16);
  const subSwMat = makeEngravedGrassMat(14, 1.2);
  for (const sz of CITY_SUB_ZS) {
    for (let ix = 0; ix < CITY_ROAD_XS.length - 1; ix++) {
      const x0 = CITY_ROAD_XS[ix] + CITY_ROAD_HALF;
      const x1 = CITY_ROAD_XS[ix + 1] - CITY_ROAD_HALF;
      const cx = (x0 + x1) * 0.5;
      if (cx > CENTRAL_PARK.x0 && cx < CENTRAL_PARK.x1 && sz > CENTRAL_PARK.z0 && sz < CENTRAL_PARK.z1) continue;
      if (Math.abs(cx - cityRiverCenterX(sz)) < cityRiverHalfWidth(sz) + 60) continue;
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SUB_ROAD_HALF * 2, x1 - x0), subRoadMatLong);
      seg.rotation.x = -Math.PI * 0.5; seg.rotation.z = Math.PI * 0.5;
      seg.position.set(cx, CITY_BASE_Y + 0.085, sz); seg.receiveShadow = true;
      root.add(seg);
      for (const s of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.18, 2.8), subSwMat);
        sw.position.set(cx, CITY_BASE_Y + 0.09, sz + s * (CITY_SUB_ROAD_HALF + 1.4));
        sw.receiveShadow = true; root.add(sw);
      }
    }
  }
  for (const sx of CITY_SUB_XS) {
    for (let iz = 0; iz < CITY_ROAD_ZS.length - 1; iz++) {
      const z0 = CITY_ROAD_ZS[iz] + CITY_ROAD_HALF;
      const z1 = CITY_ROAD_ZS[iz + 1] - CITY_ROAD_HALF;
      const cz = (z0 + z1) * 0.5;
      if (sx > CENTRAL_PARK.x0 && sx < CENTRAL_PARK.x1 && cz > CENTRAL_PARK.z0 && cz < CENTRAL_PARK.z1) continue;
      if (Math.abs(sx - cityRiverCenterX(cz)) < cityRiverHalfWidth(cz) + 60) continue;
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SUB_ROAD_HALF * 2, z1 - z0), subRoadMatLong);
      seg.rotation.x = -Math.PI * 0.5;
      seg.position.set(sx, CITY_BASE_Y + 0.085, cz); seg.receiveShadow = true;
      root.add(seg);
      for (const s of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, z1 - z0), subSwMat);
        sw.position.set(sx + s * (CITY_SUB_ROAD_HALF + 1.4), CITY_BASE_Y + 0.09, cz);
        sw.receiveShadow = true; root.add(sw);
      }
    }
  }

  // === 6. 5 MONUMENTAL CABLE-STAY ARCH BRIDGES OVER HORIZON GRAND RIVER ===
  for (const bz of CITY_BRIDGE_ZS) {
    const rx = cityRiverCenterX(bz);
    const half = cityRiverHalfWidth(bz) + 46;
    const segs = 22;
    const segLen = (half * 2) / segs + 0.4;
    const bGroup = new THREE.Group();
    const deckInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 1.4, CITY_ROAD_HALF * 2 + 5.6), curbMat, segs);
    const roadInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 0.25, CITY_ROAD_HALF * 2), interAsphMat, segs);
    const railInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 1.3, 0.6), steelMat, segs * 2);
    for (let i = 0; i < segs; i++) {
      const x0 = rx - half + (i / segs) * half * 2;
      const x1 = rx - half + ((i + 1) / segs) * half * 2;
      const xm = (x0 + x1) * 0.5;
      const y0 = cityBridgeDeckY(x0, bz);
      const y1 = cityBridgeDeckY(x1, bz);
      const ym = (y0 + y1) * 0.5;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      tmp.position.set(xm, ym - 0.7, bz); tmp.rotation.set(0, 0, ang); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
      deckInst.setMatrixAt(i, tmp.matrix);
      tmp.position.set(xm, ym - 0.06, bz); tmp.updateMatrix();
      roadInst.setMatrixAt(i, tmp.matrix);
      for (let s = 0; s < 2; s++) {
        const zs = s === 0 ? -1 : 1;
        tmp.position.set(xm, ym + 0.65, bz + zs * (CITY_ROAD_HALF + 2.4)); tmp.updateMatrix();
        railInst.setMatrixAt(i * 2 + s, tmp.matrix);
      }
    }
    bGroup.add(deckInst, roadInst, railInst);
    for (const pxOff of [-half * 0.52, half * 0.52]) {
      const px = rx + pxOff;
      const py = cityBridgeDeckY(px, bz);
      for (const zs of [-1, 1]) {
        const pz = bz + zs * (CITY_ROAD_HALF + 2.6);
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(4.2, 62, 4.2), steelMat);
        pylon.position.set(px, py + 24, pz);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), lampGlowMat);
        beacon.position.set(px, py + 56, pz);
        bGroup.add(pylon, beacon);
        for (const cx of [-68, -42, -18, 18, 42, 68]) {
          const dy = 48;
          const len = Math.hypot(cx, dy);
          const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 4), cableMat);
          cab.position.set(px + cx * 0.5, py + dy * 0.5, pz);
          cab.rotation.z = Math.atan2(cx, dy);
          bGroup.add(cab);
        }
      }
    }
    root.add(bGroup);
  }

  // Clean intersections + zebra crosswalks
  const interGeo = new THREE.PlaneGeometry(CITY_ROAD_HALF * 2.04, CITY_ROAD_HALF * 2.04);
  interGeo.rotateX(-Math.PI * 0.5);
  const zebraGeo = new THREE.PlaneGeometry(0.7, 3.6);
  zebraGeo.rotateX(-Math.PI * 0.5);
  const interList = [];
  for (const rx of CITY_ROAD_XS) {
    for (const rz of CITY_ROAD_ZS) {
      if (rx > CENTRAL_PARK.x0 + 14 && rx < CENTRAL_PARK.x1 - 14 && rz > CENTRAL_PARK.z0 + 14 && rz < CENTRAL_PARK.z1 - 14) continue;
      interList.push([rx, rz]);
    }
  }
  const interInst = new THREE.InstancedMesh(interGeo, interAsphMat, interList.length);
  const zebraInst = new THREE.InstancedMesh(zebraGeo, zebraMat, interList.length * 36);
  let zi = 0;
  for (let i = 0; i < interList.length; i++) {
    const [rx, rz] = interList[i];
    tmp.position.set(rx, CITY_BASE_Y + 0.095, rz); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    interInst.setMatrixAt(i, tmp.matrix);
    for (const s of [-1, 1]) {
      for (let k = -4; k <= 4; k++) {
        tmp.position.set(rx + k * 1.6, CITY_BASE_Y + 0.102, rz + s * (CITY_ROAD_HALF + 2.2));
        tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); zebraInst.setMatrixAt(zi++, tmp.matrix);
        tmp.position.set(rx + s * (CITY_ROAD_HALF + 2.2), CITY_BASE_Y + 0.102, rz + k * 1.6);
        tmp.rotation.set(0, Math.PI * 0.5, 0); tmp.updateMatrix(); zebraInst.setMatrixAt(zi++, tmp.matrix);
      }
    }
  }
  zebraInst.count = zi;
  interInst.instanceMatrix.needsUpdate = true; zebraInst.instanceMatrix.needsUpdate = true;
  interInst.computeBoundingSphere(); zebraInst.computeBoundingSphere();
  root.add(interInst, zebraInst);

  // === 7. GRAND FOUNTAIN ROUNDABOUT PLAZA (1300, 180) ===
  const rOut = CITY_PLAZA_OUTER_R + 0.5, rIn = CITY_PLAZA_INNER_R - 0.5;
  const rbShape = new THREE.Shape();
  for (let k = 0; k < 44; k++) {
    const a = (k / 44) * Math.PI * 2;
    if (k === 0) rbShape.moveTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
    else rbShape.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
  }
  rbShape.closePath();
  const rbHole = new THREE.Shape();
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * Math.PI * 2;
    if (k === 0) rbHole.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    else rbHole.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
  }
  rbHole.closePath();
  rbShape.holes.push(rbHole);
  const rbGeo = new THREE.ExtrudeGeometry(rbShape, { depth: 0.09, bevelEnabled: false });
  rbGeo.rotateX(-Math.PI * 0.5);
  const rbAsphD = tex.cityAsphDiff.clone(); rbAsphD.repeat.set(8, 8); rbAsphD.needsUpdate = true;
  const rbAsphN = tex.cityAsphNor.clone(); rbAsphN.repeat.set(8, 8); rbAsphN.needsUpdate = true;
  const rbMat = new THREE.MeshStandardMaterial({ map: rbAsphD, normalMap: rbAsphN, normalScale: new THREE.Vector2(0.6, 0.6), color: 0x67707d, roughness: 0.90, metalness: 0.02, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const rbMesh = new THREE.Mesh(rbGeo, rbMat);
  rbMesh.position.set(CITY_PLAZA_CX, CITY_BASE_Y + 0.05, CITY_PLAZA_CZ);
  rbMesh.receiveShadow = true;
  root.add(rbMesh);

  // Outer interlocking PBR tile promenade ring surrounding the Grand Gate roundabout
  const apronD = tex.paversDiff.clone(); apronD.repeat.set(16, 16); apronD.needsUpdate = true;
  const apronN = tex.paversNor.clone(); apronN.repeat.set(16, 16); apronN.needsUpdate = true;
  const apronMat = new THREE.MeshStandardMaterial({
    map: apronD, normalMap: apronN, normalScale: new THREE.Vector2(1.25, 1.25),
    color: 0xc8c0b4, roughness: 0.88, metalness: 0.02,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(CITY_PLAZA_OUTER_R + 18, CITY_PLAZA_OUTER_R + 18, 0.08, 44), apronMat);
  apron.position.set(CITY_PLAZA_CX, CITY_BASE_Y + 0.035, CITY_PLAZA_CZ);
  apron.receiveShadow = true;
  root.add(apron);

  const island = new THREE.Mesh(new THREE.CylinderGeometry(CITY_PLAZA_INNER_R, CITY_PLAZA_INNER_R + 0.4, CITY_CURB_H + 0.14, 36), plazaMat);
  island.position.set(CITY_PLAZA_CX, CITY_BASE_Y + (CITY_CURB_H - 0.04) * 0.5, CITY_PLAZA_CZ);
  island.receiveShadow = true;
  const fBasin = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.6, 0.9, 28), engravedPodiumMat);
  fBasin.position.set(CITY_PLAZA_CX, CITY_BASE_Y + CITY_CURB_H + 0.45, CITY_PLAZA_CZ);
  const fDisc = new THREE.PlaneGeometry(11.4, 11.4);
  fDisc.rotateX(-Math.PI * 0.5);
  const fWater = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.06, 28), fountainWater.material);
  fWater.position.set(CITY_PLAZA_CX, CITY_BASE_Y + CITY_CURB_H + 0.92, CITY_PLAZA_CZ);
  root.add(island, fBasin, fWater);
  colliders.addCircle(CITY_PLAZA_CX, CITY_PLAZA_CZ, 6.8, 1, CITY_BASE_Y, CITY_BASE_Y + 14);

  // === 8. REAL CC0 3D GLB ARCHITECTURAL BUILDINGS, ORNATE LANDMARKS, MULTI-TIER SKYLINE & RICH PROPS ===
  const procTowers = [[], [], [], []];
  const podiums = [];
  const crowns = [];
  const roofs = [];
  const parkingPads = [];
  const streetTreeSpots = [];
  const lampNodes = [];
  const placements = [];

  const benchAnchors = [];
  const busAnchors = [];
  const trafficAnchors = [];
  const trashAnchors = [];
  const planterAnchors = [];
  const urnAnchors = [];
  const kioskAnchors = [];
  const cafeTableAnchors = [];
  const umbrellaAnchors = [];
  const mailboxAnchors = [];
  const coneAnchors = [];
  const barrierAnchors = [];
  const lionAnchors = [];
  const atmKioskAnchors = [];
  const workerAnchors = [];

  const SKYSCRAPER_GLBS = [
    'glass_skyscraper_tower',
    'modern_office_skyscraper',
    'art_deco_skyscraper',
    'glass_office_building',
    'hotel_building',
    'flatiron_building',
    'new_york_city_building',
    'futuristic_skyscraper',
    'mid_rise_office_building',
    'modern_office_building',
  ];
  const ORNATE_APARTMENT_GLBS = [
    'parisian_apartment_building',
    'victorian_commercial_building',
    'art_deco_apartment_building',
    'italian_apartment_building',
    'indian_apartment_building',
    'townhouse_row',
    'brick_apartment_building',
    'modern_apartment_building',
    'realistic_city_building',
  ];
  const SHOP_GLBS = [
    'downtown_storefront_row',
    'indian_market_shop_row',
    'open_air_street_market',
    'supermarket_building',
    'convenience_store_building',
    'brick_bakery_shop',
    'restaurant_building',
    'modern_coffee_shop',
    'corner_cafe_building',
    'bookstore_storefront',
    'flower_shop_storefront',
    'pharmacy_store_building',
    'indian_kirana_grocery_shop',
    'modern_commercial_building',
  ];
  const CIVIC_GLBS = [
    'city_hall_building',
    'neoclassical_bank_building',
    'public_library_building',
    'natural_history_museum',
    'courthouse_building',
    'hospital_building',
    'modern_shopping_mall',
  ];

  // Signature Civic Gateway flanking the Grand Fountain Roundabout!
  placements.push(
    { model: 'city_hall_building', x: 1300, z: 54, ry: 0, targetH: 46, farVis: true },
    { model: 'neoclassical_bank_building', x: 1300, z: 306, ry: Math.PI, targetH: 32, farVis: true },
    { model: 'public_library_building', x: 1396, z: 108, ry: -Math.PI * 0.5, targetH: 28, farVis: true },
    { model: 'natural_history_museum', x: 1396, z: 252, ry: -Math.PI * 0.5, targetH: 34, farVis: true },
    { model: 'modern_coffee_shop', x: 1226, z: 118, ry: 0, targetH: 11, farVis: false },
    { model: 'corner_cafe_building', x: 1226, z: 242, ry: Math.PI, targetH: 15, farVis: false },
    { model: 'modern_gas_station', x: 1260, z: 392, ry: Math.PI * 0.5, targetH: 10, farVis: false },
    { model: 'modern_gas_station', x: 1260, z: -42, ry: Math.PI * 0.5, targetH: 10, farVis: false },
    // Iconic Skyline Spires visible across the entire 49 km² Horizon Metropolis!
    { model: 'town_clock_tower', x: 2580, z: 1280, ry: 0, targetH: 76, farVis: true },
    { model: 'television_tower', x: 3780, z: 220, ry: 0, targetH: 290, farVis: true },
    { model: 'futuristic_skyscraper', x: 3220, z: 420, ry: 0.3, targetH: 235, farVis: true },
    { model: 'flatiron_building', x: 3020, z: 760, ry: Math.PI * 0.25, targetH: 105, farVis: true },
    { model: 'courthouse_building', x: 4240, z: 860, ry: -Math.PI * 0.5, targetH: 48, farVis: true },
    { model: 'charminar_monument', x: 2580, z: 1680, ry: 0, targetH: 52, farVis: true },
    { model: 'lahore_fort_gate', x: 4920, z: 760, ry: Math.PI * 0.5, targetH: 42, farVis: true },
    // Central Park Waterfall Terrace, Carousel, Gazebos & Family Gardens!
    { model: 'victorian_bandstand', x: CITY_LAKE.cx + 120, z: CITY_LAKE.cz + CITY_LAKE.rz + 60, ry: 0, targetH: 12, farVis: false },
    { model: 'carousel', x: CITY_LAKE.cx - 210, z: CITY_LAKE.cz + CITY_LAKE.rz + 95, ry: 0, targetH: 15, farVis: false },
    { model: 'white_wooden_gazebo', x: CITY_LAKE.cx + 210, z: CITY_LAKE.cz + CITY_LAKE.rz + 95, ry: 0, targetH: 10, farVis: false },
    { model: 'wooden_garden_gazebo', x: CITY_LAKE.cx - 390, z: CITY_LAKE.cz, ry: 0, targetH: 10, farVis: false },
    { model: 'wooden_garden_gazebo', x: CITY_LAKE.cx + 390, z: CITY_LAKE.cz, ry: 0, targetH: 10, farVis: false },
    { model: 'childrens_playground_set', x: CITY_LAKE.cx - 360, z: CITY_LAKE.cz + 260, ry: 0.4, targetH: 7.5, farVis: false },
    { model: 'basketball_court', x: CITY_LAKE.cx + 360, z: CITY_LAKE.cz + 260, ry: 0, targetH: 5.2, farVis: false },
    { model: 'ashoka_pillar', x: CITY_LAKE.cx, z: CITY_LAKE.cz + CITY_LAKE.rz + 150, ry: 0, targetH: 20, farVis: true },
    { model: 'stone_archway', x: CITY_LAKE.cx, z: CITY_LAKE.cz + CITY_LAKE.rz + 210, ry: 0, targetH: 12, farVis: false },
    { model: 'stone_archway', x: CITY_LAKE.cx, z: wfZ + 28, ry: 0, targetH: 11, farVis: false },
    { model: 'wooden_pergola', x: CITY_LAKE.cx - 64, z: wfZ + 18, ry: 0, targetH: 5.6, farVis: false },
    { model: 'wooden_pergola', x: CITY_LAKE.cx + 64, z: wfZ + 18, ry: 0, targetH: 5.6, farVis: false },
    { model: 'rock_bubbling_fountain', x: CITY_LAKE.cx - 46, z: wfZ + 2, ry: 0, targetH: 4.5, farVis: false },
    { model: 'rock_bubbling_fountain', x: CITY_LAKE.cx + 46, z: wfZ + 2, ry: 0, targetH: 4.5, farVis: false },
    { model: 'greek_marble_column', x: CITY_LAKE.cx - 72, z: wfZ - 14, ry: 0, targetH: 12, farVis: false },
    { model: 'greek_marble_column', x: CITY_LAKE.cx + 72, z: wfZ - 14, ry: 0, targetH: 12, farVis: false },
    { model: 'greek_marble_column', x: CITY_LAKE.cx - 42, z: wfZ - 14, ry: 0, targetH: 12, farVis: false },
    { model: 'greek_marble_column', x: CITY_LAKE.cx + 42, z: wfZ - 14, ry: 0, targetH: 12, farVis: false },
  );

  const columnAnchors = [];
  const archwayAnchors = [];
  const pergolaAnchors = [];
  const picnicAnchors = [];
  const canopyAnchors = [];
  const courtyardTiles = [];
  const parkTiles = [];
  const gardenLawnPads = [];
  const terracottaPads = [];
  const CENTER_FEATURES = [
    'basketball_court', 'childrens_playground_set', 'wooden_garden_gazebo',
    'white_wooden_gazebo', 'rock_bubbling_fountain', 'ashoka_pillar',
    'wooden_pergola', 'pop_up_canopy_tent', 'park_grove',
  ];

  // Marble colonnade flanking Grand Gate Roundabout!
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    columnAnchors.push({ x: CITY_PLAZA_CX + Math.cos(a) * 52, z: CITY_PLAZA_CZ + Math.sin(a) * 52, ry: 0 });
  }
  // Lion statues & plaza urns flanking Grand Roundabout, Central Park Fountain & Waterfall Terrace!
  lionAnchors.push(
    { x: CITY_PLAZA_CX - 14, z: CITY_PLAZA_CZ - 16, ry: 0 },
    { x: CITY_PLAZA_CX + 14, z: CITY_PLAZA_CZ - 16, ry: 0 },
    { x: CITY_PLAZA_CX - 14, z: CITY_PLAZA_CZ + 16, ry: Math.PI },
    { x: CITY_PLAZA_CX + 14, z: CITY_PLAZA_CZ + 16, ry: Math.PI },
    { x: CITY_LAKE.cx - 18, z: CITY_LAKE.cz + CITY_LAKE.rz + 85, ry: Math.PI * 0.5 },
    { x: CITY_LAKE.cx + 18, z: CITY_LAKE.cz + CITY_LAKE.rz + 85, ry: -Math.PI * 0.5 },
    { x: CITY_LAKE.cx - 64, z: wfZ + 28, ry: 0 },
    { x: CITY_LAKE.cx + 64, z: wfZ + 28, ry: 0 },
  );
  // Central Park benches, picnic tables & urns ringing Fountain + Lake Promenade + Waterfall Terrace!
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fx = CITY_LAKE.cx + Math.cos(a) * 28;
    const fz = CITY_LAKE.cz + CITY_LAKE.rz + 85 + Math.sin(a) * 28;
    benchAnchors.push({ x: fx, z: fz, ry: Math.atan2(CITY_LAKE.cx - fx, (CITY_LAKE.cz + CITY_LAKE.rz + 85) - fz) });
    urnAnchors.push({ x: CITY_LAKE.cx + Math.cos(a + 0.39) * 32, z: CITY_LAKE.cz + CITY_LAKE.rz + 85 + Math.sin(a + 0.39) * 32, ry: 0 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const lx = CITY_LAKE.cx + Math.cos(a) * (CITY_LAKE.rx + 28);
    const lz = CITY_LAKE.cz + Math.sin(a) * (CITY_LAKE.rz + 28);
    benchAnchors.push({ x: lx, z: lz, ry: Math.atan2(CITY_LAKE.cx - lx, CITY_LAKE.cz - lz) });
    if (i % 2 === 0) picnicAnchors.push({ x: CITY_LAKE.cx + Math.cos(a + 0.2) * (CITY_LAKE.rx + 64), z: CITY_LAKE.cz + Math.sin(a + 0.2) * (CITY_LAKE.rz + 64), ry: a });
  }
  for (let ox of [-52, -26, 26, 52]) {
    benchAnchors.push({ x: CITY_LAKE.cx + ox, z: wfZ + 22, ry: Math.PI });
    urnAnchors.push({ x: CITY_LAKE.cx + ox, z: wfZ + 32, ry: 0 });
  }
  workerAnchors.push(
    { x: CITY_PLAZA_CX - 22, z: CITY_PLAZA_CZ + 32, ry: 0.4, model: 'traffic_police_officer' },
    { x: CITY_PLAZA_CX + 22, z: CITY_PLAZA_CZ - 32, ry: -2.4, model: 'street_vendor_with_fruit_cart' },
    { x: 1236, z: 128, ry: Math.PI * 0.5, model: 'barista_character' },
    { x: 1236, z: 234, ry: Math.PI * 0.5, model: 'street_sweeper_worker' },
    { x: CITY_LAKE.cx - 26, z: CITY_LAKE.cz + CITY_LAKE.rz + 96, ry: 0.9, model: 'street_vendor_with_fruit_cart', park: true },
    { x: CITY_LAKE.cx + 26, z: CITY_LAKE.cz + CITY_LAKE.rz + 96, ry: -0.9, model: 'barista_character', park: true },
    { x: CITY_LAKE.cx - 18, z: wfZ + 18, ry: 0.2, model: 'street_sweeper_worker', park: true },
    { x: CITY_LAKE.cx + 18, z: wfZ + 18, ry: -0.2, model: 'street_vendor_with_fruit_cart', park: true },
    { x: 2580 - 28, z: 1680 + 18, ry: 0.5, model: 'shopkeeper_in_apron' },
    { x: 2580 + 28, z: 1680 - 18, ry: -1.1, model: 'street_vendor_with_fruit_cart' },
  );
  // Rich Central Park, Lake Promenade, Waterfall Terrace & Riverbank walking paths!
  walkSegments.push(
    { ax: CITY_LAKE.cx - 220, az: CITY_LAKE.cz + CITY_LAKE.rz + 85, bx: CITY_LAKE.cx + 220, bz: CITY_LAKE.cz + CITY_LAKE.rz + 85, park: true },
    { ax: CITY_LAKE.cx - 140, az: CITY_LAKE.cz + CITY_LAKE.rz + 42, bx: CITY_LAKE.cx + 140, bz: CITY_LAKE.cz + CITY_LAKE.rz + 42, park: true },
    { ax: CITY_LAKE.cx - 180, az: CITY_LAKE.cz + CITY_LAKE.rz + 130, bx: CITY_LAKE.cx + 180, bz: CITY_LAKE.cz + CITY_LAKE.rz + 130, park: true },
    { ax: CITY_LAKE.cx - 340, az: CENTRAL_PARK.z0 + 40, bx: CITY_LAKE.cx - 340, bz: CENTRAL_PARK.z1 - 40, park: true },
    { ax: CITY_LAKE.cx + 340, az: CENTRAL_PARK.z0 + 40, bx: CITY_LAKE.cx + 340, bz: CENTRAL_PARK.z1 - 40, park: true },
    { ax: CITY_LAKE.cx - 72, az: wfZ + 26, bx: CITY_LAKE.cx + 72, bz: wfZ + 26, park: true },
    { ax: CITY_LAKE.cx - 260, az: wfZ - 58, bx: CITY_LAKE.cx + 260, bz: wfZ - 58, park: true },
    { ax: 2480, az: 1680, bx: 2680, bz: 1680, park: false },
    { ax: 2580, az: 1580, bx: 2580, bz: 1780, park: false },
  );
  // Riverbank promenade walkers + riverside greenbelt trees!
  for (let z = CITY_MIN_Z + 120; z <= CITY_MAX_Z - 120; z += 220) {
    const rx = cityRiverCenterX(z), rw = cityRiverHalfWidth(z);
    walkSegments.push(
      { ax: rx - rw - 14, az: z - 90, bx: rx - rw - 14, bz: z + 90, park: false },
      { ax: rx + rw + 14, az: z - 90, bx: rx + rw + 14, bz: z + 90, park: false }
    );
    benchAnchors.push(
      { x: rx - rw - 18, z, ry: Math.PI * 0.5 },
      { x: rx + rw + 18, z, ry: -Math.PI * 0.5 }
    );
  }
  for (let z = CITY_MIN_Z + 80; z <= CITY_MAX_Z - 80; z += 74) {
    const rx = cityRiverCenterX(z), rw = cityRiverHalfWidth(z);
    streetTreeSpots.push(
      { x: rx - rw - 38, z, kind: Math.abs(Math.floor(z)) % 3, park: true },
      { x: rx + rw + 38, z, kind: (Math.abs(Math.floor(z)) + 1) % 3, park: true }
    );
  }

  // Trees along BOTH sides of every secondary mid-block street (much denser lush urban canopy!)
  for (const sz of CITY_SUB_ZS) {
    for (let x = CITY_ROAD_XS[0] + 34; x <= CITY_ROAD_XS[CITY_ROAD_XS.length - 1] - 34; x += 42) {
      if (x > CENTRAL_PARK.x0 && x < CENTRAL_PARK.x1 && sz > CENTRAL_PARK.z0 && sz < CENTRAL_PARK.z1) continue;
      if (Math.abs(x - cityRiverCenterX(sz)) < cityRiverHalfWidth(sz) + 60) continue;
      if (CITY_ROAD_XS.some((rx) => Math.abs(x - rx) < 28) || CITY_SUB_XS.some((sx) => Math.abs(x - sx) < 22)) continue;
      streetTreeSpots.push(
        { x, z: sz - CITY_SUB_ROAD_HALF - 4.4, kind: Math.abs(Math.floor(x + sz)) % 3, park: false },
        { x, z: sz + CITY_SUB_ROAD_HALF + 4.4, kind: Math.abs(Math.floor(x - sz)) % 3, park: false }
      );
    }
  }
  for (const sx of CITY_SUB_XS) {
    for (let z = CITY_ROAD_ZS[0] + 34; z <= CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1] - 34; z += 44) {
      if (sx > CENTRAL_PARK.x0 && sx < CENTRAL_PARK.x1 && z > CENTRAL_PARK.z0 && z < CENTRAL_PARK.z1) continue;
      if (Math.abs(sx - cityRiverCenterX(z)) < cityRiverHalfWidth(z) + 60) continue;
      if (CITY_ROAD_ZS.some((rz) => Math.abs(z - rz) < 28) || CITY_SUB_ZS.some((sz) => Math.abs(z - sz) < 22)) continue;
      streetTreeSpots.push(
        { x: sx - CITY_SUB_ROAD_HALF - 4.4, z, kind: Math.abs(Math.floor(sx + z)) % 3, park: false },
        { x: sx + CITY_SUB_ROAD_HALF + 4.4, z, kind: Math.abs(Math.floor(sx - z)) % 3, park: false }
      );
    }
  }

  // Trees on BOTH sides of East Jungle Gate connector road (x=7660..8220, z=180)!
  for (let x = 7680; x <= 8220; x += 28) {
    streetTreeSpots.push(
      { x, z: JUNGLE_GATE_Z - 17, kind: 0, park: false },
      { x, z: JUNGLE_GATE_Z + 17, kind: 2, park: false }
    );
  }

  // Lush EzTree groves in ALL plain outer grass grounds inside the city walls (+300 trees!)
  for (let i = 0; i < 720; i++) {
    const band = i % 4;
    let tx, tz;
    if (band === 0) { tx = CITY_MIN_X + 38 + hash2(i, 3) * 420; tz = CITY_MIN_Z + 50 + hash2(i, 7) * (cityD - 100); }
    else if (band === 1) { tx = CITY_MAX_X - 38 - hash2(i, 11) * 580; tz = CITY_MIN_Z + 50 + hash2(i, 13) * (cityD - 100); }
    else if (band === 2) { tx = CITY_MIN_X + 70 + hash2(i, 17) * (cityW - 140); tz = CITY_MIN_Z + 40 + hash2(i, 19) * 560; }
    else { tx = CITY_MIN_X + 70 + hash2(i, 23) * (cityW - 140); tz = CITY_MAX_Z - 40 - hash2(i, 29) * 580; }
    if (Math.hypot(tx - CITY_PLAZA_CX, tz - CITY_PLAZA_CZ) < 98) continue;
    if (Math.abs(tz - GATE_Z) < 36 && (tx < 1480 || tx > 7660)) continue;
    if (Math.abs(tx - cityRiverCenterX(tz)) < cityRiverHalfWidth(tz) + 40) continue;
    streetTreeSpots.push({ x: tx, z: tz, kind: i % 4, park: true });
  }

  // Build EVERY city block densely (4 clean corner quadrants around the new secondary cross-streets!)
  for (let ix = 0; ix < CITY_ROAD_XS.length - 1; ix++) {
    for (let iz = 0; iz < CITY_ROAD_ZS.length - 1; iz++) {
      const bx0 = CITY_ROAD_XS[ix] + CITY_ROAD_HALF + CITY_SIDEWALK_W;
      const bx1 = CITY_ROAD_XS[ix + 1] - CITY_ROAD_HALF - CITY_SIDEWALK_W;
      const bz0 = CITY_ROAD_ZS[iz] + CITY_ROAD_HALF + CITY_SIDEWALK_W;
      const bz1 = CITY_ROAD_ZS[iz + 1] - CITY_ROAD_HALF - CITY_SIDEWALK_W;
      const bw = bx1 - bx0, bd = bz1 - bz0;
      const cx = (bx0 + bx1) * 0.5, cz = (bz0 + bz1) * 0.5;
      const seed = ix * 41 + iz * 19;

      if (cx > CENTRAL_PARK.x0 && cx < CENTRAL_PARK.x1 && cz > CENTRAL_PARK.z0 && cz < CENTRAL_PARK.z1) continue;
      const rx = cityRiverCenterX(cz), rw = cityRiverHalfWidth(cz);
      if (Math.abs(cx - rx) < rw + 60) continue;

      const isDowntown = cx >= 2400 && cx <= 4660 && cz >= -140 && cz <= 1380;
      const isBazaar = cx >= 1480 && cx <= 3560 && cz > 760 && cz <= 2200;
      const isTech = cx > 5500;
      const isResidential = cz < -1400 || cz > 2100;

      // Rich organic variety across blocks (lush emerald garden lawns, sandstone courtyards, terracotta plazas, asphalt lots — NEVER a boring flat brown grid!)
      const blockKind = (ix * 3 + iz * 5) % 6;
      if (blockKind === 0 || blockKind === 3) gardenLawnPads.push({ x: cx, z: cz, w: bw - 8, d: bd - 8 });
      else if (blockKind === 1) terracottaPads.push({ x: cx, z: cz, w: bw - 10, d: bd - 10 });
      else if (blockKind === 2) courtyardTiles.push({ x: cx, z: cz, w: bw - 10, d: bd - 10 });
      else if (blockKind === 4) parkTiles.push({ x: cx, z: cz, w: bw - 12, d: bd - 12 });
      else parkingPads.push({ x: cx, z: cz, w: bw - 12, d: bd - 12 });

      // Lush inner courtyard garden trees & ornamental bushes inside every green / residential block!
      const innerCount = (blockKind === 0 || blockKind === 3 || isResidential) ? 6 : 2;
      for (let g = 0; g < innerCount; g++) {
        const ox = (hash2(seed + g, 11) - 0.5) * (bw * 0.62);
        const oz = (hash2(seed + g, 23) - 0.5) * (bd * 0.62);
        if (Math.abs(ox) < 16 || Math.abs(oz) < 16) continue;
        streetTreeSpots.push({ x: cx + ox, z: cz + oz, kind: (seed + g) % 4, park: true });
      }

      // Lush branching EzTree boulevard trees lining BOTH sides of every main road!
      const tStep = isDowntown ? 38 : 34;
      for (let x = bx0 + 24; x <= bx1 - 24; x += tStep) {
        if (Math.abs(x - cityRiverCenterX(bz0)) > cityRiverHalfWidth(bz0) + 46) streetTreeSpots.push({ x, z: bz0 - 3.3, kind: isBazaar ? 1 : (seed % 3) });
        if (Math.abs(x - cityRiverCenterX(bz1)) > cityRiverHalfWidth(bz1) + 46) streetTreeSpots.push({ x, z: bz1 + 3.3, kind: isDowntown ? 0 : ((seed + 1) % 3) });
        if (((Math.round(x) / tStep) | 0) % 2 === 0) lampNodes.push({ x: x + 16, z: bz0 - 4.4, ry: 0 });
      }
      for (let z = bz0 + 24; z <= bz1 - 24; z += tStep) {
        if (Math.abs(bx0 - cityRiverCenterX(z)) > cityRiverHalfWidth(z) + 46) streetTreeSpots.push({ x: bx0 - 3.3, z, kind: (seed + 2) % 3 });
        if (Math.abs(bx1 - cityRiverCenterX(z)) > cityRiverHalfWidth(z) + 46) streetTreeSpots.push({ x: bx1 + 3.3, z, kind: 0 });
      }

      // Rich street furniture & props on EVERY block!
      if ((ix + iz) % 2 === 0) {
        busAnchors.push({ x: cx - 38, z: bz0 - 2.8, ry: 0 });
        benchAnchors.push({ x: cx + 22, z: bz1 + 2.8, ry: Math.PI }, { x: bx0 - 2.8, z: cz, ry: Math.PI * 0.5 });
        trashAnchors.push({ x: cx - 32, z: bz0 - 2.5, ry: 0 }, { x: cx + 26, z: bz1 + 2.5, ry: 0 });
        planterAnchors.push({ x: bx0 + 18, z: bz0 - 2.6, ry: 0 }, { x: bx1 - 18, z: bz1 + 2.6, ry: 0 });
        mailboxAnchors.push({ x: bx0 + 48, z: bz0 - 2.9, ry: 0 });
        atmKioskAnchors.push({ x: cx + 44, z: bz0 - 2.6, ry: Math.PI });
      } else {
        kioskAnchors.push({ x: cx - 22, z: bz1 + 3.0, ry: Math.PI });
        benchAnchors.push({ x: cx + 32, z: bz0 - 2.8, ry: 0 });
        urnAnchors.push({ x: bx0 + 20, z: bz1 + 2.8, ry: 0 }, { x: bx1 - 20, z: bz0 - 2.8, ry: 0 });
        trashAnchors.push({ x: cx - 16, z: bz1 + 2.6, ry: 0 });
      }
      if (isBazaar || (ix + iz) % 3 === 1) {
        cafeTableAnchors.push({ x: cx - 8, z: bz0 - 3.2, ry: 0 }, { x: cx + 2, z: bz0 - 3.2, ry: 0.4 });
        umbrellaAnchors.push({ x: cx - 3, z: bz0 - 3.4, ry: 0 });
        workerAnchors.push(
          { x: cx - 14, z: bz1 + 2.8, ry: Math.PI * 0.5, model: 'street_vendor_with_fruit_cart' },
          { x: cx + 12, z: bz0 - 2.6, ry: 0, model: 'shopkeeper_in_apron' }
        );
      } else {
        workerAnchors.push(
          { x: bx0 + 26, z: bz0 - 2.8, ry: 0, model: 'street_sweeper_worker' },
          { x: cx + 32, z: bz0 - 2.8, ry: 0.3, model: 'barista_character' }
        );
      }
      if (ix % 2 === 1 && iz % 2 === 1) {
        const tx = bx0 - CITY_SIDEWALK_W - 1.5, tz = bz0 - CITY_SIDEWALK_W - 1.5;
        trafficAnchors.push({ x: tx, z: tz, ry: Math.PI * 0.25 });
        coneAnchors.push({ x: tx + 1.8, z: tz - 1.2, ry: 0 }, { x: tx + 2.8, z: tz - 1.8, ry: 0 });
        workerAnchors.push({ x: bx0 - 2.4, z: bz0 + 6, ry: Math.PI * 0.25, model: 'traffic_police_officer' });
        if ((ix + iz) % 4 === 0) barrierAnchors.push({ x: bx1 + 2.0, z: cz, ry: Math.PI * 0.5 });
      }

      // === 4 CLEAN QUADRANT PLOTS (respecting the new mid-block secondary cross-streets!) ===
      const qPositions = [
        [bx0 + bw * 0.25, bz0 + bd * 0.25, 0, 0],
        [bx0 + bw * 0.75, bz0 + bd * 0.25, 2, 0],
        [bx0 + bw * 0.25, bz0 + bd * 0.75, 0, 2],
        [bx0 + bw * 0.75, bz0 + bd * 0.75, 2, 2],
      ];
      for (const [tx, tz, gx, gz] of qPositions) {
        if (Math.abs(tx - cityRiverCenterX(tz)) < cityRiverHalfWidth(tz) + 46) continue;
        if (Math.hypot(tx - CITY_PLAZA_CX, tz - CITY_PLAZA_CZ) < 92) continue;

        // Place pocket parks/courts/gazebos on select quadrants so every district mixes buildings & greenery!
        if (gx === 2 && gz === 2 && (ix + iz) % 4 === 1) {
          const feat = CENTER_FEATURES[(seed + ix * 3 + iz * 5) % CENTER_FEATURES.length];
          walkSegments.push({ ax: tx - 38, az: tz, bx: tx + 38, bz: tz, park: feat === 'park_grove' });
          benchAnchors.push({ x: tx - 18, z: tz + 14, ry: Math.PI }, { x: tx + 18, z: tz - 14, ry: 0 });
          if (feat === 'park_grove') {
            for (let k = 0; k < 12; k++) {
              streetTreeSpots.push({
                x: tx + (hash2(seed + k, 3) - 0.5) * 76,
                z: tz + (hash2(k, seed + 7) - 0.5) * 76,
                kind: k % 4, park: true,
              });
            }
            picnicAnchors.push({ x: tx, z: tz, ry: 0.2 });
          } else if (feat === 'pop_up_canopy_tent') {
            for (const ox of [-20, 0, 20]) canopyAnchors.push({ x: tx + ox, z: tz, ry: 0 });
            workerAnchors.push({ x: tx, z: tz + 12, ry: 0, model: 'street_vendor_with_fruit_cart' });
          } else {
            const th = feat === 'ashoka_pillar' ? 16 : feat === 'childrens_playground_set' ? 7 : feat === 'basketball_court' ? 5.2 : feat === 'rock_bubbling_fountain' ? 4.8 : feat === 'wooden_pergola' ? 5.6 : 10;
            placements.push({ model: feat, x: tx, z: tz, ry: (seed % 4) * Math.PI * 0.5, targetH: th, farVis: false });
            for (const [ox, oz] of [[-28, -24], [28, -24], [-28, 24], [28, 24]]) {
              streetTreeSpots.push({ x: tx + ox, z: tz + oz, kind: Math.abs(seed + ox) % 3, park: true });
            }
            if (feat === 'wooden_garden_gazebo' || feat === 'white_wooden_gazebo') {
              archwayAnchors.push({ x: tx, z: tz + 26, ry: 0 });
            }
          }
          continue;
        }

        const r = hash2(tx * 0.13, tz * 0.13);
        const pickGlb = r < (isDowntown ? 0.88 : isBazaar ? 0.86 : 0.78);
        if (pickGlb) {
          if (isDowntown) {
            const pool = r < 0.54 ? SKYSCRAPER_GLBS : ORNATE_APARTMENT_GLBS;
            const model = pool[(seed + gx * 3 + gz * 7) % pool.length];
            const h = r < 0.54 ? (78 + hash2(tz, tx) * 118) : (36 + hash2(tx, tz) * 34);
            placements.push({ model, x: tx, z: tz, ry: (gx + gz) * Math.PI * 0.5, targetH: h, farVis: h > 54 });
          } else if (isBazaar) {
            const model = SHOP_GLBS[(seed + gx * 5 + gz * 2) % SHOP_GLBS.length];
            const h = model.includes('market') ? 14 : (15 + r * 9);
            placements.push({ model, x: tx, z: tz, ry: gz === 0 ? Math.PI : 0, targetH: h, farVis: false });
          } else if (isResidential) {
            const model = ORNATE_APARTMENT_GLBS[(seed + gx * 2 + gz * 5) % ORNATE_APARTMENT_GLBS.length];
            const h = 24 + hash2(tx, tz) * 28;
            placements.push({ model, x: tx, z: tz, ry: gz === 0 ? Math.PI : 0, targetH: h, farVis: h > 40 });
          } else if (isTech) {
            const pool = gx === 0 ? SKYSCRAPER_GLBS : CIVIC_GLBS;
            const model = pool[(seed + gx + gz * 3) % pool.length];
            const h = model.includes('mall') ? 30 : (42 + hash2(tz, tx) * 68);
            placements.push({ model, x: tx, z: tz, ry: gz === 0 ? Math.PI : 0, targetH: h, farVis: h > 44 });
          } else {
            const pool = (gx + gz) % 2 === 0 ? ORNATE_APARTMENT_GLBS : SHOP_GLBS;
            const model = pool[(seed + gx + gz * 3) % pool.length];
            const h = (gx + gz) % 2 === 0 ? (28 + r * 26) : (16 + r * 10);
            placements.push({ model, x: tx, z: tz, ry: gz === 0 ? Math.PI : 0, targetH: h, farVis: h > 40 });
          }
        } else {
          // Sculpted multi-tier engraved architectural fallback tower (NEVER a naked box!)
          const bH = (isDowntown ? 68 : isBazaar ? 22 : 32) + hash2(tx, tz) * (isDowntown ? 110 : 44);
          const bW = 48 + hash2(tz + 3, tx) * 44;
          const bD = 48 + hash2(tx + 9, tz) * 44;
          const fIdx = isDowntown ? (r < 0.72 ? 0 : 3) : (isBazaar ? 2 : 1);
          procTowers[fIdx].push({ x: tx, z: tz, w: bW, h: bH, d: bD });
          podiums.push({ x: tx, z: tz, w: bW + 5.5, h: Math.min(11, bH * 0.24), d: bD + 5.5 });
          crowns.push({ x: tx, y: CITY_BASE_Y + bH + 0.9, z: tz, w: bW + 3.2, h: 1.8, d: bD + 3.2 });
          roofs.push({ x: tx, y: CITY_BASE_Y + bH + 4.4, z: tz, w: bW * 0.60, h: 5.4 + r * 6, d: bD * 0.60 });
          colliders.addBox(tx, tz, (bW + 4) * 0.5, (bD + 4) * 0.5, 0, 1, CITY_BASE_Y, CITY_BASE_Y + bH + 2);
        }
        // Frame each quadrant plot with 2 lush street trees!
        streetTreeSpots.push(
          { x: tx - 38, z: tz - 34, kind: (seed + gx) % 3, park: true },
          { x: tx + 38, z: tz + 34, kind: (seed + gz + 1) % 3, park: true }
        );
      }
    }
  }

  // Lush 980-tree multi-species branching EzTree forest inside Metropolis Central Park!
  for (let i = 0; i < 980; i++) {
    const tx = CENTRAL_PARK.x0 + 28 + hash2(i, 17) * (CENTRAL_PARK.x1 - CENTRAL_PARK.x0 - 56);
    const tz = CENTRAL_PARK.z0 + 28 + hash2(i * 3, 29) * (CENTRAL_PARK.z1 - CENTRAL_PARK.z0 - 56);
    const dx = (tx - CITY_LAKE.cx) / (CITY_LAKE.rx + 48);
    const dz = (tz - CITY_LAKE.cz) / (CITY_LAKE.rz + 48);
    if (dx * dx + dz * dz < 1.0) continue;
    if (Math.hypot(tx - CITY_LAKE.cx, tz - (CITY_LAKE.cz + CITY_LAKE.rz + 85)) < 54) continue;
    if (Math.abs(tx - CITY_LAKE.cx) < 105 && tz > wfZ - 85 && tz < wfZ + 52) continue;
    if (Math.abs(tx - (CITY_LAKE.cx - 340)) < 18 || Math.abs(tx - (CITY_LAKE.cx + 340)) < 18) continue;
    streetTreeSpots.push({ x: tx, z: tz, kind: i % 4, park: true });
  }

  // === EMERALD WILDWOOD JUNGLE (outside Giant Jungle Gate x=8320..10720, 560+ branching EzTree trees!) ===
  if (world.jungleTrail) {
    const jt = world.jungleTrail;
    const jPos = [], jUv = [], jIdx = [];
    for (let i = 0; i < jt.sampleCount; i++) {
      const s = jt.samples[i];
      const hw = 6.8;
      jPos.push(s.pt.x - s.right.x * hw, CITY_BASE_Y + 0.12, s.pt.z - s.right.z * hw);
      jPos.push(s.pt.x + s.right.x * hw, CITY_BASE_Y + 0.12, s.pt.z + s.right.z * hw);
      jUv.push(0, i * 0.45, 1, i * 0.45);
      if (i % 10 === 0 && i > 4) {
        lampNodes.push({ x: s.pt.x + s.right.x * 8.4, z: s.pt.z + s.right.z * 8.4, ry: Math.atan2(s.right.x, s.right.z) });
      }
    }
    for (let i = 0; i < jt.sampleCount - 1; i++) {
      const a = i * 2;
      jIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const jGeo = new THREE.BufferGeometry();
    jGeo.setAttribute('position', new THREE.Float32BufferAttribute(jPos, 3));
    jGeo.setAttribute('uv', new THREE.Float32BufferAttribute(jUv, 2));
    jGeo.setIndex(jIdx);
    jGeo.computeVertexNormals();
    const jTrailMat = new THREE.MeshStandardMaterial({
      map: tex.gravelDiff, normalMap: tex.gravelNor, normalScale: new THREE.Vector2(1.0, 1.0),
      color: 0xc2aa86, roughness: 0.94,
    });
    const jTrailMesh = new THREE.Mesh(jGeo, jTrailMat);
    jTrailMesh.receiveShadow = true;
    root.add(jTrailMesh);
  }
  // Lush Emerald Wildwood Jungle: dense canopy flanking the safari trail + surrounding wildwood (~560 towering EzTrees!)
  if (world.jungleTrail) {
    const jt = world.jungleTrail;
    for (let i = 0; i < 340; i++) {
      const s = jt.samples[(i * 3) % jt.sampleCount];
      const side = i % 2 === 0 ? -1 : 1;
      const off = 14 + hash2(i * 5, 19) * 145;
      const tx = s.pt.x + s.right.x * side * off;
      const tz = s.pt.z + s.right.z * side * off;
      if (tx < JUNGLE_MIN_X + 35 || tx > JUNGLE_MAX_X - 35) continue;
      if (tx < JUNGLE_GATE_X + 75 && Math.abs(tz - JUNGLE_GATE_Z) < 32) continue;
      if (jt.findClosest(tx, tz).dist < 13.5) continue;
      streetTreeSpots.push({ x: tx, z: tz, kind: i % 4, park: true, jungle: true });
    }
  }
  for (let i = 0; i < 240; i++) {
    const jx = JUNGLE_MIN_X + 75 + hash2(i * 7, 13) * 2060;
    const jz = -1580 + hash2(i * 11, 31) * 3360;
    if (jx < JUNGLE_GATE_X + 85 && Math.abs(jz - JUNGLE_GATE_Z) < 38) continue;
    if (world.jungleTrail && world.jungleTrail.findClosest(jx, jz).dist < 14.5) continue;
    streetTreeSpots.push({ x: jx, z: jz, kind: i % 4, park: true, jungle: true });
  }

  // Emit interlocking PBR tile & plaza-brick courtyard ground slabs (ZERO bare untextured blocks!)
  const tileGroundMat = makePaverMat(34, 34);
  const brickGroundMat = plazaMat;
  const emitGroundPads = (arr, mat, yOff) => {
    if (!arr.length) return;
    const gInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.09, 1), mat, arr.length);
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      tmp.position.set(p.x, CITY_BASE_Y + yOff, p.z);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(p.w, 1, p.d);
      tmp.updateMatrix();
      gInst.setMatrixAt(i, tmp.matrix);
    }
    gInst.receiveShadow = true;
    gInst.instanceMatrix.needsUpdate = true; gInst.computeBoundingSphere();
    root.add(gInst);
  };
  emitGroundPads(courtyardTiles, tileGroundMat, 0.055);
  emitGroundPads(parkTiles, brickGroundMat, 0.06);
  emitGroundPads(parkingPads, parkingMat, 0.06);
  const gardenBlockMat = makeEngravedGrassMat(22, 22);
  const terracottaD = tex.plazaDiff.clone(); terracottaD.repeat.set(16, 16); terracottaD.needsUpdate = true;
  const terracottaN = tex.plazaNor.clone(); terracottaN.repeat.set(16, 16); terracottaN.needsUpdate = true;
  const terracottaMat = new THREE.MeshStandardMaterial({
    map: terracottaD, normalMap: terracottaN, normalScale: new THREE.Vector2(1.2, 1.2),
    color: 0xb97c5e, roughness: 0.88, metalness: 0.02,
  });
  emitGroundPads(gardenLawnPads, gardenBlockMat, 0.058);
  emitGroundPads(terracottaPads, terracottaMat, 0.057);

  // Emit sculpted multi-tier engraved fallback towers (podium + recessed shaft + crown + penthouse!)
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  for (let f = 0; f < procTowers.length; f++) {
    const list = procTowers[f];
    if (!list.length) continue;
    const inst = new THREE.InstancedMesh(unitBox, procTowerMats[f], list.length);
    inst.receiveShadow = true;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      tmp.position.set(b.x, CITY_BASE_Y + b.h * 0.5, b.z);
      tmp.rotation.set(0, 0, 0); tmp.scale.set(b.w, b.h, b.d); tmp.updateMatrix();
      inst.setMatrixAt(i, tmp.matrix);
      const tone = 0.86 + hash2(b.x, b.z) * 0.22;
      color.setRGB(tone, tone * (f === 0 ? 1.04 : 1.0), tone * (f === 0 ? 1.08 : 0.96));
      inst.setColorAt(i, color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  }
  const emitBoxes = (arr, mat, yCalc = (b) => b.y, colorize = false) => {
    if (!arr.length) return;
    const inst = new THREE.InstancedMesh(unitBox, mat, arr.length);
    for (let i = 0; i < arr.length; i++) {
      const r = arr[i];
      tmp.position.set(r.x, yCalc(r), r.z); tmp.rotation.set(0, 0, 0); tmp.scale.set(r.w, r.h, r.d);
      tmp.updateMatrix(); inst.setMatrixAt(i, tmp.matrix);
      if (colorize) {
        const pick = (i + Math.abs(Math.floor(r.x))) % 5;
        if (pick === 0) color.setHex(0x8896a5);       // brushed slate
        else if (pick === 1) color.setHex(0xa8644c);  // terracotta roof
        else if (pick === 2) color.setHex(0x4c827b);  // copper/pool-deck green
        else if (pick === 3) color.setHex(0xb8aea0);  // warm limestone
        else color.setHex(0x526b88);                  // steel blue glass roof
        inst.setColorAt(i, color);
      }
    }
    inst.receiveShadow = true; inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    root.add(inst);
  };
  emitBoxes(podiums, engravedPodiumMat, (b) => CITY_BASE_Y + b.h * 0.5);
  emitBoxes(crowns, engravedPodiumMat);
  emitBoxes(roofs, roofMat, (b) => b.y, true);

  // Instanced LED streetlamps across entire 49 km² grid (~3 draw calls!)
  const lampPoleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 5), steelMat, lampNodes.length);
  const lampArmInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 2.2), steelMat, lampNodes.length);
  const lampBulbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.18, 0.8), lampGlowMat, lampNodes.length);
  for (let i = 0; i < lampNodes.length; i++) {
    const ln = lampNodes[i];
    tmp.position.set(ln.x, CITY_BASE_Y + CITY_CURB_H + 3.8, ln.z);
    tmp.rotation.set(0, ln.ry, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    lampPoleInst.setMatrixAt(i, tmp.matrix);
    const ox = Math.sin(ln.ry) * 1.0, oz = Math.cos(ln.ry) * 1.0;
    tmp.position.set(ln.x + ox, CITY_BASE_Y + CITY_CURB_H + 7.55, ln.z + oz); tmp.updateMatrix();
    lampArmInst.setMatrixAt(i, tmp.matrix);
    tmp.position.set(ln.x + ox * 1.75, CITY_BASE_Y + CITY_CURB_H + 7.42, ln.z + oz * 1.75); tmp.updateMatrix();
    lampBulbInst.setMatrixAt(i, tmp.matrix);
  }
  [lampPoleInst, lampArmInst, lampBulbInst].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); root.add(m); });

  // === 9. REAL BRANCHING EzTree CITY & CENTRAL PARK TREES (chunk-streamed!) ===
  const streamedChunks = [];
  if (treeAssets && treeAssets.oakLarge) {
    const treeList = [
      { asset: treeAssets.oakLarge, kind: 'oak' },
      { asset: treeAssets.aspenMed, kind: 'aspen' },
      { asset: treeAssets.pineMed, kind: 'pine' },
      { asset: treeAssets.bush1, kind: 'bush' },
    ];
    const CELL = 820;
    const buckets = new Map();
    for (let i = 0; i < streetTreeSpots.length; i++) {
      const sp = streetTreeSpots[i];
      const cx = Math.floor(sp.x / CELL), cz = Math.floor(sp.z / CELL);
      const tIdx = ((Math.abs(Math.floor(sp.park ? sp.kind : (sp.kind % 3)))) % 4);
      const key = `${cx},${cz},${tIdx}`;
      let arr = buckets.get(key);
      if (!arr) { arr = { cx, cz, tIdx, items: [] }; buckets.set(key, arr); }
      arr.items.push(sp);
      if (tIdx !== 3) colliders.addCircle(sp.x, sp.z, 0.55, 0, CITY_BASE_Y, CITY_BASE_Y + 14);
    }
    for (const b of buckets.values()) {
      const t = treeList[((b.tIdx % treeList.length) + treeList.length) % treeList.length];
      const cg = new THREE.Group();
      const bInst = new THREE.InstancedMesh(t.asset.bGeo, t.asset.barkMat, b.items.length);
      const lInst = new THREE.InstancedMesh(t.asset.lGeo, t.asset.leafMat, b.items.length);
      for (let i = 0; i < b.items.length; i++) {
        const sp = b.items[i];
        const sc = sp.jungle ? (1.08 + hash2(sp.x, sp.z) * 0.92) : (sp.park ? (0.85 + hash2(sp.x, sp.z) * 0.72) : (0.72 + hash2(sp.x, sp.z) * 0.34));
        tmp.position.set(sp.x, CITY_BASE_Y + (sp.park ? 0.08 : CITY_CURB_H - 0.12), sp.z);
        tmp.rotation.set(0, hash2(sp.z, sp.x) * 6.28, 0);
        tmp.scale.setScalar(sc);
        tmp.updateMatrix();
        bInst.setMatrixAt(i, tmp.matrix);
        lInst.setMatrixAt(i, tmp.matrix);
        if (t.kind === 'aspen') {
          const gold = hash2(sp.x * 3, sp.z) < 0.42;
          color.setRGB(gold ? 1.08 : 0.85, gold ? 0.84 : 0.96, gold ? 0.38 : 0.65);
        } else {
          const q = 0.76 + hash2(sp.z, sp.x) * 0.28;
          color.setRGB(0.84 * q, 0.96 * q, 0.72 * q);
        }
        lInst.setColorAt(i, color);
      }
      bInst.instanceMatrix.needsUpdate = true; lInst.instanceMatrix.needsUpdate = true;
      if (lInst.instanceColor) lInst.instanceColor.needsUpdate = true;
      bInst.computeBoundingSphere(); lInst.computeBoundingSphere();
      cg.add(bInst, lInst);
      root.add(cg);
      streamedChunks.push({ g: cg, x: (b.cx + 0.5) * CELL, z: (b.cz + 0.5) * CELL, maxD2: 780 * 780, isTree: true });
    }
  }

  // === 9B. GOOGLE-EARTH TOP-DOWN TREE CANOPY LAYER (1 draw call, visible ONLY on Satellite Map!) ===
  let mapCanopyMesh = null;
  {
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 128; cCanvas.height = 128;
    const cc = cCanvas.getContext('2d');
    // Soft organic shadow halo underneath crown
    const sh = cc.createRadialGradient(68, 70, 10, 68, 70, 56);
    sh.addColorStop(0, 'rgba(10, 24, 12, 0.55)');
    sh.addColorStop(1, 'rgba(10, 24, 12, 0.0)');
    cc.fillStyle = sh; cc.beginPath(); cc.arc(68, 70, 56, 0, Math.PI * 2); cc.fill();
    // Multi-lobe bright sunlit photographic leafy crown (white-tinted palette avoids dark-on-dark squaring!)
    const lobes = [
      [62, 60, 38, '#58a63c'], [42, 52, 27, '#64b846'], [82, 54, 26, '#4c9634'],
      [48, 78, 25, '#4b9232'], [80, 76, 25, '#3e7f28'], [62, 40, 24, '#70c44e'],
      [54, 48, 19, '#84d15b'], [68, 56, 17, '#92da66'], [40, 66, 17, '#5aa83c'],
    ];
    for (const [lx, ly, lr, col] of lobes) {
      const g = cc.createRadialGradient(lx - lr * 0.25, ly - lr * 0.25, lr * 0.08, lx, ly, lr);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(68, 134, 48, 0.90)');
      cc.fillStyle = g;
      cc.beginPath(); cc.arc(lx, ly, lr, 0, Math.PI * 2); cc.fill();
    }
    const canopyTex = new THREE.CanvasTexture(cCanvas);
    canopyTex.colorSpace = THREE.SRGBColorSpace;
    const extraCount = Array.isArray(extraCanopySpots) ? extraCanopySpots.length : 0;
    const totalCanopy = streetTreeSpots.length + extraCount;
    if (totalCanopy > 0) {
      const discGeo = new THREE.PlaneGeometry(1, 1);
      discGeo.rotateX(-Math.PI * 0.5);
      const discMat = new THREE.MeshBasicMaterial({
        map: canopyTex, alphaTest: 0.16, transparent: true, depthWrite: false,
      });
      mapCanopyMesh = new THREE.InstancedMesh(discGeo, discMat, totalCanopy);
      const canopyPalette = [0xffffff, 0xeefad8, 0xd8f4be, 0xe8f9dc, 0xfff0aa, 0xe8d87a];
      let ci = 0;
      for (let i = 0; i < streetTreeSpots.length; i++) {
        const sp = streetTreeSpots[i];
        const dia = sp.jungle ? (38 + hash2(sp.x, sp.z) * 20) : (sp.park ? (28 + hash2(sp.x, sp.z) * 16) : (23 + hash2(sp.x, sp.z) * 9));
        tmp.position.set(sp.x, CITY_BASE_Y + 10.5 + (i % 5) * 0.25, sp.z);
        tmp.rotation.set(0, hash2(sp.z, sp.x) * 6.28, 0);
        tmp.scale.set(dia, 1, dia);
        tmp.updateMatrix();
        mapCanopyMesh.setMatrixAt(ci, tmp.matrix);
        const cPick = (sp.kind === 1 && hash2(sp.x * 3, sp.z) < 0.35) ? 5 : (Math.abs(Math.floor(sp.x * 0.1 + sp.z * 0.1)) % 5);
        color.setHex(canopyPalette[cPick]);
        mapCanopyMesh.setColorAt(ci, color);
        ci++;
      }
      if (extraCanopySpots) {
        for (let i = 0; i < extraCanopySpots.length; i++) {
          const mp = extraCanopySpots[i];
          const dia = (mp.r || 5.2) * 2.5;
          tmp.position.set(mp.x, 62, mp.z);
          tmp.rotation.set(0, i * 1.37, 0);
          tmp.scale.set(dia, 1, dia);
          tmp.updateMatrix();
          mapCanopyMesh.setMatrixAt(ci, tmp.matrix);
          color.setHex(canopyPalette[i % 4]);
          mapCanopyMesh.setColorAt(ci, color);
          ci++;
        }
      }
      mapCanopyMesh.instanceMatrix.needsUpdate = true;
      if (mapCanopyMesh.instanceColor) mapCanopyMesh.instanceColor.needsUpdate = true;
      mapCanopyMesh.computeBoundingSphere();
      mapCanopyMesh.visible = false; // Zero cost during normal driving!
      root.add(mapCanopyMesh);
    }
  }

  // === 10. LOAD ALL REAL CC0 3D GLB BUILDINGS, ORNATE LANDMARKS, FOUNTAINS & PROPS ===
  const PROP_NAMES = [
    'stone_garden_fountain', 'bus_stop_shelter', 'wooden_park_bench', 'three_lamp_traffic_light',
    'galvanized_metal_trash_can', 'concrete_cube_planter', 'concrete_garden_urn_planter',
    'street_food_kiosk', 'cafe_bistro_table', 'patio_umbrella', 'rural_metal_mailbox',
    'orange_traffic_cone', 'concrete_jersey_barrier', 'stone_lion_garden_statue',
    'self_service_touchscreen_kiosk', 'greek_marble_column', 'stone_archway',
    'wooden_pergola', 'outdoor_wooden_picnic_table', 'pop_up_canopy_tent',
  ];

  async function loadCityModels(gltfLoader) {
    const uniqueModels = [...new Set([...placements.map((p) => p.model), ...PROP_NAMES])];
    const cache = new Map();
    await Promise.all(uniqueModels.map(async (name) => {
      try {
        const gltf = await new Promise((res, rej) => gltfLoader.load(`./models/city/${name}.glb`, res, undefined, rej));
        const sc = gltf.scene;
        const isGlassTower = name.includes('glass_') || name.includes('office_skyscraper') || name.includes('modern_office') || name.includes('futuristic_');
        const isProp = PROP_NAMES.includes(name);
        sc.traverse((o) => {
          if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) return;
          o.material.envMapIntensity = isGlassTower ? 1.50 : 0.88;
          if (isGlassTower) {
            o.material.roughness = Math.min(0.42, o.material.roughness || 0.32);
            o.material.metalness = Math.max(0.42, o.material.metalness || 0.45);
          }
          if (!isProp && o.material.map) {
            o.material.emissiveMap = o.material.map;
            o.material.emissive = new THREE.Color(isGlassTower ? 0xaad4ff : 0xffd28c);
            o.material.emissiveIntensity = 0.0;
            glassEmissiveMats.push(o.material);
          }
        });
        sc.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(sc);
        const sz = new THREE.Vector3(); box.getSize(sz);
        const ctr = new THREE.Vector3(); box.getCenter(ctr);
        cache.set(name, { scene: sc, size: sz, center: ctr, minY: box.min.y });
      } catch (e) { console.warn('City model skipped:', name, e); }
    }));

    // Real CC0 3D Buildings (chunk-streamed for smooth FPS & rich satellite map view!)
    for (const p of placements) {
      const tpl = cache.get(p.model);
      if (!tpl) continue;
      const obj = tpl.scene.clone(true);
      const s = p.targetH / Math.max(0.1, tpl.size.y);
      obj.scale.set(s, s, s);
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
      const holder = new THREE.Group();
      holder.position.set(p.x, 0, p.z);
      holder.rotation.y = p.ry;
      obj.position.set(-tpl.center.x * s, CITY_BASE_Y + CITY_CURB_H - tpl.minY * s - 0.06, -tpl.center.z * s);
      holder.add(obj);
      root.add(holder);
      streamedChunks.push({ g: holder, x: p.x, z: p.z, maxD2: (p.farVis ? 3400 : 880) ** 2, isMajor: p.farVis, isBuilding: true });
      colliders.addBox(p.x, p.z, Math.max(2.5, tpl.size.x * s * 0.48), Math.max(2.5, tpl.size.z * s * 0.48), p.ry, 1, CITY_BASE_Y, CITY_BASE_Y + p.targetH + 2);
    }

    // Twin Hero Fountains (always visible!)
    const fTpl = cache.get('stone_garden_fountain');
    if (fTpl) {
      for (const [fx, fz, fh] of [[CITY_PLAZA_CX, CITY_PLAZA_CZ, 12.0], [CITY_LAKE.cx, CITY_LAKE.cz + CITY_LAKE.rz + 85, 11.0]]) {
        const f = fTpl.scene.clone(true);
        const s = fh / Math.max(0.1, fTpl.size.y);
        f.scale.set(s, s, s);
        f.position.set(fx - fTpl.center.x * s, CITY_BASE_Y + CITY_CURB_H - fTpl.minY * s, fz - fTpl.center.z * s);
        f.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        root.add(f);
      }
    }

    const placeProps = (name, list, h, dist) => {
      const tpl = cache.get(name); if (!tpl || !list.length) return;
      const s = h / Math.max(0.1, tpl.size.y);
      for (const a of list) {
        const g = new THREE.Group();
        g.position.set(a.x, 0, a.z); g.rotation.y = a.ry || 0;
        const m = tpl.scene.clone(true);
        m.scale.set(s, s, s);
        m.position.set(-tpl.center.x * s, CITY_BASE_Y + CITY_CURB_H - tpl.minY * s, -tpl.center.z * s);
        g.add(m); root.add(g);
        streamedChunks.push({ g, x: a.x, z: a.z, maxD2: dist * dist });
      }
    };

    placeProps('bus_stop_shelter', busAnchors, 3.4, 340);
    placeProps('wooden_park_bench', benchAnchors, 1.05, 220);
    placeProps('three_lamp_traffic_light', trafficAnchors, 5.4, 320);
    placeProps('galvanized_metal_trash_can', trashAnchors, 0.96, 175);
    placeProps('concrete_cube_planter', planterAnchors, 1.15, 200);
    placeProps('concrete_garden_urn_planter', urnAnchors, 1.35, 210);
    placeProps('street_food_kiosk', kioskAnchors, 3.2, 260);
    placeProps('cafe_bistro_table', cafeTableAnchors, 0.92, 180);
    placeProps('patio_umbrella', umbrellaAnchors, 2.75, 220);
    placeProps('rural_metal_mailbox', mailboxAnchors, 1.28, 165);
    placeProps('orange_traffic_cone', coneAnchors, 0.78, 160);
    placeProps('concrete_jersey_barrier', barrierAnchors, 1.12, 200);
    placeProps('stone_lion_garden_statue', lionAnchors, 2.8, 300);
    placeProps('self_service_touchscreen_kiosk', atmKioskAnchors, 2.1, 180);
    placeProps('greek_marble_column', columnAnchors, 10.5, 420);
    placeProps('stone_archway', archwayAnchors, 10.5, 420);
    placeProps('wooden_pergola', pergolaAnchors, 5.2, 340);
    placeProps('outdoor_wooden_picnic_table', picnicAnchors, 1.0, 240);
    placeProps('pop_up_canopy_tent', canopyAnchors, 3.4, 320);
  }

  let forceAllVisible = false;
  let lastFogDensity = 0.00032;
  let lastCull = -1e9, lastX = 1e9, lastZ = 1e9;
  let distMult = 1.0;
  return {
    root,
    loadCityModels,
    pedestrianAnchors: { benches: benchAnchors, workers: workerAnchors, walkSegments },
    setDistMult(m) { distMult = Math.max(0.45, Math.min(2.0, m || 1.0)); lastCull = -1e9; },
    // Reveal real buildings + photorealistic 1-draw-call leaf-crown canopy layer for crisp Google-Earth World Map!
    setMapOverviewMode(on) {
      forceAllVisible = !!on;
      if (mapCanopyMesh) mapCanopyMesh.visible = forceAllVisible;
      for (let i = 0; i < borderHills.length; i++) borderHills[i].visible = !forceAllVisible;
      for (let i = 0; i < waterShaders.length; i++) {
        waterShaders[i].uniforms.uFogDensity.value = forceAllVisible ? 0.000010 : lastFogDensity;
      }
      if (forceAllVisible) {
        for (let i = 0; i < streamedChunks.length; i++) {
          const c = streamedChunks[i];
          if (c.isBuilding) c.g.visible = true;
          else if (c.isTree) c.g.visible = false;
        }
      } else {
        lastCull = -1e9;
      }
    },
    update(dt, time, preset, camPos) {
      const isNight = !!preset.isNight;
      const isSunset = preset.id === 'sunset';
      lampGlowMat.emissiveIntensity = isNight ? 4.4 : isSunset ? 2.2 : 0.65;
      const winGlow = isNight ? 0.70 : isSunset ? 0.28 : 0.0;
      for (let i = 0; i < glassEmissiveMats.length; i++) glassEmissiveMats[i].emissiveIntensity = winGlow;
      wfUniforms.uTime.value = time;

      lastFogDensity = Math.min(0.00048, preset.fogDensity || 0.00032);
      const sunDir = sky ? sky.getSunDirection() : null;
      for (let i = 0; i < waterShaders.length; i++) {
        waterShaders[i].update(time, preset, sunDir);
      }

      if (!forceAllVisible && camPos && streamedChunks.length) {
        const cx = camPos.x, cz = camPos.z;
        const dm2 = distMult * distMult;
        const jumped = (cx - lastX) ** 2 + (cz - lastZ) ** 2 > 80 * 80;
        if (jumped || time - lastCull > 0.30) {
          lastCull = time; lastX = cx; lastZ = cz;
          for (let i = 0; i < streamedChunks.length; i++) {
            const c = streamedChunks[i];
            c.g.visible = ((c.x - cx) ** 2 + (c.z - cz) ** 2) < c.maxD2 * dm2;
          }
        }
      }
    },
  };
}
