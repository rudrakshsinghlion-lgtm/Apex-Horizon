import { THREE } from '../assets/vendor.js';
import {
  VALLEY_LIMIT_X,
  VALLEY_LIMIT_Z,
  PLAYABLE_LIMIT_X_MIN,
  PLAYABLE_LIMIT_X,
  PLAYABLE_LIMIT_Z,
  CITY_MAX_X,
  DINO_MAX_X,
  JUNGLE_GATE_X,
  JUNGLE_GATE_Z,
  DINO_GATE_X,
  DINO_GATE_Z,
  BEACH_GATE_X,
  BEACH_GATE_Z,
  XMAS_GATE_X,
  XMAS_GATE_Z,
  MIX_GATE_X,
  MIX_GATE_Z,
  GATE_X,
  GATE_Z,
  GATE_HALF_OPENING,
  RUDRAKSH_WALL_X,
  RUDRAKSH_WALL_Z,
  CITY_BASE_Y,
} from './worldData.js';

function createJaaliPanelGeometry(panelW = 8.4, panelH = 3.6, depth = 0.44) {
  const hw = panelW * 0.5;
  const hh = panelH * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh); shape.lineTo(hw, -hh); shape.lineTo(hw, hh); shape.lineTo(-hw, hh); shape.closePath();
  const cols = 6, rows = 2;
  const cw = (panelW - 0.8) / cols, ch = (panelH - 0.65) / rows;
  const startX = -(panelW - 0.8) * 0.5, startY = -(panelH - 0.65) * 0.5;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = startX + (c + 0.5) * cw, cy = startY + (r + 0.5) * ch;
      const rx = cw * 0.34, ry = ch * 0.36;
      const hole = new THREE.Shape();
      hole.moveTo(cx, cy + ry); hole.lineTo(cx + rx, cy); hole.lineTo(cx, cy - ry); hole.lineTo(cx - rx, cy); hole.closePath();
      shape.holes.push(hole);
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -depth * 0.5);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 0.25, pos.getY(i) * 0.25);
  geo.computeVertexNormals();
  return geo;
}

function makeGatePlaqueTexture(title, subtitle) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 192;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 192);
  g.addColorStop(0, '#2a1f10'); g.addColorStop(0.5, '#1b140b'); g.addColorStop(1, '#261c0e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 192);
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 1004, 172);
  ctx.strokeStyle = '#f6df8c'; ctx.lineWidth = 3; ctx.strokeRect(24, 24, 976, 144);
  ctx.fillStyle = '#fde68a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 58px Georgia, serif'; ctx.fillText(title, 512, 82);
  ctx.fillStyle = '#e5c158'; ctx.font = '700 28px sans-serif'; ctx.fillText(subtitle, 512, 138);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Chiseled engraved-stone texture + matching bump map for "Made by Rudraksh Singh"
function makeEngravedTextTextures(sandImg) {
  const W = 1024, H = 360;
  const dc = document.createElement('canvas'); dc.width = W; dc.height = H;
  const d = dc.getContext('2d');
  const bc = document.createElement('canvas'); bc.width = W; bc.height = H;
  const b = bc.getContext('2d');

  if (sandImg) { d.drawImage(sandImg, 0, 0, W, H); }
  else { d.fillStyle = '#b9a68a'; d.fillRect(0, 0, W, H); }
  d.fillStyle = 'rgba(72, 62, 48, 0.34)'; d.fillRect(0, 0, W, H);
  // Subtle carved ashlar stone courses
  d.strokeStyle = 'rgba(42, 34, 26, 0.45)'; d.lineWidth = 3;
  for (let y = 72; y < H; y += 72) { d.beginPath(); d.moveTo(0, y); d.lineTo(W, y); d.stroke(); }
  b.fillStyle = '#c8c8c8'; b.fillRect(0, 0, W, H);

  // Ornamental engraved inner border
  d.strokeStyle = 'rgba(38, 28, 18, 0.72)'; d.lineWidth = 10; d.strokeRect(20, 20, W - 40, H - 40);
  d.strokeStyle = 'rgba(232, 214, 178, 0.52)'; d.lineWidth = 4; d.strokeRect(28, 28, W - 56, H - 56);
  b.strokeStyle = '#383838'; b.lineWidth = 10; b.strokeRect(20, 20, W - 40, H - 40);

  // Deep chiseled shadow + sunlit bevel highlight for crisp carved-stone typography!
  const drawLine = (text, y, font) => {
    d.font = font; d.textAlign = 'center'; d.textBaseline = 'middle';
    b.font = font; b.textAlign = 'center'; b.textBaseline = 'middle';
    d.fillStyle = 'rgba(246, 232, 198, 0.78)'; d.fillText(text, W / 2 + 4, y + 4);
    d.fillStyle = 'rgba(18, 12, 8, 0.96)'; d.fillText(text, W / 2 - 3, y - 3);
    d.fillStyle = '#3b2e20'; d.fillText(text, W / 2, y);
    b.fillStyle = '#141414'; b.fillText(text, W / 2, y);
  };
  drawLine('MADE BY', 110, '900 62px Georgia, serif');
  drawLine('RUDRAKSH SINGH', 228, '900 84px Georgia, serif');

  // Painted emerald moss/ivy accents tucked in carved crevices
  for (let i = 0; i < 42; i++) {
    const lx = (i * 97) % W;
    const ly = i % 3 === 0 ? 18 + (i * 19) % 44 : (i % 3 === 1 ? H - 24 - (i * 13) % 38 : 95 + (i * 31) % 160);
    const lr = 8 + (i % 7) * 2.5;
    d.fillStyle = i % 2 === 0 ? 'rgba(42, 108, 40, 0.72)' : 'rgba(72, 146, 52, 0.62)';
    d.beginPath(); d.ellipse(lx, ly, lr * 1.4, lr * 0.7, (i * 0.7) % 3.14, 0, Math.PI * 2); d.fill();
  }

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  return { map, bumpMap };
}

