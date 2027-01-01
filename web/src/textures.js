import { THREE } from '../assets/vendor.js';
import { hash2, valueNoise } from './worldData.js';

function loadTex(loader, url, { srgb = false, repeatX = 1, repeatY = 1, aniso = 4 } = {}) {
  return new Promise((resolve) => {
    loader.load(
      url,
      (tex) => {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.anisotropy = aniso;
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : '';
        resolve(tex);
      },
      undefined,
      () => {
        const c = document.createElement('canvas');
        c.width = 4; c.height = 4;
        const ctx = c.getContext('2d');
        ctx.fillStyle = srgb ? '#808080' : '#8080ff';
        ctx.fillRect(0, 0, 4, 4);
        const fb = new THREE.CanvasTexture(c);
        fb.wrapS = fb.wrapT = THREE.RepeatWrapping;
        resolve(fb);
      }
    );
  });
}

function makeRoadMaps(diffImg, roughImg, aniso) {
  const W = 1024;
  const H = 1024;
  const dc = document.createElement('canvas');
  dc.width = W; dc.height = H;
  const dctx = dc.getContext('2d');
  if (diffImg) {
    dctx.drawImage(diffImg, 0, 0, 512, 512);
    dctx.drawImage(diffImg, 512, 0, 512, 512);
    dctx.drawImage(diffImg, 0, 512, 512, 512);
    dctx.drawImage(diffImg, 512, 512, 512, 512);
  } else {
    dctx.fillStyle = '#363a42';
    dctx.fillRect(0, 0, W, H);
  }

  const rc = document.createElement('canvas');
  rc.width = W; rc.height = H;
  const rctx = rc.getContext('2d');
  if (roughImg) {
    rctx.drawImage(roughImg, 0, 0, 512, 512);
    rctx.drawImage(roughImg, 512, 0, 512, 512);
    rctx.drawImage(roughImg, 0, 512, 512, 512);
    rctx.drawImage(roughImg, 512, 512, 512, 512);
  } else {
    rctx.fillStyle = '#c8c8c8';
    rctx.fillRect(0, 0, W, H);
  }

  const dData = dctx.getImageData(0, 0, W, H);
  const rData = rctx.getImageData(0, 0, W, H);
  const dp = dData.data;
  const rp = rData.data;
  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const idx = (y * W + x) * 4;
      const macro = valueNoise(u * 12, v * 12);
      // Darkened tire wear tracks inside both lanes
      const track = Math.min(1,
        Math.exp(-(((u - 0.23) * 18) ** 2)) +
        Math.exp(-(((u - 0.37) * 18) ** 2)) +
        Math.exp(-(((u - 0.63) * 18) ** 2)) +
        Math.exp(-(((u - 0.77) * 18) ** 2)));
      const shoulder = Math.max(0, 1 - Math.min(u, 1 - u) / 0.088) ** 1.6;
      const tone = 0.50 + macro * 0.13 - track * 0.11;
      let r = dp[idx] * tone;
      let g = dp[idx + 1] * tone;
      let b = dp[idx + 2] * tone * 1.03;
      r = r * (1 - shoulder * 0.62) + 114 * shoulder * 0.62;
      g = g * (1 - shoulder * 0.62) + 106 * shoulder * 0.62;
      b = b * (1 - shoulder * 0.62) + 88 * shoulder * 0.62;
      dp[idx] = Math.max(0, Math.min(255, r));
      dp[idx + 1] = Math.max(0, Math.min(255, g));
      dp[idx + 2] = Math.max(0, Math.min(255, b));
      const rv = Math.max(152, Math.min(248, 178 + (rp[idx] - 128) * 0.42 - track * 24 + shoulder * 38));
      rp[idx] = rp[idx + 1] = rp[idx + 2] = rv;
    }
  }
  dctx.putImageData(dData, 0, 0);
  rctx.putImageData(rData, 0, 0);

  // Subtle asphalt tar cracks
  dctx.strokeStyle = 'rgba(18, 20, 24, 0.50)';
  dctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    let cx = 120 + hash2(i, 3) * 784;
    let cy = hash2(i, 9) * H;
    dctx.beginPath();
    dctx.moveTo(cx, cy);
    for (let s = 0; s < 14; s++) {
      cx += (hash2(i * 17 + s, 5) - 0.5) * 34;
      cy += 18 + hash2(i * 13 + s, 2) * 26;
      dctx.lineTo(cx, cy);
    }
    dctx.stroke();
  }

  // Crisp white shoulder lines
  dctx.fillStyle = 'rgba(232, 236, 242, 0.88)';
  dctx.fillRect(Math.round(W * 0.068), 0, 14, H);
  dctx.fillRect(Math.round(W * 0.932) - 14, 0, 14, H);

  // Double yellow centerline (solid + dashed passing zone feel)
  dctx.fillStyle = 'rgba(235, 184, 52, 0.90)';
  dctx.fillRect(W / 2 - 19, 0, 12, H);
  for (let y = 0; y < H; y += 128) {
    dctx.fillRect(W / 2 + 7, y + 12, 12, 74);
  }

  const roadMap = new THREE.CanvasTexture(dc);
  roadMap.wrapS = roadMap.wrapT = THREE.RepeatWrapping;
  roadMap.anisotropy = aniso;
  roadMap.colorSpace = THREE.SRGBColorSpace;

  const roadRough = new THREE.CanvasTexture(rc);
  roadRough.wrapS = roadRough.wrapT = THREE.RepeatWrapping;
  roadRough.anisotropy = aniso;
  return { roadMap, roadRough };
}

