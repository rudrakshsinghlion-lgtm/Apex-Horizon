// Pure math + spatial terrain, road network, lake/river, landmarks & solid collider registry.
// Shared identically by the 120Hz Physics Web Worker and the 3D World Builder (zero drift!).

export const WORLD_HALF_SIZE = 1520;       // Alpine valley terrain half-size
export const TERRAIN_SEGS = 264;           // Single source of truth for rendered + physics mountain triangles!
export const VALLEY_LIMIT_X = 1120;        // Original world edge -> Jaali dividing wall!
export const VALLEY_LIMIT_Z = 1080;        // Original valley North/South Jaali wall
export const PLAYABLE_LIMIT_X_MIN = -1120; // West Jaali wall
export const PLAYABLE_LIMIT_X = 41120;     // Far East Mix Land outer Jaali wall (7-Zone World!)
export const PLAYABLE_LIMIT_Z = 3400;      // North & South outer Jaali walls (6800m deep!)
export const ROAD_HALF_WIDTH = 7.8;
export const TRAIL_HALF_WIDTH = 5.4;

// Outer Mega-City ("Horizon Metropolis") — 7200m x 6800m = 48.96 km² (~10.1x Alpine Valley!)
export const CITY_MIN_X = 1120;
export const CITY_MAX_X = 8320;
export const CITY_MIN_Z = -3400;
export const CITY_MAX_Z = 3400;
export const CITY_BASE_Y = 4.2;
export const GATE_X = 1120;
export const GATE_Z = 180;
export const GATE_HALF_OPENING = 8.4;      // 16.8m wide drive-through archway opening

// Outer Emerald Wildwood Jungle (x = 8320 .. 10720)
export const JUNGLE_MIN_X = 8320;
export const JUNGLE_MAX_X = 10720;
export const JUNGLE_GATE_X = 8320;
export const JUNGLE_GATE_Z = 180;
export const RUDRAKSH_WALL_X = 10638;
export const RUDRAKSH_WALL_Z = 180;

// Lush Dinosaur Land (7200m long — exact same length as Horizon City!)
export const DINO_MIN_X = 10720;
export const DINO_MAX_X = 17920;
export const DINO_GATE_X = 10720;
export const DINO_GATE_Z = 180;

// Sunset Pyramid Beach / Goa & Mega Car Stunt Park (7200m long — exact same length as Horizon City!)
export const BEACH_MIN_X = 17920;
export const BEACH_MAX_X = 25120;
export const BEACH_GATE_X = 17920;
export const BEACH_GATE_Z = 180;
export const BEACH_WATER_X = 22600;        // Swimmable turquoise ocean coastline (x = 22600 .. 25120)

// Ultra-Decorated Christmas Land & North Pole Village (8000m long — BIGGER than Horizon City!)
export const XMAS_MIN_X = 25120;
export const XMAS_MAX_X = 33120;
export const XMAS_GATE_X = 25120;
export const XMAS_GATE_Z = 180;

// Mix Land — Randomized Non-Sequential 4x3 All-Biome Mashup Realm (8000m x 6800m!)
export const MIX_MIN_X = 33120;
export const MIX_MAX_X = 41120;
export const MIX_GATE_X = 33120;
export const MIX_GATE_Z = 180;
export const MIX_COLS = 4; // each 2000m wide
export const MIX_ROWS = 3; // each ~2266.7m tall
export const MIX_ROAD_XS = [34120, 36120, 38120, 40120];
export const MIX_ROAD_ZS = [-1900, 180, 1920];
// Non-sequential shuffled biome assignment across 4x3 sectors (row 0 = North, row 1 = Center, row 2 = South)
export const MIX_BIOME_GRID = [
  ['volcanic', 'beach', 'sakura', 'xmas'],     // North row (shuffled!)
  ['dino', 'city', 'desert', 'jungle'],        // Center spine row (shuffled!)
  ['xmas', 'autumn', 'alpine', 'beach'],       // South row (shuffled!)
];
export function getMixSector(x, z) {
  const cw = (MIX_MAX_X - MIX_MIN_X) / MIX_COLS;
  const rh = (CITY_MAX_Z - CITY_MIN_Z) / MIX_ROWS;
  const col = clamp(Math.floor((x - MIX_MIN_X) / cw), 0, MIX_COLS - 1);
  const row = clamp(Math.floor((z - CITY_MIN_Z) / rh), 0, MIX_ROWS - 1);
  const x0 = MIX_MIN_X + col * cw;
  const z0 = CITY_MIN_Z + row * rh;
  return { col, row, biome: MIX_BIOME_GRID[row][col], x0, z0, w: cw, d: rh, cx: x0 + cw * 0.5, cz: z0 + rh * 0.5 };
}

// Rich Multi-Tier City Boulevard Grid + Secondary Mid-Block Tree-Lined Streets!
export const CITY_ROAD_XS = [1480, 1920, 2400, 2940, 3560, 4120, 4660, 5860, 6460, 7060, 7660];
export const CITY_ROAD_ZS = [-2800, -2160, -1480, -760, -140, 180, 760, 1380, 2040, 2760];
export const CITY_SUB_ROAD_HALF = 5.8;     // 11.6m secondary neighborhood cross-streets
export const CITY_SUB_XS = [1700, 2160, 2670, 3250, 3840, 4390, 6160, 6760, 7360];
export const CITY_SUB_ZS = [-2480, -1820, -1120, -450, 470, 1070, 1710, 2400];
export const CITY_ROAD_HALF = 9.2;         // 18.4m wide crisp 4-lane boulevards
export const CITY_SIDEWALK_W = 5.6;        // 5.6m raised lush grass footpaths along road edges
export const CITY_CURB_H = 0.22;

// Grand Gate Ceremonial Fountain Roundabout (centered cleanly between Gate x=1120 and First Ave x=1480!)
export const CITY_PLAZA_CX = 1300;
export const CITY_PLAZA_CZ = 180;
export const CITY_PLAZA_OUTER_R = 44;
export const CITY_PLAZA_INNER_R = 20;

// Metropolis Central Park & Emerald City Lake (massive lush urban oasis right next to Downtown!)
export const CENTRAL_PARK = { x0: 2400, x1: 3560, z0: -1480, z1: -140 };
export const CITY_LAKE = { cx: 2980, cz: -810, rx: 310, rz: 360 };