function buildHeavyGateDoor(ironMat, bronzeMat) {
  const leaf = new THREE.Group();
  const doorW = 7.4, doorH = 15.8;
  const outerBar = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.52, 0.42), ironMat); outerBar.position.set(doorW * 0.5, 0.4, 0);
  const midBar1 = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.40, 0.36), ironMat); midBar1.position.set(doorW * 0.5, 5.2, 0);
  const midBar2 = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.44, 0.38), ironMat); midBar2.position.set(doorW * 0.5, 10.6, 0);
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.58, 0.46), ironMat); topBar.position.set(doorW * 0.5, doorH - 0.3, 0);
  leaf.add(outerBar, midBar1, midBar2, topBar);

  const lowerPlate = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.2, 4.9, 0.22), ironMat);
  lowerPlate.position.set(doorW * 0.5, 2.75, 0); lowerPlate.castShadow = true; leaf.add(lowerPlate);
  for (let i = 0; i < 3; i++) {
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.32, 12), bronzeMat);
    boss.rotation.x = Math.PI * 0.5; boss.position.set(1.4 + i * 2.3, 2.75, 0); leaf.add(boss);
  }
  const spearCount = 11;
  for (let i = 0; i < spearCount; i++) {
    const x = 0.25 + (i / (spearCount - 1)) * (doorW - 0.5);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, doorH + 0.6, 6), ironMat);
    bar.position.set(x, doorH * 0.5 + 0.2, 0); bar.castShadow = true;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 6), bronzeMat);
    finial.position.set(x, doorH + 0.85, 0);
    leaf.add(bar, finial);
  }
  const stile = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, doorH + 0.8, 8), ironMat);
  stile.position.set(0, doorH * 0.5, 0); leaf.add(stile);
  for (const hy of [2.2, 7.6, 13.4]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.75, 10), bronzeMat);
    ring.position.set(0, hy, 0); leaf.add(ring);
  }
  return leaf;
}