function makeSignTexture(kind, line1, line2 = '') {
  const c = document.createElement('canvas');
  c.width = kind === 'fuel' ? 1024 : 512;
  c.height = kind === 'fuel' ? 96 : 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  if (kind === 'speed') {
    c.width = 256; c.height = 256;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(128, 128, 112, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(128, 128, 100, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 104px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(line1, 128, 134);
  } else if (kind === 'chevron') {
    c.width = 256; c.height = 256;
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(8, 36, 240, 184);
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 10; ctx.strokeRect(14, 42, 228, 172);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(96, 48); ctx.lineTo(176, 128); ctx.lineTo(96, 208);
    ctx.lineTo(148, 208); ctx.lineTo(228, 128); ctx.lineTo(148, 48);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'highway') {
    ctx.fillStyle = '#0f5132'; ctx.fillRect(0, 20, 512, 216);
    ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 10; ctx.strokeRect(14, 34, 484, 188);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(line1, 256, 114);
    ctx.font = 'bold 34px sans-serif'; ctx.fillStyle = '#d1fae5';
    ctx.fillText(line2, 256, 174);
  } else if (kind === 'brown') {
    ctx.fillStyle = '#5c3a21'; ctx.fillRect(0, 20, 512, 216);
    ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 10; ctx.strokeRect(14, 34, 484, 188);
    ctx.fillStyle = '#fef3c7'; ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center'; ctx.fillText(line1, 256, 114);
    ctx.font = 'bold 32px sans-serif'; ctx.fillStyle = '#fde68a';
    ctx.fillText(line2, 256, 174);
  } else if (kind === 'fuel') {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(0, 0, 1024, 9); ctx.fillRect(0, 87, 1024, 9);
    ctx.fillStyle = '#fef3c7'; ctx.font = '800 42px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(line1, 512, 48);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpriteRadial(stops, size = 128) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, col] of stops) g.addColorStop(offset, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeLodgeWindow() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b2410';
  ctx.fillRect(0, 0, 128, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#ffd890'); g.addColorStop(1, '#d97706');
  ctx.fillStyle = g;
  for (const x of [10, 68]) for (const y of [10, 68]) ctx.fillRect(x, y, 50, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePlate() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, 32, 64);
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#0f172a'; ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('APEX 5', 142, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSkid() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(18, 18, 22, 0.72)';
  ctx.fillRect(8, 0, 18, 128);
  ctx.fillRect(38, 0, 18, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export async function loadAllTextures(maxAniso = 8) {
  const loader = new THREE.TextureLoader();
  const roadAniso = Math.min(8, maxAniso);
  const secAniso = Math.min(4, maxAniso);

  const [
    asphDiff, asphNor, asphRough,
    grassDiff, grassNor, grassRough,
    forestDiff, forestNor, forestRough,
    rockDiff, rockNor, rockRough,
    gravelDiff, gravelNor, gravelRough,
    sandDiff, sandNor, sandRough,
    oakDiff, oakNor, oakRough,
    stoneDiff, stoneNor, stoneRough,
    teakDiff, teakNor, teakRough,
    snowDiff, snowNor, snowRough,
    snow2Diff, snow2Nor, snow2Rough,
    snow3Diff, snow3Nor, snow3Rough,
    cliffDiff, cliffNor, cliffRough,
    grassGroundDiff, grassGroundNor, grassGroundRough,
    grassTuftMap,
    tireDiff, tireNor,
    sailDiff, sailNor,
    sandstoneDiff, sandstoneNor, sandstoneRough,
    paversDiff, paversNor, paversRough,
    cityAsphDiff, cityAsphNor, cityAsphRough,
    plazaDiff, plazaNor, plazaRough,
    engravedStoneDiff, engravedStoneNor, engravedStoneRough,
  ] = await Promise.all([
    loadTex(loader, './textures/asphalt_04_diff.jpg', { srgb: true, repeatX: 2, repeatY: 2, aniso: roadAniso }),
    loadTex(loader, './textures/asphalt_04_nor.jpg', { repeatX: 2, repeatY: 2, aniso: roadAniso }),
    loadTex(loader, './textures/asphalt_04_rough.jpg', { repeatX: 2, repeatY: 2, aniso: roadAniso }),
    loadTex(loader, './textures/leafy_grass_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/leafy_grass_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/leafy_grass_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/forest_floor_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/forest_floor_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/forest_floor_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/rock_face_03_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/rock_face_03_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/rock_face_03_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/gravel_ground_01_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/gravel_ground_01_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/gravel_ground_01_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/aerial_sand_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/aerial_sand_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/aerial_sand_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/oak_wood_planks_diff.jpg', { srgb: true, repeatX: 2, repeatY: 2, aniso: secAniso }),
    loadTex(loader, './textures/oak_wood_planks_nor.jpg', { repeatX: 2, repeatY: 2, aniso: secAniso }),
    loadTex(loader, './textures/oak_wood_planks_rough.jpg', { repeatX: 2, repeatY: 2, aniso: secAniso }),
    loadTex(loader, './textures/rock_wall_04_diff.jpg', { srgb: true, repeatX: 2, repeatY: 2, aniso: secAniso }),
    loadTex(loader, './textures/rock_wall_04_nor.jpg', { repeatX: 2, repeatY: 2, aniso: secAniso }),
    loadTex(loader, './textures/rock_wall_04_rough.jpg', { repeatX: 2, repeatY: 2, aniso: secAniso }),
    loadTex(loader, './textures/ship_teak_diff.jpg', { srgb: true, repeatX: 2, repeatY: 2, aniso: roadAniso }),
    loadTex(loader, './textures/ship_teak_nor.jpg', { repeatX: 2, repeatY: 2, aniso: roadAniso }),
    loadTex(loader, './textures/ship_teak_rough.jpg', { repeatX: 2, repeatY: 2, aniso: roadAniso }),
    loadTex(loader, './textures/snow_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/snow_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/snow_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/snow_02_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/snow_02_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/snow_02_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/snow_03_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/snow_03_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/snow_03_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/cliff_side_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/cliff_side_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/cliff_side_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/grass_ground_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/grass_ground_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/grass_ground_rough.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/grass_tuft_card.png', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/offroad_tire_diff.jpg', { srgb: true, repeatX: 4, repeatY: 1, aniso: secAniso }),
    loadTex(loader, './textures/offroad_tire_nor.jpg', { repeatX: 4, repeatY: 1, aniso: secAniso }),
    loadTex(loader, './textures/sail_canvas_diff.jpg', { srgb: true, aniso: secAniso }),
    loadTex(loader, './textures/sail_canvas_nor.jpg', { aniso: secAniso }),
    loadTex(loader, './textures/sandstone_diff.jpg', { srgb: true, repeatX: 1.5, repeatY: 1.5, aniso: roadAniso }),
    loadTex(loader, './textures/sandstone_nor.jpg', { repeatX: 1.5, repeatY: 1.5, aniso: roadAniso }),
    loadTex(loader, './textures/sandstone_rough.jpg', { repeatX: 1.5, repeatY: 1.5, aniso: roadAniso }),
    loadTex(loader, './textures/pavers_diff.jpg', { srgb: true, repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/pavers_nor.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/pavers_rough.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/city_asphalt_diff.jpg', { srgb: true, repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/city_asphalt_nor.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/city_asphalt_rough.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/plaza_brick_diff.jpg', { srgb: true, repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/plaza_brick_nor.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/plaza_brick_rough.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/engraved_stone_diff.jpg', { srgb: true, repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/engraved_stone_nor.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
    loadTex(loader, './textures/engraved_stone_rough.jpg', { repeatX: 1, repeatY: 1, aniso: roadAniso }),
  ]);

  grassTuftMap.wrapS = THREE.ClampToEdgeWrapping;
  grassTuftMap.wrapT = THREE.ClampToEdgeWrapping;

  const { roadMap, roadRough } = makeRoadMaps(asphDiff.image, asphRough.image, roadAniso);

  // Monumental carved-bronze Grand Gate frieze plaques
  function makeGatePlaque(title, subtitle) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 192;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#1c1917'); g.addColorStop(1, '#292524');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 192);
    ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 10; ctx.strokeRect(12, 12, 1000, 168);
    ctx.strokeStyle = 'rgba(212,175,55,0.45)'; ctx.lineWidth = 3; ctx.strokeRect(24, 24, 976, 144);
    ctx.fillStyle = '#f5d06e'; ctx.font = '800 72px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, 512, 82);
    ctx.fillStyle = '#e7e5e4'; ctx.font = '600 28px sans-serif';
    ctx.fillText(subtitle, 512, 140);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = roadAniso;
    return t;
  }

  return {
    roadMap,
    roadNormal: asphNor,
    roadRough,
    grassDiff, grassNor, grassRough,
    grassGroundDiff, grassGroundNor, grassGroundRough,
    grassTuftMap,
    forestDiff, forestNor, forestRough,
    rockDiff, rockNor, rockRough,
    cliffDiff, cliffNor, cliffRough,
    gravelDiff, gravelNor, gravelRough,
    sandDiff, sandNor, sandRough,
    oakDiff, oakNor, oakRough,
    stoneDiff, stoneNor, stoneRough,
    teakDiff, teakNor, teakRough,
    snowDiff, snowNor, snowRough,
    snow2Diff, snow2Nor, snow2Rough,
    snow3Diff, snow3Nor, snow3Rough,
    tireDiff, tireNor,
    sailDiff, sailNor,
    sandstoneDiff, sandstoneNor, sandstoneRough,
    paversDiff, paversNor, paversRough,
    cityAsphDiff, cityAsphNor, cityAsphRough,
    plazaDiff, plazaNor, plazaRough,
    engravedStoneDiff, engravedStoneNor, engravedStoneRough,
    signSpeed: makeSignTexture('speed', '80'),
    signBridge: makeSignTexture('highway', 'GRAND BRIDGE', 'HARBOR  →'),
    signLodge: makeSignTexture('brown', 'ALPINE LODGE', 'FUEL & CAFE'),
    signHarbor: makeSignTexture('brown', 'HARBOR PIER', 'WOODEN SHIPS'),
    signSummit: makeSignTexture('brown', 'SNOWY SUMMIT', '4X4 TRAIL ↑'),
    signOffroad: makeSignTexture('brown', 'OFF-ROAD PARK', 'REDWOOD RALLY'),
    signCityGate: makeSignTexture('highway', 'HORIZON CITY', 'GRAND GATE  →'),
    signGateWest: makeGatePlaque('HORIZON CITY', 'GRAND ENTRANCE  •  DOWNTOWN & MARKET'),
    signGateEast: makeGatePlaque('ALPINE VALLEY', 'SCENIC HIGHWAY  •  LAKE & SUMMIT'),
    signJungleWest: makeGatePlaque('EMERALD JUNGLE', 'WILDWOOD RESERVE  •  WILDLIFE SAFARI'),
    signJungleEast: makeGatePlaque('HORIZON CITY', 'TECH EXPRESSWAY  •  METROPOLIS'),
    signChevron: makeSignTexture('chevron', ''),
    signFuel: makeSignTexture('fuel', 'APEX ALPINE STATION  •  OPEN 24H'),
    lodgeWindowMap: makeLodgeWindow(),
    plateMap: makePlate(),
    smokeMap: makeSpriteRadial([[0, 'rgba(255,255,255,0.92)'], [0.45, 'rgba(235,238,242,0.48)'], [1, 'rgba(255,255,255,0)']]),
    glowMap: makeSpriteRadial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,235,190,0.65)'], [1, 'rgba(255,200,120,0)']]),
    carShadowMap: makeSpriteRadial([[0, 'rgba(0,0,0,0.88)'], [0.55, 'rgba(0,0,0,0.52)'], [0.85, 'rgba(0,0,0,0.16)'], [1, 'rgba(0,0,0,0)']], 128),
    skidMap: makeSkid(),
  };
}
