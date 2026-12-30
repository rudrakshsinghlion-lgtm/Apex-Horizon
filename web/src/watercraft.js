import { THREE } from '../assets/vendor.js';
import { HARBOR_PIER_END_X, HARBOR_PIER_Z, riverCenterX } from './worldData.js';

// Ambient real-3D fleet on Emerald Alpine Lake using Poly Haven dutch_ship.glb & Mint powerboat/luxury_yacht GLBs!
export function buildWatercraft(scene, tex, world, vehFactory) {
  const root = new THREE.Group();
  scene.add(root);

  const wakeMat = new THREE.MeshBasicMaterial({ map: tex.smokeMap, color: 0xe6f4fb, transparent: true, opacity: 0.36, depthWrite: false });
  const lampGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff5d4, emissive: 0xffb347, emissiveIntensity: 2.6 });

  function makeWake(w, l) {
    const g = new THREE.Group();
    const p = new THREE.PlaneGeometry(w, l); p.rotateX(-Math.PI * 0.5);
    const lM = new THREE.Mesh(p, wakeMat); lM.position.set(-w * 0.4, 0.06, -l * 0.52); lM.rotation.y = 0.22;
    const rM = new THREE.Mesh(p, wakeMat); rM.position.set(w * 0.4, 0.06, -l * 0.52); rM.rotation.y = -0.22;
    g.add(lM, rM);
    return g;
  }

  function cloneWaterModel(url, targetLen, ySink, isShip = false) {
    const tpl = vehFactory.getTemplate(url);
    if (!tpl) return null;
    const g = new THREE.Group();
    const m = tpl.clone(true);
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true;
      if (isShip && o.material && (o.material.name || '').toLowerCase().includes('sail')) {
        o.material = o.material.clone();
        o.material.side = THREE.DoubleSide;
        o.material.transparent = false;
        o.material.alphaTest = 0;
        o.material.roughness = 0.88;
        o.material.color = new THREE.Color(0xf6efe2);
      }
    });
    m.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(m);
    const sz = new THREE.Vector3(); box.getSize(sz);
    if (sz.x > sz.z * 1.15) m.rotation.y = Math.PI * 0.5;
    if (isShip) m.rotation.y += Math.PI;
    m.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(m); box.getSize(sz);
    m.scale.multiplyScalar(targetLen / Math.max(0.1, sz.z));
    m.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(m);
    const ctr = new THREE.Vector3(); box.getCenter(ctr);
    m.position.x -= ctr.x; m.position.z -= ctr.z; m.position.y -= box.min.y + ySink;
    g.add(m);
    return g;
  }

  const animated = [];

  // 1. Grand cruising Poly Haven Tall Sailing Ship on north-west half of Emerald Alpine Lake!
  const ship1 = cloneWaterModel('./models/dutch_ship.glb', 28, 1.4, true);
  if (ship1) {
    const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), lampGlowMat); l1.position.set(0, 11.2, -10.2);
    const l2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), lampGlowMat); l2.position.set(0, 6.2, 11.8);
    ship1.add(l1, l2, makeWake(6.8, 20));
    root.add(ship1);
    animated.push({ mesh: ship1, mode: 'loop', cx: riverCenterX(-70) - 24, cz: -70, rx: 46, rz: 74, speed: 0.085, phase: 0.0 });
  }

  // 2. Moored Luxury Motor Yacht right beside Harbor Pier end!
  const yacht1 = cloneWaterModel('./models/luxury_yacht.glb', 18.0, 0.65, false);
  if (yacht1) {
    yacht1.position.set(HARBOR_PIER_END_X - 18, 0, HARBOR_PIER_Z - 26);
    yacht1.rotation.y = Math.PI * 0.42;
    const yl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), lampGlowMat); yl.position.set(0, 5.5, 0);
    yacht1.add(yl);
    root.add(yacht1);
    animated.push({ mesh: yacht1, mode: 'bob', baseY: 0, phase: 1.2 });
  }

  // 3. Cruising Offshore Racing Powerboat zipping across south Emerald Alpine Lake!
  const pb1 = cloneWaterModel('./models/powerboat.glb', 10.6, 0.25, false);
  if (pb1) {
    pb1.add(makeWake(3.2, 14));
    root.add(pb1);
    animated.push({ mesh: pb1, mode: 'loop', cx: riverCenterX(120) + 18, cz: 120, rx: 44, rz: 58, speed: 0.26, phase: 2.1 });
  }

  // 4. Second ambient Powerboat gently bobbing near south shore of pier
  const pb2 = cloneWaterModel('./models/powerboat.glb', 9.8, 0.25, false);
  if (pb2) {
    pb2.position.set(HARBOR_PIER_END_X + 18, 0, HARBOR_PIER_Z + 18);
    pb2.rotation.y = -Math.PI * 0.45;
    root.add(pb2);
    animated.push({ mesh: pb2, mode: 'bob', baseY: 0, phase: 0.4 });
  }

  return {
    update(dt, time, preset) {
      lampGlowMat.emissiveIntensity = preset?.isNight ? 3.8 : 1.0;
      for (const a of animated) {
        if (a.mode === 'loop') {
          const ang = time * a.speed + a.phase;
          const x = a.cx + Math.cos(ang) * a.rx;
          const z = a.cz + Math.sin(ang) * a.rz;
          const nx = a.cx + Math.cos(ang + 0.04) * a.rx;
          const nz = a.cz + Math.sin(ang + 0.04) * a.rz;
          a.mesh.position.set(x, Math.sin(time * 1.4 + a.phase) * 0.14, z);
          a.mesh.rotation.y = Math.atan2(nx - x, nz - z);
          a.mesh.rotation.z = Math.sin(time * 0.9 + a.phase) * 0.032;
          a.mesh.rotation.x = Math.cos(time * 1.1 + a.phase) * 0.018;
        } else {
          a.mesh.position.y = a.baseY + Math.sin(time * 1.6 + a.phase) * 0.09;
          a.mesh.rotation.z = Math.sin(time * 1.05 + a.phase) * 0.025;
        }
      }
    },
  };
}