// Horizon Grand River cutting North-South across the East Metropolis with 3 monumental bridges!
export function cityRiverCenterX(z) {
  return 5260 + 145 * Math.sin(z * 0.0012) + 75 * Math.cos(z * 0.0007 + 1.1);
}
export function cityRiverHalfWidth(z) {
  return 165 + 48 * Math.sin(z * 0.0016 + 0.4);
}
export const CITY_BRIDGE_ZS = [-1480, 180, 1380, 2760, -2800];
export function isOnCityBridge(x, z) {
  for (let i = 0; i < CITY_BRIDGE_ZS.length; i++) {
    const bz = CITY_BRIDGE_ZS[i];
    if (Math.abs(z - bz) <= CITY_ROAD_HALF + 6.5) {
      const rx = cityRiverCenterX(bz);
      const rw = cityRiverHalfWidth(bz);
      if (Math.abs(x - rx) <= rw + 48) return true;
    }
  }
  return false;
}
export function cityBridgeDeckY(x, bz) {
  const rx = cityRiverCenterX(bz);
  const half = cityRiverHalfWidth(bz) + 46;
  const t = clamp((x - rx) / half, -1, 1);
  return CITY_BASE_Y + 0.08 + (1 - t * t) * 7.8;
}
export function isInCityLake(x, z) {
  const dx = (x - CITY_LAKE.cx) / CITY_LAKE.rx;
  const dz = (z - CITY_LAKE.cz) / CITY_LAKE.rz;
  return dx * dx + dz * dz < 1.0;
}

