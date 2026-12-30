// Pure math + spatial terrain, road network, lake/river, landmarks & solid collider registry.
// Shared identically by the 120Hz Physics Web Worker and the 3D World Builder (zero drift!).

export const WORLD_HALF_SIZE = 1520;       // 3040m x 3040m terrain (4x original area!)
export const PLAYABLE_LIMIT_X = 1120;      // Open world freedom far past roads & peaks
export const PLAYABLE_LIMIT_Z = 1080;
export const ROAD_HALF_WIDTH = 7.8;
export const TRAIL_HALF_WIDTH = 5.4;

// Zone names for HUD pill & world map
export const ZONE_NAMES = [
  'VALLEY SCENIC HIGHWAY',     // 0
  'ALPINE OPEN WILDERNESS',    // 1
  'GRAND TIMBER BRIDGE',       // 2
  'SOUTH RIVER ARCH BRIDGE',   // 3
  'ALPINE LODGE & FUEL',       // 4
  'HARBOR VILLAGE & PIER',     // 5
  'SNOWY SUMMIT OBSERVATORY',  // 6
  'REDWOOD OFF-ROAD PARK',     // 7
  'PINE RIDGE CAMPGROUND',     // 8
  'SHALLOW RIVER FORD',        // 9
  'WINDMILL RIDGE OVERLOOK',   // 10
];

// Surface codes for physics friction, audio, and particles
export const SURF_ASPHALT = 0;
export const SURF_WOOD = 1;
export const SURF_GRAVEL = 2;
export const SURF_GRASS = 3;
export const SURF_SAND = 4;
export const SURF_ROCK = 5;
export const SURF_SNOW = 6;
export const SURF_WATER_SHALLOW = 7;

export const SURF_GRIP = [1.08, 0.90, 0.78, 0.68, 0.58, 0.72, 0.48, 0.52];
export const SURF_DRAG = [0.22, 0.25, 0.52, 0.78, 1.15, 0.58, 0.85, 2.85];

// Utility math
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
export function lerp(a, b, t) {
  return a + (b - a) * t;
}
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
export function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}
export function valueNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}
export function ridgedFbm(x, y, octaves = 4) {
  let sum = 0;
  let amp = 0.55;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = valueNoise(x * freq, y * freq) * 2 - 1;
    const r = 1 - Math.abs(n);
    sum += r * r * amp;
    freq *= 2.13;
    amp *= 0.47;
  }
  return sum;
}

// Winding alpine river centerline X(z)
export function riverCenterX(z) {
  return 32 * Math.sin((z + 240) * 0.0034) + 18 * Math.cos(z * 0.0019);
}

// Half-width of the carved water channel (widens dramatically into Emerald Alpine Lake around z=15!)
export function riverHalfWidth(z) {
  const lakeFactor = Math.exp(-((z - 15) * (z - 15)) / (195 * 195));
  return 44 + lakeFactor * 126; // ~44m river, ~170m wide Emerald Alpine Lake!
}

// Key landmark coordinates (2x expanded world!)
export const NORTH_BRIDGE_Z = -360;
export const NORTH_BRIDGE_CX = riverCenterX(NORTH_BRIDGE_Z);
export const NORTH_BRIDGE_HALF = 84;

export const SOUTH_BRIDGE_Z = 440;
export const SOUTH_BRIDGE_CX = riverCenterX(SOUTH_BRIDGE_Z);
export const SOUTH_BRIDGE_HALF = 84;

export const HARBOR_Z = 15;
export const HARBOR_CX = riverCenterX(HARBOR_Z) + riverHalfWidth(HARBOR_Z) + 26; // ~196
export const HARBOR_PIER_START_X = riverCenterX(HARBOR_Z) + 150;
export const HARBOR_PIER_END_X = riverCenterX(HARBOR_Z) + 74;
export const HARBOR_PIER_Z = 15;

