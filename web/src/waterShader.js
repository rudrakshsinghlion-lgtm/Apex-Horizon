import { THREE } from '../assets/vendor.js';

/**
 * Shared ultra-realistic, mobile-friendly GLSL water shader with:
 * - 3-octave rotated analytic wave normals (sharp dynamic ripples, zero texture fetch overhead)
 * - Fresnel sky + drifting cloud reflections matching the active time-of-day preset
 * - Grazing shoreline/skyline reflection tint + shimmering night city-light glitter
 * - Sun/moon tight specular highlight & broad glint trail
 * - Animated shore foam edge + subtle caustics shimmer
 */
export function createRealisticWaterMaterial(sky, {
  shallowColor = 0x1e8a9c,
  deepColor = 0x09354a,
  flowDir = new THREE.Vector2(0, -1),
  waveScale = 0.14,
  foamEdge = true,
  isFountain = false,
  isLake = false,
  transparent = true,
  side = THREE.DoubleSide,
  cityLights = false,
} = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sky ? sky.getSunDirection().clone() : new THREE.Vector3(0.5, 0.35, -0.78).normalize() },
    uSunColor: { value: new THREE.Color(0xffd296) },
    uShallowColor: { value: new THREE.Color(shallowColor) },
    uDeepColor: { value: new THREE.Color(deepColor) },
    uFogColor: { value: new THREE.Color(0xcab49a) },
    uFogDensity: { value: 0.00032 },
    uIsNight: { value: 0 },
    uFlowDir: { value: flowDir.clone() },
    uWaveScale: { value: waveScale },
    uFoamEdge: { value: foamEdge ? 1.0 : 0.0 },
    uIsFountain: { value: isFountain ? 1.0 : 0.0 },
    uIsLake: { value: isLake ? 1.0 : 0.0 },
    uCityLights: { value: cityLights ? 1.0 : 0.0 },
    uCenter: { value: new THREE.Vector2(0, 0) },
    uRadii: { value: new THREE.Vector2(100, 100) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent,
    depthWrite: !transparent,
    side,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: `
      uniform float uTime;
      uniform float uIsFountain;
      varying vec3 vWorldPos;
      varying vec2 vLocalUv;
      varying float vFogDepth;
      void main() {
        vLocalUv = uv;
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        if (uIsFountain < 0.5) {
          float swell = sin(wp.z * 0.055 + uTime * 1.4) * 0.045 + cos(wp.x * 0.095 - uTime * 1.1) * 0.025;
          wp.y += swell;
        }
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
      uniform vec2 uFlowDir;
      uniform float uWaveScale;
      uniform float uFoamEdge;
      uniform float uIsFountain;
      uniform float uIsLake;
      uniform float uCityLights;
      uniform vec2 uCenter;
      uniform vec2 uRadii;

      varying vec3 vWorldPos;
      varying vec2 vLocalUv;
      varying float vFogDepth;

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
      float fbm2(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += a * wNoise(p);
          p = r * p * 2.05 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 wp = vWorldPos;
        vec2 q0, flow = uFlowDir * (uTime * (uIsFountain > 0.5 ? 0.85 : 0.45));
        float edgeMask = 1.0;

        if (uIsLake > 0.5) {
          vec2 d = (wp.xz - uCenter) / max(vec2(1.0), uRadii);
          float ell = length(d);
          if (ell > 1.02) discard;
          edgeMask = 1.0 - smoothstep(0.84, 1.01, ell);
        }

        float sc = uWaveScale;
        mat2 wRot = mat2(0.8, 0.6, -0.6, 0.8);
        mat2 wRotT = mat2(0.8, -0.6, 0.6, 0.8);

        q0 = wp.xz * sc + flow;
        vec3 n0 = wNoiseD(q0);
        vec2 g = n0.yz * (0.52 * sc);

        vec2 q1 = wRot * q0 * 2.07 + vec2(uTime * 0.28, -uTime * 0.34);
        vec3 n1 = wNoiseD(q1);
        g += (wRotT * n1.yz) * (0.31 * sc * 2.07);

        vec2 q2 = wRot * q1 * 2.21 + vec2(-uTime * 0.22, uTime * 0.40);
        vec3 n2 = wNoiseD(q2);
        g += (wRotT * (wRotT * n2.yz)) * (0.17 * sc * 2.07 * 2.21);

        // Fountain concentric ripple rings
        if (uIsFountain > 0.5) {
          vec2 dc = (vLocalUv - 0.5) * 2.0;
          float rr = length(dc);
          float ring = cos(rr * 24.0 - uTime * 5.2) * (1.0 - clamp(rr, 0.0, 1.0));
          g += normalize(dc + vec2(0.0001)) * ring * 0.36;
        }

        float nStrength = uIsFountain > 0.5 ? 1.45 : 1.38;
        vec3 N = normalize(vec3(-g.x * nStrength, 1.0, -g.y * nStrength));
        vec3 V = normalize(cameraPosition - wp);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        float NoV = max(0.001, dot(N, V));
        float fresnel = 0.05 + 0.95 * pow(1.0 - NoV, 3.6);

        // Sky + drifting clouds reflection (deep crisp cerulean overhead for real satellite blue lakes & rivers!)
        vec3 R = reflect(-V, N);
        float rUp = clamp(R.y, 0.02, 1.0);
        vec3 zenith = mix(vec3(0.08, 0.42, 0.72), vec3(0.015, 0.04, 0.11), uIsNight);
        vec3 horizon = mix(mix(uFogColor, vec3(0.28, 0.64, 0.84), 0.65), vec3(0.05, 0.10, 0.22), uIsNight);
        vec3 skyRefl = mix(horizon, zenith, pow(rUp, 0.44));

        // Reflected clouds across the water surface
        vec2 cUv = R.xz / (rUp + 0.24) * 1.15 + vec2(uTime * 0.012, uTime * 0.006);
        float cl = smoothstep(0.49, 0.82, fbm2(cUv));
        vec3 cloudReflCol = mix(vec3(0.95, 0.96, 0.98) * 0.85, vec3(0.14, 0.19, 0.30), uIsNight);
        skyRefl = mix(skyRefl, cloudReflCol, cl * (uIsNight > 0.5 ? 0.22 : 0.34) * (1.0 - smoothstep(0.72, 0.96, NoV) * 0.65));

        // City / horizon dark silhouette band right at the grazing reflection angle
        float bldBand = smoothstep(0.16, 0.015, R.y) * smoothstep(0.0, 0.06, R.y);
        if (uCityLights > 0.5) {
          float cityPat = step(0.45, wNoise(vec2(floor(R.x * 18.0 + R.z * 12.0), 1.3)));
          skyRefl = mix(skyRefl, mix(vec3(0.16, 0.21, 0.28), vec3(0.03, 0.04, 0.07), uIsNight), bldBand * 0.42 * cityPat);
          // Shimmering reflected city lights at night!
          if (uIsNight > 0.5) {
            float spark = wNoise(vec2(wp.x * 0.09, wp.z * 0.05) + N.xz * 2.8);
            float colMask = smoothstep(0.68, 0.92, spark) * fresnel;
            vec3 cityGlow = mix(vec3(1.0, 0.78, 0.40), vec3(0.45, 0.82, 1.0), wNoise(wp.xz * 0.04));
            skyRefl += cityGlow * colMask * 1.15;
          }
        }

        // Subtle underwater caustic shimmer near shorelines
        float caust = pow(wNoise(wp.xz * 0.26 + N.xz * 1.8 + vec2(uTime * 0.22, -uTime * 0.18)), 3.0);
        float shallowAmt = uIsLake > 0.5 ? (1.0 - edgeMask) : 0.18;
        vec3 waterBody = mix(uDeepColor, uShallowColor, clamp(shallowAmt + 0.28, 0.0, 1.0));
        waterBody += vec3(0.22, 0.48, 0.46) * caust * (0.28 + shallowAmt * 0.45) * (1.0 - uIsNight * 0.75);

        // Combine refraction body + Fresnel sky/cloud/city reflection
        vec3 col = mix(waterBody, skyRefl, clamp(fresnel * 0.74, 0.14, 0.86));

        // Dual-lobe sun/moon specular glint & sparkle trail
        float specTight = min(2.2, pow(max(0.0, dot(N, H)), 240.0) * 1.85) * mix(1.0, 0.40, uIsNight);
        float specBroad = pow(max(0.0, dot(N, H)), 30.0) * 0.20 * mix(1.0, 0.45, uIsNight);
        col += uSunColor * (specTight + specBroad);

        // Animated shoreline foam ripple
        if (uFoamEdge > 0.5) {
          float fN = wNoise(wp.xz * 0.30 + flow * 1.2);
          float foamBand = (1.0 - edgeMask) * smoothstep(0.46, 0.82, fN);
          col = mix(col, vec3(0.90, 0.94, 0.97) * (1.0 - uIsNight * 0.65), clamp(foamBand * 0.58, 0.0, 0.65));
        }

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = uIsFountain > 0.5 ? 0.88 : (uIsLake > 0.5 ? clamp(0.84 + fresnel * 0.14, 0.0, 0.97) * smoothstep(0.0, 0.06, edgeMask + 0.05) : clamp(0.86 + fresnel * 0.12, 0.0, 0.97));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  return {
    material: mat,
    uniforms,
    update(time, preset, sunDir) {
      uniforms.uTime.value = time;
      if (sunDir) uniforms.uSunDir.value.copy(sunDir);
      if (preset) {
        uniforms.uSunColor.value.setHex(preset.sunColor);
        uniforms.uFogColor.value.setHex(preset.fogColor);
        uniforms.uFogDensity.value = Math.min(0.00048, preset.fogDensity);
        uniforms.uIsNight.value = preset.isNight ? 1.0 : 0.0;
      }
    },
  };
}