// Zone names for HUD pill & world map
export const ZONE_NAMES = [
  'VALLEY SCENIC HIGHWAY',      // 0
  'ALPINE OPEN WILDERNESS',     // 1
  'GRAND TIMBER BRIDGE',        // 2
  'SOUTH RIVER ARCH BRIDGE',    // 3
  'ALPINE LODGE & FUEL',        // 4
  'HARBOR VILLAGE & PIER',      // 5
  'CLOUDCREST ROAD',            // 6
  'REDWOOD OFF-ROAD PARK',      // 7
  'PINE RIDGE CAMPGROUND',      // 8
  'SHALLOW RIVER FORD',         // 9
  'WINDMILL RIDGE OVERLOOK',    // 10
  'GRAND CITY ENTRANCE GATE',   // 11
  'CIVIC FOUNTAIN PLAZA',       // 12
  'FINANCIAL DOWNTOWN CORE',    // 13
  'OLD BAZAAR & MARKET',        // 14
  'METROPOLIS CENTRAL PARK',    // 15
  'HORIZON BAYFRONT BRIDGE',    // 16
  'EASTSIDE TECH EXPRESSWAY',   // 17
  'EMERALD GARDEN ESTATES',     // 18
  'WATERFRONT PROMENADE',       // 19
  'HORIZON METROPOLIS',         // 20
  'EMERALD WILDWOOD JUNGLE',    // 21
  'GIANT JUNGLE GATE',          // 22
  'CLOUDCREST MOUNTAIN CITY',   // 23
  'EASTPEAK RIDGE CITY',        // 24
  'DINOSAUR PARK GATE',         // 25
  'DINOSAUR LAND',              // 26
  'SUNSET BEACH GATE',          // 27
  'PYRAMID BEACH & STUNTS',     // 28
  'TURQUOISE BEACH OCEAN',      // 29
  'CHRISTMAS LAND GATE',        // 30
  'CHRISTMAS WONDERLAND',       // 31
  'NORTH POLE VILLAGE',         // 32
  'MIX LAND GATE',              // 33
  'MIX LAND: ALL BIOMES',       // 34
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
export function riverHalfWidth(z) {
  const lakeFactor = Math.exp(-((z - 15) * (z - 15)) / (195 * 195));
  return 44 + lakeFactor * 126;
}

// Key Alpine Valley landmark coordinates
export const NORTH_BRIDGE_Z = -360;
export const NORTH_BRIDGE_CX = riverCenterX(NORTH_BRIDGE_Z);
export const NORTH_BRIDGE_HALF = 84;

export const SOUTH_BRIDGE_Z = 440;
export const SOUTH_BRIDGE_CX = riverCenterX(SOUTH_BRIDGE_Z);
export const SOUTH_BRIDGE_HALF = 84;

export const HARBOR_Z = 15;
export const HARBOR_CX = riverCenterX(HARBOR_Z) + riverHalfWidth(HARBOR_Z) + 26;
export const HARBOR_PIER_START_X = riverCenterX(HARBOR_Z) + 150;
export const HARBOR_PIER_END_X = riverCenterX(HARBOR_Z) + 74;
export const HARBOR_PIER_Z = 15;

export const LODGE_POS = { x: -305, z: -245 };
export const CAMP_POS = { x: -245, z: 165 };
export const OFFROAD_POS = { x: -455, z: 540 };
export const SUMMIT_POS = { x: -720, z: -690 };
export const EASTPEAK_POS = { x: 800, z: -610 };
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

// Straight, smooth, gently graded normal ascending viaduct roads to BOTH Mountain Cities (ZERO kinks, hairpins, or ripples!)
const SUMMIT_TRAIL_CTRL = [
  { x: -440, y: 5.5, z: -325 },
  { x: -502, y: 21.5, z: -404 },
  { x: -564, y: 36.2, z: -484 },
  { x: -626, y: 48.0, z: -564 },
  { x: -674, y: 54.08, z: -626 },
  { x: SUMMIT_POS.x, y: 54.08, z: SUMMIT_POS.z },
];

const EASTPEAK_ROAD_CTRL = [
  { x: 430, y: 6.45, z: -310 },
  { x: 515, y: 16.4, z: -378 },
  { x: 600, y: 26.6, z: -446 },
  { x: 685, y: 36.9, z: -514 },
  { x: 752, y: 46.23, z: -568 },
  { x: EASTPEAK_POS.x, y: 46.23, z: EASTPEAK_POS.z },
];

// Shared Car Stunt Ramp registry (used identically by 3D mesh builder & 120Hz physics!)
// Types: 'wedge' (smooth ascending jump ramp), 'deck' (flat elevated stunt platform)
export const STUNT_RAMPS = [
  // Grand Entry Beach Stunt Strip along main boulevard (z = 180 ± flanking lanes)
  { x: 18260, z: 120, len: 28, w: 12, h: 6.2, dir: 1, type: 'wedge' },
  { x: 18420, z: 120, len: 32, w: 12, h: 7.8, dir: 1, type: 'wedge' },
  { x: 18590, z: 120, len: 34, w: 12, h: 8.6, dir: -1, type: 'wedge' },
  { x: 18820, z: 240, len: 34, w: 14, h: 8.4, dir: 1, type: 'wedge' },
  { x: 18868, z: 240, len: 52, w: 14, h: 8.4, dir: 1, type: 'deck' },
  { x: 18916, z: 240, len: 34, w: 14, h: 8.4, dir: -1, type: 'wedge' },
  // Pyramid Stunt Arena (mega air launches beside Giza Pyramids!)
  { x: 19380, z: 120, len: 36, w: 14, h: 10.2, dir: 1, type: 'wedge' },
  { x: 19590, z: 240, len: 36, w: 14, h: 10.5, dir: 1, type: 'wedge' },
  { x: 19900, z: 120, len: 42, w: 16, h: 11.8, dir: 1, type: 'wedge' },
  { x: 20160, z: 120, len: 42, w: 16, h: 11.8, dir: -1, type: 'wedge' },
  // Twin Ocean-View Sky Bridges & High-Speed Jump Line
  { x: 20600, z: 110, len: 40, w: 14, h: 10.0, dir: 1, type: 'wedge' },
  { x: 20656, z: 110, len: 68, w: 14, h: 10.0, dir: 1, type: 'deck' },
  { x: 20712, z: 110, len: 40, w: 14, h: 10.0, dir: -1, type: 'wedge' },
  { x: 21100, z: 245, len: 36, w: 14, h: 9.4, dir: 1, type: 'wedge' },
  { x: 21400, z: 120, len: 38, w: 14, h: 10.8, dir: 1, type: 'wedge' },
  { x: 21800, z: 245, len: 42, w: 16, h: 11.6, dir: 1, type: 'wedge' },
  { x: 22150, z: 120, len: 44, w: 16, h: 12.2, dir: 1, type: 'wedge' },
  // North & South Beach Stunt Parks!
  { x: 19400, z: -640, len: 36, w: 14, h: 9.8, dir: 1, type: 'wedge' },
  { x: 19660, z: -640, len: 36, w: 14, h: 9.8, dir: -1, type: 'wedge' },
  { x: 20800, z: -920, len: 40, w: 14, h: 11.2, dir: 1, type: 'wedge' },
  { x: 21200, z: -920, len: 40, w: 14, h: 11.2, dir: -1, type: 'wedge' },
  { x: 19500, z: 860, len: 36, w: 14, h: 9.8, dir: 1, type: 'wedge' },
  { x: 19780, z: 860, len: 36, w: 14, h: 9.8, dir: -1, type: 'wedge' },
  { x: 21000, z: 980, len: 40, w: 14, h: 11.5, dir: 1, type: 'wedge' },
  { x: 21420, z: 980, len: 40, w: 14, h: 11.5, dir: -1, type: 'wedge' },
];

export function sampleStuntRampY(x, z, baseY) {
  for (let i = 0; i < STUNT_RAMPS.length; i++) {
    const r = STUNT_RAMPS[i];
    const hw = r.w * 0.5;
    if (Math.abs(z - r.z) > hw) continue;
    const hl = r.len * 0.5;
    if (Math.abs(x - r.x) > hl) continue;
    if (r.type === 'deck') return baseY + r.h;
    const t = clamp((x - (r.x - hl)) / r.len, 0, 1);
    const u = r.dir > 0 ? t : (1 - t);
    return baseY + r.h * (u * u * 0.45 + u * 0.55);
  }
  return -1e9;
}

const OFFROAD_TRAIL_CTRL = [
  { x: -345, y: 5.2, z: 448 },
  { x: -365, y: 7.4, z: 540 },
  { x: -435, y: 10.2, z: 625 },
  { x: -545, y: 12.8, z: 590 },
  { x: -575, y: 9.8, z: 500 },
  { x: -505, y: 7.2, z: 440 },
];

const HARBOR_SPUR_CTRL = [
  { x: 350, y: 4.2, z: 45 },
  { x: 278, y: 3.4, z: 24 },
  { x: HARBOR_CX + 12, y: 3.2, z: HARBOR_Z },
];

// Grand Gate Approach Boulevard connecting Alpine Highway smoothly through the Heavy Entrance Gate!
const GATE_ROAD_CTRL = [
  { x: 405, y: 6.4, z: 180 },
  { x: 520, y: 6.0, z: 180 },
  { x: 680, y: 5.2, z: 180 },
  { x: 850, y: 4.6, z: 180 },
  { x: 1000, y: CITY_BASE_Y, z: 180 },
  { x: GATE_X, y: CITY_BASE_Y, z: GATE_Z },
  { x: CITY_PLAZA_CX - CITY_PLAZA_OUTER_R + 4, y: CITY_BASE_Y, z: GATE_Z },
];

export function isInsideCity(x, z) {
  return x >= CITY_MIN_X && x <= CITY_MAX_X && z >= CITY_MIN_Z && z <= CITY_MAX_Z;
}

export function isInsideCentralPark(x, z) {
  return x > CENTRAL_PARK.x0 + 16 && x < CENTRAL_PARK.x1 - 16 && z > CENTRAL_PARK.z0 + 16 && z < CENTRAL_PARK.z1 - 16;
}

export function getCityGridDistances(x, z) {
  let minDx = Infinity;
  let minDz = Infinity;
  let subDist = Infinity;
  for (let i = 0; i < CITY_ROAD_XS.length; i++) {
    const d = Math.abs(x - CITY_ROAD_XS[i]);
    if (d < minDx) minDx = d;
  }
  for (let i = 0; i < CITY_ROAD_ZS.length; i++) {
    const d = Math.abs(z - CITY_ROAD_ZS[i]);
    if (d < minDz) minDz = d;
  }
  // Skip internal road cutting right through Central Park interior (park borders are drives!)
  const inParkX = x > CENTRAL_PARK.x0 + 14 && x < CENTRAL_PARK.x1 - 14;
  const inParkZ = z > CENTRAL_PARK.z0 + 14 && z < CENTRAL_PARK.z1 - 14;
  if (inParkX && inParkZ) {
    minDx = Infinity;
    minDz = Infinity;
  }
  const rx = cityRiverCenterX(z);
  const rw = cityRiverHalfWidth(z);
  const nearRiver = Math.abs(x - rx) < rw + 50;
  const inXSpan = x >= CITY_ROAD_XS[0] - CITY_ROAD_HALF - CITY_SIDEWALK_W && x <= CITY_ROAD_XS[CITY_ROAD_XS.length - 1] + CITY_ROAD_HALF + CITY_SIDEWALK_W;
  const inZSpan = z >= CITY_ROAD_ZS[0] - CITY_ROAD_HALF - CITY_SIDEWALK_W && z <= CITY_ROAD_ZS[CITY_ROAD_ZS.length - 1] + CITY_ROAD_HALF + CITY_SIDEWALK_W;
  if (!inParkX && !inParkZ && !nearRiver && inXSpan && inZSpan) {
    for (let i = 0; i < CITY_SUB_XS.length; i++) {
      const d = Math.abs(x - CITY_SUB_XS[i]);
      if (d < subDist) subDist = d;
    }
    for (let i = 0; i < CITY_SUB_ZS.length; i++) {
      const d = Math.abs(z - CITY_SUB_ZS[i]);
      if (d < subDist) subDist = d;
    }
  }
  const distToRoadX = inZSpan ? minDx : Infinity;
  const distToRoadZ = inXSpan ? minDz : Infinity;
  const roadDist = Math.min(distToRoadX, distToRoadZ);
  const gateConnDist = (x >= CITY_MIN_X - 4 && x <= CITY_ROAD_XS[0]) ? Math.abs(z - GATE_Z) : Infinity;
  const eastGateConnDist = (x >= CITY_ROAD_XS[CITY_ROAD_XS.length - 1] && x <= JUNGLE_GATE_X + 60) ? Math.abs(z - JUNGLE_GATE_Z) : Infinity;
  return {
    roadDist: Math.min(roadDist, gateConnDist, eastGateConnDist),
    subDist,
    distToRoadX,
    distToRoadZ,
    plazaDist: Math.hypot(x - CITY_PLAZA_CX, z - CITY_PLAZA_CZ),
  };
}

// Compute which district a city coordinate belongs to (shared by builder, HUD & map!)
export function getCityDistrict(x, z) {
  if (x > JUNGLE_GATE_X + 40) return 21;                            // Emerald Wildwood Jungle
  if (Math.abs(x - JUNGLE_GATE_X) < 85 && Math.abs(z - JUNGLE_GATE_Z) < 60) return 22; // Giant Jungle Gate
  if (x < CITY_MIN_X + 70 && Math.abs(z - GATE_Z) < 60) return 11;  // Grand Gate
  if (x < 1760 && z >= -460 && z <= 820) return 12;                 // Civic Plaza
  if (isInsideCentralPark(x, z)) return 15;                         // Central Park
  const rx = cityRiverCenterX(z);
  const rw = cityRiverHalfWidth(z);
  if (Math.abs(x - rx) < rw + 65 && isOnCityBridge(x, z)) return 16; // Bayfront Bridge
  if (Math.abs(x - rx) < rw + 190) return 19;                       // Waterfront Promenade
  if (x > 5500) return 17;                                          // Eastside Tech & Expressway
  if (x >= 2400 && x <= 4660 && z >= -140 && z <= 1380) return 13;  // Financial Downtown Core
  if (x >= 1480 && x <= 3560 && z > 760 && z <= 2400) return 14;    // Old Bazaar & Market
  if (z < -1400) return 18;                                         // Emerald Garden Estates
  return 20;                                                        // Horizon Metropolis
}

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
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function buildArcSpline(ctrl, sampleCount, closed = true) {
  const lutN = 280;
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
    let lo = 0, hi = lutN;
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
  function getPointAt(u) { return sampleSpline(ctrl, uToT(u), closed); }
  function getTangentAt(u) {
    const t = uToT(u);
    const a = sampleSpline(ctrl, Math.max(0, t - 0.0005), closed);
    const b = sampleSpline(ctrl, Math.min(1, t + 0.0005), closed);
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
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
    let best = 0, bestD2 = Infinity;
    const step = sampleCount > 200 ? 4 : 2;
    for (let i = 0; i < sampleCount; i += step) {
      const p = samples[i].pt;
      const d2 = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = i; }
    }
    for (let k = -step; k <= step; k++) {
      let idx = best + k;
      if (closed) idx = ((idx % sampleCount) + sampleCount) % sampleCount;
      else if (idx < 0 || idx >= sampleCount) continue;
      const p = samples[idx].pt;
      const d2 = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (d2 < bestD2) { bestD2 = d2; best = idx; }
    }
    return { sample: samples[best], dist: Math.sqrt(bestD2), index: best };
  }
  return { samples, length: total, sampleCount, closed, getPointAt, getTangentAt, findClosest };
}