export const LODGE_POS = { x: -305, z: -245 };
export const CAMP_POS = { x: -245, z: 165 };
export const OFFROAD_POS = { x: -455, z: 540 };
export const SUMMIT_POS = { x: -720, z: -690 };
export const WINDMILL_POS = { x: 690, z: -310 };
export const LIGHTHOUSE_POS = { x: riverCenterX(-165) + 132, z: -165 };
export const FORD_Z = -600;
export const FORD_CX = riverCenterX(FORD_Z);

export function northBridgeDeckY(x) {
  const t = clamp((x - NORTH_BRIDGE_CX) / NORTH_BRIDGE_HALF, -1, 1);
  return 9.6 + (1 - t * t) * 2.8;
}
export function southBridgeDeckY(x) {
  const t = clamp((x - SOUTH_BRIDGE_CX) / SOUTH_BRIDGE_HALF, -1, 1);
  return 8.6 + (1 - t * t) * 2.6;
}

// Grand 5.2 km scenic paved highway loop control points (clockwise from North-West)
const HIGHWAY_CTRL = [
  { x: NORTH_BRIDGE_CX - 185, y: 4.0, z: NORTH_BRIDGE_Z },
  { x: NORTH_BRIDGE_CX - 86, y: 9.6, z: NORTH_BRIDGE_Z },
  { x: NORTH_BRIDGE_CX, y: 12.4, z: NORTH_BRIDGE_Z },
  { x: NORTH_BRIDGE_CX + 86, y: 9.6, z: NORTH_BRIDGE_Z },
  { x: NORTH_BRIDGE_CX + 210, y: 4.4, z: NORTH_BRIDGE_Z },
  { x: 430, y: 6.2, z: -310 },
  { x: 620, y: 11.4, z: -170 },
  { x: 560, y: 6.5, z: -15 },
  { x: 350, y: 4.2, z: 45 },
  { x: 435, y: 7.4, z: 245 },
  { x: 325, y: 6.4, z: 405 },
  { x: SOUTH_BRIDGE_CX + 86, y: 8.6, z: SOUTH_BRIDGE_Z },
  { x: SOUTH_BRIDGE_CX, y: 11.2, z: SOUTH_BRIDGE_Z },
  { x: SOUTH_BRIDGE_CX - 86, y: 8.6, z: SOUTH_BRIDGE_Z },
  { x: -245, y: 5.2, z: 455 },
  { x: -490, y: 7.5, z: 430 },
  { x: -670, y: 12.8, z: 260 },
  { x: -720, y: 14.2, z: 10 },
  { x: -630, y: 10.6, z: -210 },
  { x: -440, y: 4.8, z: -325 },
];

// Gravel mountain switchback trail climbing up to the Snowy Summit Observatory!
const SUMMIT_TRAIL_CTRL = [
  { x: -440, y: 4.8, z: -325 },
  { x: -535, y: 11.0, z: -415 },
  { x: -675, y: 21.5, z: -455 },
  { x: -780, y: 31.0, z: -530 },
  { x: -680, y: 41.0, z: -600 },
  { x: -740, y: 50.0, z: -655 },
  { x: SUMMIT_POS.x, y: 54.5, z: SUMMIT_POS.z },
];

// Scenic dirt/gravel loop inside Redwood Off-Road Rally Park
const OFFROAD_TRAIL_CTRL = [
  { x: -345, y: 5.2, z: 448 },
  { x: -365, y: 7.4, z: 540 },
  { x: -435, y: 10.2, z: 625 },
  { x: -545, y: 12.8, z: 590 },
  { x: -575, y: 9.8, z: 500 },
  { x: -505, y: 7.2, z: 440 },
];

// Scenic Harbor spur road running right onto the wooden pier approach plaza
const HARBOR_SPUR_CTRL = [
  { x: 350, y: 4.2, z: 45 },
  { x: 278, y: 3.4, z: 24 },
  { x: HARBOR_CX + 12, y: 3.2, z: HARBOR_Z },
];

