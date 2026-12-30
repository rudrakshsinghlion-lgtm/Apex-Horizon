import { THREE } from '../assets/vendor.js';
import {
  WORLD_HALF_SIZE,
  ROAD_HALF_WIDTH,
  TRAIL_HALF_WIDTH,
  NORTH_BRIDGE_Z,
  NORTH_BRIDGE_CX,
  NORTH_BRIDGE_HALF,
  SOUTH_BRIDGE_Z,
  SOUTH_BRIDGE_CX,
  SOUTH_BRIDGE_HALF,
  HARBOR_Z,
  HARBOR_CX,
  HARBOR_PIER_START_X,
  HARBOR_PIER_END_X,
  HARBOR_PIER_Z,
  LODGE_POS,
  CAMP_POS,
  OFFROAD_POS,
  SUMMIT_POS,
  WINDMILL_POS,
  LIGHTHOUSE_POS,
  FORD_Z,
  FORD_CX,
  TUNNEL_WEST_PORTAL,
  TUNNEL_EAST_PORTAL,
  RAIL_TUNNEL_PORTAL_X,
  RAIL_Z,
  TRAIN_STATION_POS,
  AIRPORT_POS,
  northBridgeDeckY,
  southBridgeDeckY,
  riverCenterX,
  riverHalfWidth,
  smoothstep,
  valueNoise,
} from './worldData.js';
import { buildTunnelsAndOuterWorld } from './tunnelsAndOuterWorld.js';
import { buildOuterTransitWorld } from './outerTransitWorld.js';