export function createWorldData() {
  const highway = buildArcSpline(HIGHWAY_CTRL, 840, true);
  const summitTrail = buildArcSpline(SUMMIT_TRAIL_CTRL, 180, false);
  const eastPeakRoad = buildArcSpline(EASTPEAK_ROAD_CTRL, 160, false);
  const offroadTrail = buildArcSpline(OFFROAD_TRAIL_CTRL, 140, true);
  const harborSpur = buildArcSpline(HARBOR_SPUR_CTRL, 40, false);
  const gateRoad = buildArcSpline(GATE_ROAD_CTRL, 80, false);
  const JUNGLE_TRAIL_CTRL = [
    { x: JUNGLE_GATE_X - 4, y: CITY_BASE_Y, z: JUNGLE_GATE_Z },
    { x: 8620, y: CITY_BASE_Y, z: 180 },
    { x: 9020, y: CITY_BASE_Y, z: 180 },
    { x: 9480, y: CITY_BASE_Y, z: 180 },
    { x: 9960, y: CITY_BASE_Y, z: 180 },
    { x: 10380, y: CITY_BASE_Y, z: 180 },
    { x: DINO_GATE_X + 4, y: CITY_BASE_Y, z: DINO_GATE_Z },
  ];
  const jungleTrail = buildArcSpline(JUNGLE_TRAIL_CTRL, 160, false);

  function makeRectLoop(x0, z0, x1, z1, r = 28) {
    const pts = [];
    const addCorner = (cx, cz, a0, a1) => {
      for (let i = 0; i <= 3; i++) {
        const a = lerp(a0, a1, i / 3);
        pts.push({ x: cx + Math.cos(a) * r, y: CITY_BASE_Y, z: cz + Math.sin(a) * r });
      }
    };
    addCorner(x1 - r, z0 + r, -Math.PI * 0.5, 0);
    addCorner(x1 - r, z1 - r, 0, Math.PI * 0.5);
    addCorner(x0 + r, z1 - r, Math.PI * 0.5, Math.PI);
    addCorner(x0 + r, z0 + r, Math.PI, Math.PI * 1.5);
    return buildArcSpline(pts, 320, true);
  }

  // 8 bustling traffic loops spanning ALL 49 km² of Horizon Metropolis (incl. Grand River bridges!)
  const cityLoops = [
    makeRectLoop(1480, -140, 2940, 760, 26),     // Civic Plaza -> Downtown Core Loop
    makeRectLoop(2400, -140, 4660, 1380, 28),    // Financial Downtown Skyscraper Loop
    makeRectLoop(1920, 760, 3560, 2040, 26),     // Old Bazaar & Market District Loop
    makeRectLoop(1480, -2800, 7660, 2760, 40),   // FULL 23km Outer Metropolis Expressway Ring!
    makeRectLoop(3560, -1480, 6460, 1380, 30),   // Downtown <-> River Arch Bridges <-> Waterfront Loop
    makeRectLoop(5860, -2160, 7660, 1380, 28),   // Eastside Tech Campus Loop
    makeRectLoop(1920, -2160, 4120, -1480, 24),  // Emerald Garden Estates Loop
    makeRectLoop(4120, 760, 7060, 2760, 30),     // South Waterfront & Expressway Loop
  ];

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
    const valley =
      Math.sin(x * 0.0046) * Math.cos(z * 0.0052) * 7.6 +
      Math.sin(x * 0.012 + 1.4) * Math.sin(z * 0.011 - 0.7) * 3.4 +
      (valueNoise(x * 0.022, z * 0.022) - 0.5) * 2.4;

    const rDist = Math.hypot(x * 0.88, z * 0.94);
    const ring = smoothstep(735, 1270, rDist);
    const ridge1 = ridgedFbm(x * 0.0024 + 4.1, z * 0.0024 - 1.9, 5);
    const ridge2 = ridgedFbm(x * 0.0058 - 2.3, z * 0.0058 + 6.4, 4);
    const ridgeSharp = Math.pow(Math.max(0, ridge1), 1.38);
    const crags = (valueNoise(x * 0.028, z * 0.028) - 0.35) * 9.5 + ridgedFbm(x * 0.016, z * 0.016, 4) * 18.0;
    const mountains = ring * (54 + ridgeSharp * 242 + ridge2 * 72 + crags);

    const heroD = Math.hypot((x + 935) * 0.86, (z + 895) * 0.86);
    const heroPeak = (1 - smoothstep(85, 560, heroD)) * (148 + ridgeSharp * 92 + ridge2 * 28);
    const eastD = Math.hypot((x - 990) * 0.90, (z + 560) * 0.90);
    const eastPeak = (1 - smoothstep(80, 520, eastD)) * (120 + ridgeSharp * 72 + ridge2 * 24);
    const southD = Math.hypot((x - 160) * 0.72, (z - 1080) * 0.95);
    const southPeak = (1 - smoothstep(100, 500, southD)) * (98 + ridgeSharp * 58);
    const hills = smoothstep(480, 760, rDist) * (1 - ring) * (9 + ridge2 * 20);

    return 3.8 + valley + hills + mountains + heroPeak + eastPeak + southPeak;
  }

  function getTerrainHeight(x, z) {
    if (x > 1090) return CITY_BASE_Y;
    let h = baseMountainHeight(x, z);

    const rx = riverCenterX(z);
    const rw = riverHalfWidth(z);
    const rDist = Math.abs(x - rx);
    const bankOuter = rw + 42;
    if (rDist < bankOuter) {
      const t = smoothstep(rw * 0.52, bankOuter, rDist);
      const bedNoise = (valueNoise(x * 0.055, z * 0.055) - 0.5) * 0.9;
      let bedY = -7.2 + 0.55 * Math.sin(x * 0.08) * Math.cos(z * 0.07) + bedNoise;
      const fordBlend = Math.exp(-((z - FORD_Z) * (z - FORD_Z)) / (26 * 26));
      if (fordBlend > 0.01) bedY = lerp(bedY, -0.22 + bedNoise * 0.14, fordBlend);
      h = lerp(bedY, h, Math.pow(t, 0.92));
    }

    const hDist = Math.hypot((x - (HARBOR_CX + 18)) * 0.72, (z - HARBOR_Z) * 0.95);
    if (hDist < 68) h = lerp(h, 3.15, 1 - smoothstep(32, 68, hDist));

    if (x >= HARBOR_PIER_END_X - 8 && x <= HARBOR_PIER_START_X + 18 && Math.abs(z - HARBOR_PIER_Z) < 16) {
      const zFade = 1 - smoothstep(5.5, 16, Math.abs(z - HARBOR_PIER_Z));
      let underY;
      if (x <= HARBOR_PIER_START_X - 2) underY = -1.6;
      else if (x <= HARBOR_PIER_START_X + 16) {
        const rt = (x - (HARBOR_PIER_START_X - 2)) / 18;
        underY = lerp(-1.6, 2.75, smoothstep(0, 1, rt));
      } else underY = 2.95;
      if (h > underY) h = lerp(h, underY, zFade);
    }

    const lhDist = Math.hypot(x - LIGHTHOUSE_POS.x, z - LIGHTHOUSE_POS.z);
    if (lhDist < 34) h = lerp(h, 6.2, 1 - smoothstep(14, 34, lhDist));
    const lDist = Math.hypot((x - LODGE_POS.x) * 0.85, (z - LODGE_POS.z) * 1.05);
    if (lDist < 48) h = lerp(h, 4.1, 1 - smoothstep(26, 48, lDist));
    const cDist = Math.hypot((x - CAMP_POS.x) * 0.9, (z - CAMP_POS.z) * 0.9);
    if (cDist < 42) h = lerp(h, 3.8, 1 - smoothstep(20, 42, cDist));

    // Broad terraced mountain plateaus recessed 0.8m BELOW stone plaza slabs so ZERO snow ever pokes through!
    const sDist = Math.hypot((x - SUMMIT_POS.x), (z - SUMMIT_POS.z));
    if (sDist < 175) h = lerp(h, 53.3, 1 - smoothstep(86, 175, sDist));
    const eDist = Math.hypot((x - EASTPEAK_POS.x), (z - EASTPEAK_POS.z));
    if (eDist < 155) h = lerp(h, 45.4, 1 - smoothstep(76, 155, eDist));

    const wDist = Math.hypot(x - WINDMILL_POS.x, z - WINDMILL_POS.z);
    if (wDist < 54) h = lerp(h, 28.5, 1 - smoothstep(22, 54, wDist));

    if (!isOnBridgeSpan(x, z)) {
      const { sample, dist } = highway.findClosest(x, z);
      if (dist < 28) h = lerp(h, sample.pt.y - (dist > 8.6 ? 0.14 : 0.22), 1 - smoothstep(9.0, 28, dist));
    }
    if (sDist >= 82) {
      const { sample, dist } = summitTrail.findClosest(x, z);
      if (dist < 32) h = lerp(h, sample.pt.y - 1.45, 1 - smoothstep(14.0, 32, dist));
    }
    if (eDist >= 72) {
      const { sample, dist } = eastPeakRoad.findClosest(x, z);
      if (dist < 32) h = lerp(h, sample.pt.y - 1.45, 1 - smoothstep(14.0, 32, dist));
    }
    {
      const { sample, dist } = offroadTrail.findClosest(x, z);
      if (dist < 16) h = lerp(h, sample.pt.y - 0.08, 1 - smoothstep(5.6, 16, dist));
    }
    {
      const { sample, dist } = harborSpur.findClosest(x, z);
      if (dist < 18) h = lerp(h, sample.pt.y - 0.10, 1 - smoothstep(6.5, 18, dist));
    }
    if (x > 370 && x < CITY_PLAZA_CX) {
      const { sample, dist } = gateRoad.findClosest(x, z);
      if (dist < 42) h = lerp(h, sample.pt.y - 0.08, 1 - smoothstep(12.0, 42, dist));
    }
    if (x > 880) {
      h = lerp(h, CITY_BASE_Y, smoothstep(880, 1085, x));
    }
    return h;
  }

  // Build exact vertex height grid matching PlaneGeometry(WORLD_HALF_SIZE*2, WORLD_HALF_SIZE*2, TERRAIN_SEGS, TERRAIN_SEGS)
  // so vehicle & human physics match EVERY rendered mountain triangle to 0.000mm (ZERO sinking into cliffs!).
  const GRID_N = TERRAIN_SEGS + 1;
  const terrainGrid = new Float32Array(GRID_N * GRID_N);
  const cellSize = (WORLD_HALF_SIZE * 2) / TERRAIN_SEGS;
  for (let iz = 0; iz < GRID_N; iz++) {
    const z = -WORLD_HALF_SIZE + iz * cellSize;
    for (let ix = 0; ix < GRID_N; ix++) {
      const x = -WORLD_HALF_SIZE + ix * cellSize;
      let y = getTerrainHeight(x, z);
      if (x > 1122) y -= 0.28;
      terrainGrid[iz * GRID_N + ix] = y;
    }
  }
  function sampleMeshHeight(x, z) {
    if (x > 1090) return CITY_BASE_Y;
    const fx = clamp((x + WORLD_HALF_SIZE) / cellSize, 0, TERRAIN_SEGS - 1e-4);
    const fz = clamp((z + WORLD_HALF_SIZE) / cellSize, 0, TERRAIN_SEGS - 1e-4);
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const u = fx - ix;
    const v = fz - iz;
    const a = terrainGrid[iz * GRID_N + ix];
    const b = terrainGrid[(iz + 1) * GRID_N + ix];
    const c = terrainGrid[(iz + 1) * GRID_N + (ix + 1)];
    const d = terrainGrid[iz * GRID_N + (ix + 1)];
    // Exact PlaneGeometry diagonal split: tri(a,b,d) when u+v<=1, tri(b,c,d) when u+v>1
    if (u + v <= 1) return a + u * (d - a) + v * (b - a);
    return c + (1 - u) * (b - c) + (1 - v) * (d - c);
  }

  const lodgeApronTop = sampleMeshHeight(LODGE_POS.x, LODGE_POS.z) + 0.24;
  const harborPierTop = 2.05;

  function sampleSplineY(spl, x, z) {
    const { sample, index } = spl.findClosest(x, z);
    const dx = x - sample.pt.x, dz = z - sample.pt.z;
    const proj = dx * sample.tan.x + dz * sample.tan.z;
    let nextIdx = proj >= 0 ? index + 1 : index - 1;
    if (spl.closed) nextIdx = ((nextIdx % spl.sampleCount) + spl.sampleCount) % spl.sampleCount;
    else nextIdx = clamp(nextIdx, 0, spl.sampleCount - 1);
    const nextPt = spl.samples[nextIdx].pt;
    const segLen = Math.max(0.01, dist3(sample.pt, nextPt));
    return lerp(sample.pt.y, nextPt.y, Math.min(1, Math.abs(proj) / segLen));
  }

  function sampleSurface(x, z) {
    // === MIX LAND — NON-SEQUENTIAL 4x3 RANDOMIZED ALL-BIOME REALM (x = 33120 .. 41120) ===
    if (x >= MIX_MIN_X - 2) {
      const onMixRoad = MIX_ROAD_ZS.some((rz) => Math.abs(z - rz) < 12.0)
        || MIX_ROAD_XS.some((rx) => Math.abs(x - rx) < 11.5);
      const sec = getMixSector(x, z);
      const zone = x < MIX_GATE_X + 95 && Math.abs(z - MIX_GATE_Z) < 60 ? 33 : 34;
      if (onMixRoad) {
        return { y: CITY_BASE_Y + 0.11, surf: sec.biome === 'xmas' ? SURF_SNOW : SURF_ASPHALT, zone, onRoad: true };
      }
      const surf = sec.biome === 'xmas' ? SURF_SNOW
        : (sec.biome === 'beach' || sec.biome === 'desert') ? SURF_SAND
        : sec.biome === 'volcanic' ? SURF_ROCK
        : sec.biome === 'city' ? SURF_GRAVEL
        : SURF_GRASS;
      return { y: CITY_BASE_Y + 0.08, surf, zone, onRoad: false };
    }

    // === CHRISTMAS LAND & NORTH POLE VILLAGE (x = 25120 .. 33120, 8000m long!) ===
    if (x >= XMAS_MIN_X - 2) {
      const onRoad = Math.abs(z - XMAS_GATE_Z) < 12.5
        || Math.abs(z + 900) < 10.5 || Math.abs(z - 1260) < 10.5
        || Math.abs(x - 26600) < 10.5 || Math.abs(x - 28200) < 10.5
        || Math.abs(x - 29800) < 10.5 || Math.abs(x - 31400) < 10.5;
      const zone = x < XMAS_GATE_X + 95 && Math.abs(z - XMAS_GATE_Z) < 60 ? 30 : (x > 29400 ? 32 : 31);
      return { y: CITY_BASE_Y + (onRoad ? 0.11 : 0.08), surf: SURF_SNOW, zone, onRoad };
    }

    // === SUNSET PYRAMID BEACH / GOA & MEGA STUNT PARK (x = 17920 .. 25120, 7200m long!) ===
    if (x >= BEACH_MIN_X - 2) {
      // Elevated Stunt Ramps & Sky Bridges (real jump physics!)
      const rampY = sampleStuntRampY(x, z, CITY_BASE_Y + 0.08);
      if (rampY > -1e8) {
        return { y: rampY, surf: SURF_ASPHALT, zone: 28, onRoad: true };
      }
      // Ocean Causeway Bridge linking Goa Beach straight to Christmas Land Gate!
      if (x >= BEACH_WATER_X - 10 && Math.abs(z - XMAS_GATE_Z) < 12.5) {
        return { y: CITY_BASE_Y + 0.55, surf: SURF_ASPHALT, zone: x > XMAS_GATE_X - 85 ? 30 : 28, onRoad: true };
      }
      // Swimmable Crystal-Clear Turquoise Beach Ocean!
      if (x >= BEACH_WATER_X) {
        const slope = smoothstep(BEACH_WATER_X, BEACH_WATER_X + 60, x);
        const bedY = lerp(CITY_BASE_Y - 0.15, CITY_BASE_Y - 2.6, slope);
        return { y: bedY, surf: SURF_WATER_SHALLOW, zone: 29, onRoad: false };
      }
      // Main Coastal Boulevard connecting Beach Gate -> Pyramid Strip -> Ocean Boardwalk
      if (Math.abs(z - BEACH_GATE_Z) < 12.5) {
        return { y: CITY_BASE_Y + 0.10, surf: SURF_ASPHALT, zone: x < BEACH_GATE_X + 85 ? 27 : 28, onRoad: true };
      }
      if (Math.abs(x - 19600) < 11.0 || Math.abs(x - 21200) < 11.0 || Math.abs(z + 780) < 10.0 || Math.abs(z - 780) < 10.0) {
        return { y: CITY_BASE_Y + 0.10, surf: SURF_ASPHALT, zone: 28, onRoad: true };
      }
      // Golden sandy beach across the entire 7200m x 6800m coast!
      return { y: CITY_BASE_Y + 0.06, surf: SURF_SAND, zone: x < BEACH_GATE_X + 85 && Math.abs(z - BEACH_GATE_Z) < 60 ? 27 : 28, onRoad: false };
    }

    // === STORMY HORROR DINOSAUR PARK (x = 10720 .. 17920, exact same 7200m length as City!) ===
    if (x >= DINO_MIN_X - 2 && x < BEACH_MIN_X - 2) {
      if (Math.abs(z - DINO_GATE_Z) < 11.5) {
        return { y: CITY_BASE_Y + 0.10, surf: SURF_ASPHALT, zone: x < DINO_GATE_X + 85 ? 25 : 26, onRoad: true };
      }
      if (Math.abs(z - 1200) < 9.5 || Math.abs(z + 1000) < 9.5 || Math.abs(x - 12600) < 9.5 || Math.abs(x - 14400) < 9.5 || Math.abs(x - 16200) < 9.5) {
        return { y: CITY_BASE_Y + 0.08, surf: SURF_GRAVEL, zone: 26, onRoad: true };
      }
      return { y: CITY_BASE_Y + 0.06, surf: SURF_GRASS, zone: x < DINO_GATE_X + 85 && Math.abs(z - DINO_GATE_Z) < 60 ? 25 : 26, onRoad: false };
    }

    // === EMERALD WILDWOOD JUNGLE (playable east of Giant Jungle Gate x=8320 .. 10720!) ===
    if (x > CITY_MAX_X + 20) {
      if (Math.abs(z - JUNGLE_GATE_Z) < 11.0 && x >= JUNGLE_MAX_X - 300) {
        return { y: CITY_BASE_Y + 0.09, surf: SURF_ASPHALT, zone: 21, onRoad: true };
      }
      const jt = jungleTrail.findClosest(x, z);
      if (jt.dist < 6.8) {
        return { y: CITY_BASE_Y + 0.08, surf: SURF_GRAVEL, zone: x < JUNGLE_GATE_X + 80 && Math.abs(z - JUNGLE_GATE_Z) < 60 ? 22 : 21, onRoad: true };
      }
      return { y: CITY_BASE_Y + 0.06, surf: SURF_GRASS, zone: 21, onRoad: false };
    }

    // === HORIZON METROPOLIS (10.1x bigger city east of Jaali Dividing Wall!) ===
    if (x >= CITY_MIN_X - 2 && x <= CITY_MAX_X + 20) {
      // Elevated Arch Bridges spanning Horizon Grand River!
      for (let i = 0; i < CITY_BRIDGE_ZS.length; i++) {
        const bz = CITY_BRIDGE_ZS[i];
        if (Math.abs(z - bz) <= CITY_ROAD_HALF + 2.5) {
          const rx = cityRiverCenterX(bz);
          const half = cityRiverHalfWidth(bz) + 46;
          if (Math.abs(x - rx) <= half) {
            return { y: cityBridgeDeckY(x, bz), surf: SURF_ASPHALT, zone: 16, onRoad: true };
          }
        }
      }

      // Shallow water edge inside Horizon Grand River channel
      const rx = cityRiverCenterX(z);
      const rw = cityRiverHalfWidth(z);
      if (Math.abs(x - rx) < rw) {
        return { y: CITY_BASE_Y - 2.6, surf: SURF_WATER_SHALLOW, zone: 19, onRoad: false };
      }

      // Shallow water inside Metropolis Central Park Lake
      if (isInCityLake(x, z)) {
        return { y: CITY_BASE_Y - 2.2, surf: SURF_WATER_SHALLOW, zone: 15, onRoad: false };
      }

      const zone = getCityDistrict(x, z);
      const { roadDist, subDist, plazaDist } = getCityGridDistances(x, z);

      // Gate entry plaza apron & east jungle gate apron
      if ((x < CITY_MIN_X + 52 && Math.abs(z - GATE_Z) < 30) || (x > JUNGLE_GATE_X - 52 && Math.abs(z - JUNGLE_GATE_Z) < 30)) {
        return { y: CITY_BASE_Y + 0.08, surf: SURF_ASPHALT, zone: x > 4000 ? 22 : 11, onRoad: true };
      }
      // Civic Fountain Roundabout
      if (plazaDist < CITY_PLAZA_INNER_R) {
        return { y: CITY_BASE_Y + CITY_CURB_H, surf: SURF_ROCK, zone: 12, onRoad: false };
      }
      if (plazaDist < CITY_PLAZA_OUTER_R) {
        return { y: CITY_BASE_Y + 0.08, surf: SURF_ASPHALT, zone: 12, onRoad: true };
      }
      if (plazaDist < CITY_PLAZA_OUTER_R + CITY_SIDEWALK_W) {
        return { y: CITY_BASE_Y + CITY_CURB_H, surf: SURF_GRASS, zone: 12, onRoad: false };
      }

      if (roadDist <= CITY_ROAD_HALF || subDist <= CITY_SUB_ROAD_HALF) {
        return { y: CITY_BASE_Y + 0.08, surf: SURF_ASPHALT, zone, onRoad: true };
      }
      if (roadDist <= CITY_ROAD_HALF + CITY_SIDEWALK_W || subDist <= CITY_SUB_ROAD_HALF + 3.2) {
        return { y: CITY_BASE_Y + CITY_CURB_H, surf: SURF_GRASS, zone, onRoad: false };
      }
      if (isInsideCentralPark(x, z)) {
        return { y: CITY_BASE_Y + 0.16, surf: SURF_GRASS, zone: 15, onRoad: false };
      }
      return { y: CITY_BASE_Y + 0.12, surf: SURF_GRAVEL, zone, onRoad: false };
    }

    // North/South Alpine Bridges
    if (Math.abs(z - NORTH_BRIDGE_Z) < 8.6 && Math.abs(x - NORTH_BRIDGE_CX) <= NORTH_BRIDGE_HALF + 2) {
      return { y: northBridgeDeckY(x) + 0.08, surf: SURF_WOOD, zone: 2, onRoad: true };
    }
    if (Math.abs(z - SOUTH_BRIDGE_Z) < 8.6 && Math.abs(x - SOUTH_BRIDGE_CX) <= SOUTH_BRIDGE_HALF + 2) {
      return { y: southBridgeDeckY(x) + 0.08, surf: SURF_WOOD, zone: 3, onRoad: true };
    }
    if (x >= HARBOR_PIER_END_X && x <= HARBOR_PIER_START_X + 16 && Math.abs(z - HARBOR_PIER_Z) <= 5.0) {
      const rampT = x > HARBOR_PIER_START_X ? (x - HARBOR_PIER_START_X) / 16 : 0;
      const shoreY = sampleMeshHeight(HARBOR_PIER_START_X + 16, HARBOR_PIER_Z);
      return { y: lerp(harborPierTop, shoreY, rampT), surf: SURF_WOOD, zone: 5, onRoad: true };
    }
    if (Math.abs(x - LODGE_POS.x) <= 24 && Math.abs(z - LODGE_POS.z) <= 18) {
      return { y: lodgeApronTop, surf: SURF_ASPHALT, zone: 4, onRoad: true };
    }
    if (x > 395 && x < CITY_MIN_X && Math.abs(z - GATE_Z) < 30) {
      const gr = gateRoad.findClosest(x, z);
      if (gr.dist < CITY_ROAD_HALF) {
        return { y: Math.max(sampleSplineY(gateRoad, x, z), sampleMeshHeight(x, z)) + 0.08, surf: SURF_ASPHALT, zone: x > 1020 ? 11 : 0, onRoad: true };
      }
    }
    const hw = highway.findClosest(x, z);
    if (hw.dist < ROAD_HALF_WIDTH) {
      const zone = Math.hypot(x - (HARBOR_CX + 18), z - HARBOR_Z) < 95 ? 5 : 0;
      return { y: Math.max(sampleSplineY(highway, x, z), sampleMeshHeight(x, z)) + 0.08, surf: SURF_ASPHALT, zone, onRoad: true };
    }
    const hs = harborSpur.findClosest(x, z);
    if (hs.dist < ROAD_HALF_WIDTH * 0.85) {
      return { y: Math.max(sampleSplineY(harborSpur, x, z), sampleMeshHeight(x, z)) + 0.07, surf: SURF_ASPHALT, zone: 5, onRoad: true };
    }
    if (Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 77) {
      return { y: 54.22, surf: SURF_ASPHALT, zone: 23, onRoad: true };
    }
    if (Math.hypot(x - EASTPEAK_POS.x, z - EASTPEAK_POS.z) < 67) {
      return { y: 46.37, surf: SURF_ASPHALT, zone: 24, onRoad: true };
    }
    const st = summitTrail.findClosest(x, z);
    if (st.dist < 7.2) {
      const y = sampleSplineY(summitTrail, x, z) + 0.16;
      return { y, surf: SURF_ASPHALT, zone: Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 95 ? 23 : 6, onRoad: true };
    }
    const ep = eastPeakRoad.findClosest(x, z);
    if (ep.dist < 7.2) {
      const y = sampleSplineY(eastPeakRoad, x, z) + 0.16;
      return { y, surf: SURF_ASPHALT, zone: Math.hypot(x - EASTPEAK_POS.x, z - EASTPEAK_POS.z) < 88 ? 24 : 1, onRoad: true };
    }
    const ot = offroadTrail.findClosest(x, z);
    if (ot.dist < TRAIL_HALF_WIDTH) {
      return { y: Math.max(sampleSplineY(offroadTrail, x, z), sampleMeshHeight(x, z)) + 0.06, surf: SURF_GRAVEL, zone: 7, onRoad: true };
    }

    // Use EXACT rendered mountain mesh triangle height so vehicles & humans NEVER sink under slopes!
    const y = sampleMeshHeight(x, z);
    let surf = SURF_GRASS;
    if (y < -0.05) surf = SURF_WATER_SHALLOW;
    else if (y < 1.8) surf = SURF_SAND;
    else if (Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 86 || Math.hypot(x - EASTPEAK_POS.x, z - EASTPEAK_POS.z) < 76) surf = SURF_ASPHALT;
    else if (y > 38) surf = SURF_SNOW;
    else {
      const gx = sampleMeshHeight(x + 2, z) - y;
      const gz = sampleMeshHeight(x, z + 2) - y;
      if (Math.hypot(gx, gz) > 1.15 || y > 28) surf = SURF_ROCK;
    }

    let zone = 1;
    if (Math.hypot(x - SUMMIT_POS.x, z - SUMMIT_POS.z) < 95) zone = 23;
    else if (Math.hypot(x - EASTPEAK_POS.x, z - EASTPEAK_POS.z) < 85) zone = 24;
    else if (Math.hypot(x - GATE_X, z - GATE_Z) < 90) zone = 11;
    else if (Math.hypot(x - LODGE_POS.x, z - LODGE_POS.z) < 44) zone = 4;
    else if (Math.hypot(x - (HARBOR_CX + 18), z - HARBOR_Z) < 88) zone = 5;
    else if (Math.hypot(x - OFFROAD_POS.x, z - OFFROAD_POS.z) < 130) zone = 7;
    else if (Math.hypot(x - CAMP_POS.x, z - CAMP_POS.z) < 55) zone = 8;
    else if (Math.abs(z - FORD_Z) < 28 && Math.abs(x - FORD_CX) < 58) zone = 9;
    else if (Math.hypot(x - WINDMILL_POS.x, z - WINDMILL_POS.z) < 75) zone = 10;

    return { y, surf, zone, onRoad: false };
  }

  function sampleSurfaceHeight(x, z) { return sampleSurface(x, z).y; }

  return {
    highway,
    summitTrail,
    eastPeakRoad,
    offroadTrail,
    harborSpur,
    gateRoad,
    jungleTrail,
    cityLoops,
    roadSamples: highway.samples,
    roadLength: highway.length,
    sampleCount: highway.sampleCount,
    bridgeColliders,
    riverCenterX,
    riverHalfWidth,
    isOnBridgeSpan,
    isOnPierDeck,
    getTerrainHeight,
    sampleMeshHeight,
    sampleSurface,
    sampleSurfaceHeight,
    terrainGrid,
    lodgeApronTop,
    harborPierTop,
  };
}

