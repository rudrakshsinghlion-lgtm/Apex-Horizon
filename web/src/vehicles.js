import { THREE } from '../assets/vendor.js';
import { NPC_COLORS } from './vehiclesData.js';
import { applyLimbAnimation } from './limbAnim.js';

export function createVehicleFactory(scene, tex) {
  const draco = new THREE.DRACOLoader();
  draco.setDecoderPath('./draco/');
  const gltf = new THREE.GLTFLoader();
  gltf.setDRACOLoader(draco);
  const loadGlb = (url) => new Promise((res, rej) => gltf.load(url, res, undefined, rej));

  const templates = new Map();

  const sharedTireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.9, metalness: 0.04 });
  const sharedPlateMat = new THREE.MeshStandardMaterial({ map: tex.plateMap, roughness: 0.42, metalness: 0.08 });
  const sharedCloneCache = new Map();
  const rotorDiscMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
  const ledRedMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2222, emissiveIntensity: 3.2 });
  const ledGreenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 3.2 });
  const wakeMat = new THREE.MeshBasicMaterial({ map: tex.smokeMap, color: 0xe6f4fb, transparent: true, opacity: 0.40, depthWrite: false });

  function makeContactShadow(w, l) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex.carShadowMap,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.38, l * 1.22), mat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.y = 0.04;
    return m;
  }

  function makeHeadlightSpots(chassis, halfW, frontZ, yPos = 0.72, intensity = 72) {
    const spots = [];
    for (const side of [-1, 1]) {
      const sp = new THREE.SpotLight(0xfff4df, 0, 125, Math.PI * 0.24, 0.50, 1.2);
      sp.position.set(side * halfW, yPos, frontZ);
      const tgt = new THREE.Object3D();
      tgt.position.set(side * 1.2, 0.08, frontZ + 40);
      chassis.add(sp, tgt);
      sp.target = tgt;
      spots.push({ sp, base: intensity });
    }
    return spots;
  }

  function makeWake(width, length) {
    const wg = new THREE.Group();
    const pGeo = new THREE.PlaneGeometry(width, length);
    pGeo.rotateX(-Math.PI * 0.5);
    const l = new THREE.Mesh(pGeo, wakeMat);
    l.position.set(-width * 0.42, 0.08, -length * 0.54); l.rotation.y = 0.22;
    const r = new THREE.Mesh(pGeo, wakeMat);
    r.position.set(width * 0.42, 0.08, -length * 0.54); r.rotation.y = -0.22;
    wg.add(l, r);
    return wg;
  }

  function mergeStaticMeshes(root, excludeSet) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const tmpM = new THREE.Matrix4();
    const nm = new THREE.Matrix3();
    const groups = new Map();
    const toRemove = [];
    root.traverse((nd) => {
      if (!nd.isMesh) return;
      let cur = nd;
      while (cur && cur !== root) { if (excludeSet.has(cur)) return; cur = cur.parent; }
      const g = nd.geometry;
      if (!g || !g.attributes || !g.attributes.position || Array.isArray(nd.material)) return;
      const sig = (g.attributes.normal ? 'N' : '') + (g.attributes.uv ? 'U' : '');
      const key = `${nd.material.uuid}|${sig}|${nd.castShadow ? 1 : 0}`;
      let gr = groups.get(key);
      if (!gr) { gr = { mat: nd.material, cast: nd.castShadow, recv: nd.receiveShadow, sig, parts: [], nVerts: 0, used: false }; groups.set(key, gr); }
      const src = g.index ? g.toNonIndexed() : g;
      const cnt = src.attributes.position.count;
      gr.parts.push({ src, mw: nd.matrixWorld.clone(), cnt });
      gr.nVerts += cnt;
      toRemove.push({ nd, key });
    });
    for (const gr of groups.values()) {
      if (gr.parts.length < 2) continue;
      const pos = new Float32Array(gr.nVerts * 3);
      const nor = gr.sig.includes('N') ? new Float32Array(gr.nVerts * 3) : null;
      const uv = gr.sig.includes('U') ? new Float32Array(gr.nVerts * 2) : null;
      let off = 0;
      for (const pt of gr.parts) {
        tmpM.multiplyMatrices(inv, pt.mw);
        const pa = pt.src.attributes.position;
        const m = tmpM.elements;
        for (let k = 0; k < pt.cnt; k++) {
          const x = pa.getX(k), y = pa.getY(k), z = pa.getZ(k), o3 = (off + k) * 3;
          pos[o3] = m[0]*x + m[4]*y + m[8]*z + m[12];
          pos[o3+1] = m[1]*x + m[5]*y + m[9]*z + m[13];
          pos[o3+2] = m[2]*x + m[6]*y + m[10]*z + m[14];
        }
        if (nor) {
          nm.getNormalMatrix(tmpM);
          const na = pt.src.attributes.normal, ne = nm.elements;
          for (let k = 0; k < pt.cnt; k++) {
            const x = na.getX(k), y = na.getY(k), z = na.getZ(k);
            const ox = ne[0]*x + ne[3]*y + ne[6]*z, oy = ne[1]*x + ne[4]*y + ne[7]*z, oz = ne[2]*x + ne[5]*y + ne[8]*z;
            const il = 1 / (Math.hypot(ox, oy, oz) || 1), o3 = (off + k) * 3;
            nor[o3] = ox*il; nor[o3+1] = oy*il; nor[o3+2] = oz*il;
          }
        }
        if (uv) {
          const ua = pt.src.attributes.uv;
          for (let k = 0; k < pt.cnt; k++) { const o2 = (off + k) * 2; uv[o2] = ua.getX(k); uv[o2+1] = ua.getY(k); }
        }
        off += pt.cnt;
      }
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      if (nor) mg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (uv) mg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      mg.computeBoundingSphere();
      const mm = new THREE.Mesh(mg, gr.mat); mm.castShadow = gr.cast; mm.receiveShadow = gr.recv;
      root.add(mm); gr.used = true;
    }
    for (let i = toRemove.length - 1; i >= 0; i--) {
      const { nd, key } = toRemove[i];
      const gr = groups.get(key);
      if (!gr || !gr.used || !nd.parent) continue;
      if (nd.children.length > 0) {
        const gp = new THREE.Object3D(); gp.name = nd.name;
        gp.position.copy(nd.position); gp.quaternion.copy(nd.quaternion); gp.scale.copy(nd.scale);
        for (const ch of nd.children.slice()) gp.add(ch);
        nd.parent.add(gp);
      }
      nd.parent.remove(nd);
    }
  }

  // === BUILD REAL 3D GLB VEHICLE (Land Cruiser, Baja Truck, Jeep 4x4, Powerboat, Luxury Yacht, Tall Ship, Drone!) ===
  function buildRealGlbAsset(spec, { isPlayer = false } = {}) {
    const tpl = templates.get(spec.glbUrl);
    if (!tpl) {
      throw new Error(`Missing template GLB: ${spec.glbUrl}`);
    }
    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);
    const model = tpl.clone(true);

    const isWater = spec.model === 'boat' || spec.model === 'ship';
    const isShip = spec.model === 'ship';
    const isDrone = spec.model === 'drone';

    const shadowMeshes = [];
    const shipSails = [];
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = isPlayer || !isWater;
      o.receiveShadow = true;
      if (o.castShadow) shadowMeshes.push(o);
      if (o.material) {
        const m = o.material.isMeshStandardMaterial ? (isPlayer ? o.material.clone() : o.material) : o.material;
        const mn = (m.name || '').toLowerCase();
        if (isShip && mn.includes('sail')) {
          m.side = THREE.DoubleSide;
          m.alphaTest = 0;
          m.transparent = false;
          m.roughness = 0.88;
          m.color = new THREE.Color(0xf6efe2);
          shipSails.push(m);
        } else if (m.isMeshStandardMaterial) {
          m.envMapIntensity = isWater ? 1.05 : isDrone ? 1.15 : 1.18;
          if (!isShip) {
            m.roughness = Math.min(0.85, Math.max(0.18, m.roughness ?? 0.45));
          }
        }
        o.material = m;
      }
    });

    // Align longest horizontal dimension cleanly along +Z (forward), apply optional rotY flip
    model.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(model);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    const longestHoriz = isDrone ? Math.max(sz.x, sz.z) : sz.z;
    if (!isDrone && sz.x > sz.z * 1.15) {
      model.rotation.y = Math.PI * 0.5;
    }
    if (spec.rotY) model.rotation.y += spec.rotY;
    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(model);
    box.getSize(sz);
    const targetSpan = isDrone ? (spec.width || 1.9) : (spec.length || 4.8);
    const denom = isDrone ? Math.max(sz.x, sz.z) : sz.z;
    const sc = targetSpan / Math.max(0.1, denom);
    model.scale.multiplyScalar(sc);
    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(model);
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);
    model.position.x -= ctr.x;
    model.position.z -= ctr.z;
    model.position.y -= box.min.y - (spec.yOffset ?? 0.02);
    if (isDrone) {
      // Center drone vertically around origin
      model.position.y = -(box.max.y - box.min.y) * 0.5;
    }
    model.updateMatrixWorld(true);
    chassis.add(model);

    const finalSz = new THREE.Vector3();
    box.getSize(finalSz);

    if (!isWater && !isDrone) {
      root.add(makeContactShadow(finalSz.x, finalSz.z));
    }

    // Add glowing night headlights / bow beacon / drone rotor blur discs & nav LEDs!
    const spots = [];
    const rotors = [];
    let wake = null;
    if (isPlayer) {
      if (isDrone) {
        const sp = new THREE.SpotLight(0xfff8ea, 0, 140, Math.PI * 0.32, 0.6, 1.0);
        sp.position.set(0, -0.1, 0.5);
        const tgt = new THREE.Object3D(); tgt.position.set(0, -14, 34);
        chassis.add(sp, tgt); sp.target = tgt; spots.push({ sp, base: 140 });
        // Spinning translucent rotor motion-blur discs + navigation LEDs at 4 arm corners
        const rx = finalSz.x * 0.38, rz = finalSz.z * 0.34, ry = finalSz.y * 0.25;
        for (const [ax, az, lm] of [[rx, rz, ledGreenMat], [-rx, rz, ledGreenMat], [rx, -rz, ledRedMat], [-rx, -rz, ledRedMat]]) {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.008, 16), rotorDiscMat);
          disc.position.set(ax, ry, az);
          const led = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), lm);
          led.position.set(ax, ry - 0.08, az);
          chassis.add(disc, led);
          rotors.push(disc);
        }
      } else if (isShip) {
        // Subtle brass bow/stern ship lanterns (bright at night, refined in daylight!) + white wake!
        const shipLampMat = new THREE.MeshStandardMaterial({ color: 0xfde8b8, emissive: 0xffb347, emissiveIntensity: 0.45, roughness: 0.25 });
        const mastLamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), shipLampMat);
        mastLamp.position.set(0, finalSz.y * 0.38, -finalSz.z * 0.38);
        const sternLamp = mastLamp.clone(); sternLamp.position.set(0, finalSz.y * 0.24, finalSz.z * 0.42);
        chassis.add(mastLamp, sternLamp);
        spots.push({ sp: { set intensity(v) { shipLampMat.emissiveIntensity = v > 0 ? 3.8 : 0.45; } }, base: 1 });
        wake = makeWake(finalSz.x * 1.15, finalSz.z * 0.9);
        wake.position.y = 0.06;
        root.add(wake);
      } else if (isWater) {
        const sp = new THREE.SpotLight(0xfff4df, 0, 140, Math.PI * 0.26, 0.5, 1.1);
        sp.position.set(0, finalSz.y * 0.45, finalSz.z * 0.42);
        const tgt = new THREE.Object3D(); tgt.position.set(0, 0.0, finalSz.z * 2.5);
        chassis.add(sp, tgt); sp.target = tgt; spots.push({ sp, base: 120 });
        wake = makeWake(finalSz.x * 1.35, finalSz.z * 1.15);
        wake.position.y = 0.06;
        root.add(wake);
      } else {
        spots.push(...makeHeadlightSpots(chassis, finalSz.x * 0.34, finalSz.z * 0.46, 0.96, 105));
      }
    }

    // Sleek rear brake glow strips for solid single-mesh 4x4s (dim dark ruby until braking)
    const brakeGlows = [];
    if (!isWater && !isDrone) {
      const bm = new THREE.MeshStandardMaterial({ color: 0x5c0c12, emissive: 0xef1020, emissiveIntensity: 0.08, roughness: 0.25 });
      for (const s of [-1, 1]) {
        const g = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.03), bm);
        g.position.set(s * finalSz.x * 0.35, 1.04, -finalSz.z * 0.485);
        chassis.add(g);
      }
      brakeGlows.push(bm);
    }

    let shadowActive = true;
    let rAngle = 0;
    return {
      root,
      chassis,
      spec,
      halfWidth: finalSz.x * 0.5,
      halfLength: finalSz.z * 0.5,
      setShadowActive(flag) {
        if (shadowActive === flag) return;
        shadowActive = flag;
        for (const m of shadowMeshes) m.castShadow = flag;
      },
      setBrakeLights(on) {
        for (const m of brakeGlows) m.emissiveIntensity = on ? 3.8 : 0.08;
      },
      setHeadlights(on) {
        for (const s of spots) s.sp.intensity = on ? s.base : 0;
      },
      applyVisualState(wheelSpin, steerAngle, bodyRoll, bodyPitch) {
        chassis.rotation.z = bodyRoll || 0;
        chassis.rotation.x = bodyPitch || 0;
        if (isDrone) {
          rAngle += 0.9 + Math.abs(wheelSpin || 0) * 0.02;
          for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y = (i % 2 === 0 ? 1 : -1) * rAngle;
        }
        if (wake) {
          wake.visible = Math.abs(wheelSpin || 0) > 0.2;
          wake.scale.setScalar(0.85 + Math.min(0.6, Math.abs(wheelSpin || 0) * 0.008));
        }
      },
    };
  }

  // Build GLB vehicle (Ferrari 458 / Strada GT / vibrant colored Concept NPC!)
  function buildGlbVehicle(spec, { isPlayer = false, useLod = false } = {}) {
    if (spec.glbUrl) return buildRealGlbAsset(spec, { isPlayer });

    const root = new THREE.Group();
    const chassis = new THREE.Group();
    root.add(chassis);
    const isFerrari = spec.model === 'ferrari';
    const tpl = isFerrari ? templates.get('./models/ferrari.glb') : templates.get(useLod ? './models/car_concept_lod.glb' : './models/car_concept.glb');
    const model = tpl.clone(true);

    const paintMat = new THREE.MeshPhysicalMaterial({
      color: spec.paintHex ?? spec.hex ?? 0xc2141c,
      metalness: spec.paintMetalness ?? spec.metal ?? 0.72,
      roughness: spec.paintRoughness ?? spec.rough ?? 0.17,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.32,
    });
    const paint2Mat = new THREE.MeshPhysicalMaterial({
      color: spec.paint2Hex ?? spec.hex2 ?? 0x161b22,
      metalness: 0.72,
      roughness: 0.26,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.15,
    });
    const glassMat = isPlayer
      ? new THREE.MeshPhysicalMaterial({ color: 0x0b161d, metalness: 0.12, roughness: 0.06, clearcoat: 0.95, clearcoatRoughness: 0.05, transparent: true, opacity: 0.56, envMapIntensity: 1.4 })
      : new THREE.MeshStandardMaterial({ color: 0x0a131a, metalness: 0.85, roughness: 0.1, envMapIntensity: 1.4 });
    const rimMat = new THREE.MeshStandardMaterial({ color: spec.rimHex ?? spec.rim ?? 0xd0d6de, metalness: 0.90, roughness: 0.22, envMapIntensity: 1.32 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: spec.caliperHex ?? spec.cal ?? 0xdc2626, metalness: 0.42, roughness: 0.3 });

    const headMats = [];
    const tailMats = [];
    const toStrip = [];

    model.traverse((o) => {
      if (!o.isMesh) return;
      const rawMat = Array.isArray(o.material) ? o.material[0] : o.material;
      const mn = ((rawMat && rawMat.name) || '').toLowerCase();
      const on = (o.name || '').toLowerCase();
      if (!isPlayer && !isFerrari && (mn.includes('interior') || mn.includes('engine') || mn.includes('wiper') || on.includes('interior') || on.includes('engine') || on.includes('wiper'))) {
        toStrip.push(o);
        return;
      }
      o.castShadow = true;
      o.receiveShadow = true;
      if (isFerrari) {
        if (on === 'body' || mn === 'body') o.material = paintMat;
        else if (on === 'glass' || mn.includes('glass')) o.material = glassMat;
        else if (on === 'lights_red' || mn.includes('brake') || on === 'taillights') {
          const m = new THREE.MeshStandardMaterial({ color: 0xdc1e2a, emissive: 0xb90420, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.15 });
          o.material = m; tailMats.push(m);
        } else if (mn.includes('projector') || mn.includes('turn_signal') || on === 'lights' || on === 'leds') {
          const m = new THREE.MeshStandardMaterial({ color: 0xeef2f7, emissive: 0xdce8f8, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0.2 });
          o.material = m; headMats.push(m);
        } else if (on.includes('rim') || on === 'nuts' || on === 'centre') o.material = rimMat;
        else if (on === 'brake') o.material = caliperMat;
        else if (mn.includes('tires')) o.material = sharedTireMat;
        else if (rawMat) { o.material = rawMat.clone(); if (o.material.isMeshStandardMaterial) o.material.envMapIntensity = 0.95; }
      } else {
        if (mn.includes('paint 1') || mn === 'palettematerial007' || on === 'bodyhood' || on.includes('color1') || on === 'bodypillars') {
          o.material = paintMat;
        } else if (mn.includes('paint 2') || mn.includes('panel sides') || mn === 'palettematerial006' || on === 'bodyroofpanel' || on.includes('color2') || on === 'bodyhoodtopgrill') {
          o.material = paint2Mat;
        } else if (mn.includes('glass') || mn === 'palettematerial001' || on.includes('windshield') || on.includes('window')) {
          o.material = glassMat;
        } else if (mn.includes('brakelight') || mn === 'palettematerial009' || on.includes('taillight')) {
          const m = new THREE.MeshStandardMaterial({ color: 0xdc1e2a, emissive: 0xb90420, emissiveIntensity: 0.6, roughness: 0.2 });
          o.material = m; tailMats.push(m);
        } else if (mn.includes('headlight') || mn === 'palettematerial010' || on.includes('headlight')) {
          const m = new THREE.MeshStandardMaterial({ color: 0xeef2f7, emissive: 0xdce8f8, emissiveIntensity: 0.55, roughness: 0.12 });
          o.material = m; headMats.push(m);
        } else if (mn.includes('rim1') || mn.includes('rim2')) o.material = rimMat;
        else if (mn.includes('brake') && !mn.includes('disc') && !mn.includes('light')) o.material = caliperMat;
        else if (mn.includes('tire')) o.material = sharedTireMat;
        else if (mn.includes('license')) o.material = sharedPlateMat;
        else if (rawMat) {
          o.material = isPlayer ? rawMat.clone() : (sharedCloneCache.get(rawMat.uuid) || (sharedCloneCache.set(rawMat.uuid, rawMat), rawMat));
        }
      }
    });

    for (let i = toStrip.length - 1; i >= 0; i--) {
      const nd = toStrip[i];
      if (nd.children.length === 0 && nd.parent) nd.parent.remove(nd);
      else nd.visible = false;
    }

    model.rotation.y = isFerrari ? Math.PI : 0;
    model.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(model);
    const sz = new THREE.Vector3();
    box.getSize(sz);
    if (!isFerrari) {
      const hObj = model.getObjectByName('BodyHeadlights');
      const tObj = model.getObjectByName('BodyTaillights');
      if (hObj && tObj) {
        const hp = new THREE.Vector3(), tp = new THREE.Vector3();
        hObj.getWorldPosition(hp); tObj.getWorldPosition(tp);
        if (hp.z < tp.z) {
          model.rotation.y += Math.PI;
          model.updateMatrixWorld(true);
          box = new THREE.Box3().setFromObject(model);
          box.getSize(sz);
        }
      }
    }
    const sc = (spec.length || 4.55) / Math.max(0.5, sz.z);
    model.scale.multiplyScalar(sc);
    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(model);
    const ctr = new THREE.Vector3();
    box.getCenter(ctr);
    model.position.x -= ctr.x;
    model.position.z -= ctr.z;
    model.position.y -= box.min.y - 0.03;
    model.updateMatrixWorld(true);
    chassis.add(model);

    const finalSz = new THREE.Vector3();
    box.getSize(finalSz);
    root.add(makeContactShadow(finalSz.x, finalSz.z));

    const wNames = isFerrari
      ? [{ name: 'wheel_fl', front: true }, { name: 'wheel_fr', front: true }, { name: 'wheel_rl', front: false }, { name: 'wheel_rr', front: false }]
      : [{ name: 'WheelFrontL', front: true }, { name: 'WheelFrontR', front: true }, { name: 'WheelRearL', front: false }, { name: 'WheelRearR', front: false }];
    const wheels = [];
    for (const wn of wNames) {
      const obj = model.getObjectByName(wn.name);
      if (obj) wheels.push({ obj, front: wn.front, baseQuat: isFerrari ? obj.quaternion.clone() : new THREE.Quaternion(), isFerrari });
    }
    if (!isFerrari) {
      const exclude = new Set();
      for (const w of wheels) exclude.add(w.obj);
      mergeStaticMeshes(model, exclude);
    }

    const shadowMeshes = [];
    model.traverse((o) => { if (o.isMesh && o.castShadow) shadowMeshes.push(o); });
    const steerWheel = isFerrari ? model.getObjectByName('steering_wheel') : null;
    const swBaseZ = steerWheel ? steerWheel.rotation.z : 0;
    const spots = isPlayer ? makeHeadlightSpots(chassis, finalSz.x * 0.34, finalSz.z * 0.48, 0.70, 72) : [];
    const xAxis = new THREE.Vector3(1, 0, 0), zAxis = new THREE.Vector3(0, 0, 1);
    const qSpin = new THREE.Quaternion(), qSteer = new THREE.Quaternion();
    let shadowActive = true;

    return {
      root, chassis, spec,
      halfWidth: finalSz.x * 0.5,
      halfLength: finalSz.z * 0.5,
      setShadowActive(flag) {
        if (shadowActive === flag) return;
        shadowActive = flag;
        for (let i = 0; i < shadowMeshes.length; i++) shadowMeshes[i].castShadow = flag;
      },
      setBrakeLights(on) { const v = on ? 2.8 : 0.48; for (const m of tailMats) m.emissiveIntensity = v; },
      setHeadlights(on) { const v = on ? 3.0 : 0.35; for (const m of headMats) m.emissiveIntensity = v; for (const s of spots) s.sp.intensity = on ? s.base : 0; },
      applyVisualState(wheelSpin, steerAngle, bodyRoll, bodyPitch) {
        chassis.rotation.z = bodyRoll || 0;
        chassis.rotation.x = bodyPitch || 0;
        for (const w of wheels) {
          w.obj.quaternion.copy(w.baseQuat);
          if (w.isFerrari) {
            if (w.front) { qSteer.setFromAxisAngle(zAxis, -(steerAngle || 0)); w.obj.quaternion.premultiply(qSteer); }
            qSpin.setFromAxisAngle(xAxis, -(wheelSpin || 0));
          } else {
            if (w.front && steerAngle) { qSteer.setFromAxisAngle(zAxis, steerAngle); w.obj.quaternion.premultiply(qSteer); }
            qSpin.setFromAxisAngle(xAxis, wheelSpin || 0);
          }
          w.obj.quaternion.multiply(qSpin);
        }
        if (steerWheel) steerWheel.rotation.z = swBaseZ - (steerAngle || 0) * 2.1;
      },
    };
  }

  return {
    async preload() {
      const urls = [
        './models/ferrari.glb',
        './models/car_concept.glb',
        './models/car_concept_lod.glb',
        './models/overland_4x4.glb',
        './models/baja_truck.glb',
        './models/jeep_4x4.glb',
        './models/powerboat.glb',
        './models/luxury_yacht.glb',
        './models/dutch_ship.glb',
        './models/drone.glb',
        './models/npcs/realistic_young_man.glb',
      ];
      const loaded = await Promise.all(urls.map((u) => loadGlb(u)));
      urls.forEach((u, i) => templates.set(u, loaded[i].scene));
    },
    getTemplate: (url) => templates.get(url),
    createPlayerVehicle(spec, isLocalPlayer = true) {
      if (spec.model === 'human') {
        const root = new THREE.Group();
        const chassis = new THREE.Group();
        root.add(chassis);
        const tpl = templates.get(spec.glbUrl || './models/npcs/realistic_young_man.glb');
        const model = tpl.clone(true);
        model.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true;
          o.receiveShadow = true;
          if (o.material && o.material.isMeshStandardMaterial) {
            o.material.envMapIntensity = 0.85;
            o.material.roughness = Math.max(0.45, o.material.roughness || 0.72);
          }
        });
        model.updateMatrixWorld(true);
        let box = new THREE.Box3().setFromObject(model);
        const sz = new THREE.Vector3(); box.getSize(sz);
        const sc = 1.78 / Math.max(0.1, sz.y);
        model.scale.multiplyScalar(sc);
        model.updateMatrixWorld(true);
        box = new THREE.Box3().setFromObject(model);
        const ctr = new THREE.Vector3(); box.getCenter(ctr);
        model.position.set(-ctr.x, -box.min.y, -ctr.z);
        const anim = applyLimbAnimation(model, { mode: 'biped', amp: 0.62, hipFrac: 0.50, shoulderFrac: 0.77, armXFrac: 0.42, cloneMaterial: true });
        chassis.add(model);
        root.add(makeContactShadow(0.95, 0.95));
        let shadowActive = true;
        let lastSpin = 0;
        let idleT = 0;
        let sitBlend = 0;
        return {
          root, chassis, spec,
          halfWidth: 0.35, halfLength: 0.35,
          setShadowActive(flag) {
            if (shadowActive === flag) return;
            shadowActive = flag;
            model.traverse((o) => { if (o.isMesh) o.castShadow = flag; });
          },
          setBrakeLights() {},
          setHeadlights() {},
          applyVisualState(wheelSpin, _st, _br, _bp, isSeated = false) {
            const delta = Math.abs((wheelSpin || 0) - lastSpin);
            lastSpin = wheelSpin || 0;
            idleT += 0.016;
            const targetSit = isSeated ? 1.0 : 0.0;
            sitBlend += (targetSit - sitBlend) * (isSeated ? 0.35 : 0.25);
            const moveBlend = isSeated ? 0 : Math.min(1, delta / 0.045);
            if (anim.uniforms) {
              anim.uniforms.uWalkPhase.value = lastSpin;
              anim.uniforms.uWalkAmp.value = anim.uniforms.uWalkAmp.value * 0.82 + (0.64 * moveBlend) * 0.18;
              anim.uniforms.uIdleTime.value = idleT;
              anim.uniforms.uSitBlend.value = sitBlend;
            }
            chassis.position.y = Math.abs(Math.sin(lastSpin)) * 0.055 * moveBlend + (0.08 * sitBlend);
            chassis.position.z = 0.12 * sitBlend;
          },
        };
      }
      return buildGlbVehicle(spec, { isPlayer: isLocalPlayer, useLod: false });
    },
    createTrafficRenderer(count = 14) {
      const npcs = [];
      for (let i = 0; i < count; i++) {
        const pal = NPC_COLORS[i % NPC_COLORS.length];
        const v = buildGlbVehicle(
          {
            model: pal.model,
            glbUrl: pal.glbUrl,
            length: pal.length || 4.58,
            paintHex: pal.hex,
            paint2Hex: pal.hex2,
            paintMetalness: pal.metal,
            paintRoughness: pal.rough,
            caliperHex: pal.cal,
            rimHex: pal.rim,
          },
          { isPlayer: false, useLod: true }
        );
        v.root.visible = false;
        scene.add(v.root);
        npcs.push(v);
      }
      return {
        applyStates(states, headlightsOn, px = 0, pz = 0) {
          if (!states) return;
          const n = Math.min(npcs.length, states.length);
          for (let i = 0; i < n; i++) {
            const st = states[i];
            const v = npcs[i];
            const dx = st.x - px, dz = st.z - pz;
            const d2 = dx * dx + dz * dz;
            if (d2 > 880 * 880) { v.root.visible = false; continue; }
            v.root.visible = true;
            v.root.position.set(st.x, st.y, st.z);
            v.root.rotation.set(st.pitch, st.yaw, 0, 'YXZ');
            v.setShadowActive(d2 < 68 * 68);
            v.setBrakeLights(st.braking);
            v.setHeadlights(headlightsOn);
            v.applyVisualState(st.wheelSpin, 0, st.bodyRoll, 0);
          }
          for (let i = n; i < npcs.length; i++) npcs[i].root.visible = false;
        },
      };
    },
  };
}
