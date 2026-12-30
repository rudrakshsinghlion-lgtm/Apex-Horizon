import {
  PLAYABLE_LIMIT_X,
  PLAYABLE_MIN_X,
  PLAYABLE_MAX_X,
  PLAYABLE_LIMIT_Z,
  NORTH_BRIDGE_CX,
  NORTH_BRIDGE_Z,
  SOUTH_BRIDGE_CX,
  SOUTH_BRIDGE_Z,
  SURF_GRIP,
  SURF_DRAG,
  SURF_WATER_SHALLOW,
  SURF_WOOD,
  SURF_SNOW,
  SURF_GRAVEL,
  SURF_GRASS,
  SURF_SAND,
  clamp,
  lerp,
  smoothstep,
  createWorldData,
  createColliderGrid,
} from './worldData.js';
import { VEHICLES, NPC_COLORS } from './vehiclesData.js';

function damp(a, b, rate, dt) {
  return lerp(a, b, 1 - Math.exp(-rate * dt));
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Torque curve shaped realistically by engine type
function engineTorqueFactor(rpmNorm, soundType) {
  const r = clamp(rpmNorm, 0, 1);
  if (soundType === 'v8_diesel') {
    // Huge low-end torque for off-roader rock/hill climbing
    return 0.72 + 0.34 * Math.sin(r * Math.PI * 0.85) - 0.14 * r * r;
  }
  if (soundType === 'tt_gt') {
    // Broad twin-turbo flat torque plateau
    return 0.62 + 0.42 * smoothstep(0.12, 0.38, r) * (1 - 0.18 * smoothstep(0.84, 1.0, r));
  }
  // High-revving naturally aspirated V8 screams at top end
  return 0.56 + 0.48 * Math.pow(r, 0.55) * (1 - 0.15 * smoothstep(0.90, 1.0, r));
}

export function createPhysicsSim() {
  const world = createWorldData();
  const colliders = createColliderGrid(48);
  const players = new Map();
  const npcs = [];
  let spawnCounter = 0;

  // Spawn 14 vibrant colorful NPC traffic vehicles spread around the 5.2 km scenic highway!
  const npcCount = 14;
  for (let i = 0; i < npcCount; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const u = i === 0 ? 0.045 : i === 1 ? 0.095 : (i / npcCount + 0.13) % 1;
    const laneOffset = dir * 3.6;
    const colorIdx = i % NPC_COLORS.length;
    const isOff = NPC_COLORS[colorIdx].model === 'glb_static';
    const baseSpeed = isOff ? 14 + (i % 3) * 2.2 : 16 + (i % 4) * 3.0;
    const p = world.highway.getPointAt(u);
    const t = world.highway.getTangentAt(u);
    const rl = Math.hypot(-t.z, t.x) || 1;
    const x = p.x + (-t.z / rl) * laneOffset;
    const z = p.z + (t.x / rl) * laneOffset;
    const y = world.sampleSurfaceHeight(x, z);
    const uAhead = (u + (dir * 5.0) / world.roadLength + 1) % 1;
    const pa = world.highway.getPointAt(uAhead);
    const ta = world.highway.getTangentAt(uAhead);
    const rla = Math.hypot(-ta.z, ta.x) || 1;
    const xa = pa.x + (-ta.z / rla) * laneOffset;
    const za = pa.z + (ta.x / rla) * laneOffset;
    const ya = world.sampleSurfaceHeight(xa, za);
    npcs.push({
      u,
      dir,
      laneOffset,
      baseSpeed,
      speed: baseSpeed,
      x, y, z,
      yaw: Math.atan2(xa - x, za - z),
      pitch: -Math.atan2(ya - y, Math.max(0.01, Math.hypot(xa - x, za - z))),
      bodyRoll: 0,
      wheelSpin: 0,
      braking: false,
      colorIdx,
      radius: isOff ? 1.55 : 1.38,
    });
  }

  function resetPlayer(p) {
    if (p.x >= 915 && p.x <= 1600 && Math.abs(p.z + 15) < 40) {
      p.z = -15;
      p.y = world.sampleSurfaceHeight(p.x, p.z, 8.0);
      p.yaw = Math.PI * 0.5;
    } else if (p.x > 1600) {
      const { sample } = world.outerLoop.findClosest(p.x, p.z);
      p.x = sample.pt.x;
      p.z = sample.pt.z;
      p.y = world.sampleSurfaceHeight(p.x, p.z, sample.pt.y);
      p.yaw = Math.atan2(sample.tan.x, sample.tan.z);
    } else {
      const { sample } = world.highway.findClosest(p.x, p.z);
      p.x = sample.pt.x;
      p.z = sample.pt.z;
      p.y = world.sampleSurfaceHeight(p.x, p.z);
      p.yaw = Math.atan2(sample.tan.x, sample.tan.z);
    }
    p.vy = 0;
    p.vx = 0;
    p.vz = 0;
    p.yawRate = 0;
    p.pitch = 0;
    p.roll = 0;
    p.bodyRoll = 0;
    p.bodyPitch = 0;
    p.suspHeave = 0;
    p.suspVel = 0;
    p.steerNorm = 0;
    p.steerAngle = 0;
    p.forwardSpeed = 0;
    p.kmh = 0;
    p.gearIdx = 0;
    p.gear = 'N';
    p.rpmNorm = 0.14;
    p.slip = 0;
    p.drifting = false;
    p.kickingDust = false;
    p.inSnow = false;
    p.inWater = false;
    p.surf = 0;
    p.onRoad = true;
    p.airborne = false;
    p.waterTimer = 0;
    p.emitSkid = false;
    p.pendingCol = null;
    p.joltPitch = 0;
    p.joltRoll = 0;
    p.camMaxY = 9999;
    p.lastSafeX = p.x;
    p.lastSafeZ = p.z;
  }

  function recordCollision(p, intensity, matId, x, y, z) {
    if (intensity < 0.06) return;
    if (!p.pendingCol || intensity > p.pendingCol.i) {
      p.pendingCol = { i: clamp(intensity, 0, 1), m: matId, x, y, z };
    }
    p.joltPitch = clamp(p.joltPitch + (Math.random() - 0.5) * intensity * 0.06, -0.09, 0.09);
    p.joltRoll = clamp(p.joltRoll + (Math.random() - 0.5) * intensity * 0.08, -0.10, 0.10);
  }

  const hitOut = { hit: false, pen: 0, nx: 0, nz: 0, mat: 0 };

  function stepPlayers(dt) {
    const plist = Array.from(players.values());
    for (let i = 0; i < plist.length; i++) {
      const p = plist[i];
      const spec = VEHICLES[p.carIdx] || VEHICLES[0];
      const inp = p.input;
      const gas = inp.gas ? 1 : 0;
      const brake = inp.brake ? 1 : 0;
      const drift = inp.drift ? 1 : 0;
      const steerInput = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);

      // Handle smooth Boat & Drone physics branches before land vehicle physics!
      const limitMs = clamp((p.speedLimitKmh || 400) / 3.6, 11.1, 111.5);
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      const rx = Math.cos(p.yaw);
      const rz = -Math.sin(p.yaw);

      if (spec.model === 'drone') {
        // === FPV / CAMERA QUADCOPTER FLIGHT PHYSICS ===
        const up = inp.up ? 1 : 0;
        const dn = inp.down ? 1 : 0;
        const vClimbIn = (up - dn) + (drift ? 1 : 0); // Spacebar / UP lifts smoothly!
        const droneMax = Math.min(spec.topSpeed, limitMs);

        // Smooth responsive yaw turning + subtle bank roll into turns
        const yawTarget = steerInput * 2.15;
        p.yawRate = damp(p.yawRate, yawTarget, 7.5, dt);
        p.yaw = wrapAngle(p.yaw + p.yawRate * dt);
        const dfx = Math.sin(p.yaw);
        const dfz = Math.cos(p.yaw);

        const moveCmd = gas - brake;
        const accel = 46.0 + droneMax * 0.65;
        if (moveCmd !== 0) {
          p.vx += dfx * moveCmd * accel * dt;
          p.vz += dfz * moveCmd * accel * dt;
        }
        // Aerodynamic drag + hover braking when sticks released
        const dragRate = moveCmd !== 0 ? 1.15 : 3.2;
        p.vx *= Math.exp(-dragRate * dt);
        p.vz *= Math.exp(-dragRate * dt);
        const hSpd = Math.hypot(p.vx, p.vz);
        if (hSpd > droneMax) {
          const s = droneMax / hSpd;
          p.vx *= s; p.vz *= s;
        }

        // Smooth vertical altitude control
        const climbMax = Math.min(34, 14 + droneMax * 0.25);
        p.vy = damp(p.vy, clamp(vClimbIn, -1, 1) * climbMax, 6.2, dt);

        p.x = clamp(p.x + p.vx * dt, PLAYABLE_MIN_X + 10, PLAYABLE_MAX_X - 10);
        p.z = clamp(p.z + p.vz * dt, -PLAYABLE_LIMIT_Z + 10, PLAYABLE_LIMIT_Z - 10);
        p.y += p.vy * dt;

        // Hard terrain / water clearance floor + tunnel roof/wall clamp + sky ceiling
        const dTun = world.sampleTunnel(p.x, p.z);
        const insideDTun = dTun.inTunnel && p.y < dTun.y + dTun.height + 1.5 && Math.abs(dTun.dz) < dTun.halfW + 1.0;
        const groundBelow = insideDTun ? dTun.y : Math.max(0.0, world.sampleSurfaceHeight(p.x, p.z, p.y));
        const minAlt = groundBelow + (insideDTun ? 1.1 : 1.6);
        if (p.y < minAlt) { p.y = minAlt; if (p.vy < 0) p.vy = 0; }
        if (insideDTun) {
          const maxDTunY = dTun.y + dTun.height - 1.1;
          if (p.y > maxDTunY) { p.y = maxDTunY; if (p.vy > 0) p.vy = 0; }
          const maxDW = dTun.halfW - 1.3;
          if (Math.abs(dTun.dz) > maxDW) {
            p.z = dTun.zCenter + Math.sign(dTun.dz) * maxDW;
            p.vz *= -0.25;
          }
          p.camMaxY = dTun.y + dTun.height - 0.65;
        } else {
          if (p.y > 290) { p.y = 290; if (p.vy > 0) p.vy = 0; }
          p.camMaxY = 9999;
        }

        const newVFwd = p.vx * dfx + p.vz * dfz;
        p.forwardSpeed = newVFwd;
        p.kmh = Math.round(Math.hypot(p.vx, p.vz, p.vy * 0.6) * 3.6);
        p.rpmNorm = clamp(0.28 + (p.kmh / 400) * 0.72 + Math.abs(vClimbIn) * 0.14, 0.25, 1.0);
        p.gear = p.vy > 1.8 ? 'UP' : p.vy < -1.8 ? 'DN' : `A${Math.round(p.y - groundBelow)}`;
        p.surf = 0;
        p.zoneCode = insideDTun ? 11 : world.sampleSurface(p.x, p.z, p.y).zone;
        p.onRoad = false;
        p.airborne = true;
        p.drifting = false;
        p.kickingDust = false;
        p.inSnow = false;
        p.inWater = false;
        p.pitch = damp(p.pitch, clamp(newVFwd * 0.0085, -0.34, 0.34), 8, dt);
        p.roll = damp(p.roll, clamp(-p.yawRate * 0.16, -0.32, 0.32), 8, dt);
        p.bodyPitch = 0; p.bodyRoll = 0; p.suspHeave = 0;
        p.wheelSpin += dt * (8 + p.rpmNorm * 16);
        p.camMinY = groundBelow + 0.95;
        p.braking = brake > 0;
        continue;
      }

      if (spec.model === 'boat' || spec.model === 'ship') {
        // === REAL 120Hz BOAT & TALL SHIP HYDRODYNAMICS + SHORELINE COLLISIONS ===
        const isShip = spec.model === 'ship';
        const isLargeBoat = !isShip && spec.length > 14;
        let vFwd = p.vx * fx + p.vz * fz;
        let vLat = p.vx * rx + p.vz * rz;
        const speed = Math.abs(vFwd);
        const boatMax = Math.min(spec.topSpeed, limitMs);
        const maxRev = isShip ? -6.5 : -14;

        // Smooth progressive rudder steering
        if (steerInput !== 0) {
          const rate = steerInput * p.steerNorm < 0 ? spec.steerRateOut * 1.15 : spec.steerRateIn;
          p.steerNorm = clamp(p.steerNorm + Math.sign(steerInput - p.steerNorm) * Math.min(Math.abs(steerInput - p.steerNorm), rate * dt), -1, 1);
        } else {
          const step = spec.steerRateOut * dt;
          p.steerNorm = Math.abs(p.steerNorm) <= step ? 0 : p.steerNorm - Math.sign(p.steerNorm) * step;
        }
        p.steerAngle = p.steerNorm * lerp(spec.maxSteerLow, spec.maxSteerHigh, smoothstep(0, 35, speed));

        // Propeller / wind-in-sail thrust + hydrodynamic drag + reverse/astern
        let thrust = 0;
        let targetRpm = isShip ? 0.12 : 0.16;
        if (gas > 0) {
          const taper = vFwd < boatMax ? smoothstep(boatMax, boatMax * 0.88, vFwd) : 0;
          thrust = (spec.maxAccelForce / spec.mass) * (isShip ? 1.05 : 1.55) * gas * taper;
          targetRpm = clamp(0.24 + (speed / Math.max(8, boatMax)) * 0.74, 0.22, 0.99);
        } else if (brake > 0) {
          if (vFwd > 0.6) thrust = (isShip ? -5.8 : -16) * brake;
          else if (vFwd > maxRev) thrust = (isShip ? -3.0 : -7.5) * brake;
          targetRpm = clamp(0.22 + (speed / 16) * 0.55, 0.20, 0.80);
        }
        vFwd = clamp(vFwd + thrust * dt, maxRev, boatMax);
        const waterDrag = gas > 0 || brake > 0 ? (isShip ? 0.22 : 0.34) : (isShip ? 0.42 : 1.05);
        vFwd *= Math.exp(-waterDrag * dt);

        // Carving turn rate + natural hull lateral keel slip
        const turnFactor = speed > 0.4 ? clamp(speed / (isShip ? 6.0 : 7.5), isShip ? 0.32 : 0.25, 1.0) : (isShip ? 0.26 : 0.22);
        const turnBase = isShip ? 0.42 : isLargeBoat ? 0.72 : 1.18;
        const targetYaw = p.steerNorm * (vFwd >= -0.2 ? 1 : -1) * turnBase * turnFactor;
        p.yawRate = damp(p.yawRate, targetYaw, isShip ? 2.4 : 5.2, dt);
        p.yaw = wrapAngle(p.yaw + p.yawRate * dt);

        const nfx = Math.sin(p.yaw), nfz = Math.cos(p.yaw);
        const nrx = Math.cos(p.yaw), nrz = -Math.sin(p.yaw);
        const wVx = fx * vFwd + rx * vLat;
        const wVz = fz * vFwd + rz * vLat;
        let newVFwd = wVx * nfx + wVz * nfz;
        let newVLat = wVx * nrx + wVz * nrz;
        newVLat *= Math.exp(-(isShip ? 1.8 : 2.8) * dt);

        const nx = p.x + (nfx * newVFwd + nrx * newVLat) * dt;
        const nz = p.z + (nfz * newVFwd + nrz * newVLat) * dt;
        const bedY = world.getTerrainHeight(nx, nz);

        // Deeper draft & pier clearance so tall ships stay gracefully in open deep water!
        const draftMin = isShip ? -1.35 : isLargeBoat ? -0.75 : -0.35;
        const hitPier = Math.abs(nz - 15) < (isShip ? 11.5 : isLargeBoat ? 9.5 : 7.8) && nx >= (isShip ? 102 : 111.5) && nx <= 205;
        if (bedY > draftMin || hitPier || Math.abs(nz) > PLAYABLE_LIMIT_Z - 20 || Math.abs(nx) > PLAYABLE_LIMIT_X - 20) {
          if (speed > 2.0) {
            recordCollision(p, clamp(speed / (isShip ? 18 : 24), 0.12, 0.72), hitPier ? 0 : 3, nx, 0.3, nz);
          }
          newVFwd *= -0.22;
          newVLat *= -0.22;
        } else {
          p.x = nx; p.z = nz;
        }
        p.vx = nfx * newVFwd + nrx * newVLat;
        p.vz = nfz * newVFwd + nrz * newVLat;

        // Animated buoyancy bob matching lake surface swell (majestic heavier roll for Tall Ship!)
        p.waterTimer += dt;
        const swellAmp = isShip ? 1.35 : isLargeBoat ? 1.1 : 1.0;
        const swell = (Math.sin(p.z * 0.075 + p.waterTimer * 1.35) * 0.09 + Math.cos(p.x * 0.14 - p.waterTimer * 1.05) * 0.05) * swellAmp;
        p.y = damp(p.y, swell + 0.04, isShip ? 6 : 12, dt);
        p.vy = 0;

        // Hydro-planing bow lift for speedboats; dignified breeze heel for sailing ship
        const planeLift = isShip ? -0.01 * clamp(newVFwd / 16, -0.5, 1) : -clamp((newVFwd / 32) * 0.11, -0.04, 0.11);
        const wavePitch = Math.cos(p.z * 0.075 + p.waterTimer * 1.35) * (isShip ? 0.018 : 0.025);
        const waveRoll = Math.sin(p.x * 0.12 + p.waterTimer * 1.1) * (isShip ? 0.036 : 0.03);
        const turnHeel = isShip ? clamp(-p.yawRate * 0.12 - p.steerNorm * 0.04, -0.10, 0.10) : clamp(-p.yawRate * 0.14, -0.18, 0.18);
        p.pitch = damp(p.pitch, planeLift + wavePitch, isShip ? 3.5 : 6, dt);
        p.roll = damp(p.roll, turnHeel + waveRoll, isShip ? 3.5 : 6, dt);
        p.bodyPitch = damp(p.bodyPitch, p.joltPitch, 8, dt);
        p.bodyRoll = damp(p.bodyRoll, p.joltRoll, 8, dt);
        p.joltPitch = damp(p.joltPitch, 0, 8, dt);
        p.joltRoll = damp(p.joltRoll, 0, 8, dt);
        p.suspHeave = 0;

        p.forwardSpeed = newVFwd;
        p.kmh = Math.round(Math.hypot(p.vx, p.vz) * 3.6);
        p.gear = isShip ? (newVFwd < -0.4 ? 'AST' : (p.kmh < 2 ? 'ANCH' : 'SAIL')) : (newVFwd < -0.5 ? 'REV' : (p.kmh < 2 ? 'N' : 'FWD'));
        p.rpmNorm = damp(p.rpmNorm, targetRpm, 9, dt);
        p.wheelSpin += (newVFwd * dt) * 1.2;
        p.surf = SURF_WATER_SHALLOW;
        p.zoneCode = Math.abs(p.z - 15) < 220 ? 5 : 1;
        p.onRoad = false;
        p.airborne = false;
        p.drifting = false;
        p.kickingDust = false;
        p.inSnow = false;
        p.inWater = p.kmh > (isShip ? 4 : 8);
        p.braking = brake > 0 && newVFwd > 1;
        p.camMinY = isShip ? 4.5 : 1.6;
        continue;
      }

      // Forward & lateral velocity in car local frame
      let vFwd = p.vx * fx + p.vz * fz;
      let vLat = p.vx * rx + p.vz * rz;
      const speed = Math.abs(vFwd);
      const totalSpeed = Math.hypot(p.vx, p.vz);

      // Query current road / terrain surface right beneath the vehicle (honors Grand Stone Tunnel floor!)
      const sInfo = world.sampleSurface(p.x, p.z, p.y);
      p.surf = sInfo.surf;
      p.onRoad = sInfo.onRoad;
      p.zoneCode = sInfo.zone;

      if (!p.airborne && sInfo.y > 0.2 && !p.inWater) {
        p.lastSafeX = p.x;
        p.lastSafeZ = p.z;
      }

      // Compute effective surface tire grip μ (off-roaders get massive bonus off asphalt!)
      const offroadFactor = sInfo.surf >= 2 ? 1.0 : 0.0;
      const muBase = clamp(SURF_GRIP[sInfo.surf] + spec.offroadBonus * offroadFactor, 0.42, 1.18);
      const downforceN = spec.downforce * vFwd * vFwd * 0.45;
      const weightN = spec.mass * 9.81 + downforceN;
      const maxTireForce = weightN * muBase * (p.airborne ? 0.04 : 1.0);

      // === PROGRESSIVE, TAP-FRIENDLY, SPEED-SENSITIVE STEERING ===
      if (steerInput !== 0) {
        const reversing = steerInput * p.steerNorm < 0;
        const rate = reversing ? spec.steerRateOut * 1.15 : spec.steerRateIn;
        const step = rate * dt;
        if (Math.abs(steerInput - p.steerNorm) <= step) p.steerNorm = steerInput;
        else p.steerNorm += Math.sign(steerInput - p.steerNorm) * step;
      } else {
        const step = spec.steerRateOut * dt;
        if (Math.abs(p.steerNorm) <= step) p.steerNorm = 0;
        else p.steerNorm -= Math.sign(p.steerNorm) * step;
      }

      const absSn = Math.abs(p.steerNorm);
      const curvedSteer = Math.sign(p.steerNorm) * (absSn * 0.42 + absSn * absSn * 0.58);
      const speedT = smoothstep(0, 74, totalSpeed);
      const maxSteerAngle = lerp(spec.maxSteerLow, spec.maxSteerHigh, speedT);
      p.steerAngle = curvedSteer * maxSteerAngle;

      // === REAL ENGINE, GEARBOX, DRAG & TIRE FORCES (capped by Speedometer Limit!) ===
      const surfTopMul = sInfo.surf === SURF_WATER_SHALLOW ? 0.42 : sInfo.surf >= 2 ? (0.76 + spec.offroadBonus * 0.42) : 1.0;
      const maxFwdSpeed = Math.min(spec.topSpeed * surfTopMul, limitMs);
      let gear = 'N';
      let targetRpm = 0.12;
      let driveForce = 0;
      let braking = false;

      if (vFwd < -0.6 || (brake > 0 && vFwd <= 0.6)) {
        gear = 'R';
        if (brake > 0) {
          targetRpm = clamp(0.22 + (speed / 22) * 0.72, 0.2, 0.96);
          if (vFwd > -18) driveForce = -spec.maxAccelForce * 0.55 * brake;
        }
        if (gas > 0 && vFwd < -0.5) {
          braking = true;
          driveForce += spec.brakeForce * gas;
        }
      } else {
        const kSpeed = speed * 3.6;
        const ratios = spec.gearRatios;
        const shiftUp = [48, 92, 146, 208, 285];
        const shiftDn = [32, 72, 122, 180, 250];
        const topScale = Math.max(0.65, spec.topSpeed / 92);
        if (p.gearIdx < ratios.length - 1 && kSpeed > shiftUp[p.gearIdx] * topScale) p.gearIdx++;
        else if (p.gearIdx > 0 && kSpeed < shiftDn[p.gearIdx - 1] * topScale) p.gearIdx--;

        if (kSpeed < 1.2 && gas === 0) {
          gear = 'N';
          targetRpm = 0.13;
        } else {
          gear = `D${p.gearIdx + 1}`;
          const prevSpd = p.gearIdx === 0 ? 0 : shiftDn[p.gearIdx - 1] * topScale * 0.62;
          const nextSpd = p.gearIdx < shiftUp.length ? shiftUp[p.gearIdx] * topScale : maxFwdSpeed * 3.6;
          targetRpm = clamp((kSpeed - prevSpd) / Math.max(10, nextSpd - prevSpd), 0.18, 0.99);
          if (gas > 0) {
            // Smooth electronic speed limiter taper so hitting limit never bounces!
            const limTaper = clamp((maxFwdSpeed - vFwd) / 3.5, 0, 1);
            const torqueMul = engineTorqueFactor(targetRpm, spec.soundType);
            const gearMul = ratios[p.gearIdx] / ratios[0];
            const rawForce = spec.maxAccelForce * (0.50 + 0.56 * gearMul) * torqueMul * gas * limTaper;
            driveForce += Math.min(rawForce, maxTireForce * (spec.drive === 'AWD' ? 0.98 : 0.78));
          }
          if (vFwd > maxFwdSpeed + 0.4) {
            driveForce -= Math.min(spec.brakeForce * 0.45, (vFwd - maxFwdSpeed) * spec.mass * 2.4);
          }
        }
        if (brake > 0 && vFwd > 0.2) {
          braking = true;
          driveForce -= Math.min(spec.brakeForce * brake, maxTireForce * 0.95);
        }
      }

      if (drift > 0 && speed > 1.5) {
        braking = true;
        driveForce -= Math.sign(vFwd) * maxTireForce * 0.28;
      }

      // Slope gravity along forward direction (makes climbing mountains feel REAL!)
      const slopeF = world.sampleSurfaceHeight(p.x + fx * 1.4, p.z + fz * 1.4, p.y);
      const slopeB = world.sampleSurfaceHeight(p.x - fx * 1.4, p.z - fz * 1.4, p.y);
      const slopeL = world.sampleSurfaceHeight(p.x + rx * 0.9, p.z + rz * 0.9, p.y);
      const slopeR = world.sampleSurfaceHeight(p.x - rx * 0.9, p.z - rz * 0.9, p.y);
      const terrainPitch = -Math.atan2(slopeF - slopeB, 2.8);
      const terrainRoll = Math.atan2(slopeL - slopeR, 1.8);
      const slopeGravity = -Math.sin(terrainPitch) * spec.mass * 9.81 * (p.airborne ? 0 : 0.72);

      // Physically realistic aero drag + constant/light-speed tire rolling resistance (not runaway linear drag!)
      const aeroDrag = 0.5 * 1.225 * spec.dragCoeff * 1.85 * vFwd * speed;
      const rollSign = Math.sign(vFwd);
      const rollResist = speed > 0.05 ? rollSign * spec.mass * (0.14 + SURF_DRAG[sInfo.surf] * (0.65 + speed * 0.03)) : 0;
      const engineBrake = (gas === 0 && brake === 0 && !p.airborne) ? vFwd * spec.mass * 0.30 : 0;

      const netFwdForce = driveForce - aeroDrag - rollResist - engineBrake + slopeGravity;
      const aFwd = netFwdForce / spec.mass;
      vFwd = clamp(vFwd + aFwd * dt, -20, Math.min(spec.topSpeed * 1.05, limitMs + 0.6));

      // === LATERAL TIRE SLIP & YAW DYNAMICS (Pacejka tanh saturation + ESC!) ===
      const dirSign = vFwd >= -0.2 ? 1 : -1;
      const turnRadiusYaw = totalSpeed > 0.25 ? (vFwd / spec.wheelbase) * Math.tan(p.steerAngle) : 0;
      const targetYawRate = clamp(
        turnRadiusYaw * (drift ? 1.38 : 1.0) * (1 - 0.14 * (1 - muBase)),
        -2.25,
        2.25
      );
      // Tire lateral stiffness softens smoothly on dirt/snow/drift
      const gripStiff = p.airborne ? 0.5 : (drift ? 2.1 : 6.4 * muBase);
      p.yawRate = damp(p.yawRate, targetYawRate, p.airborne ? 0.8 : (drift ? 4.5 : 8.5), dt);
      p.yaw = wrapAngle(p.yaw + p.yawRate * dt);

      // Recompute local basis after yaw rotation so velocity retains real inertia (natural drift & body slide!)
      const nfx = Math.sin(p.yaw);
      const nfz = Math.cos(p.yaw);
      const nrx = Math.cos(p.yaw);
      const nrz = -Math.sin(p.yaw);
      const worldVx = fx * vFwd + rx * vLat;
      const worldVz = fz * vFwd + rz * vLat;
      let newVFwd = worldVx * nfx + worldVz * nfz;
      let newVLat = worldVx * nrx + worldVz * nrz;

      // Apply Pacejka-like lateral friction clamping (real grip limit -> progressive tail slide!)
      if (!p.airborne) {
        const latMaxAccel = 9.81 * muBase * (drift ? 0.52 : 1.05);
        const latDesired = -newVLat * gripStiff;
        const latAccel = clamp(latDesired, -latMaxAccel, latMaxAccel);
        newVLat += latAccel * dt;
        // ESC anti-twitch at very small slip when not handbraking
        if (!drift && Math.abs(newVLat) < 1.2) {
          newVLat *= Math.exp(-5.0 * dt);
        }
        // Subtle lateral tire scrub slows forward speed slightly during big drifts
        if (Math.abs(newVLat) > 3.5) {
          newVFwd *= Math.exp(-Math.min(0.85, Math.abs(newVLat) * 0.045) * dt);
        }
      }

      p.vx = nfx * newVFwd + nrx * newVLat;
      p.vz = nfz * newVFwd + nrz * newVLat;
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      // Far soft outer mountain rim boundary (Inner valley + Tunnel + Outer Alps!)
      if (p.x < PLAYABLE_MIN_X) {
        p.x = PLAYABLE_MIN_X;
        if (p.vx < 0) p.vx *= -0.35;
      } else if (p.x > PLAYABLE_MAX_X) {
        p.x = PLAYABLE_MAX_X;
        if (p.vx > 0) p.vx *= -0.35;
      }
      if (Math.abs(p.z) > PLAYABLE_LIMIT_Z) {
        p.z = Math.sign(p.z) * PLAYABLE_LIMIT_Z;
        if (p.vz * Math.sign(p.z) > 0) p.vz *= -0.35;
      }

      // === BRIDGE GUARDRAIL SLIDING COLLISION ===
      for (let b = 0; b < world.bridgeColliders.length; b++) {
        const bc = world.bridgeColliders[b];
        if (p.x >= bc.xMin && p.x <= bc.xMax) {
          const dz = p.z - bc.zCenter;
          if (Math.abs(dz) > bc.halfSafeWidth && Math.abs(dz) < bc.halfSafeWidth + 4.2) {
            const side = Math.sign(dz);
            p.z = bc.zCenter + side * bc.halfSafeWidth;
            const vn = p.vz * side;
            if (vn > 0) {
              const inten = clamp(vn / 14, 0, 1);
              recordCollision(p, inten, 0 /* wood */, p.x, p.y + 0.6, p.z + side * 0.8);
              p.vz = -vn * 0.32 * side;
              p.vx *= 0.90;
            }
          }
        }
      }

      // === SOLID OBJECT COLLISION (trees, boulders, buildings, fuel pumps, pier, cabins, signs, lamps!) ===
      const carRadius = spec.width * 0.56 + 0.25;
      if (colliders.query(p.x, p.y, p.z, carRadius, hitOut)) {
        p.x += hitOut.nx * hitOut.pen;
        p.z += hitOut.nz * hitOut.pen;
        const vn = p.vx * hitOut.nx + p.vz * hitOut.nz;
        if (vn < 0) {
          const impactSpeed = -vn;
          const restitution = hitOut.mat === 1 ? 0.22 : (hitOut.mat === 2 ? 0.36 : 0.28);
          p.vx -= (1 + restitution) * vn * hitOut.nx;
          p.vz -= (1 + restitution) * vn * hitOut.nz;
          // Tangential scrape friction
          const tx = -hitOut.nz;
          const tz = hitOut.nx;
          const vt = p.vx * tx + p.vz * tz;
          p.vx -= vt * 0.14 * tx;
          p.vz -= vt * 0.14 * tz;
          if (impactSpeed > 1.8) {
            recordCollision(
              p,
              clamp(impactSpeed / 22, 0.08, 1),
              hitOut.mat,
              p.x - hitOut.nx * carRadius,
              p.y + 0.65,
              p.z - hitOut.nz * carRadius
            );
          }
        }
      }

      // === GRAND STONE TUNNEL WALL SLIDING PUSH-OUT ===
      const pTun = world.sampleTunnel(p.x, p.z);
      const inRoadTunnel = pTun.inTunnel && p.y < pTun.y + pTun.height + 2.0;
      if (inRoadTunnel) {
        const wallHalf = pTun.halfW - carRadius - 0.35;
        if (Math.abs(pTun.dz) > wallHalf) {
          const side = Math.sign(pTun.dz) || 1;
          p.z = pTun.zCenter + side * wallHalf;
          const vn = p.vz * side;
          if (vn > 0) {
            recordCollision(p, clamp(vn / 16, 0.08, 0.85), 1 /* stone */, p.x, p.y + 0.7, p.z + side * carRadius);
            p.vz = -vn * 0.28 * side;
            p.vx *= 0.90;
          }
        }
      }

      // === NPC VEHICLE SOLID COLLISION (with bounce + impulse!) ===
      for (let k = 0; k < npcs.length; k++) {
        const npc = npcs[k];
        const dx = p.x - npc.x;
        const dz = p.z - npc.z;
        const minD = carRadius + npc.radius;
        const d2 = dx * dx + dz * dz;
        if (d2 > 1e-5 && d2 < minD * minD) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const nz = dz / d;
          const pen = minD - d;
          p.x += nx * pen * 0.9;
          p.z += nz * pen * 0.9;
          const nvx = Math.sin(npc.yaw) * npc.speed;
          const nvz = Math.cos(npc.yaw) * npc.speed;
          const rvx = p.vx - nvx;
          const rvz = p.vz - nvz;
          const vn = rvx * nx + rvz * nz;
          if (vn < 0) {
            const impactSpeed = -vn;
            p.vx -= 1.32 * vn * nx;
            p.vz -= 1.32 * vn * nz;
            npc.speed = Math.max(0, npc.speed * 0.45);
            npc.braking = true;
            if (impactSpeed > 1.5) {
              recordCollision(p, clamp(impactSpeed / 20, 0.1, 1), 2 /* metal */, p.x - nx * carRadius, p.y + 0.6, p.z - nz * carRadius);
            }
          }
        }
      }

      // === VERTICAL SUSPENSION, GRAVITY, JUMPS & WATER CHECK ===
      const nextSurf = world.sampleSurface(p.x, p.z, p.y);
      const groundY = nextSurf.y;
      const inDeepWater = groundY < -0.95 && !world.isOnBridgeSpan(p.x, p.z) && !world.isOnPierDeck(p.x, p.z) && !nextSurf.inTunnel;
      const inShallowWater = groundY >= -0.95 && groundY < -0.05 && !world.isOnBridgeSpan(p.x, p.z) && !world.isOnPierDeck(p.x, p.z) && !nextSurf.inTunnel;

      if (inDeepWater) {
        p.inWater = true;
        p.waterTimer += dt;
        // Buoyancy + heavy splash drag
        p.vx *= Math.exp(-3.6 * dt);
        p.vz *= Math.exp(-3.6 * dt);
        if (p.waterTimer < 0.1) {
          recordCollision(p, clamp(totalSpeed / 22, 0.25, 0.95), 3 /* water */, p.x, 0.2, p.z);
        }
        p.y = damp(p.y, -0.35, 8, dt);
        p.vy = 0;
        if (p.waterTimer > 1.35) {
          p.x = p.lastSafeX;
          p.z = p.lastSafeZ;
          p.y = world.sampleSurfaceHeight(p.x, p.z, p.y);
          p.vx = 0;
          p.vz = 0;
          p.waterTimer = 0;
          p.inWater = false;
        }
      } else {
        p.inWater = false;
        p.waterTimer = 0;
        if (p.y > groundY + 0.14 || p.vy > 0.5) {
          // Real gravity airborne flight!
          p.airborne = true;
          p.vy -= 18.5 * dt; // punchy arcade-sim gravity for crisp jumps
          p.y += p.vy * dt;
          if (p.y <= groundY) {
            const landSpeed = -p.vy;
            p.y = groundY;
            p.vy = 0;
            p.airborne = false;
            if (landSpeed > 2.6) {
              p.suspVel -= Math.min(2.8, landSpeed * 0.22);
              recordCollision(p, clamp(landSpeed / 16, 0.12, 0.72), nextSurf.surf === SURF_WOOD ? 0 : 1, p.x, p.y, p.z);
            }
          }
        } else {
          // Follow ground slope + track vertical crest launch velocity!
          const prevGround = p.y;
          p.y = groundY;
          const upVel = (groundY - prevGround) / Math.max(dt, 0.001);
          p.vy = upVel > 3.2 && totalSpeed > 18 ? Math.min(upVel * 0.85, 8.5) : 0;
          p.airborne = false;
        }
      }

      // Spring-damper chassis heave
      const springForce = -spec.suspStiff * p.suspHeave - spec.suspDamp * p.suspVel;
      p.suspVel += springForce * dt;
      p.suspHeave = clamp(p.suspHeave + p.suspVel * dt, -spec.suspTravel, spec.suspTravel * 0.5);

      // Weight transfer body pitch & roll + impact jolt decay
      p.joltPitch = damp(p.joltPitch, 0, 10, dt);
      p.joltRoll = damp(p.joltRoll, 0, 10, dt);
      const targetBodyPitch = clamp(-aFwd * (spec.cgHeight / spec.wheelbase) * 0.022, -0.055, 0.055) + p.joltPitch;
      const latG = newVLat * gripStiff * 0.1;
      const targetBodyRoll = clamp(
        -(newVLat * 0.011 + p.yawRate * totalSpeed * 0.0014) * (spec.cgHeight / 0.45),
        -0.088,
        0.088
      ) + p.joltRoll;
      p.bodyPitch = damp(p.bodyPitch, targetBodyPitch, 10, dt);
      p.bodyRoll = damp(p.bodyRoll, targetBodyRoll, 10, dt);
      p.pitch = damp(p.pitch, p.airborne ? clamp(p.vy * 0.025, -0.22, 0.22) : terrainPitch, 11, dt);
      p.roll = damp(p.roll, p.airborne ? 0 : terrainRoll, 11, dt);

      // Wheel rotation, slip, smoke, snow spray, dust, water splash
      const wRad = spec.wheelRadius || 0.34;
      p.wheelSpin += (newVFwd * dt) / wRad;
      p.braking = braking || drift > 0;
      const absSlip = Math.abs(newVLat);
      const isDrifting = !p.airborne && (absSlip > 2.8 || (drift > 0 && Math.abs(newVFwd) > 5.0));
      const isDust = !p.airborne && (nextSurf.surf === SURF_GRAVEL || nextSurf.surf === SURF_GRASS || nextSurf.surf === SURF_SAND) && totalSpeed > 7.5;
      const isSnow = !p.airborne && nextSurf.surf === SURF_SNOW && totalSpeed > 6.0;
      const isSplash = !p.airborne && (inShallowWater || p.inWater) && totalSpeed > 4.0;

      p.slip = absSlip;
      p.drifting = isDrifting;
      p.kickingDust = isDust;
      p.inSnow = isSnow;
      p.inWater = isSplash || p.inWater;
      p.skidTimer += dt;
      if (isDrifting && nextSurf.surf <= 1 && p.skidTimer > 0.04) {
        p.skidTimer = 0;
        p.emitSkid = true;
      }

      p.forwardSpeed = newVFwd;
      p.kmh = Math.round(Math.hypot(p.vx, p.vz) * 3.6);
      p.gear = gear;
      p.rpmNorm = damp(p.rpmNorm, targetRpm, 12, dt);

      const camDist = 6.6 + Math.min(1, totalSpeed / 58) * 1.4;
      if (inRoadTunnel) {
        p.camMinY = pTun.y + 0.95;
        p.camMaxY = pTun.y + pTun.height - 0.85;
      } else {
        p.camMinY = world.sampleSurfaceHeight(p.x - nfx * camDist, p.z - nfz * camDist, p.y) + 1.05;
        p.camMaxY = 9999;
      }
    }

    // Player-to-player collisions
    for (let i = 0; i < plist.length; i++) {
      for (let j = i + 1; j < plist.length; j++) {
        const a = plist[i];
        const b = plist[j];
        const dx = a.x - b.x;
        const dz = a.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < 3.0) {
          const nx = dx / d;
          const nz = dz / d;
          const push = (3.0 - d) * 0.5;
          a.x += nx * push; a.z += nz * push;
          b.x -= nx * push; b.z -= nz * push;
          const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          if (vn < 0) {
            const imp = vn * 0.65;
            a.vx -= nx * imp; a.vz -= nz * imp;
            b.vx += nx * imp; b.vz += nz * imp;
            const inten = clamp(Math.abs(vn) / 18, 0.1, 1);
            recordCollision(a, inten, 2, (a.x + b.x) * 0.5, a.y + 0.6, (a.z + b.z) * 0.5);
            recordCollision(b, inten, 2, (a.x + b.x) * 0.5, b.y + 0.6, (a.z + b.z) * 0.5);
          }
        }
      }
    }
  }

  function stepNpcs(dt) {
    const plist = Array.from(players.values());
    const L = world.roadLength;
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      let targetSpeed = n.baseSpeed;
      for (let j = 0; j < npcs.length; j++) {
        if (i === j || npcs[j].dir !== n.dir) continue;
        let du = (npcs[j].u - n.u) * n.dir;
        if (du < 0) du += 1;
        const dist = du * L;
        if (dist > 0 && dist < 28) targetSpeed = Math.min(targetSpeed, Math.max(0, (dist - 9.0) * 1.1));
      }
      const nfx = Math.sin(n.yaw);
      const nfz = Math.cos(n.yaw);
      for (let j = 0; j < plist.length; j++) {
        const p = plist[j];
        const pSpec = VEHICLES[p.carIdx] || VEHICLES[0];
        if (pSpec.model === 'drone' || pSpec.model === 'boat' || pSpec.model === 'ship') continue;
        const dx = p.x - n.x;
        const dz = p.z - n.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 28 && (dx * nfx + dz * nfz) / Math.max(0.01, dist) > 0.55) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, (dist - 8.2) * 1.25));
        }
      }
      n.braking = targetSpeed < n.speed - 0.8 || targetSpeed < 1.5;
      n.speed = lerp(n.speed, targetSpeed, Math.min(1, dt * (targetSpeed < n.speed ? 10 : 4.5)));
      n.u = (n.u + (n.dir * n.speed * dt) / L + 1) % 1;
      const pt = world.highway.getPointAt(n.u);
      const tn = world.highway.getTangentAt(n.u);
      const rl = Math.hypot(-tn.z, tn.x) || 1;
      n.x = pt.x + (-tn.z / rl) * n.laneOffset;
      n.z = pt.z + (tn.x / rl) * n.laneOffset;
      n.y = world.sampleSurfaceHeight(n.x, n.z);

      const uAhead = (n.u + (n.dir * 5.0) / L + 1) % 1;
      const pa = world.highway.getPointAt(uAhead);
      const ta = world.highway.getTangentAt(uAhead);
      const rla = Math.hypot(-ta.z, ta.x) || 1;
      const xa = pa.x + (-ta.z / rla) * n.laneOffset;
      const za = pa.z + (ta.x / rla) * n.laneOffset;
      const ya = world.sampleSurfaceHeight(xa, za);
      const dyaw = wrapAngle(Math.atan2(xa - n.x, za - n.z) - n.yaw);
      n.yaw = wrapAngle(n.yaw + dyaw * Math.min(1, dt * 8.5));
      n.pitch = -Math.atan2(ya - n.y, Math.max(0.01, Math.hypot(xa - n.x, za - n.z)));
      n.bodyRoll = clamp(-dyaw * 0.08, -0.05, 0.05);
      n.wheelSpin += (n.speed * dt) / 0.36;
    }
  }

  return {
    world,
    colliders,
    loadColliders(list) {
      colliders.loadCompact(list);
    },
    addPlayer(id) {
      const idx = spawnCounter++;
      const sx = NORTH_BRIDGE_CX - 138 - (idx % 4) * 7.8;
      const sz = NORTH_BRIDGE_Z + (idx % 2 === 0 ? 0 : 4.2);
      const sy = world.sampleSurfaceHeight(sx, sz);
      const p = {
        id,
        carIdx: 0,
        x: sx, y: sy, z: sz,
        vy: 0, vx: 0, vz: 0,
        yaw: Math.PI * 0.5,
        yawRate: 0,
        pitch: 0, roll: 0,
        bodyRoll: 0, bodyPitch: 0,
        suspHeave: 0, suspVel: 0,
        joltPitch: 0, joltRoll: 0,
        steerNorm: 0, steerAngle: 0,
        wheelSpin: 0,
        forwardSpeed: 0,
        kmh: 0,
        gearIdx: 0,
        gear: 'N',
        rpmNorm: 0.14,
        slip: 0,
        surf: 0,
        onRoad: true,
        airborne: false,
        braking: false,
        drifting: false,
        kickingDust: false,
        inSnow: false,
        inWater: false,
        waterTimer: 0,
        skidTimer: 0,
        emitSkid: false,
        zoneCode: 0,
        camMinY: sy + 2.0,
        camMaxY: 9999,
        lastSafeX: sx,
        lastSafeZ: sz,
        lastLandX: sx,
        lastLandZ: sz,
        lastLandYaw: Math.PI * 0.5,
        speedLimitKmh: 400,
        pendingCol: null,
        input: { left: false, right: false, gas: false, brake: false, drift: false, up: false, down: false, seq: 0 },
      };
      players.set(id, p);
      return p;
    },
    removePlayer(id) {
      players.delete(id);
    },
    setPlayerInput(id, inp) {
      const p = players.get(id);
      if (!p || !inp || typeof inp !== 'object') return;
      p.input.left = !!inp.left;
      p.input.right = !!inp.right;
      p.input.gas = !!inp.gas;
      p.input.brake = !!inp.brake;
      p.input.drift = !!inp.drift;
      p.input.up = !!inp.up;
      p.input.down = !!inp.down;
      if (Number.isFinite(inp.seq)) p.input.seq = Math.floor(inp.seq);
    },
    handlePlayerAction(id, act) {
      const p = players.get(id);
      if (!p || !act || typeof act !== 'object') return;
      const isWater = (m) => m === 'boat' || m === 'ship';
      if (act.a === 'reset') {
        const spec = VEHICLES[p.carIdx] || VEHICLES[0];
        if (isWater(spec.model)) {
          p.x = spec.spawnX ?? 82; p.z = spec.spawnZ ?? 34; p.y = 0.04;
          p.vx = 0; p.vz = 0; p.vy = 0; p.yaw = spec.spawnYaw ?? -Math.PI * 0.65;
        } else if (spec.model === 'drone') {
          p.y = Math.max(0, world.sampleSurfaceHeight(p.x, p.z, p.y)) + 16; p.vx = 0; p.vz = 0; p.vy = 0;
        } else {
          resetPlayer(p);
        }
      } else if (act.a === 'speedLimit' && Number.isFinite(act.kmh)) {
        p.speedLimitKmh = clamp(Math.round(act.kmh), 40, 400);
      } else if (act.a === 'teleport' && Number.isFinite(act.x) && Number.isFinite(act.z)) {
        const spec = VEHICLES[p.carIdx] || VEHICLES[0];
        p.x = clamp(act.x, PLAYABLE_MIN_X + 20, PLAYABLE_MAX_X - 20);
        p.z = clamp(act.z, -PLAYABLE_LIMIT_Z + 20, PLAYABLE_LIMIT_Z - 20);
        const hintY = Number.isFinite(act.y) ? act.y : null;
        if (spec.model === 'drone') {
          p.y = hintY !== null ? hintY : Math.max(0, world.sampleSurfaceHeight(p.x, p.z, hintY)) + 18;
        } else if (isWater(spec.model)) {
          p.y = 0.04;
        } else {
          p.y = hintY !== null ? hintY : world.sampleSurfaceHeight(p.x, p.z, 8.0) + 0.25;
        }
        p.vx = 0; p.vz = 0; p.vy = 0;
        const tpTun = world.sampleTunnel(p.x, p.z);
        if (tpTun.inTunnel && p.y < tpTun.y + tpTun.height + 2.0) {
          p.camMinY = tpTun.y + 0.95;
          p.camMaxY = tpTun.y + tpTun.height - 0.85;
        } else {
          p.camMaxY = 9999;
        }
        if (Number.isFinite(act.yaw)) p.yaw = act.yaw;
      } else if (act.a === 'car') {
        const oldSpec = VEHICLES[p.carIdx] || VEHICLES[0];
        const nextIdx = Number.isInteger(act.idx)
          ? ((act.idx % VEHICLES.length) + VEHICLES.length) % VEHICLES.length
          : (p.carIdx + 1) % VEHICLES.length;
        const newSpec = VEHICLES[nextIdx] || VEHICLES[0];
        if (!isWater(oldSpec.model) && oldSpec.model !== 'drone') {
          p.lastLandX = p.x; p.lastLandZ = p.z; p.lastLandYaw = p.yaw;
        }
        p.carIdx = nextIdx;
        p.vx = 0; p.vz = 0; p.vy = 0; p.yawRate = 0; p.steerNorm = 0; p.steerAngle = 0;
        if (isWater(newSpec.model)) {
          p.x = newSpec.spawnX ?? 82;
          p.z = newSpec.spawnZ ?? 34;
          p.y = 0.05;
          p.yaw = newSpec.spawnYaw ?? -Math.PI * 0.65;
          p.pitch = 0; p.roll = 0; p.waterTimer = 0;
          p.camMaxY = 9999;
        } else if (newSpec.model === 'drone' && oldSpec.model !== 'drone') {
          const tun = world.sampleTunnel(p.x, p.z);
          if (tun.inTunnel && p.y < tun.y + tun.height + 2.0) {
            p.y = tun.y + 3.2;
          } else {
            p.y = Math.max(2.0, world.sampleSurfaceHeight(p.x, p.z, p.y)) + 14;
          }
          p.pitch = 0; p.roll = 0;
        } else if (!isWater(newSpec.model) && newSpec.model !== 'drone' && (isWater(oldSpec.model) || oldSpec.model === 'drone')) {
          const under = world.sampleSurfaceHeight(p.x, p.z, p.y);
          if (isWater(oldSpec.model) || under < 0.2) {
            p.x = p.lastLandX; p.z = p.lastLandZ; p.yaw = p.lastLandYaw;
          }
          p.y = world.sampleSurfaceHeight(p.x, p.z, p.y) + 0.15;
          p.pitch = 0; p.roll = 0; p.inWater = false; p.waterTimer = 0;
        }
      }
    },
    step(dt) {
      stepPlayers(dt);
      stepNpcs(dt);
    },
    buildSnapshot(ts) {
      const ps = [];
      for (const p of players.values()) {
        ps.push({
          id: p.id,
          seq: p.input.seq,
          c: p.carIdx,
          x: p.x,
          y: p.y + p.suspHeave,
          z: p.z,
          yaw: p.yaw,
          p: p.pitch,
          r: p.roll,
          br: p.bodyRoll,
          bp: p.bodyPitch,
          st: p.steerAngle,
          ws: p.wheelSpin,
          bk: p.braking ? 1 : 0,
          spd: p.kmh,
          fwd: p.forwardSpeed,
          gr: p.gear,
          rpm: p.rpmNorm,
          sl: p.slip,
          sf: p.surf,
          dr: p.drifting ? 1 : 0,
          du: p.kickingDust ? 1 : 0,
          sn: p.inSnow ? 1 : 0,
          wa: p.inWater ? 1 : 0,
          rd: p.onRoad ? 1 : 0,
          zc: p.zoneCode,
          sk: p.emitSkid ? 1 : 0,
          cy: p.camMinY,
          cm: p.camMaxY ?? 9999,
          col: p.pendingCol,
        });
        p.emitSkid = false;
        p.pendingCol = null;
      }
      return {
        t: 's',
        ts,
        players: ps,
        npcs: npcs.map((n) => [n.x, n.y, n.z, n.pitch, n.yaw, n.braking ? 1 : 0, n.wheelSpin, n.bodyRoll, n.colorIdx]),
      };
    },
    getNpcCount: () => npcs.length,
  };
}