export function createColliderGrid(cellSize = 48) {
  const buckets = new Map();
  const list = [];
  const key = (cx, cz) => `${cx},${cz}`;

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

  function addCircle(x, z, r, matId = 0, yMin = -20, yMax = 120) {
    const c = { t: 0, x, z, r, m: matId, y0: yMin, y1: yMax };
    list.push(c);
    insertIntoGrid(c);
  }
  function addBox(x, z, hx, hz, rotY = 0, matId = 0, yMin = -20, yMax = 120) {
    const c = { t: 1, x, z, hx, hz, cos: Math.cos(rotY), sin: Math.sin(rotY), m: matId, y0: yMin, y1: yMax };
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

  function query(x, y, z, radius, out) {
    out.hit = false;
    const x0 = Math.floor((x - radius - 4) / cellSize);
    const x1 = Math.floor((x + radius + 4) / cellSize);
    const z0 = Math.floor((z - radius - 4) / cellSize);
    const z1 = Math.floor((z + radius + 4) / cellSize);
    let bestPen = 0, nx = 0, nz = 0, mat = 0;

    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const arr = buckets.get(key(cx, cz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const c = arr[i];
          if (y > c.y1 || y + 1.8 < c.y0) continue;
          if (c.t === 0) {
            const dx = x - c.x, dz = z - c.z;
            const minD = radius + c.r;
            const d2 = dx * dx + dz * dz;
            if (d2 < minD * minD && d2 > 1e-6) {
              const d = Math.sqrt(d2), pen = minD - d;
              if (pen > bestPen) { bestPen = pen; nx = dx / d; nz = dz / d; mat = c.m; }
            }
          } else {
            const dx = x - c.x, dz = z - c.z;
            const lx = dx * c.cos - dz * c.sin;
            const lz = dx * c.sin + dz * c.cos;
            const clx = clamp(lx, -c.hx, c.hx);
            const clz = clamp(lz, -c.hz, c.hz);
            const ex = lx - clx, ez = lz - clz;
            const d2 = ex * ex + ez * ez;
            if (d2 < radius * radius) {
              let lnx = 0, lnz = 0, pen = 0;
              if (d2 > 1e-6) { const d = Math.sqrt(d2); lnx = ex / d; lnz = ez / d; pen = radius - d; }
              else {
                const px = c.hx - Math.abs(lx), pz = c.hz - Math.abs(lz);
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
      out.hit = true; out.pen = bestPen; out.nx = nx; out.nz = nz; out.mat = mat;
    }
    return out.hit;
  }

  return { addCircle, addBox, loadCompact, query, list };
}
