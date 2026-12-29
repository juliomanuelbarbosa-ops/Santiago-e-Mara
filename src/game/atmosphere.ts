import * as THREE from 'three';
import type { BiomeId } from './types';

export interface SkyPalette {
  zenith: number;
  horizon: number;
  ground: number;
  sunColor: number;
  sunDir: [number, number, number];
  cloudOpacity: number;
}

export const BIOME_SKY_PALETTES: Record<BiomeId, SkyPalette> = {
  LIVING_ROOM: {
    zenith: 0xffd194,
    horizon: 0xfff1d6,
    ground: 0xc2936b,
    sunColor: 0xfff6db,
    sunDir: [0.45, 0.55, -0.7],
    cloudOpacity: 0.18,
  },
  BALL_PIT: {
    zenith: 0x3ba8f5,
    horizon: 0xdff5ff,
    ground: 0x76b8f2,
    sunColor: 0xfff9e2,
    sunDir: [0.35, 0.72, -0.58],
    cloudOpacity: 0.42,
  },
  SLEIGH_RUN: {
    zenith: 0x4580c2,
    horizon: 0xe6f4ff,
    ground: 0xcce2f5,
    sunColor: 0xfff1d0,
    sunDir: [-0.45, 0.42, -0.78],
    cloudOpacity: 0.48,
  },
  GRAND_GARDEN: {
    zenith: 0x2c8be6,
    horizon: 0xdaf3ff,
    ground: 0x8cc982,
    sunColor: 0xfff5ce,
    sunDir: [0.55, 0.58, -0.6],
    cloudOpacity: 0.52,
  },
  COBBLESTONE_GP: {
    zenith: 0x3b7ad9,
    horizon: 0xffdfba,
    ground: 0x9c8c78,
    sunColor: 0xffe4a8,
    sunDir: [-0.52, 0.36, -0.77],
    cloudOpacity: 0.45,
  },
  ARCOS_DE_VALDEVEZ: {
    // Golden-hour Northern Portugal Minho sky: deep azure zenith warming into honey-apricot horizon
    zenith: 0x246ec9,
    horizon: 0xfde4c4,
    ground: 0x7ea86e,
    sunColor: 0xffe6a8,
    sunDir: [0.42, 0.38, -0.82],
    cloudOpacity: 0.55,
  },
};

export interface AtmosphericSkyHandle {
  mesh: THREE.Mesh;
  update: (biome: BiomeId, shadesActive: boolean, timeSec: number, dt: number) => void;
  dispose: () => void;
}

const _zenithTarget = new THREE.Color();
const _horizonTarget = new THREE.Color();
const _groundTarget = new THREE.Color();
const _sunTarget = new THREE.Color();
const _sunDirTarget = new THREE.Vector3();

const _shadesZenith = new THREE.Color(0x130c3a);
const _shadesHorizon = new THREE.Color(0x4b2478);
const _shadesGround = new THREE.Color(0x211245);
const _shadesSunColor = new THREE.Color(0xff77c8);

/**
 * Procedural GLSL Pixar-grade Sky Dome with Rayleigh/golden-hour gradient,
 * glowing sun disc + Mie halo, softly drifting stylized clouds, and starry Cool Shades twilight!
 */