export function buildJaaliAndGate(scene, tex, world, colliders) {
  const root = new THREE.Group();
  scene.add(root);
  const tmp = new THREE.Object3D();

  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: tex.sandstoneDiff, normalMap: tex.sandstoneNor, normalScale: new THREE.Vector2(1.9, 1.9),
    roughnessMap: tex.sandstoneRough, color: 0xe6d4b8, roughness: 0.86, metalness: 0.03,
  });
  const sandstoneTrimMat = new THREE.MeshStandardMaterial({
    map: tex.sandstoneDiff, normalMap: tex.sandstoneNor, normalScale: new THREE.Vector2(1.5, 1.5),
    color: 0xcab08d, roughness: 0.80, metalness: 0.05,
  });
  const plinthStoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneDiff, normalMap: tex.stoneNor, normalScale: new THREE.Vector2(1.8, 1.8),
    roughnessMap: tex.stoneRough, color: 0x9b9286, roughness: 0.90, metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.82, roughness: 0.36 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc9a246, metalness: 0.86, roughness: 0.28 });
  const lanternBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffb347, emissiveIntensity: 1.4, roughness: 0.15 });
  const plazaBrickD = tex.plazaDiff.clone(); plazaBrickD.repeat.set(10, 8); plazaBrickD.needsUpdate = true;
  const plazaBrickN = tex.plazaNor.clone(); plazaBrickN.repeat.set(10, 8); plazaBrickN.needsUpdate = true;
  const plazaMat = new THREE.MeshStandardMaterial({ map: plazaBrickD, normalMap: plazaBrickN, normalScale: new THREE.Vector2(1.5, 1.5), roughness: 0.86, metalness: 0.02 });

  // === 1. INSTANCED 3D JAALI BOUNDARY & DIVIDING WALLS (ALL 5 ZONES: Valley, City, Jungle, Dino Park, Beach!) ===
  const BAY_LEN = 10.0;
  const WALL_PANEL_H = 3.6;
  const segments = [];

  function addWallLine(x0, z0, x1, z1, rotY, bayLen = BAY_LEN) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const count = Math.max(1, Math.round(len / bayLen));
    const dx = (x1 - x0) / count, dz = (z1 - z0) / count;
    const scaleX = bayLen / BAY_LEN;
    for (let i = 0; i < count; i++) {
      const mx = x0 + (i + 0.5) * dx, mz = z0 + (i + 0.5) * dz;
      const baseY = (x0 >= VALLEY_LIMIT_X - 4 && x1 >= VALLEY_LIMIT_X - 4) ? CITY_BASE_Y : world.getTerrainHeight(mx, mz);
      segments.push({ x: mx, y: baseY, z: mz, rotY, px: x0 + i * dx, pz: z0 + i * dz, scaleX });
      if (Math.abs(Math.sin(rotY)) > 0.5) colliders.addBox(mx, mz, 0.9, bayLen * 0.5, 0, 1, baseY - 6, baseY + 12);
      else colliders.addBox(mx, mz, bayLen * 0.5, 0.9, 0, 1, baseY - 6, baseY + 12);
    }
  }

  // Alpine Valley
  addWallLine(PLAYABLE_LIMIT_X_MIN, -VALLEY_LIMIT_Z, PLAYABLE_LIMIT_X_MIN, VALLEY_LIMIT_Z, Math.PI * 0.5, 14);
  addWallLine(PLAYABLE_LIMIT_X_MIN, -VALLEY_LIMIT_Z, VALLEY_LIMIT_X, -VALLEY_LIMIT_Z, 0, 14);
  addWallLine(PLAYABLE_LIMIT_X_MIN, VALLEY_LIMIT_Z, VALLEY_LIMIT_X, VALLEY_LIMIT_Z, 0, 14);
  // Gate 1 dividing wall (Valley <-> City)
  addWallLine(VALLEY_LIMIT_X, -VALLEY_LIMIT_Z, VALLEY_LIMIT_X, GATE_Z - 30, Math.PI * 0.5, 12);
  addWallLine(VALLEY_LIMIT_X, GATE_Z + 30, VALLEY_LIMIT_X, VALLEY_LIMIT_Z, Math.PI * 0.5, 12);
  addWallLine(VALLEY_LIMIT_X, -PLAYABLE_LIMIT_Z, VALLEY_LIMIT_X, -VALLEY_LIMIT_Z, Math.PI * 0.5, 36);
  addWallLine(VALLEY_LIMIT_X, VALLEY_LIMIT_Z, VALLEY_LIMIT_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 36);
  // Gate 2 dividing wall (City <-> Emerald Jungle)
  addWallLine(CITY_MAX_X, -PLAYABLE_LIMIT_Z, CITY_MAX_X, JUNGLE_GATE_Z - 30, Math.PI * 0.5, 42);
  addWallLine(CITY_MAX_X, JUNGLE_GATE_Z + 30, CITY_MAX_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 42);
  // Gate 3 dividing wall (Emerald Jungle <-> Dinosaur Park)
  addWallLine(DINO_GATE_X, -PLAYABLE_LIMIT_Z, DINO_GATE_X, DINO_GATE_Z - 30, Math.PI * 0.5, 42);
  addWallLine(DINO_GATE_X, DINO_GATE_Z + 30, DINO_GATE_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 42);
  // Gate 4 dividing wall (Dinosaur Land <-> Sunset Pyramid Beach / Goa)
  addWallLine(BEACH_GATE_X, -PLAYABLE_LIMIT_Z, BEACH_GATE_X, BEACH_GATE_Z - 30, Math.PI * 0.5, 42);
  addWallLine(BEACH_GATE_X, BEACH_GATE_Z + 30, BEACH_GATE_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 42);
  // Gate 5 dividing wall (Goa Ocean <-> Christmas Land)
  addWallLine(XMAS_GATE_X, -PLAYABLE_LIMIT_Z, XMAS_GATE_X, XMAS_GATE_Z - 30, Math.PI * 0.5, 42);
  addWallLine(XMAS_GATE_X, XMAS_GATE_Z + 30, XMAS_GATE_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 42);
  // Gate 6 dividing wall (Christmas Land <-> Mix Land)
  addWallLine(MIX_GATE_X, -PLAYABLE_LIMIT_Z, MIX_GATE_X, MIX_GATE_Z - 30, Math.PI * 0.5, 42);
  addWallLine(MIX_GATE_X, MIX_GATE_Z + 30, MIX_GATE_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 42);
  // Outer North/South/East Jaali perimeter across City + Jungle + Dino Land + Goa Beach + Christmas Land!
  addWallLine(VALLEY_LIMIT_X, -PLAYABLE_LIMIT_Z, PLAYABLE_LIMIT_X, -PLAYABLE_LIMIT_Z, 0, 84);
  addWallLine(VALLEY_LIMIT_X, PLAYABLE_LIMIT_Z, PLAYABLE_LIMIT_X, PLAYABLE_LIMIT_Z, 0, 84);
  addWallLine(PLAYABLE_LIMIT_X, -PLAYABLE_LIMIT_Z, PLAYABLE_LIMIT_X, PLAYABLE_LIMIT_Z, Math.PI * 0.5, 84);
  void DINO_MAX_X;

  const totalBays = segments.length;
  const plinthInst = new THREE.InstancedMesh(new THREE.BoxGeometry(BAY_LEN + 0.1, 4.4, 1.45), plinthStoneMat, totalBays);
  const panelInst = new THREE.InstancedMesh(createJaaliPanelGeometry(8.5, WALL_PANEL_H, 0.44), sandstoneMat, totalBays);
  const copingInst = new THREE.InstancedMesh(new THREE.BoxGeometry(BAY_LEN + 0.18, 0.46, 1.38), sandstoneTrimMat, totalBays);
  const pillarInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.55, 9.2, 1.55), sandstoneTrimMat, totalBays);
  const finialInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.62, 1.15, 4), bronzeMat, totalBays);
  const lanternCount = Math.ceil(totalBays / 5);
  const lanternInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 7, 7), lanternBulbMat, lanternCount);

  let li = 0;
  for (let idx = 0; idx < totalBays; idx++) {
    const s = segments[idx];
    tmp.position.set(s.x, s.y - 0.55, s.z); tmp.rotation.set(0, s.rotY, 0); tmp.scale.set(s.scaleX, 1, 1); tmp.updateMatrix();
    plinthInst.setMatrixAt(idx, tmp.matrix);
    tmp.position.set(s.x, s.y + 3.45, s.z); tmp.updateMatrix(); panelInst.setMatrixAt(idx, tmp.matrix);
    tmp.position.set(s.x, s.y + 5.48, s.z); tmp.updateMatrix(); copingInst.setMatrixAt(idx, tmp.matrix);
    const py = (s.x >= VALLEY_LIMIT_X - 4) ? CITY_BASE_Y : world.getTerrainHeight(s.px, s.pz);
    tmp.position.set(s.px, py + 1.85, s.pz); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); pillarInst.setMatrixAt(idx, tmp.matrix);
    tmp.position.set(s.px, py + 6.95, s.pz); tmp.rotation.set(0, s.rotY + Math.PI * 0.25, 0); tmp.updateMatrix(); finialInst.setMatrixAt(idx, tmp.matrix);
    if (idx % 5 === 0 && li < lanternCount) {
      tmp.position.set(s.px, py + 7.65, s.pz); tmp.rotation.set(0, 0, 0); tmp.updateMatrix(); lanternInst.setMatrixAt(li++, tmp.matrix);
    }
  }
  lanternInst.count = li;
  [plinthInst, panelInst, copingInst, pillarInst, finialInst, lanternInst].forEach((m) => {
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); root.add(m);
  });

  // === 2. ALL 4 MONUMENTAL ENTRANCE GATES — 100% IDENTICAL GRAND CITY GATE STYLE! ===
  const plaqueFrameGeo = new THREE.BoxGeometry(0.6, 5.2, 24.4);
  const plaqueFaceGeo = new THREE.PlaneGeometry(23.6, 4.4);
  const gateEntries = [];
  const plaqueMats = [];

  function createGrandGate(gx, gz, westTex, eastTex) {
    const gGroup = new THREE.Group();
    gGroup.position.set(gx, CITY_BASE_Y, gz);
    root.add(gGroup);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(84, 0.24, 64), plazaMat);
    apron.position.set(0, -0.05, 0); apron.receiveShadow = true; gGroup.add(apron);

    for (const side of [-1, 1]) {
      const bastion = new THREE.Group();
      bastion.position.set(0, 0, side * 35.2);
      const body = new THREE.Mesh(new THREE.BoxGeometry(14.5, 16.5, 10.5), sandstoneMat); body.position.y = 8.25; body.castShadow = true; body.receiveShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.2, 11.6), plinthStoneMat); base.position.y = 1.0; base.receiveShadow = true;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1.4, 11.8), sandstoneTrimMat); cornice.position.y = 16.9;
      const domeBase = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.8, 12), sandstoneTrimMat); domeBase.position.y = 18.4;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), sandstoneMat); dome.position.y = 19.2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.8, 8), bronzeMat); spire.position.y = 25.0;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 10), lanternBulbMat); lamp.position.set(-7.6, 13.5, 0);
      const lamp2 = lamp.clone(); lamp2.position.x = 7.6;
      bastion.add(base, body, cornice, domeBase, dome, spire, lamp, lamp2);
      gGroup.add(bastion);

      // Exact clear opening matching arc_de_triomphe.glb arch!
      colliders.addBox(gx, gz + side * 22.8, 19.5, 14.2, 0, 1, CITY_BASE_Y - 2, CITY_BASE_Y + 42);
      for (const bx of [-22, 22]) {
        const boll = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 1.65, 10), ironMat);
        boll.position.set(bx, 0.82, side * (GATE_HALF_OPENING + 1.4));
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), bronzeMat);
        cap.position.set(bx, 1.72, side * (GATE_HALF_OPENING + 1.4));
        gGroup.add(boll, cap);
        colliders.addCircle(gx + bx, gz + side * (GATE_HALF_OPENING + 1.4), 0.65, 2, CITY_BASE_Y, CITY_BASE_Y + 3);
      }
    }

    const doors = [];
    for (const side of [-1, 1]) {
      const doorWrap = new THREE.Group();
      doorWrap.position.set(4.5, 0.08, side * 8.1);
      const closedAngle = side === -1 ? -Math.PI * 0.5 : Math.PI * 0.5;
      const openAngle = side === -1 ? -0.14 : 0.14;
      doorWrap.rotation.y = closedAngle;
      const rawLeaf = buildHeavyGateDoor(ironMat, bronzeMat);
      doorWrap.add(rawLeaf);
      gGroup.add(doorWrap);
      doors.push({ pivot: doorWrap, closedAngle, openAngle });
    }

    const pMatWest = new THREE.MeshStandardMaterial({ map: westTex, emissive: 0xd4af37, emissiveMap: westTex, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.35 });
    const pMatEast = new THREE.MeshStandardMaterial({ map: eastTex, emissive: 0xd4af37, emissiveMap: eastTex, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.35 });
    plaqueMats.push(pMatWest, pMatEast);
    const wH = new THREE.Group(); wH.position.set(-20.8, 39.2, 0);
    const wp = new THREE.Mesh(plaqueFaceGeo, pMatWest); wp.rotation.y = -Math.PI * 0.5; wp.position.x = -0.35;
    wH.add(new THREE.Mesh(plaqueFrameGeo, bronzeMat), wp);
    const eH = new THREE.Group(); eH.position.set(20.8, 39.2, 0);
    const ep = new THREE.Mesh(plaqueFaceGeo, pMatEast); ep.rotation.y = Math.PI * 0.5; ep.position.x = 0.35;
    eH.add(new THREE.Mesh(plaqueFrameGeo, bronzeMat), ep);
    gGroup.add(wH, eH);

    const fb = new THREE.Group();
    const fP1 = new THREE.Mesh(new THREE.BoxGeometry(26, 36, 18), sandstoneMat); fP1.position.set(0, 18, -17.8);
    const fP2 = fP1.clone(); fP2.position.z = 17.8;
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(26, 16, 54), sandstoneTrimMat); fTop.position.set(0, 42, 0);
    fb.add(fP1, fP2, fTop);
    gGroup.add(fb);

    gateEntries.push({ group: gGroup, fallback: fb, doors, x: gx, z: gz, open: 0 });
  }

  createGrandGate(GATE_X, GATE_Z, tex.signGateWest, tex.signGateEast);
  createGrandGate(JUNGLE_GATE_X, JUNGLE_GATE_Z, makeGatePlaqueTexture('EMERALD JUNGLE', 'WILDWOOD RESERVE'), makeGatePlaqueTexture('HORIZON CITY', 'METROPOLIS'));
  createGrandGate(DINO_GATE_X, DINO_GATE_Z, makeGatePlaqueTexture('DINOSAUR PARK', 'STORMY JURASSIC ZONE'), makeGatePlaqueTexture('EMERALD JUNGLE', 'WILDWOOD RESERVE'));
  createGrandGate(BEACH_GATE_X, BEACH_GATE_Z, makeGatePlaqueTexture('SUNSET BEACH', 'PYRAMIDS & STUNT COAST'), makeGatePlaqueTexture('DINOSAUR LAND', 'PREHISTORIC RESERVE'));
  createGrandGate(XMAS_GATE_X, XMAS_GATE_Z, makeGatePlaqueTexture('CHRISTMAS LAND', 'NORTH POLE WONDERLAND'), makeGatePlaqueTexture('SUNSET BEACH', 'GOA PYRAMID COAST'));
  createGrandGate(MIX_GATE_X, MIX_GATE_Z, makeGatePlaqueTexture('MIX LAND', 'ALL-BIOME MASHUP REALM'), makeGatePlaqueTexture('CHRISTMAS LAND', 'NORTH POLE WONDERLAND'));

  // Decorate Gate 6 (MIX LAND) with multi-biome accents: snow crest + rainbow fairy lights + carved brass portal lanterns!
  {
    const mg6 = gateEntries[5].group;
    const mSnow = new THREE.MeshStandardMaterial({ map: tex.snowDiff, color: 0xf4f9ff, roughness: 0.78 });
    const mRoof = new THREE.Mesh(new THREE.BoxGeometry(27, 2.2, 54), mSnow); mRoof.position.set(0, 49.8, 0); mg6.add(mRoof);
    // Bastion snow caps on the West side (facing Christmas Land) so the transition feels seamless!
    for (const s of [-1, 1]) {
      const bSnow = new THREE.Mesh(new THREE.SphereGeometry(4.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mSnow);
      bSnow.position.set(0, 20.6, s * 35.2); mg6.add(bSnow);
    }
    const cols = [0xff2e4c, 0xfacc15, 0x22d3ee, 0x4ade80, 0xc084fc, 0xf97316];
    const bGeo = new THREE.SphereGeometry(0.48, 8, 8);
    const bMats = cols.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    for (const fx of [-21.4, 21.4]) {
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const b = new THREE.Mesh(bGeo, bMats[i % bMats.length]);
        b.position.set(fx, 34.8 - Math.abs(Math.sin(t * Math.PI * 2)) * 1.35, -26 + t * 52);
        mg6.add(b);
      }
    }
    const stoneMat6 = new THREE.MeshStandardMaterial({ map: tex.stoneDiff, color: 0x3b3842, roughness: 0.78, metalness: 0.15 });
    const brassMat6 = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.82, roughness: 0.28 });
    const beaconCols = [0x38bdf8, 0xf97316];
    for (let si = 0; si < 2; si++) {
      const s = si === 0 ? -1 : 1;
      const pz = s * 14.2;
      const px = -22.2;
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 3.2), stoneMat6); base.position.set(px, 1.1, pz);
      const collar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), brassMat6); collar.position.set(px, 2.45, pz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.88, 7.6, 8), stoneMat6); shaft.position.set(px, 6.5, pz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 2.2), brassMat6); cap.position.set(px, 10.5, pz);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 12), new THREE.MeshBasicMaterial({ color: beaconCols[si] }));
      orb.position.set(px, 11.75, pz);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 12), new THREE.MeshBasicMaterial({ color: beaconCols[si], transparent: true, opacity: 0.24, depthWrite: false }));
      halo.position.set(px, 11.75, pz);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.8, 6), brassMat6); spire.position.set(px, 13.5, pz);
      mg6.add(base, collar, shaft, cap, orb, halo, spire);
    }
    // Clear eye-level arched sign banner right above the Mix Land gate doorway!
    const lowPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 21), new THREE.MeshStandardMaterial({ map: makeGatePlaqueTexture('MIX LAND', 'ALL-BIOME MASHUP REALM'), roughness: 0.42, metalness: 0.2 }));
    lowPlaque.position.set(-21.6, 28.6, 0);
    mg6.add(lowPlaque);
  }

  // Decorate Gate 5 (CHRISTMAS LAND) richly with snowdrifts, glowing all-sky lights, wreaths, candy canes & gifts!
  {
    const xg = gateEntries[4].group;
    const snowMat = new THREE.MeshStandardMaterial({ map: tex.snowDiff, normalMap: tex.snowNor, color: 0xf4f9ff, roughness: 0.78, metalness: 0.02 });
    // Thick roof snowcap + bastion snow domes + plinth snow mounds
    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, 56), snowMat);
    roofSnow.position.set(0, 50.2, 0); xg.add(roofSnow);
    for (const s of [-1, 1]) {
      const bSnow = new THREE.Mesh(new THREE.SphereGeometry(4.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), snowMat);
      bSnow.position.set(0, 20.6, s * 35.2); xg.add(bSnow);
      const bRim = new THREE.Mesh(new THREE.BoxGeometry(16.4, 1.3, 12.4), snowMat);
      bRim.position.set(0, 17.8, s * 35.2); xg.add(bRim);
      const mound = new THREE.Mesh(new THREE.SphereGeometry(6.8, 12, 8), snowMat);
      mound.scale.set(1.6, 0.36, 1.4); mound.position.set(-18, 0.2, s * 22); xg.add(mound);
      // Giant striped candy cane pillars flanking the snow entrance!
      const ccMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 });
      const cwMat = new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.35 });
      for (let k = 0; k < 12; k++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.25, 10), k % 2 === 0 ? ccMat : cwMat);
        seg.position.set(-22, 0.65 + k * 1.22, s * 13.5); xg.add(seg);
      }
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 10), ccMat);
      cap.position.set(-22, 15.6, s * 13.5); xg.add(cap);
      // Giant glowing festive Christmas Wreath flanking the archway!
      const wreathMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
      const bowMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
      const wRing = new THREE.Group();
      wRing.position.set(-21.2, 26.5, s * 18.2);
      for (let w = 0; w < 14; w++) {
        const ang = (w / 14) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 8), wreathMat);
        leaf.position.set(0, Math.sin(ang) * 4.2, Math.cos(ang) * 4.2); wRing.add(leaf);
        if (w % 2 === 0) {
          const bauble = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), new THREE.MeshBasicMaterial({ color: w % 4 === 0 ? 0xff2d55 : 0xfde047 }));
          bauble.position.set(-0.85, Math.sin(ang) * 4.2, Math.cos(ang) * 4.2); wRing.add(bauble);
        }
      }
      const bow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 3.2), bowMat);
      bow.position.set(-0.8, 4.4, 0); wRing.add(bow);
      xg.add(wRing);
    }
    // Always-glowing multi-color fairy lights strung across BOTH faces of the Christmas Land Gate!
    const bulbCols = [0xff2e4c, 0xffe04a, 0x38bdf8, 0x4ade80, 0xf472b6, 0xfb923c];
    const bulbGeo = new THREE.SphereGeometry(0.52, 8, 8);
    const bulbMats = bulbCols.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    for (const faceX of [-21.4, 21.4]) {
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const z = -28 + t * 56;
        const sag = Math.sin(t * Math.PI * 2) * 1.4;
        const y = 34.8 - Math.abs(sag) + 0.5;
        const b = new THREE.Mesh(bulbGeo, bulbMats[i % bulbMats.length]);
        b.position.set(faceX, y, z); xg.add(b);
      }
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const z = -42 + t * 84;
        const b = new THREE.Mesh(bulbGeo, bulbMats[(i + 2) % bulbMats.length]);
        b.position.set(faceX * 0.96, 46.8 - Math.abs(Math.sin(t * Math.PI * 3)) * 1.2, z); xg.add(b);
      }
    }
    // Gift boxes piled beside the Christmas Land Gate entrance!
    const gCols = [0xdc2626, 0x16a34a, 0x2563eb, 0xf59e0b, 0xc026d3];
    for (const s of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const w = 1.8 + (k % 3) * 0.7;
        const box = new THREE.Mesh(new THREE.BoxGeometry(w, w * 0.9, w), new THREE.MeshStandardMaterial({ color: gCols[(k + (s > 0 ? 2 : 0)) % gCols.length], roughness: 0.42 }));
        box.position.set(-24 - (k % 2) * 2.4, w * 0.45, s * (16.2 + k * 2.1));
        const rib = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, w * 0.94, 0.25), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        box.add(rib); xg.add(box);
      }
    }
  }

  // === 3. END OF EMERALD JUNGLE MONUMENT: "Made by Rudraksh Singh" + PHOTO FRAME + 3D LEAVES ===
  {
    const mg = new THREE.Group();
    // Placed right beside the jungle exit boulevard facing West (-X) approaching Dino Park Gate!
    mg.position.set(RUDRAKSH_WALL_X - 10, CITY_BASE_Y, RUDRAKSH_WALL_Z - 26);
    root.add(mg);

    const wallBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 22.0), plinthStoneMat);
    wallBase.position.y = 1.0; wallBase.receiveShadow = true;
    const mainWall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.6, 20.6), sandstoneMat);
    mainWall.position.y = 6.2; mainWall.castShadow = true; mainWall.receiveShadow = true;
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.0, 21.8), sandstoneTrimMat);
    topCap.position.y = 11.4;
    mg.add(wallBase, mainWall, topCap);

    // Flanking carved stone pillars + glowing lanterns
    for (const sz of [-10.4, 10.4]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.8, 12.2, 2.2), sandstoneTrimMat);
      p.position.set(0, 6.1, sz); p.castShadow = true;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), lanternBulbMat);
      orb.position.set(-0.6, 12.8, sz);
      mg.add(p, orb);
    }

    // Ornate Gilded-Bronze Photo Frame holding attached Rudraksh Singh portrait!
    const photoFrameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.8, 5.4), bronzeMat);
    photoFrameOuter.position.set(-1.35, 6.4, -5.6);
    const photoFrameInner = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.1, 4.7), ironMat);
    photoFrameInner.position.set(-1.36, 6.4, -5.6);
    const photoLoader = new THREE.TextureLoader();
    const photoTex = photoLoader.load('./assets/rudraksh_photo.jpg');
    photoTex.colorSpace = THREE.SRGBColorSpace;
    const photoMat = new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.35, metalness: 0.05 });
    const photoPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.8), photoMat);
    photoPlane.rotation.y = -Math.PI * 0.5;
    photoPlane.position.set(-1.70, 6.4, -5.6);
    mg.add(photoFrameOuter, photoFrameInner, photoPlane);

    // Sculpted 3D Engraved Stone Plaque reading "MADE BY RUDRAKSH SINGH"
    const eng = makeEngravedTextTextures(tex.sandstoneDiff.image);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: eng.map, bumpMap: eng.bumpMap, bumpScale: 0.28,
      roughness: 0.86, metalness: 0.04,
    });
    const textSlab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.8, 12.6), sandstoneTrimMat);
    textSlab.position.set(-1.32, 6.4, 3.0);
    const textFace = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 4.4), plaqueMat);
    textFace.rotation.y = -Math.PI * 0.5;
    textFace.position.set(-1.72, 6.4, 3.0);
    mg.add(textSlab, textFace);

    // Real 3D emerald vine leaves draped organically around the stone text & photo frame!
    const leafGeo = new THREE.BoxGeometry(0.28, 0.52, 0.82);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b8c32, roughness: 0.78 });
    const leafMatBright = new THREE.MeshStandardMaterial({ color: 0x56b042, roughness: 0.74 });
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x344a24, roughness: 0.92 });
    const leafPositions = [];
    for (let i = 0; i < 64; i++) {
      const top = i < 36;
      const lz = top ? (-9.8 + (i / 35) * 19.6) : (i % 2 === 0 ? -8.6 : 9.4);
      const ly = top ? (11.2 - Math.abs(Math.sin(i * 0.9)) * 2.1) : (2.4 + ((i * 37) % 80) * 0.105);
      leafPositions.push({ x: -1.75 - (i % 3) * 0.08, y: ly, z: lz, ry: (i * 1.1) % 3.14, rx: (i * 0.7) % 1.2 - 0.6, s: 0.65 + (i % 5) * 0.16 });
    }
    // Hanging vines right above the engraved letters!
    for (const vz of [-4.0, -0.5, 2.2, 5.8, 8.2]) {
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 4.2, 5), vineMat);
      vine.position.set(-1.78, 9.6, vz); mg.add(vine);
      for (let k = 0; k < 5; k++) {
        leafPositions.push({ x: -1.84, y: 11.1 - k * 0.72, z: vz + (k % 2 ? 0.32 : -0.32), ry: k * 0.8, rx: 0.3, s: 0.75 });
      }
    }
    const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafPositions.length);
    const leafInst2 = new THREE.InstancedMesh(leafGeo, leafMatBright, Math.floor(leafPositions.length / 2));
    let l2 = 0;
    for (let i = 0; i < leafPositions.length; i++) {
      const p = leafPositions[i];
      tmp.position.set(p.x, p.y, p.z); tmp.rotation.set(p.rx, p.ry, 0.25); tmp.scale.setScalar(p.s); tmp.updateMatrix();
      if (i % 2 === 0 && l2 < leafInst2.count) leafInst2.setMatrixAt(l2++, tmp.matrix);
      else leafInst.setMatrixAt(i, tmp.matrix);
    }
    leafInst.instanceMatrix.needsUpdate = true; leafInst2.instanceMatrix.needsUpdate = true;
    root.add(leafInst, leafInst2);

    // Solid collider for the monument wall (well off the road so cars pass smoothly!)
    colliders.addBox(RUDRAKSH_WALL_X - 10, RUDRAKSH_WALL_Z - 26, 2.0, 11.2, 0, 1, CITY_BASE_Y - 1, CITY_BASE_Y + 13);
  }

  // Valley signpost pointing to Horizon City
  const signG = new THREE.Group();
  const sy = world.getTerrainHeight(442, 166);
  signG.position.set(442, sy, 166);
  signG.rotation.y = -Math.PI * 0.5;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.8, 8), ironMat); pole.position.y = 1.9;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 0.06), ironMat); plate.position.set(0, 3.6, 0.03);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.4), new THREE.MeshStandardMaterial({ map: tex.signCityGate, roughness: 0.4 }));
  face.position.set(0, 3.6, 0.07);
  signG.add(pole, plate, face);
  root.add(signG);

  // Load arc_de_triomphe.glb ONCE and clone onto ALL 4 identical monumental Grand Gates!
  async function loadGateModel(gltfLoader) {
    try {
      const gltf = await new Promise((res, rej) => gltfLoader.load('./models/city/arc_de_triomphe.glb', res, undefined, rej));
      const base = gltf.scene;
      base.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (o.material && o.material.isMeshStandardMaterial) {
          o.material.color.setHex(0xebd4ae);
          o.material.roughness = Math.max(0.68, o.material.roughness || 0.82);
          o.material.metalness = Math.min(0.08, o.material.metalness || 0.03);
          o.material.envMapIntensity = 0.68;
        }
      });
      base.rotation.y = Math.PI * 0.5;
      base.updateMatrixWorld(true);
      let box = new THREE.Box3().setFromObject(base);
      const sz = new THREE.Vector3(); box.getSize(sz);
      const s = 64.0 / Math.max(0.1, sz.z);
      base.scale.set(s * 0.92, s * 0.88, s);
      base.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(base);
      const ctr = new THREE.Vector3(); box.getCenter(ctr);
      base.position.set(-ctr.x, -box.min.y - 0.15, -ctr.z);

      for (let i = 0; i < gateEntries.length; i++) {
        const ge = gateEntries[i];
        const m = i === 0 ? base : base.clone(true);
        ge.group.remove(ge.fallback);
        ge.group.add(m);
      }
    } catch (e) {
      console.warn('Grand Gate GLB fallback kept:', e);
    }
  }

  return {
    root,
    loadGateModel,
    getGateState: () => ({
      grandOpen: +gateEntries[0].open.toFixed(2),
      jungleOpen: +gateEntries[1].open.toFixed(2),
      dinoOpen: +gateEntries[2].open.toFixed(2),
      beachOpen: +gateEntries[3].open.toFixed(2),
      xmasOpen: +gateEntries[4].open.toFixed(2),
      mixOpen: +gateEntries[5].open.toFixed(2),
    }),
    update(preset, playerPos, dt = 0.016, syncedGates = null) {
      lanternBulbMat.emissiveIntensity = preset.isNight ? 4.2 : 0.85;
      for (const pm of plaqueMats) pm.emissiveIntensity = preset.isNight ? 1.8 : 0.28;
      for (let i = 0; i < gateEntries.length; i++) {
        const ge = gateEntries[i];
        if (Array.isArray(syncedGates) && syncedGates.length > i) {
          ge.open = syncedGates[i];
        } else if (playerPos) {
          const d = Math.hypot(playerPos.x - ge.x, playerPos.z - ge.z);
          const want = d < 68 ? 1 : (d > 82 ? 0 : (ge.open > 0.45 ? 1 : 0));
          ge.open += (want - ge.open) * (1 - Math.exp(-2.6 * Math.min(0.1, dt)));
        }
        for (const d of ge.doors) d.pivot.rotation.y = d.closedAngle + (d.openAngle - d.closedAngle) * ge.open;
      }
    },
  };
}
