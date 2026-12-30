import { THREE } from '../assets/vendor.js';

export function createParticleSystem(scene, tex) {
  // Smoke / dust / snow spray / water splash pooled sprites
  const smokePool = [];
  const SMOKE_COUNT = 120;
  for (let i = 0; i < SMOKE_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex.smokeMap, color: 0xe6e4de, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    scene.add(sp);
    smokePool.push({ sp, life: 0, maxLife: 0.9, vel: new THREE.Vector3(), s0: 0.5, s1: 2.3, baseOp: 0.34 });
  }
  let smokeIdx = 0;

  // Collision spark / wood / rock debris burst pooled sprites!
  const sparkPool = [];
  const SPARK_COUNT = 64;
  for (let i = 0; i < SPARK_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex.glowMap,
      color: 0xffc857,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    scene.add(sp);
    sparkPool.push({ sp, life: 0, maxLife: 0.4, vel: new THREE.Vector3(), gravity: 14 });
  }
  let sparkIdx = 0;

  // Persistent tire skid marks on asphalt/wood
  const skidGeo = new THREE.PlaneGeometry(0.34, 1.25);
  skidGeo.rotateX(-Math.PI * 0.5);
  const skidMat = new THREE.MeshBasicMaterial({
    map: tex.skidMap,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const SKID_MAX = 360;
  const skids = new THREE.InstancedMesh(skidGeo, skidMat, SKID_MAX);
  skids.frustumCulled = false;
  const dummy = new THREE.Object3D();
  dummy.position.set(0, -100, 0);
  dummy.updateMatrix();
  for (let i = 0; i < SKID_MAX; i++) skids.setMatrixAt(i, dummy.matrix);
  scene.add(skids);
  let skidIdx = 0;

  // Ambient dust motes / fireflies around camera
  const moteCount = 260;
  const motePos = new Float32Array(moteCount * 3);
  const moteMeta = [];
  for (let i = 0; i < moteCount; i++) {
    const x = (Math.random() - 0.5) * 90;
    const y = 0.8 + Math.random() * 14;
    const z = (Math.random() - 0.5) * 90;
    motePos[i * 3] = x; motePos[i * 3 + 1] = y; motePos[i * 3 + 2] = z;
    moteMeta.push({ ox: x, oy: y, oz: z, phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.9 });
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0xffe4b5, map: tex.glowMap, size: 0.55, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  scene.add(motes);

  return {
    spawnPlume(x, y, z, vx, vz, mode = 'smoke') {
      const p = smokePool[smokeIdx];
      smokeIdx = (smokeIdx + 1) % SMOKE_COUNT;
      p.sp.position.set(x, y + 0.25, z);
      if (mode === 'water') {
        p.s0 = 0.55; p.s1 = 2.8; p.baseOp = 0.52; p.sp.material.color.setHex(0xdbf2ff); p.maxLife = 0.65;
      } else if (mode === 'snow') {
        p.s0 = 0.55; p.s1 = 2.6; p.baseOp = 0.46; p.sp.material.color.setHex(0xeaf2fc); p.maxLife = 0.9;
      } else if (mode === 'dust') {
        p.s0 = 0.52; p.s1 = 2.5; p.baseOp = 0.38; p.sp.material.color.setHex(0xbfa785); p.maxLife = 1.05;
      } else {
        p.s0 = 0.44; p.s1 = 2.2; p.baseOp = 0.34; p.sp.material.color.setHex(0xe5e7eb); p.maxLife = 0.85;
      }
      p.sp.material.rotation = Math.random() * Math.PI * 2;
      p.sp.scale.setScalar(p.s0);
      p.sp.visible = true;
      p.life = p.maxLife;
      p.vel.set(vx * 0.16 + (Math.random() - 0.5) * 1.4, (mode === 'water' ? 2.4 : 0.85) + Math.random() * 0.9, vz * 0.16 + (Math.random() - 0.5) * 1.4);
    },
    spawnImpact(x, y, z, matId = 0, intensity = 0.5) {
      const n = Math.min(20, Math.round(6 + intensity * 14));
      const color = matId === 2 ? 0xffd166 : matId === 3 ? 0xcbeeff : matId === 1 ? 0xd6d3cd : 0xc49560;
      const blend = matId === 2 ? THREE.AdditiveBlending : THREE.NormalBlending;
      for (let i = 0; i < n; i++) {
        if (matId === 3) {
          this.spawnPlume(x + (Math.random() - 0.5) * 1.2, y, z + (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 'water');
          continue;
        }
        const s = sparkPool[sparkIdx];
        sparkIdx = (sparkIdx + 1) % SPARK_COUNT;
        s.sp.material.color.setHex(color);
        s.sp.material.blending = blend;
        s.sp.position.set(x, y, z);
        const sc = (matId === 2 ? 0.32 : 0.42) + Math.random() * 0.35;
        s.sp.scale.setScalar(sc);
        s.sp.visible = true;
        s.maxLife = 0.25 + Math.random() * 0.32;
        s.life = s.maxLife;
        const spd = 2.5 + intensity * 9.0;
        s.vel.set((Math.random() - 0.5) * spd * 1.4, 2.0 + Math.random() * spd * 0.9, (Math.random() - 0.5) * spd * 1.4);
      }
    },
    spawnSkidPair(x, y, z, yaw, halfTrack = 0.85) {
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      for (const side of [-1, 1]) {
        dummy.position.set(x + rx * side * halfTrack, y + 0.08, z + rz * side * halfTrack);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        skids.setMatrixAt(skidIdx, dummy.matrix);
        skidIdx = (skidIdx + 1) % SKID_MAX;
      }
      skids.instanceMatrix.needsUpdate = true;
    },
    update(dt, time, target, isNight) {
      for (const p of smokePool) {
        if (!p.sp.visible) continue;
        p.life -= dt;
        if (p.life <= 0) { p.sp.visible = false; continue; }
        const t = 1 - p.life / p.maxLife;
        p.sp.position.addScaledVector(p.vel, dt);
        p.sp.scale.setScalar(THREE.MathUtils.lerp(p.s0, p.s1, t));
        p.sp.material.opacity = p.baseOp * (1 - t) * Math.min(1, t * 4);
        p.sp.material.rotation += dt * 0.55;
      }
      for (const s of sparkPool) {
        if (!s.sp.visible) continue;
        s.life -= dt;
        if (s.life <= 0) { s.sp.visible = false; continue; }
        s.vel.y -= s.gravity * dt;
        s.sp.position.addScaledVector(s.vel, dt);
        s.sp.material.opacity = Math.max(0, s.life / s.maxLife);
      }
      moteMat.color.setHex(isNight ? 0xbef264 : 0xffe4b5);
      moteMat.size = isNight ? 0.36 : 0.24;
      moteMat.opacity = isNight ? 0.68 : 0.30;
      const arr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        const m = moteMeta[i];
        arr[i * 3] = target.x + (((m.ox + time * 0.9 - target.x) % 90) + 135) % 90 - 45;
        arr[i * 3 + 1] = target.y + m.oy + Math.sin(time * m.speed + m.phase) * 0.9;
        arr[i * 3 + 2] = target.z + (((m.oz + time * 0.5 - target.z) % 90) + 135) % 90 - 45;
      }
      moteGeo.attributes.position.needsUpdate = true;
    },
  };
}