export function createAtmosphericSkyDome(initialBiome: BiomeId): AtmosphericSkyHandle {
  const pal = BIOME_SKY_PALETTES[initialBiome];
  const uniforms = {
    uZenith: { value: new THREE.Color(pal.zenith) },
    uHorizon: { value: new THREE.Color(pal.horizon) },
    uGround: { value: new THREE.Color(pal.ground) },
    uSunColor: { value: new THREE.Color(pal.sunColor) },
    uSunDir: { value: new THREE.Vector3(...pal.sunDir).normalize() },
    uTime: { value: 0 },
    uCloudOpacity: { value: pal.cloudOpacity },
    uShadesMix: { value: 0 },
  };

  const geo = new THREE.SphereGeometry(132, 32, 20);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uCloudOpacity;
      uniform float uShadesMix;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.04;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        // Smooth atmospheric gradient: zenith -> warm horizon -> soft ground bounce
        vec3 sky = mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.55));
        sky = mix(sky, uGround, smoothstep(0.02, -0.25, h));

        // Radiant sun disc & warm Mie scattering glow
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunDot, 12.0) * 0.42 + pow(sunDot, 64.0) * 0.55;
        float sunDisc = smoothstep(0.9965, 0.9988, sunDot);
        sky += uSunColor * (sunHalo * (1.0 - 0.55 * uShadesMix) + sunDisc * 1.3);

        // Soft drifting painterly cumulus clouds on upper dome
        if (h > 0.03) {
          vec2 cloudUv = dir.xz / (h + 0.18) * 1.35 + vec2(uTime * 0.018, -uTime * 0.008);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.49, 0.78, c) * smoothstep(0.03, 0.24, h) * uCloudOpacity;
          vec3 cloudCol = mix(vec3(1.0, 0.985, 0.95), uSunColor, 0.22 + sunHalo * 0.5);
          cloudCol = mix(cloudCol, vec3(0.68, 0.48, 0.96), uShadesMix * 0.75);
          sky = mix(sky, cloudCol, clamp(cloudMask, 0.0, 0.85));
        }

        // Sparkling twilight stars when Mara activates Cool Shades Vision!
        if (uShadesMix > 0.02 && h > 0.06) {
          vec2 starGrid = floor(dir.xz / (h + 0.35) * 95.0);
          float starSeed = hash(starGrid);
          if (starSeed > 0.985) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 4.5 + starSeed * 60.0);
            sky += vec3(1.0, 0.86, 1.0) * twinkle * uShadesMix * smoothstep(0.06, 0.28, h);
          }
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const update = (biome: BiomeId, shadesActive: boolean, timeSec: number, dt: number) => {
    const p = BIOME_SKY_PALETTES[biome];
    const alpha = 1 - Math.exp(-5.5 * dt);

    _zenithTarget.setHex(p.zenith);
    _horizonTarget.setHex(p.horizon);
    _groundTarget.setHex(p.ground);
    _sunTarget.setHex(p.sunColor);
    if (shadesActive) {
      _zenithTarget.copy(_shadesZenith);
      _horizonTarget.copy(_shadesHorizon);
      _groundTarget.copy(_shadesGround);
      _sunTarget.copy(_shadesSunColor);
    }

    uniforms.uZenith.value.lerp(_zenithTarget, alpha);
    uniforms.uHorizon.value.lerp(_horizonTarget, alpha);
    uniforms.uGround.value.lerp(_groundTarget, alpha);
    uniforms.uSunColor.value.lerp(_sunTarget, alpha);
    _sunDirTarget.set(...p.sunDir).normalize();
    uniforms.uSunDir.value.lerp(_sunDirTarget, alpha).normalize();
    uniforms.uCloudOpacity.value = THREE.MathUtils.damp(
      uniforms.uCloudOpacity.value,
      p.cloudOpacity,
      4,
      dt,
    );
    uniforms.uShadesMix.value = THREE.MathUtils.damp(
      uniforms.uShadesMix.value,
      shadesActive ? 1 : 0,
      6,
      dt,
    );
    uniforms.uTime.value = timeSec;
  };

  return {
    mesh,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Animated Shimmering River Water ShaderMaterial for Rio Vez & Largo da Lapa Fountain.
 * Features directional current flow, sun specular glints, turquoise shallow-to-deep color,
 * and animated white shoreline & bridge-pier foam!
 */
export function createAnimatedRiverMaterial(): {
  material: THREE.ShaderMaterial;
  update: (timeSec: number, shadesActive: boolean) => void;
} {
  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x0d5c86) },
    uShallowColor: { value: new THREE.Color(0x28b5c9) },
    uSunColor: { value: new THREE.Color(0xfff4cf) },
    uShadesMix: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float ripple = sin(pos.x * 0.65 + uTime * 2.1) * 0.03 + cos(pos.z * 1.4 - uTime * 1.7) * 0.025;
        pos.y += ripple;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSunColor;
      uniform float uShadesMix;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float wavePattern(vec2 p, float t) {
        float w1 = sin(p.x * 1.45 + t * 2.2 + sin(p.y * 0.9) * 1.2);
        float w2 = cos(p.x * 2.3 - p.y * 1.8 + t * 1.6);
        float w3 = sin((p.x + p.y) * 3.6 + t * 2.9);
        return (w1 + w2 * 0.65 + w3 * 0.35) * 0.5 + 0.5;
      }

      void main() {
        // Distance from riverbanks (vUv.y near 0 or 1 = shoreline)
        float bankEdge = min(vUv.y, 1.0 - vUv.y);
        float shallowMask = 1.0 - smoothstep(0.0, 0.24, bankEdge);

        // Moving river current waves
        vec2 flowPos = vec2(vWorldPos.x * 0.55 - uTime * 0.45, vWorldPos.z * 0.85);
        float w = wavePattern(flowPos, uTime);

        vec3 deep = mix(uDeepColor, vec3(0.18, 0.12, 0.44), uShadesMix);
        vec3 shallow = mix(uShallowColor, vec3(0.54, 0.26, 0.84), uShadesMix);
        vec3 col = mix(deep, shallow, shallowMask * 0.72 + w * 0.28);

        // Crisp stylized sun sparkle ribbons
        float caustic = smoothstep(0.76, 0.94, w);
        col += mix(uSunColor, vec3(1.0, 0.68, 0.95), uShadesMix) * caustic * 0.42;

        // Animated white foam along both riverbanks & around Ponte Velha bridge piers (near x = 0)
        float shoreFoam = (1.0 - smoothstep(0.0, 0.085 + 0.02 * sin(vWorldPos.x * 1.8 + uTime * 2.4), bankEdge));
        float pierDist = min(abs(vWorldPos.x - 2.6), abs(vWorldPos.x + 2.6));
        float pierFoam = (1.0 - smoothstep(0.0, 0.75, pierDist)) * smoothstep(0.42, 0.85, w);
        float foam = clamp(shoreFoam * 0.85 + pierFoam * 0.55, 0.0, 1.0);
        col = mix(col, vec3(0.95, 0.99, 1.0), foam * 0.78);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  return {
    material,
    update: (timeSec: number, shadesActive: boolean) => {
      uniforms.uTime.value = timeSec;
      uniforms.uShadesMix.value += ((shadesActive ? 1 : 0) - uniforms.uShadesMix.value) * 0.12;
    },
  };
}