export function buildWorld(scene, tex, sky, world, colliders) {
  const root = new THREE.Group();
  scene.add(root);

  const tmpObj = new THREE.Object3D();
  const lampPositions = [];
  const emissiveLampMats = [];
  const campfireLightPos = [];
  const propCrateAnchors = [];
  let campfireAnchor = null;

  // === 1. ULTRA-REALISTIC MULTI-BIOME TERRAIN (3040x3040m, 224x224, Poly Haven PBR Grass/Cliff/Snow-03/Snow-02!) ===
  const terrainGeo = new THREE.PlaneGeometry(WORLD_HALF_SIZE * 2, WORLD_HALF_SIZE * 2, 224, 224);
  terrainGeo.rotateX(-Math.PI * 0.5);
  const posAttr = terrainGeo.attributes.position;
  const biomeAttr = new Float32Array(posAttr.count * 4);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = world.getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const rx = riverCenterX(z);
    const rw = riverHalfWidth(z);
    const rDist = Math.abs(x - rx);
    const hwDist = world.highway.findClosest(x, z).dist;
    const onSpan = world.isOnBridgeSpan(x, z);
    const dNoise = valueNoise(x * 0.015 + 7, z * 0.015 - 3);

    const forest = Math.min(1, (smoothstep(6.5, 16, y) * 0.72 + dNoise * 0.45) * (1 - smoothstep(28, 52, y)));
    const shoreMask = (1 - smoothstep(0.0, 2.8, y)) * (1 - smoothstep(rw - 12, rw + 30, rDist));
    const roadShoulder = onSpan ? 0 : (1 - smoothstep(7.2, 10.5, hwDist)) * 0.78;
    const gravelShore = Math.max(shoreMask, roadShoulder);
    const rockAlt = smoothstep(20, 44, y);
    const snowAlt = smoothstep(33, 56, y + (dNoise - 0.5) * 12.0);

    biomeAttr[i * 4 + 0] = forest;
    biomeAttr[i * 4 + 1] = rockAlt;
    biomeAttr[i * 4 + 2] = Math.min(1, gravelShore);
    biomeAttr[i * 4 + 3] = snowAlt;
  }
  terrainGeo.setAttribute('aBiome', new THREE.BufferAttribute(biomeAttr, 4));
  terrainGeo.computeVertexNormals();

  const terrainUniforms = {
    uGrassMap: { value: tex.grassDiff },
    uGrassNor: { value: tex.grassNor },
    uGrassGroundMap: { value: tex.grassGroundDiff },
    uGrassGroundNor: { value: tex.grassGroundNor },
    uForestMap: { value: tex.forestDiff },
    uRockMap: { value: tex.rockDiff },
    uCliffMap: { value: tex.cliffDiff },
    uGravelMap: { value: tex.gravelDiff },
    uSandMap: { value: tex.sandDiff },
    uSnow2Map: { value: tex.snow2Diff },
    uSnow2Nor: { value: tex.snow2Nor },
    uSnow3Map: { value: tex.snow3Diff },
    uSnow3Nor: { value: tex.snow3Nor },
    uPortalCenters: {
      value: world.tunnels.map((t) => new THREE.Vector2(t.x, t.z)),
    },
    uPortalRadii: { value: world.tunnels.map((t) => t.r) },
    uPortalYMax: { value: world.tunnels.map((t) => t.yMax) },
    uSunDir: { value: sky.getSunDirection().clone() },
    uSunColor: { value: new THREE.Color(0xffd296) },
    uIsNight: { value: 0 },
  };

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });

  terrainMat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, terrainUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 aBiome;
        varying vec4 vBiome;
        varying vec3 vTerrainWP;
        varying vec3 vTerrainWN;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vBiome = aBiome;
        vTerrainWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWN = normalize(mat3(modelMatrix) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D uGrassMap;
        uniform sampler2D uGrassNor;
        uniform sampler2D uGrassGroundMap;
        uniform sampler2D uGrassGroundNor;
        uniform sampler2D uForestMap;
        uniform sampler2D uRockMap;
        uniform sampler2D uCliffMap;
        uniform sampler2D uGravelMap;
        uniform sampler2D uSandMap;
        uniform sampler2D uSnow2Map;
        uniform sampler2D uSnow2Nor;
        uniform sampler2D uSnow3Map;
        uniform sampler2D uSnow3Nor;
        uniform vec2 uPortalCenters[4];
        uniform float uPortalRadii[4];
        uniform float uPortalYMax[4];
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uIsNight;
        varying vec4 vBiome;
        varying vec3 vTerrainWP;
        varying vec3 vTerrainWN;

        float tHash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float tNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(tHash(i), tHash(i + vec2(1.0, 0.0)), u.x),
            mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        vec3 sampleTriplanar(sampler2D tex, vec3 wp, vec3 wn, float scale) {
          vec3 w = abs(wn); w = w * w; w = w * w;
          w /= max(dot(w, vec3(1.0)), 1e-4);
          vec3 c = vec3(0.0);
          if (w.x > 0.06) c += texture2D(tex, wp.yz * scale).rgb * w.x;
          if (w.y > 0.06) c += texture2D(tex, wp.xz * scale).rgb * w.y;
          if (w.z > 0.06) c += texture2D(tex, wp.xy * scale).rgb * w.z;
          return c;
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        // Exact arch-only tunnel & railway portal openings (yMax guard prevents sky holes above portal roofs!)
        for (int pi = 0; pi < 4; pi++) {
          if (uPortalRadii[pi] > 0.1 && vTerrainWP.y <= uPortalYMax[pi]) {
            if (length(vTerrainWP.xz - uPortalCenters[pi]) < uPortalRadii[pi]) discard;
          }
        }

        vec2 wp = vTerrainWP.xz;
        float h = vTerrainWP.y;
        float slope = 1.0 - clamp(vTerrainWN.y, 0.0, 1.0);
        vec2 dCam = wp - cameraPosition.xz;
        float dist2 = dot(dCam, dCam);

        // Multi-scale Poly Haven photographic turf with carved tussock micro-depth (zero flat ground!)
        vec3 grassBaseA = texture2D(uGrassGroundMap, wp * 0.28).rgb;
        vec3 grassBaseB = texture2D(uGrassMap, wp * 0.18 + vec2(2.1, 5.4)).rgb;
        vec3 grassMid = texture2D(uGrassGroundMap, wp * 0.06 + vec2(3.7, 1.9)).rgb;
        float macro = tNoise(wp * 0.012) * 0.55 + tNoise(wp * 0.036) * 0.45;
        float micro = dist2 < 24000.0 ? (tNoise(wp * 1.15) * 0.55 + tNoise(wp * 3.1) * 0.45) : 0.5;
        vec3 gNormSample = dist2 < 16000.0 ? texture2D(uGrassGroundNor, wp * 0.26).xyz * 2.0 - 1.0 : vec3(0.0, 0.0, 1.0);
        float turfRelief = 0.80 + clamp(dot(gNormSample, normalize(vec3(uSunDir.x, uSunDir.z, 0.58))), -0.5, 0.5) * 0.52;

        vec3 meadow = mix(grassBaseA, grassBaseB, smoothstep(0.24, 0.76, macro) * 0.60);
        meadow = mix(meadow, grassMid, 0.28);
        // Deep realistic alpine olive-emerald turf palette (no neon green!)
        meadow *= mix(vec3(0.20, 0.36, 0.11), vec3(0.38, 0.48, 0.18), macro);
        meadow *= (0.64 + 0.60 * micro) * turfRelief;
        // Subtle soil/thatch crevice AO in carved turf pockets
        float thatch = smoothstep(0.22, 0.04, micro);
        meadow = mix(meadow, meadow * vec3(0.58, 0.48, 0.32), thatch * 0.38);
        float flowerPatch = smoothstep(0.76, 0.92, tNoise(wp * 0.08 + vec2(11.3, 4.1)));
        meadow = mix(meadow, meadow * vec3(1.14, 1.02, 0.70), flowerPatch * 0.20 * (1.0 - smoothstep(14.0, 26.0, h)));

        vec3 col = meadow;

        // Rich pine forest floor under elevation canopy
        if (vBiome.x > 0.01) {
          vec3 forest = texture2D(uForestMap, wp * 0.21).rgb * vec3(0.42, 0.35, 0.21) * (0.74 + 0.52 * micro);
          col = mix(col, forest, clamp(vBiome.x, 0.0, 1.0) * 0.70);
        }

        // Sand / gravel riverbanks & wet dark shoreline
        if (vBiome.z > 0.01) {
          vec3 gravel = texture2D(uGravelMap, wp * 0.24).rgb * vec3(0.58, 0.56, 0.51);
          vec3 sand = texture2D(uSandMap, wp * 0.18).rgb * vec3(0.58, 0.51, 0.40);
          vec3 bankTex = mix(sand, gravel, smoothstep(-0.5, 1.5, h));
          float wetMask = 1.0 - smoothstep(-0.15, 1.0, h);
          bankTex *= mix(1.0, 0.38, wetMask);
          col = mix(col, bankTex, clamp(vBiome.z, 0.0, 1.0));
        }

        // Ultra-realistic jagged alpine granite cliff rock (zero artificial sine stripes!)
        float rockMask = max(clamp(vBiome.y, 0.0, 1.0) * 0.90, smoothstep(0.13, 0.36, slope));
        if (rockMask > 0.01) {
          vec3 rFace = sampleTriplanar(uRockMap, vTerrainWP, vTerrainWN, 0.042);
          vec3 rCliff = sampleTriplanar(uCliffMap, vTerrainWP, vTerrainWN, 0.016);
          vec3 rock = mix(rFace, rCliff, smoothstep(0.18, 0.50, slope));
          float rockVar = 0.78 + 0.28 * tNoise(wp * 0.022 + vec2(3.1, 7.4)) + 0.14 * tNoise(vec2(h * 0.06, wp.x * 0.012 + wp.y * 0.012));
          float creviceAO = 0.58 + 0.42 * smoothstep(0.12, 0.78, rCliff.r * 1.45);
          float rLum = dot(rock, vec3(0.299, 0.587, 0.114));
          rock = mix(vec3(rLum * 0.98, rLum * 1.0, rLum * 1.06), rock, 0.42);
          vec3 rockTint = mix(vec3(0.68, 0.70, 0.74), vec3(0.42, 0.45, 0.50), smoothstep(0.20, 0.62, slope));
          rock *= rockVar * creviceAO * rockTint * (0.85 + 0.30 * micro);
          col = mix(col, rock, rockMask);
        }

        // Two-stage ultra-realistic alpine snow
        float driftNoise = tNoise(wp * 0.032) * 0.65 + tNoise(wp * 0.09) * 0.35;
        float snowSlopeHold = 1.0 - smoothstep(0.18, 0.46, slope + (driftNoise - 0.5) * 0.18);
        float snowMask = clamp(vBiome.w, 0.0, 1.0) * snowSlopeHold;
        if (snowMask > 0.01) {
          float deepSnow = smoothstep(48.0, 92.0, h + (driftNoise - 0.5) * 16.0);
          vec3 s3Diff = texture2D(uSnow3Map, wp * 0.058).rgb;
          vec3 s2Diff = texture2D(uSnow2Map, wp * 0.068).rgb;
          vec3 sDiff = mix(s3Diff, s2Diff, deepSnow);
          vec3 s3Nor = texture2D(uSnow3Nor, wp * 0.072).xyz * 2.0 - 1.0;
          vec3 s2Nor = texture2D(uSnow2Nor, wp * 0.088).xyz * 2.0 - 1.0;
          vec3 sNor = mix(s3Nor, s2Nor, deepSnow);
          vec3 sWorldN = normalize(vTerrainWN + vec3(sNor.x * 0.68, 0.0, sNor.y * 0.68));
          vec3 L = normalize(uSunDir);
          float sNdotL = clamp(dot(sWorldN, L), 0.0, 1.0);
          vec3 snowLit = mix(vec3(0.46, 0.64, 0.90), vec3(0.98, 0.99, 1.0), sNdotL * 0.82 + 0.18);
          vec3 snowCol = sDiff * snowLit;
          if (uIsNight > 0.5) snowCol *= vec3(0.48, 0.64, 0.92);
          vec3 V = normalize(cameraPosition - vTerrainWP);
          vec3 H = normalize(L + V);
          float sparkleHash = tHash(floor(wp * 11.5));
          float sparkle = step(0.994, sparkleHash) * pow(max(0.0, dot(sWorldN, H)), 24.0) * (1.0 - uIsNight) * 0.75;
          snowCol += uSunColor * sparkle * smoothstep(14000.0, 100.0, dist2);
          col = mix(col, snowCol, smoothstep(0.06, 0.64, snowMask));
        }

        col *= 0.84 + 0.16 * smoothstep(-4.0, 22.0, h);
        diffuseColor.rgb = col;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // True PBR normal perturbation for engraved, sculpted turf & rock relief!
        {
          vec2 gwp = vTerrainWP.xz;
          float gd2 = dot(gwp - cameraPosition.xz, gwp - cameraPosition.xz);
          float gSlope = 1.0 - clamp(vTerrainWN.y, 0.0, 1.0);
          float gMask = (1.0 - clamp(vBiome.y, 0.0, 1.0)) * (1.0 - smoothstep(0.16, 0.38, gSlope)) * (1.0 - clamp(vBiome.w, 0.0, 1.0));
          if (gMask > 0.04 && gd2 < 18000.0) {
            float fadeN = smoothstep(18000.0, 500.0, gd2) * gMask;
            vec3 gn1 = texture2D(uGrassGroundNor, gwp * 0.32).xyz * 2.0 - 1.0;
            vec3 gn2 = texture2D(uGrassNor, gwp * 0.18 + vec2(1.7, 4.3)).xyz * 2.0 - 1.0;
            float fC = tNoise(gwp * 1.45);
            float fX = tNoise(gwp * 1.45 + vec2(0.08, 0.0)) - fC;
            float fZ = tNoise(gwp * 1.45 + vec2(0.0, 0.08)) - fC;
            vec3 worldPerturb = vec3(
              (gn1.x * 0.58 + gn2.x * 0.42) * 1.45 + fX * 4.2,
              0.0,
              (gn1.y * 0.58 + gn2.y * 0.42) * 1.45 + fZ * 4.2
            );
            vec3 viewPerturb = (viewMatrix * vec4(worldPerturb, 0.0)).xyz;
            normal = normalize(normal + viewPerturb * fadeN * 0.78);
          }
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float wetShore = 1.0 - smoothstep(-0.15, 0.95, vTerrainWP.y);
        float snowSlopeR = 1.0 - smoothstep(0.32, 0.62, 1.0 - clamp(vTerrainWN.y, 0.0, 1.0));
        float snowR = clamp(vBiome.w, 0.0, 1.0) * snowSlopeR;
        roughnessFactor = mix(roughnessFactor, 0.22, wetShore * clamp(vBiome.z, 0.0, 1.0));
        roughnessFactor = mix(roughnessFactor, 0.40, snowR * 0.78);`);
  };

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  root.add(terrainMesh);

  // === 2. ANIMATED RIVER & WIDENED EMERALD ALPINE LAKE (analytic FBM normals!) ===
  const waterGeo = new THREE.PlaneGeometry(420, 2900, 48, 128);
  waterGeo.rotateX(-Math.PI * 0.5);
  const wPos = waterGeo.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const x = wPos.getX(i);
    const z = wPos.getZ(i);
    wPos.setX(i, x + riverCenterX(z));
  }
  waterGeo.computeVertexNormals();

  const waterUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sky.getSunDirection().clone() },
    uSunColor: { value: new THREE.Color(0xffd296) },
    uShallowColor: { value: new THREE.Color(0x1d6c7a) },
    uDeepColor: { value: new THREE.Color(0x082c3f) },
    uFogColor: { value: new THREE.Color(0xd4ba9c) },
    uFogDensity: { value: 0.00046 },
    uIsNight: { value: 0 },
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldPos;
      varying float vFogDepth;
      uniform float uTime;
      void main() {
        vec3 p = position;
        float swell = sin(p.z * 0.075 + uTime * 1.35) * 0.09 + cos(p.x * 0.14 - uTime * 1.05) * 0.05;
        p.y += swell;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uIsNight;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      float riverCenter(float z) {
        return 32.0 * sin((z + 240.0) * 0.0034) + 18.0 * cos(z * 0.0019);
      }
      float riverHW(float z) {
        float lf = exp(-((z - 15.0) * (z - 15.0)) / (195.0 * 195.0));
        return 44.0 + lf * 126.0;
      }
      float wHash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float wNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x),
          mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      vec3 wNoiseD(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        vec2 du = 6.0 * f * (1.0 - f);
        float a = wHash(i), b = wHash(i + vec2(1.0, 0.0));
        float c = wHash(i + vec2(0.0, 1.0)), d = wHash(i + vec2(1.0, 1.0));
        float k1 = b - a, k2 = c - a, k3 = a - b - c + d;
        return vec3(a + k1 * u.x + k2 * u.y + k3 * u.x * u.y,
                    du.x * (k1 + k3 * u.y),
                    du.y * (k2 + k3 * u.x));
      }

      void main() {
        vec3 wp = vWorldPos;
        float rx = riverCenter(wp.z);
        float rw = riverHW(wp.z);
        float rDist = abs(wp.x - rx);
        float bankT = smoothstep(rw * 0.45, rw + 14.0, rDist);
        float fordBlend = exp(-((wp.z + 600.0) * (wp.z + 600.0)) / (26.0 * 26.0));
        float approxBed = mix(mix(-6.8, -0.25, fordBlend), 2.5, bankT);
        float depth = max(0.0, -approxBed);
        if (depth <= 0.001) discard;

        mat2 wRot = mat2(0.8, 0.6, -0.6, 0.8);
        mat2 wRotT = mat2(0.8, -0.6, 0.6, 0.8);
        vec2 q0 = wp.xz * 0.13 + vec2(0.0, -uTime * 0.42);
        vec3 n0 = wNoiseD(q0);
        vec2 g = n0.yz * (0.56 * 0.13);
        vec2 q1 = wRot * q0 * 1.97 + vec2(uTime * 0.24, -uTime * 0.28);
        vec3 n1 = wNoiseD(q1);
        g += (wRotT * n1.yz) * (0.30 * 0.13 * 1.97);
        vec2 q2 = wRot * q1 * 2.13 + vec2(-uTime * 0.20, uTime * 0.34);
        vec3 n2 = wNoiseD(q2);
        g += (wRotT * (wRotT * n2.yz)) * (0.14 * 0.13 * 1.97 * 2.13);
        vec3 N = normalize(vec3(-g.x * 1.18, 1.0, -g.y * 1.18));

        vec3 V = normalize(cameraPosition - wp);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float NoV = max(0.001, dot(N, V));
        float fresnel = 0.06 + 0.94 * pow(1.0 - NoV, 4.0);

        vec3 R = reflect(-V, N);
        float rUp = clamp(R.y, 0.0, 1.0);
        vec3 horizonTint = mix(uFogColor, vec3(0.32, 0.58, 0.72), 0.42);
        vec3 skyRefl = mix(horizonTint * 0.80, mix(vec3(0.10, 0.38, 0.64), uSunColor * 0.55, 0.14), pow(rUp, 0.52));
        if (uIsNight > 0.5) {
          skyRefl = mix(vec3(0.035, 0.075, 0.16), vec3(0.01, 0.025, 0.07), pow(rUp, 0.7));
        }

        float absT = 1.0 - exp(-depth * 0.45);
        vec3 waterBody = mix(uShallowColor, uDeepColor, absT);
        float nightSpecAtt = mix(1.0, 0.34, uIsNight);
        float specTight = min(1.5, pow(max(0.0, dot(N, H)), 190.0) * 1.25) * nightSpecAtt;
        float specBroad = pow(max(0.0, dot(N, H)), 24.0) * 0.16 * mix(1.0, 0.42, uIsNight);
        vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.56, 0.0, 0.72));
        col += uSunColor * (specTight + specBroad);

        float foamN = wNoise(wp.xz * 0.34 + vec2(0.0, -uTime * 0.52));
        float shoreFoam = (1.0 - smoothstep(0.0, 0.65, depth)) * smoothstep(0.50, 0.86, foamN);
        float fordRipple = fordBlend * (1.0 - smoothstep(0.0, 0.5, depth)) * smoothstep(0.42, 0.75, foamN) * 0.45;
        col = mix(col, vec3(0.86, 0.91, 0.94) * (1.0 - uIsNight * 0.65), clamp(shoreFoam * 0.45 + fordRipple, 0.0, 0.52));

        float alpha = clamp(smoothstep(0.0, 0.75, depth) * 0.93 + fresnel * 0.15, 0.0, 0.96);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;
  waterMesh.renderOrder = 1;
  root.add(waterMesh);

  // === 3. ROAD RIBBON BUILDER (Highway + Harbor Spur + Summit Gravel Trail + Off-Road Park!) ===
  function buildRibbon(spline, halfW, mat, shoulderMat, tileLen = 18, yOff = 0.06, polyOffset = -1) {
    const N = spline.sampleCount;
    const count = spline.closed ? N + 1 : N;
    const pos = [];
    const uv = [];
    const idx = [];
    const sPos = [];
    const sUv = [];
    const sIdx = [];
    let arc = 0;
    const left = new THREE.Vector3();
    const right = new THREE.Vector3();
    const sLeft = new THREE.Vector3();
    const sRight = new THREE.Vector3();

    for (let i = 0; i < count; i++) {
      const s = spline.samples[i % N];
      if (i > 0) {
        const prev = spline.samples[(i - 1) % N];
        arc += Math.hypot(s.pt.x - prev.pt.x, s.pt.y - prev.pt.y, s.pt.z - prev.pt.z);
      }
      const v = arc / tileLen;
      left.set(s.pt.x - s.right.x * halfW, s.pt.y + yOff, s.pt.z - s.right.z * halfW);
      right.set(s.pt.x + s.right.x * halfW, s.pt.y + yOff, s.pt.z + s.right.z * halfW);
      pos.push(left.x, left.y, left.z, right.x, right.y, right.z);
      uv.push(0, v, 1, v);

      if (shoulderMat) {
        sLeft.set(s.pt.x - s.right.x * (halfW + 3.4), s.pt.y - 0.8, s.pt.z - s.right.z * (halfW + 3.4));
        sRight.set(s.pt.x + s.right.x * (halfW + 3.4), s.pt.y - 0.8, s.pt.z + s.right.z * (halfW + 3.4));
        sPos.push(sLeft.x, sLeft.y, sLeft.z, left.x, left.y - 0.02, left.z, right.x, right.y - 0.02, right.z, sRight.x, sRight.y, sRight.z);
        sUv.push(0, v * 2, 1, v * 2, 0, v * 2, 1, v * 2);
      }
    }
    const segs = spline.closed ? N : N - 1;
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      if (shoulderMat) {
        const b = i * 4;
        sIdx.push(b, b + 1, b + 4, b + 1, b + 5, b + 4);
        sIdx.push(b + 2, b + 3, b + 6, b + 3, b + 7, b + 6);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = polyOffset;
    mat.polygonOffsetUnits = polyOffset;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    root.add(mesh);

    if (shoulderMat) {
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
      sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
      sGeo.setIndex(sIdx);
      sGeo.computeVertexNormals();
      const sMesh = new THREE.Mesh(sGeo, shoulderMat);
      sMesh.receiveShadow = true;
      root.add(sMesh);
    }
  }

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.roadMap,
    normalMap: tex.roadNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: tex.roadRough,
    roughness: 0.96,
    metalness: 0.02,
  });
  const shoulderMat = new THREE.MeshStandardMaterial({
    map: tex.gravelDiff,
    normalMap: tex.gravelNor,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.95,
    metalness: 0.01,
  });
  const gravelTrailMat = new THREE.MeshStandardMaterial({
    map: tex.gravelDiff,
    normalMap: tex.gravelNor,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: 0xc2b29a,
    roughness: 0.96,
    metalness: 0.0,
  });

  buildRibbon(world.highway, ROAD_HALF_WIDTH, asphaltMat, shoulderMat, 18, 0.06, -1);
  buildRibbon(world.harborSpur, ROAD_HALF_WIDTH * 0.85, asphaltMat, shoulderMat, 16, 0.05, -2);
  buildRibbon(world.summitTrail, TRAIL_HALF_WIDTH, gravelTrailMat, null, 12, 0.06, -2);
  buildRibbon(world.offroadTrail, TRAIL_HALF_WIDTH, gravelTrailMat, null, 12, 0.05, -2);

  // Shared ultra-realistic PBR materials for wood, stone, steel & lamps
  const oakMat = new THREE.MeshStandardMaterial({
    map: tex.oakDiff,
    normalMap: tex.oakNor,
    normalScale: new THREE.Vector2(2.6, 2.6),
    roughnessMap: tex.oakRough,
    roughness: 0.82,
    metalness: 0.03,
  });
  const teakMat = new THREE.MeshStandardMaterial({
    map: tex.teakDiff,
    normalMap: tex.teakNor,
    normalScale: new THREE.Vector2(2.8, 2.8),
    roughnessMap: tex.teakRough,
    roughness: 0.56,
    metalness: 0.04,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.stoneDiff,
    normalMap: tex.stoneNor,
    normalScale: new THREE.Vector2(1.8, 1.8),
    roughnessMap: tex.stoneRough,
    roughness: 0.92,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x8f99a6, metalness: 0.72, roughness: 0.42 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1f252e, metalness: 0.65, roughness: 0.48 });
  const roofSlateMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.74, metalness: 0.16 });
  const lampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffb347, emissiveIntensity: 1.5, roughness: 0.15 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.75, roughness: 0.25 });
  const whiteReflMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.55, roughness: 0.25 });
  const lodgeWinMat = new THREE.MeshStandardMaterial({
    map: tex.lodgeWindowMap,
    emissive: 0xffa84c,
    emissiveMap: tex.lodgeWindowMap,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.14,
  });

  // === 4. GUARDRAILS, DELINEATOR POSTS & ROAD SIGNS (with real colliders!) ===
  const postGeo = new THREE.BoxGeometry(0.11, 0.88, 0.14);
  const railGeo = new THREE.BoxGeometry(0.12, 0.30, 5.2);
  const delinGeo = new THREE.BoxGeometry(0.10, 0.96, 0.05);
  const reflGeo = new THREE.BoxGeometry(0.10, 0.16, 0.08);
  const postInst = new THREE.InstancedMesh(postGeo, darkIronMat, 420);
  const railInst = new THREE.InstancedMesh(railGeo, steelMat, 420);
  const delinInst = new THREE.InstancedMesh(delinGeo, new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 }), 220);
  const amberInst = new THREE.InstancedMesh(reflGeo, amberMat, 110);
  const whiteInst = new THREE.InstancedMesh(reflGeo, whiteReflMat, 110);
  postInst.castShadow = true; railInst.castShadow = true; railInst.receiveShadow = true;

  let pc = 0, dc = 0, ac = 0, wc = 0;
  for (let i = 0; i < world.highway.sampleCount; i += 4) {
    const s = world.highway.samples[i];
    if (world.isOnBridgeSpan(s.pt.x, s.pt.z)) continue;
    // Skip guardrails right at Harbor spur & Lodge & Summit trail junctions so you can turn off freely!
    if (Math.hypot(s.pt.x - 350, s.pt.z - 45) < 28) continue;
    if (Math.hypot(s.pt.x + 440, s.pt.z + 325) < 28) continue;
    if (Math.hypot(s.pt.x - LODGE_POS.x, s.pt.z - LODGE_POS.z) < 42) continue;
    if (Math.hypot(s.pt.x - (-345), s.pt.z - 448) < 28) continue;
    if (Math.hypot(s.pt.x - 560, s.pt.z - (-15)) < 32) continue;

    const yaw = Math.atan2(s.tan.x, s.tan.z);
    if (Math.abs(s.pt.x) > 580 && pc < 418) {
      // Mountain cliffside guardrails only — open world elsewhere!
      for (const side of [-1, 1]) {
        const px = s.pt.x + s.right.x * side * (ROAD_HALF_WIDTH + 0.9);
        const pz = s.pt.z + s.right.z * side * (ROAD_HALF_WIDTH + 0.9);
        const py = Math.max(world.getTerrainHeight(px, pz), s.pt.y - 0.1);
        tmpObj.position.set(px, py + 0.40, pz);
        tmpObj.rotation.set(0, yaw, 0);
        tmpObj.scale.set(1, 1, 1);
        tmpObj.updateMatrix();
        postInst.setMatrixAt(pc, tmpObj.matrix);
        tmpObj.position.set(px, py + 0.64, pz);
        tmpObj.updateMatrix();
        railInst.setMatrixAt(pc, tmpObj.matrix);
        pc++;
        // Register solid metal guardrail collider!
        colliders.addBox(px, pz, 0.25, 2.5, yaw, 2, py - 1, py + 2.2);
      }
    } else if (i % 12 === 0 && dc < 218) {
      for (const side of [-1, 1]) {
        const px = s.pt.x + s.right.x * side * (ROAD_HALF_WIDTH + 1.0);
        const pz = s.pt.z + s.right.z * side * (ROAD_HALF_WIDTH + 1.0);
        tmpObj.position.set(px, s.pt.y + 0.44, pz);
        tmpObj.rotation.set(0, yaw, 0);
        tmpObj.scale.set(1, 1, 1);
        tmpObj.updateMatrix();
        delinInst.setMatrixAt(dc++, tmpObj.matrix);
        tmpObj.position.set(px, s.pt.y + 0.80, pz);
        tmpObj.updateMatrix();
        if (side > 0 && ac < 110) amberInst.setMatrixAt(ac++, tmpObj.matrix);
        else if (side < 0 && wc < 110) whiteInst.setMatrixAt(wc++, tmpObj.matrix);
      }
    }
  }
  postInst.count = railInst.count = pc;
  delinInst.count = dc; amberInst.count = ac; whiteInst.count = wc;
  postInst.instanceMatrix.needsUpdate = true; railInst.instanceMatrix.needsUpdate = true;
  delinInst.instanceMatrix.needsUpdate = true; amberInst.instanceMatrix.needsUpdate = true; whiteInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere(); railInst.computeBoundingSphere();
  delinInst.computeBoundingSphere(); amberInst.computeBoundingSphere(); whiteInst.computeBoundingSphere();
  root.add(postInst, railInst, delinInst, amberInst, whiteInst);

  function addSign(x, z, rotY, map, w = 1.4, h = 1.2, postH = 3.2) {
    const g = new THREE.Group();
    const y = world.getTerrainHeight(x, z);
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, postH, 8), steelMat);
    pole.position.y = postH * 0.5; pole.castShadow = true;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), steelMat);
    plate.position.set(0, postH - 0.15, 0.03);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.25, roughness: 0.42, metalness: 0.06 }));
    face.position.set(0, postH - 0.15, 0.06);
    g.add(pole, plate, face);
    root.add(g);
    colliders.addCircle(x, z, 0.28, 2, y - 1, y + postH + 1);
  }
  addSign(NORTH_BRIDGE_CX - 108, NORTH_BRIDGE_Z - 10, -Math.PI * 0.5, tex.signSpeed, 1.2, 1.2, 3.1);
  addSign(NORTH_BRIDGE_CX - 108, NORTH_BRIDGE_Z + 10, -Math.PI * 0.5, tex.signBridge, 2.8, 1.4, 3.5);
  addSign(LODGE_POS.x + 28, LODGE_POS.z - 22, -Math.PI * 0.35, tex.signLodge, 2.6, 1.35, 3.4);
  addSign(330, 60, -Math.PI * 0.65, tex.signHarbor, 2.6, 1.35, 3.4);
  addSign(-455, -342, Math.PI * 0.15, tex.signSummit, 2.6, 1.35, 3.4);
  addSign(-358, 458, Math.PI * 0.85, tex.signOffroad, 2.6, 1.35, 3.4);
  addSign(544, -30, -Math.PI * 0.5, tex.signTunnel, 2.9, 1.45, 3.6);
  addSign(1755, -30, -Math.PI * 0.45, tex.signStation, 2.9, 1.45, 3.6);
  addSign(2680, 152, Math.PI * 0.12, tex.signAirport, 2.9, 1.45, 3.6);

  // === 5. GRAND TIMBER BRIDGES (crisp oak PBR planks + stone piers + night lanterns!) ===
  function buildBridge({ centerX, zCenter, spanHalf, deckFn, pierXs }) {
    const grp = new THREE.Group();
    const span = spanHalf * 2;
    const segLen = span / 40 + 0.08;
    const deckInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 0.86, 18.6), stoneMat, 40);
    const beamInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 0.78, 0.44), darkIronMat, 120);
    const plankEdgeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 0.18, 1.85), oakMat, 80);
    const curbInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 0.28, 0.34), stoneMat, 80);
    const fasciaInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segLen, 0.58, 0.22), oakMat, 80);
    [deckInst, beamInst, plankEdgeInst, curbInst, fasciaInst].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });

    for (let i = 0; i < 40; i++) {
      const x0 = centerX - spanHalf + (i / 40) * span;
      const x1 = centerX - spanHalf + ((i + 1) / 40) * span;
      const xm = (x0 + x1) * 0.5;
      const y0 = deckFn(x0);
      const y1 = deckFn(x1);
      const ym = (y0 + y1) * 0.5;
      const ang = Math.atan2(y1 - y0, x1 - x0);
      tmpObj.position.set(xm, ym - 0.5, zCenter);
      tmpObj.rotation.set(0, 0, ang);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      deckInst.setMatrixAt(i, tmpObj.matrix);
      for (let b = 0; b < 3; b++) {
        tmpObj.position.set(xm, ym - 1.24, zCenter + (b - 1) * 5.6);
        tmpObj.updateMatrix();
        beamInst.setMatrixAt(i * 3 + b, tmpObj.matrix);
      }
      for (let s = 0; s < 2; s++) {
        const sign = s === 0 ? -1 : 1;
        tmpObj.position.set(xm, ym + 0.06, zCenter + sign * 8.55);
        tmpObj.updateMatrix();
        plankEdgeInst.setMatrixAt(i * 2 + s, tmpObj.matrix);
        tmpObj.position.set(xm, ym + 0.16, zCenter + sign * 7.75);
        tmpObj.updateMatrix();
        curbInst.setMatrixAt(i * 2 + s, tmpObj.matrix);
        tmpObj.position.set(xm, ym - 0.12, zCenter + sign * 9.35);
        tmpObj.updateMatrix();
        fasciaInst.setMatrixAt(i * 2 + s, tmpObj.matrix);
      }
    }
    grp.add(deckInst, beamInst, plankEdgeInst, curbInst, fasciaInst);

    const bays = Math.round(span / 3.8);
    const bayW = span / bays;
    const postCnt = (bays + 1) * 2;
    const bPost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.30, 1.52, 0.30), oakMat, postCnt);
    const bCap = new THREE.InstancedMesh(new THREE.BoxGeometry(0.40, 0.12, 0.40), oakMat, postCnt);
    const bBase = new THREE.InstancedMesh(new THREE.BoxGeometry(0.40, 0.14, 0.40), darkIronMat, postCnt);
    const bTop = new THREE.InstancedMesh(new THREE.BoxGeometry(bayW + 0.1, 0.18, 0.26), oakMat, bays * 2);
    const bBot = new THREE.InstancedMesh(new THREE.BoxGeometry(bayW + 0.06, 0.14, 0.18), oakMat, bays * 2);
    const diagL = Math.hypot(bayW, 0.92);
    const diagA = Math.atan2(0.92, bayW);
    const bDiag = new THREE.InstancedMesh(new THREE.BoxGeometry(diagL, 0.10, 0.10), oakMat, bays * 4);
    [bPost, bCap, bBase, bTop, bBot, bDiag].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });

    let pi = 0, ri = 0, di = 0;
    for (const side of [-1, 1]) {
      const z = zCenter + side * 9.2;
      for (let i = 0; i <= bays; i++) {
        const x = centerX - spanHalf + i * bayW;
        const y = deckFn(x);
        tmpObj.position.set(x, y + 0.78, z); tmpObj.rotation.set(0, 0, 0); tmpObj.updateMatrix(); bPost.setMatrixAt(pi, tmpObj.matrix);
        tmpObj.position.set(x, y + 1.56, z); tmpObj.updateMatrix(); bCap.setMatrixAt(pi, tmpObj.matrix);
        tmpObj.position.set(x, y + 0.16, z); tmpObj.updateMatrix(); bBase.setMatrixAt(pi, tmpObj.matrix);
        pi++;
        if (i > 1 && i < bays - 1 && i % 6 === 0) {
          const lg = new THREE.Group();
          lg.position.set(x, y + 1.52, z);
          const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.8, 8), darkIronMat);
          lp.position.y = 1.4; lp.castShadow = true;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.8), darkIronMat);
          arm.position.set(0, 2.75, -side * 0.35);
          const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 8), darkIronMat);
          hood.position.set(0, 2.68, -side * 0.68);
          const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.30, 8), lampBulbMat);
          bulb.position.set(0, 2.50, -side * 0.68);
          lg.add(lp, arm, hood, bulb);
          grp.add(lg);
          lampPositions.push({ x, y: y + 4.0, z: z - side * 0.72, color: 0xffb55c, dist: 30, power: 28 });
        }
        if (i < bays) {
          const x2 = x + bayW;
          const y2 = deckFn(x2);
          const xm = (x + x2) * 0.5;
          const ym = (y + y2) * 0.5;
          const ang = Math.atan2(y2 - y, bayW);
          tmpObj.position.set(xm, ym + 1.38, z); tmpObj.rotation.set(0, 0, ang); tmpObj.updateMatrix(); bTop.setMatrixAt(ri, tmpObj.matrix);
          tmpObj.position.set(xm, ym + 0.40, z); tmpObj.updateMatrix(); bBot.setMatrixAt(ri, tmpObj.matrix);
          ri++;
          tmpObj.position.set(xm, ym + 0.88, z); tmpObj.rotation.set(0, 0, ang + diagA); tmpObj.updateMatrix(); bDiag.setMatrixAt(di++, tmpObj.matrix);
          tmpObj.rotation.set(0, 0, ang - diagA); tmpObj.updateMatrix(); bDiag.setMatrixAt(di++, tmpObj.matrix);
        }
      }
    }
    grp.add(bPost, bCap, bBase, bTop, bBot, bDiag);

    // Stone abutments & pillars
    for (const side of [-1, 1]) {
      const ax = centerX + side * spanHalf;
      const ay = deckFn(ax);
      const ab = new THREE.Mesh(new THREE.BoxGeometry(8.5, 22, 21.8), stoneMat);
      ab.position.set(ax + side * 3.2, ay - 11.4, zCenter);
      ab.castShadow = true; ab.receiveShadow = true;
      grp.add(ab);
      for (const zs of [-1, 1]) {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.7, 1.5), stoneMat);
        pil.position.set(ax, ay + 1.05, zCenter + zs * 9.2);
        pil.castShadow = true; pil.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.32, 1.8), oakMat);
        cap.position.set(ax, ay + 2.52, zCenter + zs * 9.2);
        grp.add(pil, cap);
        colliders.addBox(ax, zCenter + zs * 9.2, 0.9, 0.9, 0, 1, ay - 1, ay + 4);
      }
    }
    for (const px of pierXs) {
      const py = deckFn(px);
      const ph = py + 11;
      for (const zs of [-5.6, 5.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.4, ph, 10), stoneMat);
        col.position.set(px, py - ph * 0.5 - 0.85, zCenter + zs);
        col.castShadow = true; col.receiveShadow = true;
        grp.add(col);
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.5, 18.0), stoneMat);
      cap.position.set(px, py - 1.9, zCenter);
      cap.castShadow = true;
      grp.add(cap);
    }
    root.add(grp);
  }

  buildBridge({
    centerX: NORTH_BRIDGE_CX, zCenter: NORTH_BRIDGE_Z, spanHalf: NORTH_BRIDGE_HALF,
    deckFn: northBridgeDeckY,
    pierXs: [NORTH_BRIDGE_CX - 46, NORTH_BRIDGE_CX, NORTH_BRIDGE_CX + 46],
  });
  buildBridge({
    centerX: SOUTH_BRIDGE_CX, zCenter: SOUTH_BRIDGE_Z, spanHalf: SOUTH_BRIDGE_HALF,
    deckFn: southBridgeDeckY,
    pierXs: [SOUTH_BRIDGE_CX - 34, SOUTH_BRIDGE_CX + 34],
  });

  // === 6. ALPINE LODGE & FUEL STATION (solid colliders!) ===
  {
    const g = new THREE.Group();
    const ly = world.getTerrainHeight(LODGE_POS.x, LODGE_POS.z);
    g.position.set(LODGE_POS.x, ly, LODGE_POS.z);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(48, 0.35, 36), shoulderMat);
    apron.position.y = 0.08; apron.receiveShadow = true; g.add(apron);

    const base = new THREE.Mesh(new THREE.BoxGeometry(19, 1.35, 12.6), stoneMat);
    base.position.set(-9, 0.72, -5); base.castShadow = true; base.receiveShadow = true;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(18.2, 5.6, 11.8), oakMat);
    walls.position.set(-9, 4.1, -5); walls.castShadow = true; walls.receiveShadow = true;
    g.add(base, walls);
    colliders.addBox(LODGE_POS.x - 9, LODGE_POS.z - 5, 9.6, 6.4, 0, 0, ly, ly + 10);

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-7.6, 0); roofShape.lineTo(0, 4.3); roofShape.lineTo(7.6, 0); roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 21.2, bevelEnabled: false });
    roofGeo.translate(0, 0, -10.6); roofGeo.rotateY(Math.PI * 0.5);
    const roof = new THREE.Mesh(roofGeo, roofSlateMat);
    roof.position.set(-9, 6.75, -5); roof.castShadow = true; roof.receiveShadow = true; g.add(roof);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.8, 10.2, 1.8), stoneMat);
    chimney.position.set(-17, 5.2, -6.2); chimney.castShadow = true; g.add(chimney);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.48, 3.8), teakMat);
    deck.position.set(-9, 1.15, 2.4); deck.receiveShadow = true; g.add(deck);
    for (const px of [-17.4, -13.0, -8.8, -4.6, -0.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.30, 3.9, 0.30), oakMat);
      col.position.set(px, 3.15, 4.0); col.castShadow = true; g.add(col);
      colliders.addCircle(LODGE_POS.x + px, LODGE_POS.z + 4.0, 0.25, 0, ly, ly + 6);
    }
    const awning = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.30, 4.4), roofSlateMat);
    awning.position.set(-9, 5.05, 2.6); awning.rotation.x = 0.14; awning.castShadow = true; g.add(awning);

    for (const wx of [-14.2, -10.8, -6.6, -3.2]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.22), darkIronMat);
      frame.position.set(wx, 3.2, 0.92);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.9, 0.24), lodgeWinMat);
      glass.position.set(wx, 3.2, 0.94);
      g.add(frame, glass);
    }
    const gableWin = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.6, 0.24), lodgeWinMat);
    gableWin.position.set(-9, 5.7, 0.94); g.add(gableWin);

    // Fuel canopy & pumps
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.72, 9.6), roofSlateMat);
    canopy.position.set(11, 5.2, 2.4); canopy.castShadow = true; g.add(canopy);
    const signMat = new THREE.MeshStandardMaterial({ map: tex.signFuel, emissive: 0xffffff, emissiveMap: tex.signFuel, emissiveIntensity: 0.45, roughness: 0.3 });
    const fSign1 = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 1.1), signMat);
    fSign1.position.set(11, 5.2, 7.25);
    const fSign2 = fSign1.clone(); fSign2.position.z = -2.45; fSign2.rotation.y = Math.PI;
    g.add(fSign1, fSign2);

    for (const px of [5.8, 16.2]) for (const pz of [-1.0, 5.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.30, 5.2, 10), stoneMat);
      col.position.set(px, 2.6, pz); col.castShadow = true; g.add(col);
      colliders.addCircle(LODGE_POS.x + px, LODGE_POS.z + pz, 0.38, 1, ly, ly + 6);
    }
    for (const px of [8.5, 13.5]) {
      const island = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 3.3), stoneMat);
      island.position.set(px, 0.26, 2.4);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.85, 0.52), new THREE.MeshStandardMaterial({ color: 0x1d2530, metalness: 0.48, roughness: 0.34 }));
      pump.position.set(px, 1.25, 2.4);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.58), amberMat);
      cap.position.set(px, 2.1, 2.4);
      g.add(island, pump, cap);
      colliders.addBox(LODGE_POS.x + px, LODGE_POS.z + 2.4, 0.78, 1.65, 0, 2, ly, ly + 3);
    }
    lampPositions.push({ x: LODGE_POS.x + 11, y: ly + 4.5, z: LODGE_POS.z + 2.4, color: 0xffcf88, dist: 38, power: 40 });
    root.add(g);
  }

  // === 7. HARBOR VILLAGE, ULTRA-REALISTIC WOODEN PIER & LIGHTHOUSE ===
  {
    const pierLen = HARBOR_PIER_START_X - HARBOR_PIER_END_X;
    const pierMidX = (HARBOR_PIER_START_X + HARBOR_PIER_END_X) * 0.5;
    const pierDeckY = world.harborPierTop;

    // Properly tiled varnished teak plank materials so planks stay crisp along the 76m pier
    const makeTeakMat = (rx, ry) => {
      const dm = tex.teakDiff.clone(); dm.repeat.set(rx, ry); dm.needsUpdate = true;
      const nm = tex.teakNor.clone(); nm.repeat.set(rx, ry); nm.needsUpdate = true;
      const rm = tex.teakRough.clone(); rm.repeat.set(rx, ry); rm.needsUpdate = true;
      return new THREE.MeshStandardMaterial({
        map: dm,
        normalMap: nm,
        normalScale: new THREE.Vector2(1.8, 1.8),
        roughnessMap: rm,
        roughness: 0.78,
        metalness: 0.02,
      });
    };
    const pierTeakMat = makeTeakMat(10, 3.0);
    const rampTeakMat = makeTeakMat(2.2, 3.0);

    // Long varnished teak & oak planked wooden pier extending into Emerald Alpine Lake!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(pierLen, 0.42, 9.6), pierTeakMat);
    deck.position.set(pierMidX, pierDeckY - 0.21, HARBOR_PIER_Z);
    deck.castShadow = true; deck.receiveShadow = true;
    root.add(deck);

    // Heavy oak edge curb beams along both sides of the pier deck
    for (const s of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(pierLen, 0.26, 0.34), oakMat);
      curb.position.set(pierMidX, pierDeckY + 0.13, HARBOR_PIER_Z + s * 4.62);
      curb.castShadow = true; curb.receiveShadow = true;
      root.add(curb);
    }

    // Driveable wooden approach ramp smoothly connecting harbor plaza to pier
    const rampLen = 16;
    const shoreY = world.getTerrainHeight(HARBOR_PIER_START_X + rampLen, HARBOR_PIER_Z);
    const rampAng = Math.atan2(shoreY - pierDeckY, rampLen);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(rampLen, shoreY - pierDeckY) + 0.6, 0.38, 9.6), rampTeakMat);
    ramp.position.set(HARBOR_PIER_START_X + rampLen * 0.5, (pierDeckY + shoreY) * 0.5 - 0.2, HARBOR_PIER_Z);
    ramp.rotation.z = rampAng;
    ramp.receiveShadow = true;
    root.add(ramp);

    // Weathered timber pilings, mooring bollards, rope-and-timber railings & warm dock lanterns
    const pilingGeo = new THREE.CylinderGeometry(0.28, 0.34, 8.2, 8);
    const bollardGeo = new THREE.CylinderGeometry(0.20, 0.24, 0.85, 8);
    const railPostGeo = new THREE.CylinderGeometry(0.11, 0.13, 1.25, 8);
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb69c72, roughness: 0.94, metalness: 0.0 });
    const pileXs = [];
    for (let x = HARBOR_PIER_END_X + 1.5; x <= HARBOR_PIER_START_X - 1; x += 9.5) {
      pileXs.push(x);
      for (const s of [-1, 1]) {
        const z = HARBOR_PIER_Z + s * 4.55;
        const pile = new THREE.Mesh(pilingGeo, oakMat);
        pile.position.set(x, pierDeckY - 2.6, z);
        pile.castShadow = true; pile.receiveShadow = true;
        root.add(pile);

        const railPost = new THREE.Mesh(railPostGeo, oakMat);
        railPost.position.set(x, pierDeckY + 0.62, z);
        railPost.castShadow = true;
        root.add(railPost);

        const bol = new THREE.Mesh(bollardGeo, darkIronMat);
        bol.position.set(x, pierDeckY + 0.42, z - s * 0.38);
        bol.castShadow = true;
        root.add(bol);
        colliders.addCircle(x, z, 0.42, 0, -2, pierDeckY + 3.0);

        if (x === HARBOR_PIER_END_X + 1.5 || Math.abs(x - pierMidX) < 10) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.7, 8), oakMat);
          post.position.set(x, pierDeckY + 1.35, z);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), lampBulbMat);
          bulb.position.set(x, pierDeckY + 2.8, z);
          root.add(post, bulb);
          lampPositions.push({ x, y: pierDeckY + 2.9, z, color: 0xffc070, dist: 28, power: 28 });
        }
      }
    }
    // Side timber top rails & hemp mooring ropes between piling posts
    for (let i = 0; i < pileXs.length - 1; i++) {
      const x0 = pileXs[i];
      const x1 = pileXs[i + 1];
      const xm = (x0 + x1) * 0.5;
      const segL = x1 - x0;
      for (const s of [-1, 1]) {
        const z = HARBOR_PIER_Z + s * 4.55;
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(segL + 0.12, 0.12, 0.18), oakMat);
        topRail.position.set(xm, pierDeckY + 1.16, z);
        topRail.castShadow = true;
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, segL, 6), ropeMat);
        rope.rotation.z = Math.PI * 0.5;
        rope.position.set(xm, pierDeckY + 0.68, z);
        root.add(topRail, rope);
        colliders.addBox(xm, z, segL * 0.5, 0.22, 0, 0, pierDeckY, pierDeckY + 1.8);
      }
    }
    // Lakeward end railing so cars stop safely before plunging into deep lake
    if (pileXs.length > 0) {
      const ex = pileXs[0];
      const endRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 9.2), oakMat);
      endRail.position.set(ex, pierDeckY + 1.16, HARBOR_PIER_Z);
      endRail.castShadow = true;
      const endRope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 9.0, 6), ropeMat);
      endRope.rotation.x = Math.PI * 0.5;
      endRope.position.set(ex, pierDeckY + 0.68, HARBOR_PIER_Z);
      root.add(endRail, endRope);
      colliders.addBox(ex, HARBOR_PIER_Z, 0.24, 4.6, 0, 0, pierDeckY, pierDeckY + 1.8);
    }

    // Wooden shipping crates along pier side (swapped for real Poly Haven wooden_crate.glb in loadProps!)
    const cratePositions = [
      [pierMidX + 14, HARBOR_PIER_Z - 3.3, 1.35],
      [pierMidX + 16.0, HARBOR_PIER_Z - 3.2, 1.05],
      [HARBOR_PIER_END_X + 8, HARBOR_PIER_Z + 3.3, 1.25],
      [HARBOR_CX + 10, HARBOR_Z - 19, 1.28],
      [HARBOR_CX + 11.6, HARBOR_Z - 19.3, 1.02],
    ];
    for (const [cx, cz, sz] of cratePositions) {
      const cy = cx < HARBOR_PIER_START_X + 2 ? pierDeckY : world.getTerrainHeight(cx, cz);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), oakMat);
      crate.position.set(cx, cy + sz * 0.5, cz);
      crate.castShadow = true; crate.receiveShadow = true;
      root.add(crate);
      colliders.addBox(cx, cz, sz * 0.55, sz * 0.55, 0, 0, cy, cy + sz + 0.5);
      propCrateAnchors.push({ x: cx, y: cy, z: cz, size: sz, fallback: crate, rotY: cx * 0.37 });
    }

    // Harbor Boathouse (warm timber cabin beside the pier!)
    const bhX = HARBOR_CX + 18;
    const bhZ = HARBOR_Z - 26;
    const bhY = world.getTerrainHeight(bhX, bhZ);
    const bh = new THREE.Group();
    bh.position.set(bhX, bhY, bhZ);
    const bhBase = new THREE.Mesh(new THREE.BoxGeometry(14, 1.0, 10), stoneMat);
    bhBase.position.y = 0.4; bhBase.castShadow = true; bhBase.receiveShadow = true;
    const bhWalls = new THREE.Mesh(new THREE.BoxGeometry(13.2, 5.2, 9.2), oakMat);
    bhWalls.position.y = 3.4; bhWalls.castShadow = true; bhWalls.receiveShadow = true;
    const bhRoof = new THREE.Shape();
    bhRoof.moveTo(-5.8, 0); bhRoof.lineTo(0, 3.6); bhRoof.lineTo(5.8, 0); bhRoof.closePath();
    const bhRoofGeo = new THREE.ExtrudeGeometry(bhRoof, { depth: 15.2, bevelEnabled: false });
    bhRoofGeo.translate(0, 0, -7.6); bhRoofGeo.rotateY(Math.PI * 0.5);
    const bhR = new THREE.Mesh(bhRoofGeo, roofSlateMat);
    bhR.position.y = 5.95; bhR.castShadow = true;
    const bhWin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 0.25), lodgeWinMat);
    bhWin.position.set(0, 3.2, 4.65);
    const bhWin2 = bhWin.clone(); bhWin2.position.set(-4.2, 3.2, 4.65);
    bh.add(bhBase, bhWalls, bhR, bhWin, bhWin2);
    root.add(bh);
    colliders.addBox(bhX, bhZ, 7.2, 5.2, 0, 0, bhY, bhY + 9);

    // Lakeside Lighthouse / Beacon Tower with rotating beam!
    const lhY = world.getTerrainHeight(LIGHTHOUSE_POS.x, LIGHTHOUSE_POS.z);
    const lh = new THREE.Group();
    lh.position.set(LIGHTHOUSE_POS.x, lhY, LIGHTHOUSE_POS.z);
    const lhBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.2, 2.4, 12), stoneMat);
    lhBase.position.y = 1.0; lhBase.castShadow = true; lhBase.receiveShadow = true;
    const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.8, 22, 14), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 }));
    lhTower.position.y = 12.8; lhTower.castShadow = true;
    const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.25, 5.2, 14), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.58 }));
    lhBand.position.y = 13.5;
    const lhDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 0.8, 12), darkIronMat);
    lhDeck.position.y = 24.0;
    const lhGlass = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.6, 12), lampBulbMat);
    lhGlass.position.y = 25.6;
    const lhCap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.6, 12), new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.48 }));
    lhCap.position.y = 28.0;
    lh.add(lhBase, lhTower, lhBand, lhDeck, lhGlass, lhCap);
    root.add(lh);
    colliders.addCircle(LIGHTHOUSE_POS.x, LIGHTHOUSE_POS.z, 4.9, 1, lhY - 2, lhY + 30);
    lampPositions.push({ x: LIGHTHOUSE_POS.x, y: lhY + 25.6, z: LIGHTHOUSE_POS.z, color: 0xfff3c4, dist: 50, power: 45 });
  }

  // === 8. SNOWY SUMMIT OBSERVATORY DECK & CABIN ===
  {
    const sy = world.getTerrainHeight(SUMMIT_POS.x, SUMMIT_POS.z);
    const sg = new THREE.Group();
    sg.position.set(SUMMIT_POS.x, sy, SUMMIT_POS.z);

    // Deep stone masonry foundation plinth embedded firmly into the mountain peak
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(19.6, 16, 17.6), stoneMat);
    foundation.position.y = -8.2; foundation.castShadow = true; foundation.receiveShadow = true; sg.add(foundation);
    for (const sx of [-9.4, -3.2, 3.2, 9.4]) {
      for (const sz of [-8.4, 8.4]) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 16.5, 8), oakMat);
        stilt.position.set(sx, -8.0, sz); stilt.castShadow = true; sg.add(stilt);
      }
    }

    const sTeakD = tex.teakDiff.clone(); sTeakD.repeat.set(3.2, 4.0); sTeakD.needsUpdate = true;
    const sTeakN = tex.teakNor.clone(); sTeakN.repeat.set(3.2, 4.0); sTeakN.needsUpdate = true;
    const sTeakR = tex.teakRough.clone(); sTeakR.repeat.set(3.2, 4.0); sTeakR.needsUpdate = true;
    const summitTeakMat = new THREE.MeshStandardMaterial({
      map: sTeakD, normalMap: sTeakN, normalScale: new THREE.Vector2(2.4, 2.4), roughnessMap: sTeakR, roughness: 0.62, metalness: 0.04,
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.8, 18), summitTeakMat);
    deck.position.y = 0.2; deck.castShadow = true; deck.receiveShadow = true; sg.add(deck);

    // Timber overlook guardrails around scenic cliff edges (-X, +X, -Z), leaving +Z driving approach open
    const railPostG = new THREE.BoxGeometry(0.24, 1.35, 0.24);
    for (let x = -9.6; x <= 9.61; x += 3.2) {
      const p = new THREE.Mesh(railPostG, oakMat); p.position.set(x, 1.25, -8.75); p.castShadow = true; sg.add(p);
    }
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.16, 0.22), oakMat);
    backRail.position.set(0, 1.88, -8.75); backRail.castShadow = true;
    const backMid = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.12, 0.14), oakMat);
    backMid.position.set(0, 1.25, -8.75);
    sg.add(backRail, backMid);
    colliders.addBox(SUMMIT_POS.x, SUMMIT_POS.z - 8.75, 9.8, 0.3, 0, 0, sy, sy + 2.5);
    for (const s of [-1, 1]) {
      const rx = s * 9.75;
      for (let z = -8.7; z <= 8.71; z += 3.48) {
        const p = new THREE.Mesh(railPostG, oakMat); p.position.set(rx, 1.25, z); p.castShadow = true; sg.add(p);
      }
      const srTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 17.8), oakMat);
      srTop.position.set(rx, 1.88, 0); srTop.castShadow = true;
      const srMid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 17.8), oakMat);
      srMid.position.set(rx, 1.25, 0);
      sg.add(srTop, srMid);
      colliders.addBox(SUMMIT_POS.x + rx, SUMMIT_POS.z, 0.3, 8.9, 0, 0, sy, sy + 2.5);
    }

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(10, 4.8, 7.5), oakMat);
    cabin.position.set(-4, 2.8, -4.5); cabin.castShadow = true; cabin.receiveShadow = true; sg.add(cabin);
    const cRoof = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.6, 4), roofSlateMat);
    cRoof.rotation.y = Math.PI * 0.25; cRoof.position.set(-4, 6.8, -4.5); cRoof.castShadow = true; sg.add(cRoof);
    const cWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 0.25), lodgeWinMat);
    cWin.position.set(-4, 3.0, -0.7); sg.add(cWin);
    const sLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lampBulbMat);
    sLamp.position.set(-0.2, 3.2, -0.5); sg.add(sLamp);
    lampPositions.push({ x: SUMMIT_POS.x - 0.2, y: sy + 3.2, z: SUMMIT_POS.z - 0.5, color: 0xffcf88, dist: 32, power: 34 });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 19, 8), steelMat);
    mast.position.set(7.5, 9.5, -6.5); mast.castShadow = true; sg.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff2d2d, emissive: 0xff2222, emissiveIntensity: 3.0 }));
    beacon.position.set(7.5, 19.2, -6.5); sg.add(beacon);
    root.add(sg);
    colliders.addBox(SUMMIT_POS.x - 4, SUMMIT_POS.z - 4.5, 5.4, 4.1, 0, 0, sy, sy + 10);
    colliders.addCircle(SUMMIT_POS.x + 7.5, SUMMIT_POS.z - 6.5, 0.8, 2, sy, sy + 20);
  }

  // === 9. PINE RIDGE CAMPGROUND (cabins + campfire + picnic tables!) ===
  {
    const cy = world.getTerrainHeight(CAMP_POS.x, CAMP_POS.z);
    for (const [ox, oz, ry] of [[-12, -8, 0.3], [14, -10, -0.4]]) {
      const cx = CAMP_POS.x + ox;
      const cz = CAMP_POS.z + oz;
      const y = world.getTerrainHeight(cx, cz);
      const cab = new THREE.Group();
      cab.position.set(cx, y, cz);
      cab.rotation.y = ry;
      const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 5.4), oakMat);
      body.position.y = 1.8; body.castShadow = true; body.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), roofSlateMat);
      roof.position.y = 4.9; roof.rotation.y = Math.PI * 0.25; roof.castShadow = true;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 0.2), lodgeWinMat);
      win.position.set(0, 2.0, 2.72);
      cab.add(body, roof, win);
      root.add(cab);
      colliders.addBox(cx, cz, 3.9, 3.0, ry, 0, y, y + 7);
    }
    // Warm crackling campfire ring (swapped for real Mint.gg campfire.glb in loadProps!)
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.4, 10), stoneMat);
    ring.position.set(CAMP_POS.x, cy + 0.15, CAMP_POS.z + 2);
    const flames = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.4, 7), new THREE.MeshStandardMaterial({ color: 0xff9f1c, emissive: 0xff5a00, emissiveIntensity: 3.2 }));
    flames.position.set(CAMP_POS.x, cy + 0.85, CAMP_POS.z + 2);
    root.add(ring, flames);
    campfireAnchor = { x: CAMP_POS.x, y: cy, z: CAMP_POS.z + 2, fallbacks: [ring, flames] };
    colliders.addCircle(CAMP_POS.x, CAMP_POS.z + 2, 1.4, 1, cy, cy + 2);
    campfireLightPos.push({ x: CAMP_POS.x, y: cy + 1.8, z: CAMP_POS.z + 2 });
    lampPositions.push({ x: CAMP_POS.x, y: cy + 1.8, z: CAMP_POS.z + 2, color: 0xff7b29, dist: 24, power: 26 });
  }

  // === 10. REDWOOD OFF-ROAD RALLY PARK TIMBER ARCH ===
  {
    const ax = -362;
    const az = 515;
    const ay = world.getTerrainHeight(ax, az);
    const arch = new THREE.Group();
    arch.position.set(ax, ay, az);
    arch.rotation.y = 0.22;
    for (const s of [-6.8, 6.8]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 7.6, 8), oakMat);
      p.position.set(s, 3.6, 0); p.castShadow = true; arch.add(p);
      const wx = ax + Math.cos(0.22) * s;
      const wz = az - Math.sin(0.22) * s;
      colliders.addCircle(wx, wz, 0.72, 0, ay, ay + 8);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.9, 0.9), oakMat);
    cross.position.set(0, 7.1, 0); cross.castShadow = true; arch.add(cross);
    root.add(arch);
  }

  // === 11. ROTATING ALPINE WIND TURBINES ON EAST RIDGE ===
  const turbineRotors = [];
  const turbMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.15 });
  for (const [tx, tz] of [[WINDMILL_POS.x, WINDMILL_POS.z], [WINDMILL_POS.x + 75, WINDMILL_POS.z - 55], [WINDMILL_POS.x - 65, WINDMILL_POS.z + 75]]) {
    const ty = world.getTerrainHeight(tx, tz);
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.9, 44, 10), turbMat);
    tower.position.y = 22; tower.castShadow = true;
    const nacelle = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 5.8), turbMat);
    nacelle.position.set(0, 44.2, 0.8);
    const rotor = new THREE.Group();
    rotor.position.set(0, 44.2, 3.9);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.1, 18, 0.25), turbMat);
      blade.position.y = 9.0;
      const bg = new THREE.Group();
      bg.rotation.z = (b / 3) * Math.PI * 2;
      bg.add(blade);
      rotor.add(bg);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 10), turbMat);
    rotor.add(hub);
    tg.add(tower, nacelle, rotor);
    root.add(tg);
    colliders.addCircle(tx, tz, 2.1, 2, ty, ty + 46);
    turbineRotors.push({ rotor, phase: tx * 0.03 });
  }

  // === 12. GRAND STONE TUNNEL, OUTER ALPS, RAILWAY STATION & AIRPORT ===
  const tunnelsObj = buildTunnelsAndOuterWorld(
    root, tex, world, terrainMat, colliders, lampPositions, emissiveLampMats,
    buildRibbon, asphaltMat, shoulderMat, stoneMat, darkIronMat
  );
  const transitObj = buildOuterTransitWorld(
    root, tex, colliders, lampPositions, emissiveLampMats, stoneMat, darkIronMat
  );

  // === DYNAMIC 6-LIGHT POOL (night lamps + always-on daytime tunnel sconces!) ===
  const lightPool = [];
  for (let i = 0; i < 6; i++) {
    const pl = new THREE.PointLight(0xffb55c, 0, 32, 1.5);
    pl.visible = false;
    root.add(pl);
    lightPool.push(pl);
  }
  const idxArr = new Int16Array(lampPositions.length);
  const distArr = new Float32Array(lampPositions.length);
  for (let i = 0; i < idxArr.length; i++) idxArr[i] = i;
  let lastPoolActive = false;
  let lastPoolNight = false;
  let lastPoolUpdate = -1e9;

  return {
    update(dt, time, preset, camPos) {
      terrainUniforms.uSunDir.value.copy(sky.getSunDirection());
      terrainUniforms.uSunColor.value.setHex(preset.sunColor);
      terrainUniforms.uIsNight.value = preset.isNight ? 1 : 0;

      waterUniforms.uTime.value = time;
      waterUniforms.uSunDir.value.copy(sky.getSunDirection());
      waterUniforms.uSunColor.value.setHex(preset.sunColor);
      waterUniforms.uShallowColor.value.setHex(preset.waterShallow);
      waterUniforms.uDeepColor.value.setHex(preset.waterDeep);
      waterUniforms.uFogColor.value.setHex(preset.fogColor);
      waterUniforms.uFogDensity.value = preset.fogDensity;
      waterUniforms.uIsNight.value = preset.isNight ? 1 : 0;

      lampBulbMat.emissiveIntensity = preset.isNight ? 3.8 : 0.85;
      lodgeWinMat.emissiveIntensity = preset.isNight ? 2.5 : 0.45;
      for (const em of emissiveLampMats) {
        em.mat.emissiveIntensity = preset.isNight ? em.night : em.day;
      }

      // Spin wind turbines smoothly
      for (const tr of turbineRotors) {
        tr.rotor.rotation.z = time * 0.65 + tr.phase;
      }

      // Animate Express Train, flying Airliner, windsock & ATC tower beacon
      transitObj.update(dt, time, preset);

      // Pool 6 closest lamps at night OR always-on tunnel lanterns during day!
      const isNight = !!preset.isNight;
      const nearTun = tunnelsObj.isNearTunnelLight(camPos);
      const poolActive = isNight || nearTun;
      if (poolActive !== lastPoolActive || isNight !== lastPoolNight) {
        lastPoolActive = poolActive;
        lastPoolNight = isNight;
        for (const pl of lightPool) { pl.visible = poolActive; if (!poolActive) pl.intensity = 0; }
        lastPoolUpdate = -1e9;
      }
      if (poolActive && time - lastPoolUpdate > 0.14) {
        lastPoolUpdate = time;
        const cx = camPos.x;
        const cz = camPos.z;
        for (let i = 0; i < lampPositions.length; i++) {
          const lp = lampPositions[i];
          if (!isNight && !lp.alwaysOn) {
            distArr[i] = 1e12;
            continue;
          }
          const dx = lp.x - cx;
          const dz = lp.z - cz;
          distArr[i] = dx * dx + dz * dz;
        }
        idxArr.sort((a, b) => distArr[a] - distArr[b]);
        for (let i = 0; i < lightPool.length; i++) {
          const li = idxArr[i];
          const lp = lampPositions[li];
          const pl = lightPool[i];
          const d2 = distArr[li];
          if (lp && d2 < 240 * 240 && (isNight || lp.alwaysOn)) {
            pl.position.set(lp.x, lp.y, lp.z);
            pl.color.setHex(lp.color);
            pl.distance = lp.dist;
            const fade = 1 - Math.max(0, (Math.sqrt(d2) - 160) / 80);
            pl.intensity = lp.power * fade;
          } else {
            pl.intensity = 0;
          }
        }
      }
    },
    async loadProps() {
      const draco = new THREE.DRACOLoader();
      draco.setDecoderPath('./draco/');
      const gltf = new THREE.GLTFLoader();
      gltf.setDRACOLoader(draco);
      const loadGlb = (url) => new Promise((res, rej) => gltf.load(url, res, undefined, rej));
      const [crateG, fireG] = await Promise.all([
        loadGlb('./models/wooden_crate.glb').catch(() => null),
        loadGlb('./models/campfire.glb').catch(() => null),
        transitObj.loadModels(),
      ]);

      if (crateG && crateG.scene && propCrateAnchors.length) {
        const tpl = crateG.scene;
        for (const a of propCrateAnchors) {
          const c = tpl.clone(true);
          c.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          c.updateMatrixWorld(true);
          let box = new THREE.Box3().setFromObject(c);
          const sz = new THREE.Vector3(); box.getSize(sz);
          const sc = a.size / Math.max(0.1, Math.max(sz.x, sz.y, sz.z));
          c.scale.multiplyScalar(sc);
          c.updateMatrixWorld(true);
          box = new THREE.Box3().setFromObject(c);
          const ctr = new THREE.Vector3(); box.getCenter(ctr);
          const holder = new THREE.Group();
          holder.position.set(a.x, a.y, a.z);
          c.position.set(-ctr.x, -box.min.y, -ctr.z);
          holder.rotation.y = a.rotY;
          holder.add(c);
          root.remove(a.fallback);
          root.add(holder);
        }
      }

      if (fireG && fireG.scene && campfireAnchor) {
        const cf = fireG.scene.clone(true);
        cf.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = true; o.receiveShadow = true;
        });
        cf.updateMatrixWorld(true);
        let box = new THREE.Box3().setFromObject(cf);
        const sz = new THREE.Vector3(); box.getSize(sz);
        const sc = 2.9 / Math.max(0.1, Math.max(sz.x, sz.z));
        cf.scale.multiplyScalar(sc);
        cf.updateMatrixWorld(true);
        box = new THREE.Box3().setFromObject(cf);
        const ctr = new THREE.Vector3(); box.getCenter(ctr);
        cf.position.set(campfireAnchor.x - ctr.x, campfireAnchor.y - box.min.y - 0.06, campfireAnchor.z - ctr.z);
        for (const fb of campfireAnchor.fallbacks) root.remove(fb);
        root.add(cf);
        const ember = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.72 })
        );
        ember.position.set(campfireAnchor.x, campfireAnchor.y + 0.55, campfireAnchor.z);
        root.add(ember);
      }
    },
    oakMat,
    teakMat,
    stoneMat,
    darkIronMat,
  };
}
