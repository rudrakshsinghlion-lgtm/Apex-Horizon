// Reusable GPU vertex-shader limb animation for static unrigged CC0 human & animal GLBs.
// Injects clean hip/shoulder-pivoted rotational leg & arm strides into MeshStandardMaterial
// via onBeforeCompile — zero CPU vertex copies, silky 60fps across hundreds of NPCs & animals!

export function applyLimbAnimation(rootObj, options = {}) {
  const mode = options.mode || 'biped'; // 'biped' | 'quad'
  const amp = options.amp !== undefined ? options.amp : (mode === 'biped' ? 0.52 : 0.42);
  const hipFrac = options.hipFrac !== undefined ? options.hipFrac : (mode === 'biped' ? 0.50 : 0.44);
  const shoulderFrac = options.shoulderFrac !== undefined ? options.shoulderFrac : 0.78;
  const armXFrac = options.armXFrac !== undefined ? options.armXFrac : 0.44;
  const cloneMaterial = options.cloneMaterial !== false;

  rootObj.updateMatrixWorld(true);
  let minY = Infinity, maxY = -Infinity;
  let minX = Infinity, maxX = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  const meshes = [];
  rootObj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    meshes.push(o);
    o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox;
    if (bb) {
      if (bb.min.y < minY) minY = bb.min.y;
      if (bb.max.y > maxY) maxY = bb.max.y;
      if (bb.min.x < minX) minX = bb.min.x;
      if (bb.max.x > maxX) maxX = bb.max.x;
      if (bb.min.z < minZ) minZ = bb.min.z;
      if (bb.max.z > maxZ) maxZ = bb.max.z;
    }
  });
  if (!isFinite(minY) || !meshes.length) {
    return { uniforms: null };
  }

  const height = Math.max(0.05, maxY - minY);
  const halfW = Math.max(0.05, (maxX - minX) * 0.5);
  const halfZ = Math.max(0.05, (maxZ - minZ) * 0.5);
  const midX = (minX + maxX) * 0.5;
  const midZ = (minZ + maxZ) * 0.5;
  const hipY = minY + height * hipFrac;
  const shoulderY = minY + height * shoulderFrac;
  const armX = halfW * armXFrac;

  const uniforms = {
    uWalkPhase: { value: 0.0 },
    uWalkAmp: { value: amp },
    uIdleTime: { value: 0.0 },
    uSitBlend: { value: 0.0 },
    uMinY: { value: minY },
    uHeight: { value: height },
    uHipY: { value: hipY },
    uShoulderY: { value: shoulderY },
    uMidX: { value: midX },
    uMidZ: { value: midZ },
    uArmX: { value: armX },
    uHalfZ: { value: halfZ },
  };

  const cacheKey = mode === 'biped' ? 'apex-limb-biped-v15' : 'apex-limb-quad-v15';
  const shaderCode = mode === 'biped'
    ? `
      float lx = transformed.x - uMidX;
      float ny = clamp((transformed.y - uMinY) / uHeight, 0.0, 1.0);
      float side = lx >= 0.0 ? 1.0 : -1.0;

      // Leg stride below hip (smoothly weighted so pelvis never tears!)
      float legW = smoothstep(0.51, 0.34, ny);
      if (legW > 0.001) {
        float angL = sin(uWalkPhase) * uWalkAmp * side * legW;
        float dyL = transformed.y - uHipY;
        float ca = cos(angL);
        float sa = sin(angL);
        transformed.z = transformed.z - dyL * sa;
        transformed.y = uHipY + dyL * ca;
      }

      // Opposite arm swing on outer upper-body vertices
      float armW = smoothstep(${(armXFrac * 0.72).toFixed(2)}, ${(armXFrac * 1.15).toFixed(2)}, abs(lx) / max(0.05, uArmX / ${armXFrac.toFixed(2)}))
                 * smoothstep(0.36, 0.48, ny) * smoothstep(0.84, 0.70, ny);
      if (armW > 0.001) {
        float angA = -sin(uWalkPhase) * uWalkAmp * 0.78 * side * armW;
        float dyA = transformed.y - uShoulderY;
        float ca = cos(angA);
        float sa = sin(angA);
        transformed.z = transformed.z - dyA * sa;
        transformed.y = uShoulderY + dyA * ca;
      }

      // Realistic seated pose blend (exact rigid-body 90-deg hip & knee bend — preserves 100% leg & shoe volume!)
      if (uSitBlend > 0.001) {
        float wSit = clamp(uSitBlend, 0.0, 1.0);
        float kneeFrac = 0.26;
        float kneeY = uMinY + uHeight * kneeFrac;
        float thighLen = uHipY - kneeY;
        if (ny < 0.52) {
          float sLeg = smoothstep(0.52, 0.45, ny) * wSit;
          float dZ = transformed.z - uMidZ;
          float sy, sz;
          if (ny >= kneeFrac) {
            // Pure 90-deg forward rotation of full-thickness thigh around hip pivot (uHipY, uMidZ)
            float dY = transformed.y - uHipY;
            sy = uHipY + dZ;
            sz = uMidZ - dY;
          } else {
            // Full-volume shin & shoe hanging straight down from the bent knee!
            sy = uHipY + (transformed.y - kneeY);
            sz = uMidZ + thighLen + dZ;
          }
          transformed.y = mix(transformed.y, sy, sLeg);
          transformed.z = mix(transformed.z, sz, sLeg);
        }
        // Arms gently relax forward onto lap when seated
        float armSitW = smoothstep(0.32, 0.44, abs(lx) / max(0.05, uArmX / ${armXFrac.toFixed(2)}))
                      * smoothstep(0.36, 0.48, ny) * smoothstep(0.84, 0.70, ny) * wSit;
        if (armSitW > 0.001) {
          float dyA = uShoulderY - transformed.y;
          transformed.z += dyA * 0.42 * armSitW;
        }
        // Lower whole seated body cleanly onto cushion height (hips sit ~0.50m above floor!)
        transformed.y -= uHeight * 0.22 * wSit;
      }

      // Subtle breathing lift on chest/shoulders
      float chestW = smoothstep(0.45, 0.75, ny);
      transformed.y += sin(uIdleTime * 2.1) * uHeight * 0.006 * chestW;
    `
    : `
      float lx = transformed.x - uMidX;
      float lz = transformed.z - uMidZ;
      float ny = clamp((transformed.y - uMinY) / uHeight, 0.0, 1.0);
      float side = lx >= 0.0 ? 1.0 : -1.0;
      float fb = lz >= 0.0 ? 1.0 : -1.0;
      // Diagonal trot gait: FL+RR in sync, FR+RL opposite!
      float diagPhase = (side * fb > 0.0) ? uWalkPhase : (uWalkPhase + 3.14159);
      float legW = smoothstep(${(hipFrac + 0.04).toFixed(2)}, ${(hipFrac - 0.14).toFixed(2)}, ny);
      if (legW > 0.001) {
        float ang = sin(diagPhase) * uWalkAmp * legW;
        float dy = transformed.y - uHipY;
        float ca = cos(ang);
        float sa = sin(ang);
        // Pivot around leg joint Z so front & back legs swing cleanly from their sockets
        float dz = transformed.z - (uMidZ + fb * uHalfZ * 0.56);
        transformed.z = (uMidZ + fb * uHalfZ * 0.56) + dz * ca - dy * sa;
        transformed.y = uHipY + dy * ca + dz * sa;
      }
      // Subtle living head/neck & breathing sway
      float headW = smoothstep(0.32, 0.85, lz / max(0.05, uHalfZ)) * smoothstep(0.38, 0.65, ny);
      transformed.y += sin(uIdleTime * 2.4) * uHeight * 0.018 * headW;
      transformed.x += sin(uIdleTime * 1.35) * uHeight * 0.016 * headW;
    `;

  const boundMats = new Set();
  for (const mesh of meshes) {
    const applyOne = (orig) => {
      if (!orig) return orig;
      const mat = cloneMaterial ? orig.clone() : orig;
      if (boundMats.has(mat)) return mat;
      boundMats.add(mat);
      mat.customProgramCacheKey = () => cacheKey;
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uWalkPhase;
            uniform float uWalkAmp;
            uniform float uIdleTime;
            uniform float uSitBlend;
            uniform float uMinY;
            uniform float uHeight;
            uniform float uHipY;
            uniform float uShoulderY;
            uniform float uMidX;
            uniform float uMidZ;
            uniform float uArmX;
            uniform float uHalfZ;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            ${shaderCode}`
          );
      };
      mat.needsUpdate = true;
      return mat;
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(applyOne);
    else mesh.material = applyOne(mesh.material);
  }

  return { uniforms };
}
