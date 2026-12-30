import { THREE } from '../assets/vendor.js';
import {
  OUTER_MIN_X,
  OUTER_MAX_X,
  WORLD_HALF_SIZE,
  TUNNEL_WEST_PORTAL,
  TUNNEL_EAST_PORTAL,
  TUNNEL_HALF_W,
  TUNNEL_HEIGHT,
  ROAD_HALF_WIDTH,
  TRAIN_STATION_POS,
  RAIL_Z,
  smoothstep,
  valueNoise,
} from './worldData.js';

export function buildTunnelsAndOuterWorld(root, tex, world, terrainMat, colliders, lampPositions, emissiveLampMats, buildRibbon, asphaltMat, shoulderMat, stoneMat, darkIronMat) {
  const tunnelLampPositions = [];

  // Rich granite & engraved-plaque PBR materials for tunnel portals & interior vault
  const wallDiff = tex.stoneDiff.clone(); wallDiff.repeat.set(3, 1.8); wallDiff.needsUpdate = true;
  const wallNor = tex.stoneNor.clone(); wallNor.repeat.set(3, 1.8); wallNor.needsUpdate = true;
  const wallRough = tex.stoneRough.clone(); wallRough.repeat.set(3, 1.8); wallRough.needsUpdate = true;
  const portalStoneMat = new THREE.MeshStandardMaterial({
    map: wallDiff,
    normalMap: wallNor,
    normalScale: new THREE.Vector2(2.4, 2.4),
    roughnessMap: wallRough,
    roughness: 0.86,
    metalness: 0.04,
    color: 0xe6eaf0,
  });

  const vaultDiff = tex.stoneDiff.clone(); vaultDiff.repeat.set(22, 4.5); vaultDiff.needsUpdate = true;
  const vaultNor = tex.stoneNor.clone(); vaultNor.repeat.set(22, 4.5); vaultNor.needsUpdate = true;
  const vaultRough = tex.stoneRough.clone(); vaultRough.repeat.set(22, 4.5); vaultRough.needsUpdate = true;
  const vaultMat = new THREE.MeshStandardMaterial({
    map: vaultDiff,
    normalMap: vaultNor,
    normalScale: new THREE.Vector2(2.6, 2.6),
    roughnessMap: vaultRough,
    roughness: 0.92,
    metalness: 0.03,
    color: 0xb0b6c0,
    side: THREE.DoubleSide,
  });

  const ribStoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneDiff,
    normalMap: tex.stoneNor,
    normalScale: new THREE.Vector2(2.2, 2.2),
    roughness: 0.86,
    color: 0xb8bec8,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb98d4a,
    metalness: 0.72,
    roughness: 0.34,
  });

  const tunnelLampMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: 0xffaa44,
    emissiveIntensity: 3.4,
    roughness: 0.15,
  });
  emissiveLampMats.push({ mat: tunnelLampMat, day: 2.8, night: 4.4 });

  // Clean non-offset granite threshold apron mat (tucked -0.30m beneath unbroken road asphalt!)
  const apronStoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneDiff,
    normalMap: tex.stoneNor,
    normalScale: new THREE.Vector2(1.8, 1.8),
    roughnessMap: tex.stoneRough,
    roughness: 0.92,
    color: 0x9aa0a8,
  });

  // === 1. APPROACH ROAD, OUTER PORTAL SPUR & OUTER ALPS LOOP ===
  buildRibbon(world.tunnelApproach, ROAD_HALF_WIDTH, asphaltMat, shoulderMat, 18, 0.06, -1);
  buildRibbon(world.outerPortalSpur, ROAD_HALF_WIDTH, asphaltMat, shoulderMat, 18, 0.06, -1);
  buildRibbon(world.outerLoop, ROAD_HALF_WIDTH, asphaltMat, shoulderMat, 18, 0.06, -1);

  // Build straight unbroken Grand Stone Tunnel interior asphalt ribbon
  const tunLen = TUNNEL_EAST_PORTAL.x - TUNNEL_WEST_PORTAL.x;
  const tunZ = TUNNEL_WEST_PORTAL.z;
  const tunSegs = 64;
  buildRibbon(world.grandTunnel, ROAD_HALF_WIDTH + 0.08, asphaltMat, null, 18, 0.06, -1);

  // === 2. VAULTED STONE TUNNEL SHELL + UPWARD-WOUND CURBS (zero diagonal artifacts!) ===
  const archR = TUNNEL_HALF_W;
  const wallH = 3.1; // vertical side wall spring-line before circular vault rises to wallH + ~5.3m = 8.4m
  const archPts = 18;
  const vPos = [];
  const vUv = [];
  const vIdx = [];
  const cPos = [];
  const cUv = [];
  const cIdx = [];

  for (let i = 0; i <= tunSegs; i++) {
    const t = i / tunSegs;
    const x = TUNNEL_WEST_PORTAL.x + t * tunLen;
    const yBase = TUNNEL_WEST_PORTAL.y + t * (TUNNEL_EAST_PORTAL.y - TUNNEL_WEST_PORTAL.y);

    // Cross section profile: left floor -> left springline -> semicircular arch -> right springline -> right floor
    const ring = [];
    ring.push([-archR, -0.4]);
    ring.push([-archR, wallH]);
    for (let k = 1; k < archPts; k++) {
      const a = Math.PI - (k / archPts) * Math.PI;
      ring.push([Math.cos(a) * archR, wallH + Math.sin(a) * (TUNNEL_HEIGHT - wallH)]);
    }
    ring.push([archR, wallH]);
    ring.push([archR, -0.4]);

    const per = ring.length;
    for (let r = 0; r < per; r++) {
      vPos.push(x, yBase + ring[r][1], tunZ + ring[r][0]);
      vUv.push(t, r / (per - 1));
    }
    if (i < tunSegs) {
      const base = i * per;
      const next = (i + 1) * per;
      for (let r = 0; r < per - 1; r++) {
        vIdx.push(base + r, next + r, base + r + 1);
        vIdx.push(base + r + 1, next + r, next + r + 1);
      }
    }

    // Raised stone curbs along both tunnel sides: inner/outer vertices (stride = 4 per ring!)
    const curbW = 0.85;
    const curbH = 0.34;
    // side 0 (-Z left wall looking East): inner at -(archR-curbW), outer at -archR
    cPos.push(
      x, yBase + curbH, tunZ - archR + curbW,
      x, yBase + curbH, tunZ - archR,
      // side 1 (+Z right wall looking East): inner at +(archR-curbW), outer at +archR
      x, yBase + curbH, tunZ + archR - curbW,
      x, yBase + curbH, tunZ + archR
    );
    const cv = t * 48;
    cUv.push(0, cv, 1, cv, 0, cv, 1, cv);
    if (i < tunSegs) {
      const cb = i * 4;
      // Proven v8 upward winding (stride +4/+5!) — zero diagonal bars across road asphalt!
      cIdx.push(cb, cb + 4, cb + 1, cb + 1, cb + 4, cb + 5);
      const cb2 = cb + 2;
      cIdx.push(cb2, cb2 + 1, cb2 + 4, cb2 + 1, cb2 + 5, cb2 + 4);
    }
  }

  const vaultGeo = new THREE.BufferGeometry();
  vaultGeo.setAttribute('position', new THREE.Float32BufferAttribute(vPos, 3));
  vaultGeo.setAttribute('uv', new THREE.Float32BufferAttribute(vUv, 2));
  vaultGeo.setIndex(vIdx);
  vaultGeo.computeVertexNormals();
  const vaultMesh = new THREE.Mesh(vaultGeo, vaultMat);
  vaultMesh.receiveShadow = true;
  root.add(vaultMesh);

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
  curbGeo.setIndex(cIdx);
  curbGeo.computeVertexNormals();
  const curbMesh = new THREE.Mesh(curbGeo, stoneMat);
  curbMesh.receiveShadow = true;
  root.add(curbMesh);

  // Interior carved stone arch ribs + daytime-lit amber lantern sconces + reflector studs
  const ribShape = new THREE.Shape();
  const innerRx = archR - 0.38;
  const innerRy = TUNNEL_HEIGHT - wallH - 0.36;
  const outerRx = archR + 0.16;
  const outerRy = TUNNEL_HEIGHT - wallH + 0.16;
  ribShape.moveTo(-outerRx, -0.2);
  ribShape.lineTo(-outerRx, wallH);
  for (let k = 0; k <= 16; k++) {
    const a = Math.PI - (k / 16) * Math.PI;
    ribShape.lineTo(Math.cos(a) * outerRx, wallH + Math.sin(a) * outerRy);
  }
  ribShape.lineTo(outerRx, -0.2);
  ribShape.lineTo(innerRx, -0.2);
  ribShape.lineTo(innerRx, wallH);
  for (let k = 16; k >= 0; k--) {
    const a = Math.PI - (k / 16) * Math.PI;
    ribShape.lineTo(Math.cos(a) * innerRx, wallH + Math.sin(a) * innerRy);
  }
  ribShape.lineTo(-innerRx, -0.2);
  ribShape.closePath();
  const ribGeo = new THREE.ExtrudeGeometry(ribShape, { depth: 0.92, bevelEnabled: false });
  ribGeo.translate(0, 0, -0.46);
  ribGeo.rotateY(Math.PI * 0.5);

  const ribCount = Math.floor(tunLen / 24);
  const ribInst = new THREE.InstancedMesh(ribGeo, ribStoneMat, ribCount);
  const tmp = new THREE.Object3D();
  for (let i = 0; i < ribCount; i++) {
    const t = (i + 0.5) / ribCount;
    const x = TUNNEL_WEST_PORTAL.x + t * tunLen;
    const y = TUNNEL_WEST_PORTAL.y + t * (TUNNEL_EAST_PORTAL.y - TUNNEL_WEST_PORTAL.y);
    tmp.position.set(x, y, tunZ);
    tmp.rotation.set(0, 0, 0);
    tmp.scale.set(1, 1, 1);
    tmp.updateMatrix();
    ribInst.setMatrixAt(i, tmp.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.computeBoundingSphere();
  root.add(ribInst);

  // Daytime-lit warm amber wall lantern sconces & glowing curb reflectors
  const sconceBracketGeo = new THREE.BoxGeometry(0.18, 0.24, 0.55);
  const sconceLanternGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.44, 6);
  const studGeo = new THREE.BoxGeometry(0.32, 0.08, 0.14);
  const studMat = new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0xffa822, emissiveIntensity: 2.2 });
  emissiveLampMats.push({ mat: studMat, day: 1.8, night: 3.4 });

  const lampCount = Math.floor(tunLen / 40) * 2;
  const brInst = new THREE.InstancedMesh(sconceBracketGeo, darkIronMat, lampCount);
  const glInst = new THREE.InstancedMesh(sconceLanternGeo, tunnelLampMat, lampCount);
  const studCount = Math.floor(tunLen / 18) * 2;
  const studInst = new THREE.InstancedMesh(studGeo, studMat, studCount);

  let li = 0;
  for (let x = TUNNEL_WEST_PORTAL.x + 22; x < TUNNEL_EAST_PORTAL.x - 16 && li + 1 < lampCount; x += 40) {
    const t = (x - TUNNEL_WEST_PORTAL.x) / tunLen;
    const y = TUNNEL_WEST_PORTAL.y + t * (TUNNEL_EAST_PORTAL.y - TUNNEL_WEST_PORTAL.y);
    for (const side of [-1, 1]) {
      tmp.position.set(x, y + 4.35, tunZ + side * (archR - 0.42));
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      brInst.setMatrixAt(li, tmp.matrix);
      tmp.position.set(x, y + 4.02, tunZ + side * (archR - 0.65));
      tmp.updateMatrix();
      glInst.setMatrixAt(li, tmp.matrix);
      li++;
    }
    const lp = { x, y: y + 4.4, z: tunZ, color: 0xffb355, dist: 38, power: 46, alwaysOn: true };
    lampPositions.push(lp);
    tunnelLampPositions.push(lp);
  }
  brInst.count = glInst.count = li;
  brInst.instanceMatrix.needsUpdate = true;
  glInst.instanceMatrix.needsUpdate = true;
  brInst.computeBoundingSphere(); glInst.computeBoundingSphere();
  root.add(brInst, glInst);

  let si = 0;
  for (let x = TUNNEL_WEST_PORTAL.x + 10; x < TUNNEL_EAST_PORTAL.x - 6 && si + 1 < studCount; x += 18) {
    const t = (x - TUNNEL_WEST_PORTAL.x) / tunLen;
    const y = TUNNEL_WEST_PORTAL.y + t * (TUNNEL_EAST_PORTAL.y - TUNNEL_WEST_PORTAL.y);
    for (const side of [-1, 1]) {
      tmp.position.set(x, y + 0.38, tunZ + side * (archR - 0.85));
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      studInst.setMatrixAt(si++, tmp.matrix);
    }
  }
  studInst.count = si;
  studInst.instanceMatrix.needsUpdate = true;
  studInst.computeBoundingSphere();
  root.add(studInst);

  // === 3. MONUMENTAL STONE-ENGRAVED PORTALS (West & East) ===
  function buildStonePortal(portalX, portalY, dir, engravePair) {
    // dir = -1 for West Portal (facing -X toward Emerald Lake), +1 for East Portal (facing +X toward Outer Alps)
    const g = new THREE.Group();
    g.position.set(portalX, portalY, tunZ);
    g.rotation.y = dir < 0 ? -Math.PI * 0.5 : Math.PI * 0.5;

    // Thick carved granite facade block with semi-circular arched cutout!
    const fw = 28.0;
    const fh = 15.8;
    const fd = 4.6;
    // Carve the opening cleanly using a single continuous outer-around-arch Shape (NO THREE.Path!)
    const solidShape = new THREE.Shape();
    const oW = fw * 0.5;
    const iW = archR - 0.05;
    const iRy = TUNNEL_HEIGHT - wallH - 0.02;
    solidShape.moveTo(-oW, -1.8);
    solidShape.lineTo(-iW, -1.8);
    solidShape.lineTo(-iW, wallH);
    for (let k = 0; k <= 20; k++) {
      const a = Math.PI - (k / 20) * Math.PI;
      solidShape.lineTo(Math.cos(a) * iW, wallH + Math.sin(a) * iRy);
    }
    solidShape.lineTo(iW, -1.8);
    solidShape.lineTo(oW, -1.8);
    solidShape.lineTo(oW, fh);
    solidShape.lineTo(-oW, fh);
    solidShape.closePath();

    const facadeGeo = new THREE.ExtrudeGeometry(solidShape, { depth: fd, bevelEnabled: false });
    facadeGeo.translate(0, 0, -fd * 0.85);
    const facade = new THREE.Mesh(facadeGeo, portalStoneMat);
    facade.castShadow = true;
    facade.receiveShadow = true;
    g.add(facade);

    // Protruding radial wedge voussoir arch stones around mouth! (even count centers keystone at exact crown!)
    const vCount = 16;
    const vBoxGeo = new THREE.BoxGeometry(1.18, 1.45, 0.82);
    for (let k = 0; k <= vCount; k++) {
      const a = Math.PI - (k / vCount) * Math.PI;
      const isKey = k === Math.floor(vCount / 2);
      const vr = archR + 0.65;
      const ry = TUNNEL_HEIGHT - wallH + 0.65;
      const vx = Math.cos(a) * vr;
      const vy = wallH + Math.sin(a) * ry;
      const stone = new THREE.Mesh(
        isKey ? new THREE.BoxGeometry(1.75, 2.25, 1.28) : vBoxGeo,
        isKey ? bronzeMat : ribStoneMat
      );
      stone.position.set(vx, vy, fd * 0.24);
      stone.rotation.z = a - Math.PI * 0.5;
      stone.castShadow = true;
      stone.receiveShadow = true;
      g.add(stone);
    }

    // Fluted granite corner pilasters with bases & capitals
    for (const s of [-1, 1]) {
      const px = s * (archR + 2.8);
      const pilBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 2.0), ribStoneMat);
      pilBase.position.set(px, 0.6, fd * 0.16);
      const pilShaft = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.0, 1.4), portalStoneMat);
      pilShaft.position.set(px, 7.6, fd * 0.14);
      const pilCap = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 2.1), ribStoneMat);
      pilCap.position.set(px, 14.3, fd * 0.20);
      pilBase.castShadow = pilShaft.castShadow = pilCap.castShadow = true;
      g.add(pilBase, pilShaft, pilCap);

      // Splayed granite wing walls anchoring the portal deep into the cliff flanks!
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 11.2, 16.0), portalStoneMat);
      wing.position.set(s * (archR + 5.8), 3.8, 5.2);
      wing.rotation.y = s * -0.44;
      wing.castShadow = true;
      wing.receiveShadow = true;
      g.add(wing);

      // Portal entrance bronze torch sconces
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.72, 6), tunnelLampMat);
      lamp.position.set(s * (archR + 1.45), 5.2, fd * 0.42);
      g.add(lamp);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.50, 0.42, 6), darkIronMat);
      cap.position.set(s * (archR + 1.45), 5.75, fd * 0.42);
      g.add(cap);
    }

    // Corbelled parapet cornice crowning the engraved stone lintel
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(fw + 1.8, 1.45, fd + 1.6), ribStoneMat);
    cornice.position.set(0, fh + 0.45, -fd * 0.28);
    cornice.castShadow = true;
    cornice.receiveShadow = true;
    g.add(cornice);

    // Gilt-bronze engraved granite plaque above the arch keystone!
    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(15.2, 3.65, 0.52), bronzeMat);
    plaqueFrame.position.set(0, 12.15, fd * 0.26);
    g.add(plaqueFrame);
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: engravePair.diff,
      normalMap: engravePair.nor,
      normalScale: new THREE.Vector2(3.0, 3.0),
      roughness: 0.72,
      metalness: 0.14,
    });
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.15), plaqueMat);
    plaque.position.set(0, 12.15, fd * 0.53);
    g.add(plaque);

    // Solid granite threshold apron tucked -0.30m below unbroken approach asphalt (zero ground gaps!)
    const apron = new THREE.Mesh(new THREE.BoxGeometry(26, 0.60, 18.0), apronStoneMat);
    apron.position.set(0, -0.30, 8.2);
    apron.receiveShadow = true;
    g.add(apron);

    // Add solid granite rock flanks to prevent driving around/into portal corners
    colliders.addBox(portalX, tunZ - (archR + 3.6), 3.4, 3.2, 0, 1, portalY - 2, portalY + 14);
    colliders.addBox(portalX, tunZ + (archR + 3.6), 3.4, 3.2, 0, 1, portalY - 2, portalY + 14);

    // Always-lit entrance lantern pool
    const entryLp = { x: portalX + dir * 4.5, y: portalY + 5.6, z: tunZ, color: 0xffc070, dist: 38, power: 42, alwaysOn: true };
    lampPositions.push(entryLp);
    tunnelLampPositions.push(entryLp);

    root.add(g);
  }

  buildStonePortal(TUNNEL_WEST_PORTAL.x, TUNNEL_WEST_PORTAL.y, -1, tex.tunnelEngrave);
  buildStonePortal(TUNNEL_EAST_PORTAL.x, TUNNEL_EAST_PORTAL.y, 1, tex.outerEngrave);

  // === 4. OUTER ALPS VALLEY TERRAIN MESH (seamless stitch at x=1520, shared terrainMat!) ===
  const outerW = OUTER_MAX_X - OUTER_MIN_X;
  const outerD = WORLD_HALF_SIZE * 2;
  const oGeo = new THREE.PlaneGeometry(outerW, outerD, 144, 160);
  oGeo.rotateX(-Math.PI * 0.5);
  oGeo.translate(OUTER_MIN_X + outerW * 0.5, 0, 0);

  const oPos = oGeo.attributes.position;
  const oBiome = new Float32Array(oPos.count * 4);
  for (let i = 0; i < oPos.count; i++) {
    const x = oPos.getX(i);
    const z = oPos.getZ(i);
    const y = world.outerTerrainHeight(x, z);
    oPos.setY(i, y);

    const dNoise = valueNoise(x * 0.015 + 7, z * 0.015 - 3);
    const forest = Math.min(1, (smoothstep(10.5, 22, y) * 0.65 + dNoise * 0.35) * (1 - smoothstep(32, 54, y)));
    const olDist = world.outerLoop.findClosest(x, z).dist;
    const roadSh = (1 - smoothstep(7.2, 11.2, olDist)) * 0.72;
    const railSh = (x > 1650 && x < 3220) ? (1 - smoothstep(4.5, 9.5, Math.abs(z - RAIL_Z))) * 0.85 : 0;
    const rockAlt = smoothstep(22, 46, y);
    const snowAlt = smoothstep(35, 58, y + (dNoise - 0.5) * 12.0);
    oBiome[i * 4 + 0] = forest;
    oBiome[i * 4 + 1] = rockAlt;
    oBiome[i * 4 + 2] = Math.max(roadSh, railSh);
    oBiome[i * 4 + 3] = snowAlt;
  }
  oGeo.setAttribute('aBiome', new THREE.BufferAttribute(oBiome, 4));
  oGeo.computeVertexNormals();

  const outerTerrainMesh = new THREE.Mesh(oGeo, terrainMat);
  outerTerrainMesh.receiveShadow = true;
  root.add(outerTerrainMesh);

  return {
    tunnelLampPositions,
    outerTerrainMesh,
    isNearTunnelLight(camPos) {
      if (!camPos) return false;
      return camPos.x >= TUNNEL_WEST_PORTAL.x - 45 && camPos.x <= TUNNEL_EAST_PORTAL.x + 45 && Math.abs(camPos.z - tunZ) < 50;
    },
  };
}