function hermite(p0, p1, m0, m1) {
  return {
    c0: p0,
    c1: m0,
    c2: -3 * p0 + 3 * p1 - 2 * m0 - m1,
    c3: 2 * p0 - 2 * p1 + m0 + m1,
  };
}
function evalHermite(h, t) {
  const t2 = t * t;
  return h.c0 + h.c1 * t + h.c2 * t2 + h.c3 * t2 * t;
}
function sampleSpline(pts, t, closed = true, tension = 0.42) {
  const n = pts.length;
  const maxSeg = closed ? n : n - 1;
  const ft = clamp(t, 0, 1) * maxSeg;
  let i = Math.floor(ft);
  let u = ft - i;
  if (!closed && i >= n - 1) {
    i = n - 2;
    u = 1;
  }
  const idx = (k) => (closed ? ((k % n) + n) % n : clamp(k, 0, n - 1));
  const p0 = pts[idx(i - 1)];
  const p1 = pts[idx(i)];
  const p2 = pts[idx(i + 1)];
  const p3 = pts[idx(i + 2)];
  return {
    x: evalHermite(hermite(p1.x, p2.x, tension * (p2.x - p0.x), tension * (p3.x - p1.x)), u),
    y: evalHermite(hermite(p1.y, p2.y, tension * (p2.y - p0.y), tension * (p3.y - p1.y)), u),
    z: evalHermite(hermite(p1.z, p2.z, tension * (p2.z - p0.z), tension * (p3.z - p1.z)), u),
  };
}
function dist3(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function buildArcSpline(ctrl, sampleCount, closed = true) {
  const lutN = 260;
  const arc = [0];
  let prev = sampleSpline(ctrl, 0, closed);
  let total = 0;
  for (let i = 1; i <= lutN; i++) {
    const p = sampleSpline(ctrl, i / lutN, closed);
    total += dist3(p, prev);
    arc.push(total);
    prev = p;
  }
  function uToT(u) {
    const target = clamp(u, 0, 1) * total;
    let lo = 0;
    let hi = lutN;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (arc[mid] < target) lo = mid + 1;
      else if (arc[mid] > target) hi = mid - 1;
      else { hi = mid; break; }
    }
    if (hi >= lutN) return 1;
    if (hi < 0) return 0;
    const d = arc[hi + 1] - arc[hi];
    return (hi + (d > 0 ? (target - arc[hi]) / d : 0)) / lutN;
  }
  function getPointAt(u) {
    return sampleSpline(ctrl, uToT(u), closed);
  }
  function getTangentAt(u) {
    const t = uToT(u);
    const a = sampleSpline(ctrl, Math.max(0, t - 0.0005), closed);
    const b = sampleSpline(ctrl, Math.min(1, t + 0.0005), closed);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const l = Math.hypot(dx, dy, dz) || 1;
    return { x: dx / l, y: dy / l, z: dz / l };
  }
  const samples = [];
  for (let i = 0; i < sampleCount; i++) {
    const u = closed ? i / sampleCount : i / (sampleCount - 1);
    const pt = getPointAt(u);
    const tan = getTangentAt(u);
    const rl = Math.hypot(-tan.z, tan.x) || 1;
    samples.push({ u, pt, tan, right: { x: -tan.z / rl, y: 0, z: tan.x / rl } });
  }
  function findClosest(x, z) {
    let best = 0;
    let bestD2 = Infinity;
    const step = sampleCount > 200 ? 4 : 2;
    for (let i = 0; i < sampleCount; i += step) {
      const p = samples[i].pt;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
    for (let k = -step; k <= step; k++) {
      let idx = best + k;
      if (closed) idx = ((idx % sampleCount) + sampleCount) % sampleCount;
      else if (idx < 0 || idx >= sampleCount) continue;
      const p = samples[idx].pt;
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; best = idx; }
    }
    return { sample: samples[best], dist: Math.sqrt(bestD2), index: best };
  }
  return { samples, length: total, sampleCount, closed, getPointAt, getTangentAt, findClosest };
}

