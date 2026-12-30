import { THREE } from '../assets/vendor.js';
import { SKY_PRESETS } from './vehiclesData.js';

export function createSkySystem(renderer, scene) {
  const rgbeLoader = new THREE.RGBELoader();
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const hdriCache = new Map();
  const envCache = new Map();

  const uniforms = {
    tEquirect: { value: null },
    uRotationY: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.5, 0.25, -0.8) },
    uSunColor: { value: new THREE.Color(0xffd296) },
    uCloudTint: { value: new THREE.Color(0xffe4c4) },
    uTime: { value: 0 },
    uIsNight: { value: 0 },
    uEnvIntensity: { value: 1 },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        vec4 mv = viewMatrix * vec4(position + cameraPosition, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_Position.z = gl_Position.w * 0.99999;
      }
    `,
    fragmentShader: `
      uniform sampler2D tEquirect;
      uniform float uRotationY;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      uniform float uTime;
      uniform float uIsNight;
      uniform float uEnvIntensity;
      varying vec3 vWorldDir;

      const float PI = 3.14159265359;

      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(1.7, 9.2);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float c = cos(uRotationY), s = sin(uRotationY);
        vec3 rd = vec3(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);

        vec2 uv = vec2(atan(rd.z, rd.x) / (2.0 * PI) + 0.5, asin(clamp(rd.y, -1.0, 1.0)) / PI + 0.5);
        vec3 col = texture2D(tEquirect, uv).rgb * uEnvIntensity;

        float sunCos = max(0.0, dot(d, normalize(uSunDir)));
        if (uIsNight < 0.5) {
          float up = clamp(d.y, 0.0, 1.0);
          float noonBoost = smoothstep(0.26, 0.52, uSunDir.y);
          vec3 cleanHoriz = mix(uCloudTint * 1.04, vec3(0.76, 0.89, 1.0), 0.30 + noonBoost * 0.38);
          vec3 cleanZenith = mix(vec3(0.11, 0.34, 0.76), uSunColor * 0.25 + vec3(0.12, 0.33, 0.72), 0.25);
          vec3 cleanSky = mix(cleanHoriz, cleanZenith, pow(clamp(up * 1.45, 0.0, 1.0), 0.58));
          float bandMask = (1.0 - smoothstep(0.56, 0.80, d.y)) * (0.45 + 0.55 * noonBoost);
          col = mix(col, cleanSky, bandMask);
          float halo = pow(sunCos, 12.0) * 0.35 + pow(sunCos, 140.0) * 1.1;
          float disc = smoothstep(0.9992, 0.9997, sunCos) * 4.5;
          col += uSunColor * (halo + disc) * smoothstep(-0.04, 0.04, d.y);
        } else {
          float up = clamp(d.y, 0.0, 1.0);
          col = mix(vec3(0.030, 0.055, 0.115), vec3(0.008, 0.016, 0.045), pow(up, 0.65));
          float mw = fbm(vec2(d.x * 3.0 + d.z * 2.2, d.y * 4.0) * 1.6);
          float mwBand = exp(-pow((d.x * 0.7 - d.z * 0.7 + 0.15) * 3.2, 2.0)) * smoothstep(0.08, 0.45, up);
          col += vec3(0.045, 0.06, 0.115) * mw * mwBand;
          float moonDisc = smoothstep(0.9989, 0.9994, sunCos) * 2.9;
          float moonGlow = pow(sunCos, 36.0) * 0.24;
          col += vec3(0.75, 0.87, 1.0) * (moonDisc + moonGlow) * smoothstep(-0.02, 0.05, d.y);
          if (d.y > 0.02) {
            vec2 suv = d.xz / (d.y + 0.25) * 170.0;
            float h = hash(floor(suv));
            if (h > 0.991) {
              float dist = length(fract(suv) - 0.5);
              float twinkle = 0.65 + 0.35 * sin(uTime * (2.5 + h * 4.0) + h * 90.0);
              float star = smoothstep(0.20, 0.02, dist) * twinkle * smoothstep(0.02, 0.24, d.y);
              col += mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.92, 0.76), fract(h * 19.0)) * star * 1.6;
            }
          }
        }

        if (d.y > 0.03) {
          vec2 cuv = d.xz / (d.y + 0.16) * 1.45 + vec2(uTime * 0.0042, uTime * 0.0020);
          float cl = fbm(cuv);
          float cl2 = fbm(cuv * 2.2 - vec2(uTime * 0.0028, 0.0));
          float density = smoothstep(0.50, 0.82, cl * 0.75 + cl2 * 0.25);
          float horizonFade = smoothstep(0.03, 0.24, d.y);
          float silver = pow(sunCos, 6.0) * 0.65 + 0.35;
          vec3 cloudCol = mix(uCloudTint * 0.65, uCloudTint * 1.35 + uSunColor * 0.45, silver * (1.0 - uIsNight * 0.7));
          col = mix(col, cloudCol, density * horizonFade * (uIsNight > 0.5 ? 0.28 : 0.45));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  // renderOrder=999 keeps sky dome drawn AFTER opaque terrain/trees so hardware Early-Z skips ~60% of pixels!
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(4800, 48, 24), skyMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = 999;
  scene.add(skyDome);

  const sunLight = new THREE.DirectionalLight(0xffd296, 2.75);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 360;
  sunLight.shadow.camera.left = -74;
  sunLight.shadow.camera.right = 74;
  sunLight.shadow.camera.top = 74;
  sunLight.shadow.camera.bottom = -74;
  sunLight.shadow.bias = -0.00045;
  sunLight.shadow.normalBias = 0.045;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const fillLight = new THREE.DirectionalLight(0x8cb8e8, 0.65);
  fillLight.position.set(-120, 80, 140);
  scene.add(fillLight);

  const hemiLight = new THREE.HemisphereLight(0x9ec8ff, 0x3b4432, 0.96);
  scene.add(hemiLight);

  const fog = new THREE.FogExp2(0xd4ba9c, 0.00046);
  scene.fog = fog;

  const sunDir = new THREE.Vector3();
  const sunOffset = new THREE.Vector3();
  let current = SKY_PRESETS[0];

  async function loadHdri(preset) {
    if (hdriCache.has(preset.id)) {
      return { tex: hdriCache.get(preset.id), env: envCache.get(preset.id) };
    }
    const tex = await new Promise((resolve, reject) => {
      rgbeLoader.load(preset.hdri, resolve, undefined, reject);
    });
    tex.mapping = THREE.EquirectangularReflectionMapping;
    const envRt = pmrem.fromEquirectangular(tex);
    hdriCache.set(preset.id, tex);
    envCache.set(preset.id, envRt.texture);
    return { tex, env: envRt.texture };
  }

  return {
    async applyPreset(idx) {
      const p = SKY_PRESETS[idx % SKY_PRESETS.length];
      current = p;
      const phi = THREE.MathUtils.degToRad(90 - p.elevation);
      const theta = THREE.MathUtils.degToRad(p.azimuth);
      sunDir.setFromSphericalCoords(1, phi, theta).normalize();

      sunLight.color.setHex(p.sunColor);
      sunLight.intensity = p.sunIntensity;
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      hemiLight.intensity = p.hemiIntensity;
      fillLight.intensity = p.isNight ? 0.28 : 0.62;
      fillLight.color.setHex(p.isNight ? 0x3b5998 : 0x99c6f0);
      fog.color.setHex(p.fogColor);
      fog.density = p.fogDensity;
      renderer.toneMappingExposure = p.exposure;

      uniforms.uRotationY.value = p.hdriRotationY;
      uniforms.uSunDir.value.copy(sunDir);
      uniforms.uSunColor.value.setHex(p.sunColor);
      uniforms.uCloudTint.value.setHex(p.cloudTint);
      uniforms.uIsNight.value = p.isNight ? 1 : 0;
      uniforms.uEnvIntensity.value = p.envIntensity;

      const { tex, env } = await loadHdri(p);
      uniforms.tEquirect.value = tex;
      scene.environment = env;
      scene.environmentIntensity = p.envIntensity;
      scene.environmentRotation.set(0, p.hdriRotationY, 0);
      return p;
    },
    update(time, targetPos) {
      uniforms.uTime.value = time;
      const sx = Math.round(targetPos.x / 2) * 2;
      const sz = Math.round(targetPos.z / 2) * 2;
      sunLight.target.position.set(sx, targetPos.y, sz);
      sunOffset.copy(sunDir).multiplyScalar(175);
      if (sunOffset.y < 42) sunOffset.y = 42;
      sunLight.position.set(sx + sunOffset.x, targetPos.y + sunOffset.y, sz + sunOffset.z);
    },
    setShadowMapSize(size) {
      if (sunLight.shadow.mapSize.x !== size) {
        sunLight.shadow.mapSize.set(size, size);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
    },
    getPreset: () => current,
    getSunDirection: () => sunDir,
  };
}
