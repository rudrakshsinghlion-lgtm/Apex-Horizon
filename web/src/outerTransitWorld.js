import { THREE } from '../assets/vendor.js';
import {
  RAIL_Z,
  RAIL_START_X,
  RAIL_END_X,
  RAIL_TUNNEL_PORTAL_X,
  TRAIN_STATION_POS,
  AIRPORT_POS,
  RUNWAY_CENTER_X,
  RUNWAY_CENTER_Z,
  RUNWAY_LEN,
  RUNWAY_W,
  clamp,
  lerp,
  smoothstep,
} from './worldData.js';

export function buildOuterTransitWorld(root, tex, colliders, lampPositions, emissiveLampMats, stoneMat, darkIronMat) {
  const anim = {
    trainRoot: null,
    trainHeadlight: null,
    trainTimer: 0,
    airlinerRoot: null,
    airlinerTimer: 0,
    windsockRoot: null,
    towerBeaconMat: null,
    runwayEdgeMat: null,
    greenLightMat: null,
    ready: false,
  };

  // === 1. RAILWAY BALLAST, DUAL 3D STEEL RAILS, OAK SLEEPERS & CATENARY GANTRIES ===
  const railY = 8.46;
  const railLen = RAIL_END_X - RAIL_START_X;
  const railMidX = (RAIL_START_X + RAIL_END_X) * 0.5;

  const ballastDiff = tex.gravelDiff.clone(); ballastDiff.repeat.set(95, 2.2); ballastDiff.needsUpdate = true;
  const ballastNor = tex.gravelNor.clone(); ballastNor.repeat.set(95, 2.2); ballastNor.needsUpdate = true;
  const ballastMat = new THREE.MeshStandardMaterial({
    map: ballastDiff,
    normalMap: ballastNor,
    normalScale: new THREE.Vector2(1.4, 1.4),
    color: 0x7c7870,
    roughness: 0.96,
  });
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.36, 7.6), ballastMat);
  ballast.position.set(railMidX, railY - 0.14, RAIL_Z);
  ballast.receiveShadow = true;
  root.add(ballast);

  // Dual continuous steel rails (1.435m gauge) with beveled top running head
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.88, roughness: 0.28 });
  for (const s of [-1, 1]) {
    const rz = RAIL_Z + s * 0.72;
    const web = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.16, 0.08), darkIronMat);
    web.position.set(railMidX, railY + 0.14, rz);
    const head = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.07, 0.14), railSteelMat);
    head.position.set(railMidX, railY + 0.24, rz);
    root.add(web, head);
  }

  // Instanced weathered oak crossties / sleepers along entire 1,600m line
  const sleeperMat = new THREE.MeshStandardMaterial({
    map: tex.oakDiff,
    normalMap: tex.oakNor,
    color: 0x5c4632,
    roughness: 0.92,
  });
  const sleeperStep = 1.9;
  const sleeperCnt = Math.floor(railLen / sleeperStep);
  const sleeperInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.14, 2.75), sleeperMat, sleeperCnt);
  sleeperInst.receiveShadow = true;
  const tmp = new THREE.Object3D();
  for (let i = 0; i < sleeperCnt; i++) {
    tmp.position.set(RAIL_START_X + i * sleeperStep, railY + 0.07, RAIL_Z);
    tmp.rotation.set(0, 0, 0);
    tmp.scale.set(1, 1, 1);
    tmp.updateMatrix();
    sleeperInst.setMatrixAt(i, tmp.matrix);
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  sleeperInst.computeBoundingSphere();
  root.add(sleeperInst);

  // Overhead electric catenary steel gantries + contact wire
  const catMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.44 });
  const catWire = new THREE.Mesh(new THREE.BoxGeometry(railLen - 60, 0.04, 0.04), darkIronMat);
  catWire.position.set(railMidX - 20, railY + 6.45, RAIL_Z);
  const catTop = new THREE.Mesh(new THREE.BoxGeometry(railLen - 60, 0.035, 0.035), darkIronMat);
  catTop.position.set(railMidX - 20, railY + 7.25, RAIL_Z);
  root.add(catWire, catTop);

  const gStep = 64;
  const gCnt = Math.floor((railLen - 120) / gStep);
  const mastGeo = new THREE.BoxGeometry(0.32, 8.8, 0.32);
  const armGeo = new THREE.BoxGeometry(0.22, 0.22, 8.8);
  const mastInst = new THREE.InstancedMesh(mastGeo, catMat, gCnt * 2);
  const armInst = new THREE.InstancedMesh(armGeo, catMat, gCnt);
  let mi = 0, ai = 0;
  for (let x = RAIL_START_X + 40; x < RAIL_TUNNEL_PORTAL_X - 45 && ai < gCnt; x += gStep) {
    for (const s of [-1, 1]) {
      tmp.position.set(x, railY + 4.4, RAIL_Z + s * 4.2);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      mastInst.setMatrixAt(mi++, tmp.matrix);
    }
    tmp.position.set(x, railY + 7.4, RAIL_Z);
    tmp.updateMatrix();
    armInst.setMatrixAt(ai++, tmp.matrix);
  }
  mastInst.count = mi; armInst.count = ai;
  mastInst.instanceMatrix.needsUpdate = true; armInst.instanceMatrix.needsUpdate = true;
  mastInst.computeBoundingSphere(); armInst.computeBoundingSphere();
  root.add(mastInst, armInst);

  // Dark shaft backing fully recessed inside mountain behind Railway Tunnel portal!
  const shaftVoid = new THREE.Mesh(
    new THREE.BoxGeometry(28, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0x05070a })
  );
  shaftVoid.position.set(3222, railY + 5.8, RAIL_Z);
  root.add(shaftVoid);
  // Wide gravel foundation skirt sealing portal cutout edges beneath rail tunnel side cheeks
  const railPortalPad = new THREE.Mesh(new THREE.BoxGeometry(30, 0.9, 30), ballastMat);
  railPortalPad.position.set(3205, 7.89, RAIL_Z);
  railPortalPad.receiveShadow = true;
  root.add(railPortalPad);

  // Alpine Central Station forecourt plaza & engraved granite arch sign
  const stnPlaza = new THREE.Mesh(new THREE.BoxGeometry(156, 0.32, 56), new THREE.MeshStandardMaterial({
    map: tex.stoneDiff, normalMap: tex.stoneNor, color: 0x6b7078, roughness: 0.90,
  }));
  stnPlaza.position.set(TRAIN_STATION_POS.x, 8.16, RAIL_Z + 48);
  stnPlaza.receiveShadow = true;
  root.add(stnPlaza);

  const stnSignMat = new THREE.MeshStandardMaterial({
    map: tex.stationSign.diff,
    normalMap: tex.stationSign.nor,
    normalScale: new THREE.Vector2(2.6, 2.6),
    roughness: 0.68,
    metalness: 0.14,
  });
  const stnSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 3.6), stnSignMat);
  stnSignMesh.position.set(TRAIN_STATION_POS.x, 14.8, RAIL_Z + 22);
  root.add(stnSignMesh);
  const stnSignBack = new THREE.Mesh(new THREE.BoxGeometry(16.6, 4.0, 0.45), stoneMat);
  stnSignBack.position.set(TRAIN_STATION_POS.x, 14.8, RAIL_Z + 21.75);
  root.add(stnSignBack);
  for (const s of [-7.4, 7.4]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.8, 0.9), stoneMat);
    col.position.set(TRAIN_STATION_POS.x + s, 11.4, RAIL_Z + 21.75);
    col.castShadow = true;
    root.add(col);
  }

  // Station warm lamps
  const stnBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffb347, emissiveIntensity: 2.2 });
  emissiveLampMats.push({ mat: stnBulbMat, day: 1.0, night: 4.0 });
  for (let x = TRAIN_STATION_POS.x - 45; x <= TRAIN_STATION_POS.x + 45; x += 22.5) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 8), darkIronMat);
    post.position.set(x, 10.6, RAIL_Z + 24);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), stnBulbMat);
    bulb.position.set(x, 13.0, RAIL_Z + 24);
    root.add(post, bulb);
    lampPositions.push({ x, y: 13.2, z: RAIL_Z + 24, color: 0xffcc80, dist: 34, power: 36 });
  }

  // === 2. ALPINE INTERNATIONAL AIRPORT: RUNWAY 09/27, TAXIWAY, APRON & LIGHTING ===
  const apY = 8.20;
  // Concrete/asphalt terminal apron & parallel taxiway (z = 186..359)
  const apronMat = new THREE.MeshStandardMaterial({
    map: tex.stoneDiff,
    normalMap: tex.roadNormal,
    color: 0x565c66,
    roughness: 0.92,
    metalness: 0.03,
  });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(910, 0.30, 174), apronMat);
  apron.position.set(RUNWAY_CENTER_X, apY - 0.08, 272);
  apron.receiveShadow = true;
  root.add(apron);

  // Yellow painted taxiway lead-in centerline & stand lines
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.72, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const taxiLine = new THREE.Mesh(new THREE.PlaneGeometry(760, 0.65), yellowLineMat);
  taxiLine.rotation.x = -Math.PI * 0.5;
  taxiLine.position.set(RUNWAY_CENTER_X, apY + 0.09, 342);
  root.add(taxiLine);
  for (const cx of [RUNWAY_CENTER_X - 310, RUNWAY_CENTER_X, RUNWAY_CENTER_X + 310]) {
    const conn = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 36), yellowLineMat);
    conn.rotation.x = -Math.PI * 0.5;
    conn.position.set(cx, apY + 0.09, 360);
    root.add(conn);
  }

  // Runway 09/27 (820m x 42m) — rotateY(+PI/2) puts '09' on West (-X) and '27' on East (+X)!
  const rwyMat = new THREE.MeshStandardMaterial({
    map: tex.runwayMap,
    normalMap: tex.roadNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.90,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const rwyGeo = new THREE.PlaneGeometry(RUNWAY_W, RUNWAY_LEN);
  rwyGeo.rotateX(-Math.PI * 0.5);
  rwyGeo.rotateY(Math.PI * 0.5);
  const runwayMesh = new THREE.Mesh(rwyGeo, rwyMat);
  runwayMesh.position.set(RUNWAY_CENTER_X, apY + 0.12, RUNWAY_CENTER_Z);
  runwayMesh.receiveShadow = true;
  root.add(runwayMesh);

  // Subtle paved runway shoulder border pad
  const rwyPad = new THREE.Mesh(new THREE.BoxGeometry(RUNWAY_LEN + 34, 0.24, RUNWAY_W + 18), new THREE.MeshStandardMaterial({
    map: tex.gravelDiff, color: 0x454950, roughness: 0.96,
  }));
  rwyPad.position.set(RUNWAY_CENTER_X, apY - 0.04, RUNWAY_CENTER_Z);
  rwyPad.receiveShadow = true;
  root.add(rwyPad);

  // Runway glowing edge lights, green thresholds & red tower beacon
  anim.runwayEdgeMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffe49e, emissiveIntensity: 2.2 });
  anim.greenLightMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 2.8 });
  anim.towerBeaconMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff1e1e, emissiveIntensity: 4.5 });
  emissiveLampMats.push({ mat: anim.runwayEdgeMat, day: 1.6, night: 4.2 });
  emissiveLampMats.push({ mat: anim.greenLightMat, day: 2.0, night: 4.5 });

  const edgeGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.65, 6);
  const edgeCnt = 40;
  const edgeInst = new THREE.InstancedMesh(edgeGeo, anim.runwayEdgeMat, edgeCnt);
  let ei = 0;
  for (let x = RUNWAY_CENTER_X - RUNWAY_LEN * 0.48; x <= RUNWAY_CENTER_X + RUNWAY_LEN * 0.48 + 1 && ei + 1 < edgeCnt; x += RUNWAY_LEN / 19) {
    for (const s of [-1, 1]) {
      tmp.position.set(x, apY + 0.35, RUNWAY_CENTER_Z + s * (RUNWAY_W * 0.5 + 1.6));
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      edgeInst.setMatrixAt(ei++, tmp.matrix);
    }
  }
  edgeInst.count = ei; edgeInst.instanceMatrix.needsUpdate = true; edgeInst.computeBoundingSphere();
  root.add(edgeInst);

  // Threshold green lights (West '09' & East '27') + approach stanchions
  for (const endX of [RUNWAY_CENTER_X - RUNWAY_LEN * 0.5 - 1.5, RUNWAY_CENTER_X + RUNWAY_LEN * 0.5 + 1.5]) {
    for (let k = -3; k <= 3; k++) {
      const gl = new THREE.Mesh(edgeGeo, anim.greenLightMat);
      gl.position.set(endX, apY + 0.38, RUNWAY_CENTER_Z + k * 6.0);
      root.add(gl);
    }
  }

  // Helper: normalize GLB scale & bottom flush to y=0 inside a clean holder Group
  function fitModel(srcScene, targetSize, axis = 'max', rotY = 0) {
    const m = srcScene.clone(true);
    m.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    m.rotation.y = rotY;
    m.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(m);
    const sz = new THREE.Vector3(); box.getSize(sz);
    const denom = axis === 'x' ? sz.x : axis === 'y' ? sz.y : axis === 'z' ? sz.z : Math.max(sz.x, sz.y, sz.z);
    const sc = targetSize / Math.max(0.01, denom);
    m.scale.multiplyScalar(sc);
    m.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(m);
    const ctr = new THREE.Vector3(); box.getCenter(ctr);
    m.position.set(-ctr.x, -box.min.y, -ctr.z);
    const holder = new THREE.Group();
    holder.add(m);
    const finalSize = new THREE.Vector3(); box.getSize(finalSize);
    return { holder, size: finalSize };
  }

  // === 3. ASYNC LOAD OF ALL 13 REAL CC0 TRANSIT & AIRPORT 3D MODELS ===
  async function loadModels() {
    const draco = new THREE.DRACOLoader();
    draco.setDecoderPath('./draco/');
    const gltf = new THREE.GLTFLoader();
    gltf.setDRACOLoader(draco);
    const load = (u) => new Promise((res, rej) => gltf.load(u, res, undefined, rej)).catch((e) => {
      console.warn('Transit GLB missing:', u, e);
      return null;
    });

    const [
      stationG, platformG, clockG, railTunG, locoG, coachG,
      terminalG, towerG, hangarG, windsockG, airlinerG, jetG, propG,
    ] = await Promise.all([
      load('./models/train_station.glb'),
      load('./models/train_platform.glb'),
      load('./models/station_clock.glb'),
      load('./models/railway_tunnel.glb'),
      load('./models/express_train.glb'),
      load('./models/train_coach.glb'),
      load('./models/airport_terminal.glb'),
      load('./models/control_tower.glb'),
      load('./models/aircraft_hangar.glb'),
      load('./models/windsock.glb'),
      load('./models/airliner.glb'),
      load('./models/private_jet.glb'),
      load('./models/prop_plane.glb'),
    ]);

    // --- Railway Station, Platforms, Clock & Mountain Tunnel ---
    if (stationG?.scene) {
      const { holder, size } = fitModel(stationG.scene, 56, 'x', 0);
      holder.position.set(TRAIN_STATION_POS.x, 8.20, RAIL_Z - 32);
      root.add(holder);
      colliders.addBox(TRAIN_STATION_POS.x, RAIL_Z - 32, size.x * 0.45, size.z * 0.42, 0, 1, 7, 38);
    }
    if (platformG?.scene) {
      for (const ox of [-27, 0, 27]) {
        const { holder } = fitModel(platformG.scene, 28, 'x', 0);
        holder.position.set(TRAIN_STATION_POS.x + ox, 8.20, RAIL_Z - 11.5);
        root.add(holder);
      }
      colliders.addBox(TRAIN_STATION_POS.x, RAIL_Z - 11.5, 42, 3.8, 0, 1, 7, 16);
    }
    if (clockG?.scene) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 6.2, 8), darkIronMat);
      post.position.set(TRAIN_STATION_POS.x - 16, 11.4, RAIL_Z + 22);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 2.2), darkIronMat);
      arm.position.set(TRAIN_STATION_POS.x - 16, 14.3, RAIL_Z + 22);
      root.add(post, arm);
      const { holder } = fitModel(clockG.scene, 3.2, 'y', 0);
      holder.position.set(TRAIN_STATION_POS.x - 16, 11.6, RAIL_Z + 22);
      root.add(holder);
      colliders.addCircle(TRAIN_STATION_POS.x - 16, RAIL_Z + 22, 0.7, 2, 7, 16);
    }
    if (railTunG?.scene) {
      const { holder } = fitModel(railTunG.scene, 22, 'y', -Math.PI * 0.5);
      holder.position.set(3201, 8.15, RAIL_Z);
      root.add(holder);
    }

    // --- Animated Express Bullet Train + 2 Passenger Coaches (axis='x' after rotateY(+PI/2)!) ---
    if (locoG?.scene) {
      const tr = new THREE.Group();
      const loco = fitModel(locoG.scene, 20.5, 'x', Math.PI * 0.5);
      tr.add(loco.holder);
      const cOff = [-20.0, -39.2];
      if (coachG?.scene) {
        for (const ox of cOff) {
          const coach = fitModel(coachG.scene, 18.6, 'x', Math.PI * 0.5);
          coach.holder.position.x = ox;
          tr.add(coach.holder);
        }
      }
      const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.85 });
      for (const sz of [-0.75, 0.75]) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), hlMat);
        bulb.position.set(9.8, 1.45, sz);
        tr.add(bulb);
      }
      tr.position.set(TRAIN_STATION_POS.x, railY + 0.28, RAIL_Z);
      root.add(tr);
      anim.trainRoot = tr;
    }

    // --- Airport Terminal, Control Tower, Hangars & Windsock ---
    if (terminalG?.scene) {
      const { holder, size } = fitModel(terminalG.scene, 112, 'x', 0);
      holder.position.set(RUNWAY_CENTER_X, apY + 0.04, 224);
      root.add(holder);
      colliders.addBox(RUNWAY_CENTER_X, 224, size.x * 0.46, size.z * 0.42, 0, 1, 7, 40);
    }
    if (towerG?.scene) {
      const { holder, size } = fitModel(towerG.scene, 42, 'y', 0);
      holder.position.set(RUNWAY_CENTER_X + 86, apY + 0.04, 220);
      root.add(holder);
      colliders.addCircle(RUNWAY_CENTER_X + 86, 220, size.x * 0.38, 1, 7, 52);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), anim.towerBeaconMat);
      beacon.position.set(RUNWAY_CENTER_X + 86, apY + 42.6, 220);
      root.add(beacon);
      lampPositions.push({ x: RUNWAY_CENTER_X + 86, y: apY + 42.5, z: 220, color: 0xff2b2b, dist: 50, power: 40 });
    }
    if (hangarG?.scene) {
      for (const hx of [RUNWAY_CENTER_X - 210, RUNWAY_CENTER_X - 285]) {
        const { holder, size } = fitModel(hangarG.scene, 42, 'x', 0);
        holder.position.set(hx, apY + 0.04, 228);
        root.add(holder);
        colliders.addBox(hx, 228, size.x * 0.46, size.z * 0.44, 0, 2, 7, 30);
      }
    }
    if (windsockG?.scene) {
      const { holder } = fitModel(windsockG.scene, 9.5, 'y', 0.4);
      holder.position.set(RUNWAY_CENTER_X - 365, apY + 0.04, 344);
      root.add(holder);
      anim.windsockRoot = holder;
      colliders.addCircle(RUNWAY_CENTER_X - 365, 344, 0.45, 2, 7, 18);
    }

    // --- Parked Aircraft on Apron + Flying / Taking-Off Airliner! ---
    if (airlinerG?.scene) {
      const parked = fitModel(airlinerG.scene, 44, 'max', 0.35);
      parked.holder.position.set(RUNWAY_CENTER_X + 12, apY + 0.08, 306);
      root.add(parked.holder);
      colliders.addBox(RUNWAY_CENTER_X + 12, 306, 16, 16, 0.35, 2, 7, 18);

      // Flying Airliner performing continuous takeoff -> Alpine banking orbit -> landing loop!
      const flyer = fitModel(airlinerG.scene, 44, 'x', Math.PI * 0.5);
      const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
      const navGrn = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), new THREE.MeshBasicMaterial({ color: 0x22ff55 }));
      navRed.position.set(0, 2.2, -19.5);
      navGrn.position.set(0, 2.2, 19.5);
      flyer.holder.add(navRed, navGrn);
      flyer.holder.position.set(RUNWAY_CENTER_X - 180, apY + 0.14, RUNWAY_CENTER_Z);
      root.add(flyer.holder);
      anim.airlinerRoot = flyer.holder;
    }
    if (jetG?.scene) {
      const { holder } = fitModel(jetG.scene, 20, 'z', -0.45);
      holder.position.set(RUNWAY_CENTER_X - 96, apY + 0.08, 306);
      root.add(holder);
      colliders.addCircle(RUNWAY_CENTER_X - 96, 306, 6.5, 2, 7, 14);
    }
    if (propG?.scene) {
      const { holder } = fitModel(propG.scene, 13, 'x', 0.28);
      holder.position.set(RUNWAY_CENTER_X - 246, apY + 0.08, 294);
      root.add(holder);
      colliders.addCircle(RUNWAY_CENTER_X - 246, 294, 4.8, 2, 7, 12);
    }

    anim.ready = true;
  }

  function update(dt, time, preset) {
    // 1. Express Bullet Train schedule: West tunnel -> Station boarding pause (6s) -> East mountain tunnel -> loop
    if (anim.trainRoot) {
      anim.trainTimer = (anim.trainTimer + dt) % 62;
      const t = anim.trainTimer;
      let tx = TRAIN_STATION_POS.x;
      if (t < 20) {
        // Approach from West x=1710 -> station x=2220 (ease-out braking!)
        const u = t / 20;
        const e = 1 - Math.pow(1 - u, 2.2);
        tx = lerp(1710, TRAIN_STATION_POS.x, e);
      } else if (t < 26) {
        // Boarding stop at Alpine Central Station!
        tx = TRAIN_STATION_POS.x;
      } else if (t < 52) {
        // Accelerate East into Far East mountain tunnel x=2220 -> 3270!
        const u = (t - 26) / 26;
        const e = Math.pow(u, 1.85);
        tx = lerp(TRAIN_STATION_POS.x, 3270, e);
      } else {
        // Rapid return unseen inside tunnel / start reset
        tx = 1710;
      }
      anim.trainRoot.position.x = tx;
      anim.trainRoot.visible = t < 51.5;
    }

    // 2. Airliner continuous takeoff -> wide banking Alps orbit -> final approach -> touchdown!
    if (anim.airlinerRoot) {
      anim.airlinerTimer = (anim.airlinerTimer + dt) % 58;
      const t = anim.airlinerTimer;
      let ax = RUNWAY_CENTER_X;
      let ay = apY + 0.14;
      let az = RUNWAY_CENTER_Z;
      let yaw = 0; // +X Eastbound (nose aligned along +X)
      let pitch = 0;
      let bank = 0;

      if (t < 10) {
        // Takeoff roll down Runway 09 -> 27!
        const u = t / 10;
        ax = lerp(RUNWAY_CENTER_X - 365, RUNWAY_CENTER_X + 260, u * u);
        if (u > 0.72) {
          const rotU = (u - 0.72) / 0.28;
          ay = apY + 0.14 + rotU * rotU * 24;
          pitch = rotU * 0.22;
        }
      } else if (t < 16) {
        // Initial climb straight out East
        const u = (t - 10) / 6;
        ax = lerp(RUNWAY_CENTER_X + 260, RUNWAY_CENTER_X + 640, u);
        ay = lerp(apY + 24.14, apY + 128, smoothstep(0, 1, u));
        pitch = lerp(0.22, 0.08, u);
      } else if (t < 42) {
        // Sweeping North Alpine banking oval back around to West final!
        const u = (t - 16) / 26;
        const ang = u * Math.PI; // 0 (East) -> PI/2 (North high over valley!) -> PI (West)
        const rx = 640;
        const rz = 460;
        ax = RUNWAY_CENTER_X + Math.cos(ang) * rx;
        az = RUNWAY_CENTER_Z - Math.sin(ang) * rz;
        ay = apY + 128 + Math.sin(ang) * 28;
        // Tangent heading along ellipse
        const dx = -Math.sin(ang) * rx;
        const dz = -Math.cos(ang) * rz;
        yaw = Math.atan2(-dz, dx);
        bank = -0.34 * Math.sin(ang);
      } else {
        // Final approach descending onto Runway 09 West threshold!
        const u = (t - 42) / 16;
        ax = lerp(RUNWAY_CENTER_X - 640, RUNWAY_CENTER_X - 365, smoothstep(0, 1, u));
        ay = lerp(apY + 128, apY + 0.14, Math.pow(u, 0.85));
        pitch = lerp(-0.10, 0.04, smoothstep(0.6, 1.0, u));
        yaw = 0;
      }

      anim.airlinerRoot.position.set(ax, ay, az);
      anim.airlinerRoot.rotation.set(bank, yaw, pitch, 'YXZ');
    }

    // 3. Windsock gentle breeze flutter
    if (anim.windsockRoot) {
      anim.windsockRoot.rotation.y = 0.4 + Math.sin(time * 1.4) * 0.12;
      anim.windsockRoot.rotation.z = Math.sin(time * 3.1) * 0.04;
    }

    // 4. Blinking ATC Tower red obstruction beacon
    if (anim.towerBeaconMat) {
      const pulse = Math.sin(time * 3.8) > 0.35 ? 1.0 : 0.15;
      anim.towerBeaconMat.emissiveIntensity = (preset.isNight ? 5.5 : 3.2) * pulse;
    }
  }

  return {
    loadModels,
    update,
    isReady: () => anim.ready,
  };
}