export function createWorldData() {
  const highway = buildArcSpline(HIGHWAY_CTRL, 840, true);
  const summitTrail = buildArcSpline(SUMMIT_TRAIL_CTRL, 180, false);
  const offroadTrail = buildArcSpline(OFFROAD_TRAIL_CTRL, 140, true);
  const harborSpur = buildArcSpline(HARBOR_SPUR_CTRL, 40, false);

  const bridgeColliders = [
    { xMin: NORTH_BRIDGE_CX - NORTH_BRIDGE_HALF - 3, xMax: NORTH_BRIDGE_CX + NORTH_BRIDGE_HALF + 3, zCenter: NORTH_BRIDGE_Z, halfSafeWidth: 7.2, isNorth: true },
    { xMin: SOUTH_BRIDGE_CX - SOUTH_BRIDGE_HALF - 3, xMax: SOUTH_BRIDGE_CX + SOUTH_BRIDGE_HALF + 3, zCenter: SOUTH_BRIDGE_Z, halfSafeWidth: 7.2, isNorth: false },
  ];

  function isOnBridgeSpan(x, z) {
    const onN = Math.abs(x - NORTH_BRIDGE_CX) <= NORTH_BRIDGE_HALF + 2 && Math.abs(z - NORTH_BRIDGE_Z) <= 18;
    const onS = Math.abs(x - SOUTH_BRIDGE_CX) <= SOUTH_BRIDGE_HALF + 2 && Math.abs(z - SOUTH_BRIDGE_Z) <= 18;
    return onN || onS;
  }

  function isOnPierDeck(x, z) {
    return x >= HARBOR_PIER_END_X - 1 && x <= HARBOR_PIER_START_X + 18 && Math.abs(z - HARBOR_PIER_Z) <= 5.4;
  }

  function baseMountainHeight(x, z) {
    // Rolling valley meadow base
    const valley =
      Math.sin(x * 0.0046) * Math.cos(z * 0.0052) * 7.6 +
      Math.sin(x * 0.012 + 1.4) * Math.sin(z * 0.011 - 0.7) * 3.4 +
      (valueNoise(x * 0.022, z * 0.022) - 0.5) * 2.4;

    // Dramatic jagged alpine mountain ring starting outside the expanded valley
    const rDist = Math.hypot(x * 0.88, z * 0.94);
    const ring = smoothstep(735, 1270, rDist);
    const ridge1 = ridgedFbm(x * 0.0024 + 4.1, z * 0.0024 - 1.9, 5);
    const ridge2 = ridgedFbm(x * 0.0058 - 2.3, z * 0.0058 + 6.4, 4);
    const ridgeSharp = Math.pow(Math.max(0, ridge1), 1.32);
    const crags = (valueNoise(x * 0.028, z * 0.028) - 0.35) * 8.5 + ridgedFbm(x * 0.015, z * 0.015, 3) * 14.0;
    const mountains = ring * (48 + ridgeSharp * 218 + ridge2 * 64 + crags);

    // Hero Snow Peak in the North-West behind Summit Observatory (towering jagged Matterhorn silhouette!)
    const heroD = Math.hypot((x + 935) * 0.86, (z + 895) * 0.86);
    const heroPeak = (1 - smoothstep(85, 560, heroD)) * (135 + ridgeSharp * 82 + ridge2 * 24);

    // Twin Eastern Alpine Peak behind Windmill Ridge
    const eastD = Math.hypot((x - 990) * 0.90, (z + 560) * 0.90);
    const eastPeak = (1 - smoothstep(80, 520, eastD)) * (112 + ridgeSharp * 68 + ridge2 * 22);

    // Southern Glacier Range visible across Emerald Alpine Lake!
    const southD = Math.hypot((x - 160) * 0.72, (z - 1080) * 0.95);
    const southPeak = (1 - smoothstep(100, 500, southD)) * (92 + ridgeSharp * 54);

    // Subtle rolling foothills on mid-outer rim
    const hills = smoothstep(480, 760, rDist) * (1 - ring) * (9 + ridge2 * 20);

    return 3.8 + valley + hills + mountains + heroPeak + eastPeak + southPeak;
  }

  function getTerrainHeight(x, z) {
    let h = baseMountainHeight(x, z);

    // Carve winding river + widened Emerald Alpine Lake
    const rx = riverCenterX(z);
    const rw = riverHalfWidth(z);
    const rDist = Math.abs(x - rx);
    const bankOuter = rw + 42;
    if (rDist < bankOuter) {
      const t = smoothstep(rw * 0.52, bankOuter, rDist);
      const bedNoise = (valueNoise(x * 0.055, z * 0.055) - 0.5) * 0.9;
      let bedY = -7.2 + 0.55 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + bedNoise;
      // Shallow gravel ford crossing at z = FORD_Z!
      const fordBlend = Math.exp(-((z - FORD_Z) * (z - FORD_Z)) / (26 * 26));
      if (fordBlend > 0.01) {
        bedY = lerp(bedY, -0.22 + bedNoise * 0.14, fordBlend);
      }
      h = lerp(bedY, h, Math.pow(t, 0.92));
    }

    // Flatten Harbor Village plaza cleanly above lake edge
    const hDist = Math.hypot((x - (HARBOR_CX + 18)) * 0.72, (z - HARBOR_Z) * 0.95);
    if (hDist < 68) {
      const blend = 1 - smoothstep(32, 68, hDist);
      h = lerp(h, 3.15, blend);
    }

    // Carve clean water/shoreline slip strictly beneath the Harbor Pier deck & ramp so zero grass pokes through planks!
    if (x >= HARBOR_PIER_END_X - 8 && x <= HARBOR_PIER_START_X + 18 && Math.abs(z - HARBOR_PIER_Z) < 16) {
      const zFade = 1 - smoothstep(5.5, 16, Math.abs(z - HARBOR_PIER_Z));
      let underY;
      if (x <= HARBOR_PIER_START_X - 2) underY = -1.6;
      else if (x <= HARBOR_PIER_START_X + 16) {
        const rt = (x - (HARBOR_PIER_START_X - 2)) / 18;
        underY = lerp(-1.6, 2.75, smoothstep(0, 1, rt));
      } else {
        underY = 2.95;
      }
      if (h > underY) h = lerp(h, underY, zFade);
    }

    // Flatten Lighthouse rocky headland
    const lhDist = Math.hypot(x - LIGHTHOUSE_POS.x, z - LIGHTHOUSE_POS.z);
    if (lhDist < 34) {
      const blend = 1 - smoothstep(14, 34, lhDist);
      h = lerp(h, 6.2, blend);
    }

    // Flatten Alpine Lodge & Fuel Station apron
    const lDist = Math.hypot((x - LODGE_POS.x) * 0.85, (z - LODGE_POS.z) * 1.05);
    if (lDist < 48) {
      const blend = 1 - smoothstep(26, 48, lDist);
      h = lerp(h, 4.1, blend);
    }

    // Flatten Pine Ridge Campground meadow
    const cDist = Math.hypot((x - CAMP_POS.x) * 0.9, (z - CAMP_POS.z) * 0.9);
    if (cDist < 42) {
      const blend = 1 - smoothstep(20, 42, cDist);
      h = lerp(h, 3.8, blend);
    }

    // Broad Snowy Summit Observatory alpine overlook ridge (open panorama toward the valley +Z/+X!)
    const sDist = Math.hypot((x - SUMMIT_POS.x) * 0.92, (z - (SUMMIT_POS.z + 10)) * 0.86);
    if (sDist < 120) {
      const blend = 1 - smoothstep(42, 120, sDist);
      h = lerp(h, 54.4, blend);
    }

    // Flatten Windmill Ridge overlook
    const wDist = Math.hypot(x - WINDMILL_POS.x, z - WINDMILL_POS.z);
    if (wDist < 54) {
      const blend = 1 - smoothstep(22, 54, wDist);
      h = lerp(h, 28.5, blend);
    }

    // Carve smooth bed under Highway loop (skip bridge spans)
    if (!isOnBridgeSpan(x, z)) {
      const { sample, dist } = highway.findClosest(x, z);
      if (dist < 28) {
        const blend = 1 - smoothstep(9.0, 28, dist);
        const target = sample.pt.y - (dist > 8.6 ? 0.14 : 0.22);
        h = lerp(h, target, blend);
      }
    }

    // Carve driveable Summit gravel switchback trail
    {
      const { sample, dist } = summitTrail.findClosest(x, z);
      if (dist < 20) {
        const blend = 1 - smoothstep(6.2, 20, dist);
        h = lerp(h, sample.pt.y - 0.12, blend);
      }
    }

    // Carve Off-Road Rally Park dirt loop
    {
      const { sample, dist } = offroadTrail.findClosest(x, z);
      if (dist < 16) {
        const blend = 1 - smoothstep(5.6, 16, dist);
        h = lerp(h, sample.pt.y - 0.08, blend);
      }
    }

    // Carve Harbor spur road
    {
      const { sample, dist } = harborSpur.findClosest(x, z);
      if (dist < 18) {
        const blend = 1 - smoothstep(6.5, 18, dist);
        h = lerp(h, sample.pt.y - 0.10, blend);
      }
    }

    return h;
  }

  const lodgeApronTop = getTerrainHeight(LODGE_POS.x, LODGE_POS.z) + 0.24;
  const harborPierTop = 2.05; // Wooden harbor pier sits crisply above lake water (y=0) and meets 3.15m plaza gently

  function sampleSplineY(spl, x, z) {
    const { sample, index } = spl.findClosest(x, z);
    const dx = x - sample.pt.x;
    const dz = z - sample.pt.z;
    const proj = dx * sample.tan.x + dz * sample.tan.z;
    let nextIdx = proj >= 0 ? index + 1 : index - 1;
    if (spl.closed) nextIdx = ((nextIdx % spl.sampleCount) + spl.sampleCount) % spl.sampleCount;
    else nextIdx = clamp(nextIdx, 0, spl.sampleCount - 1);
    const nextPt = spl.samples[nextIdx].pt;
    const segLen = Math.max(0.01, dist3(sample.pt, nextPt));
    const t = Math.min(1, Math.abs(proj) / segLen);
    return lerp(sample.pt.y, nextPt.y, t);
  }

  // Returns { y, surf, zone }
  function sampleSurface(x, z) {
    // North Grand Timber Bridge deck
    if (Math.abs(z - NORTH_BRIDGE_Z) < 8.6 && Math.abs(x - NORTH_BRIDGE_CX) <= NORTH_BRIDGE_HALF + 2) {
      return { y: northBridgeDeckY(x) + 0.08, surf: SURF_WOOD, zone: 2, onRoad: true };
    }
    // South River Arch Bridge deck
    if (Math.abs(z - SOUTH_BRIDGE_Z) < 8.6 && Math.abs(x - SOUTH_BRIDGE_CX) <= SOUTH_BRIDGE_HALF + 2) {
      return { y: southBridgeDeckY(x) + 0.08, surf: SURF_WOOD, zone: 3, onRoad: true };
    }
    // Driveable Wooden Harbor Pier deck
    if (x >= HARBOR_PIER_END_X && x <= HARBOR_PIER_START_X + 16 && Math.abs(z - HARBOR_PIER_Z) <= 5.0) {
      const rampT = x > HARBOR_PIER_START_X ? (x - HARBOR_PIER_START_X) / 16 : 0;
      const shoreY = getTerrainHeight(HARBOR_PIER_START_X + 16, HARBOR_PIER_Z);
      return { y: lerp(harborPierTop, shoreY, rampT), surf: SURF_WOOD, zone: 5, onRoad: true };
    }
    // Alpine Lodge & Fuel Station asphalt apron
    if (
      Math.abs(x - LODGE_POS.x) <= 24 &&
      Math.abs(z - LODGE_POS.z) <= 18
    ) {
      return { y: lodgeApronTop, surf: SURF_ASPHALT, zone: 4, onRoad: true };
    }

    // Highway loop
    const hw = highway.findClosest(x, z);
    if (hw.dist < ROAD_HALF_WIDTH) {
      const zone = Math.hypot(x - (HARBOR_CX + 18), z - HARBOR_Z) < 95 ? 5 : 0;
      return { y: sampleSplineY(highway, x, z) + 0.08, surf: SURF_ASPHALT, zone, onRoad: true };
    }

    // Harbor spur road
    const hs = harborSpur.findClosest(x, z);
    if (hs.dist < ROAD_HALF_WIDTH * 0.85) {
      return { y: sampleSplineY(harborSpur, x, z) + 0.07, surf: SURF_ASPHALT, zone: 5, onRoad: true };
    }

    // Summit gravel switchback trail
    const st = summitTrail.findClosest(x, z);
    if (st.dist < TRAIL_HALF_WIDTH) {
      const y = sampleSplineY(summitTrail, x, z) + 0.06;
      const surf = y > 36 ? SURF_SNOW : SURF_GRAVEL;
      return { y, surf, zone: Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 60 ? 6 : 1, onRoad: true };
    }

    // Off-road rally park loop
    const ot = offroadTrail.findClosest(x, z);
    if (ot.dist < TRAIL_HALF_WIDTH) {
      return { y: sampleSplineY(offroadTrail, x, z) + 0.06, surf: SURF_GRAVEL, zone: 7, onRoad: true };
    }

    // Free-roam terrain surface!
    const y = getTerrainHeight(x, z);
    let surf = SURF_GRASS;
    if (y < -0.05) surf = SURF_WATER_SHALLOW;
    else if (y < 1.8) surf = SURF_SAND;
    else if (y > 38) surf = SURF_SNOW;
    else {
      // Check slope for rocky faces
      const gx = getTerrainHeight(x + 2, z) - y;
      const gz = getTerrainHeight(x, z + 2) - y;
      if (Math.hypot(gx, gz) > 1.15 || y > 28) surf = SURF_ROCK;
    }

    let zone = 1;
    if (Math.hypot(x - LODGE_POS.x, z - LODGE_POS.z) < 44) zone = 4;
    else if (Math.hypot(x - (HARBOR_CX + 18), z - HARBOR_Z) < 88) zone = 5;
    else if (Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 68) zone = 6;
    else if (Math.hypot(x - OFFROAD_POS.x, z - OFFROAD_POS.z) < 130) zone = 7;
    else if (Math.hypot(x - CAMP_POS.x, z - CAMP_POS.z) < 55) zone = 8;
    else if (Math.abs(z - FORD_Z) < 28 && Math.abs(x - FORD_CX) < 58) zone = 9;
    else if (Math.hypot(x - WINDMILL_POS.x, z - WINDMILL_POS.z) < 75) zone = 10;

    return { y, surf, zone, onRoad: false };
  }

  function sampleSurfaceHeight(x, z) {
    return sampleSurface(x, z).y;
  }

  return {
    highway,
    summitTrail,
    offroadTrail,
    harborSpur,
    roadSamples: highway.samples,
    roadLength: highway.length,
    sampleCount: highway.sampleCount,
    bridgeColliders,
    riverCenterX,
    riverHalfWidth,
    isOnBridgeSpan,
    isOnPierDeck,
    getTerrainHeight,
    sampleSurface,
    sampleSurfaceHeight,
    lodgeApronTop,
    harborPierTop,
  };
}

// Fast 2D spatial hash grid for solid object collisions (trees, boulders, buildings, lamps, signs, etc.)
export function createColliderGrid(cellSize = 48) {
  const buckets = new Map();
  const list = [];

  function key(cx, cz) {
    return `${cx},${cz}`;
  }

  function insertIntoGrid(c) {
    const rad = c.t === 0 ? c.r : Math.hypot(c.hx, c.hz);
    const x0 = Math.floor((c.x - rad) / cellSize);
    const x1 = Math.floor((c.x + rad) / cellSize);
    const z0 = Math.floor((c.z - rad) / cellSize);
    const z1 = Math.floor((c.z + rad) / cellSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = key(cx, cz);
        let arr = buckets.get(k);
        if (!arr) { arr = []; buckets.set(k, arr); }
        arr.push(c);
      }
    }
  }

  // Circle collider: matId 0=wood/tree, 1=rock/stone, 2=metal
  function addCircle(x, z, r, matId = 0, yMin = -20, yMax = 120) {
    const c = { t: 0, x, z, r, m: matId, y0: yMin, y1: yMax };
    list.push(c);
    insertIntoGrid(c);
  }

  // Oriented box collider (rotY radians): matId 0=wood, 1=stone/rock, 2=metal
  function addBox(x, z, hx, hz, rotY = 0, matId = 0, yMin = -20, yMax = 120) {
    const c = {
      t: 1,
      x, z, hx, hz,
      cos: Math.cos(rotY),
      sin: Math.sin(rotY),
      m: matId,
      y0: yMin, y1: yMax,
    };
    list.push(c);
    insertIntoGrid(c);
  }

  function loadCompact(compactList) {
    buckets.clear();
    list.length = 0;
    for (let i = 0; i < compactList.length; i++) {
      const c = compactList[i];
      list.push(c);
      insertIntoGrid(c);
    }
  }

  // Returns nearest/deepest push-out info for a vehicle circle (x, y, z, radius)
  function query(x, y, z, radius, out) {
    out.hit = false;
    const x0 = Math.floor((x - radius - 4) / cellSize);
    const x1 = Math.floor((x + radius + 4) / cellSize);
    const z0 = Math.floor((z - radius - 4) / cellSize);
    const z1 = Math.floor((z + radius + 4) / cellSize);
    let bestPen = 0;
    let nx = 0;
    let nz = 0;
    let mat = 0;

    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const arr = buckets.get(key(cx, cz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const c = arr[i];
          if (y > c.y1 || y + 1.8 < c.y0) continue;
          if (c.t === 0) {
            const dx = x - c.x;
            const dz = z - c.z;
            const minD = radius + c.r;
            const d2 = dx * dx + dz * dz;
            if (d2 < minD * minD && d2 > 1e-6) {
              const d = Math.sqrt(d2);
              const pen = minD - d;
              if (pen > bestPen) {
                bestPen = pen;
                nx = dx / d;
                nz = dz / d;
                mat = c.m;
              }
            }
          } else {
            // Transform vehicle center into box local space
            const dx = x - c.x;
            const dz = z - c.z;
            const lx = dx * c.cos - dz * c.sin;
            const lz = dx * c.sin + dz * c.cos;
            const clx = clamp(lx, -c.hx, c.hx);
            const clz = clamp(lz, -c.hz, c.hz);
            const ex = lx - clx;
            const ez = lz - clz;
            const d2 = ex * ex + ez * ez;
            if (d2 < radius * radius) {
              let lnx = 0;
              let lnz = 0;
              let pen = 0;
              if (d2 > 1e-6) {
                const d = Math.sqrt(d2);
                lnx = ex / d;
                lnz = ez / d;
                pen = radius - d;
              } else {
                // Inside box — push out nearest face
                const px = c.hx - Math.abs(lx);
                const pz = c.hz - Math.abs(lz);
                if (px < pz) { lnx = lx >= 0 ? 1 : -1; pen = px + radius; }
                else { lnz = lz >= 0 ? 1 : -1; pen = pz + radius; }
              }
              if (pen > bestPen) {
                bestPen = pen;
                nx = lnx * c.cos + lnz * c.sin;
                nz = -lnx * c.sin + lnz * c.cos;
                mat = c.m;
              }
            }
          }
        }
      }
    }

    if (bestPen > 0) {
      out.hit = true;
      out.pen = bestPen;
      out.nx = nx;
      out.nz = nz;
      out.mat = mat;
    }
    return out.hit;
  }

  return { addCircle, addBox, loadCompact, query, list };
}
