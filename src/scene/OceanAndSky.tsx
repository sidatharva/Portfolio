import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { createPaletteTarget, getTrainTFromProgress, interpolatePalette, trackCurve } from '../utils/spline';

interface OceanAndSkyProps {
  progressRef: React.MutableRefObject<number>;
  greyboxMode: boolean;
}

const SKY_VERTEX = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPos.xyz - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uTime;
  uniform float uDusk;
  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.08;
      a *= 0.48;
    }
    return v;
  }

  // Seamless ridge line for distant mountains (sampled on the unit circle so it never seams)
  float ridge(vec2 dirXZ, float scale, float seed) {
    vec2 q = normalize(dirXZ) * scale + vec2(seed, seed * 1.7);
    float n = fbm(q);
    float sharp = 1.0 - abs(noise(q * 2.3) * 2.0 - 1.0);
    return n * 0.75 + sharp * 0.25;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, -0.15, 1.0);

    // Vivid Makoto-Shinkai style azure sky gradient
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.25, max(h, 0.0)));
    col = mix(col, uZenith, smoothstep(0.22, 0.82, max(h, 0.0)));

    // Faint stars fading in towards the evening stations
    if (uDusk > 0.01 && h > 0.18) {
      vec3 sd = dir * 260.0;
      vec2 cell = floor(sd.xz / (h + 0.35));
      float star = step(0.9965, hash(cell + floor(sd.y)));
      float twinkle = 0.6 + 0.4 * sin(uTime * 2.5 + hash(cell) * 40.0);
      col += vec3(1.0, 0.95, 0.9) * star * twinkle * uDusk * smoothstep(0.18, 0.6, h) * 0.85;
    }

    // Bright sunlit disc + soft atmospheric bloom (core pushed past 1.0 so Bloom catches it)
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 8.0) * 0.35;
    float sunGlow = pow(sunDot, 3.0) * 0.32 * uDusk; // wide warm sunset glow
    float sunCore = smoothstep(0.9965, 0.999, sunDot);
    col += uSunColor * (sunHalo + sunGlow);
    col = mix(col, vec3(1.0, 0.97, 0.9) * 2.4, sunCore);

    // Crisp billowing anime cumulus clouds, warming to peach & lilac at sunset
    if (h > 0.005) {
      vec2 cloudUv = dir.xz / (h + 0.16) * 1.15;
      cloudUv.x += uTime * 0.012;
      cloudUv.y -= uTime * 0.006;
      float n = fbm(cloudUv);
      float detail = fbm(cloudUv * 2.4 + vec2(3.1, 1.7));
      float shape = n * 0.72 + detail * 0.28;

      float cloudMask = smoothstep(0.47, 0.62, shape) * smoothstep(0.005, 0.11, h) * (1.0 - smoothstep(0.55, 0.92, h));
      vec3 cloudShadow = mix(vec3(0.62, 0.78, 0.94), uHorizon, 0.35);
      cloudShadow = mix(cloudShadow, vec3(0.55, 0.47, 0.72), uDusk * 0.7);
      vec3 cloudBright = mix(vec3(1.0, 0.99, 0.98), uSunColor * vec3(1.05, 0.85, 0.75), uDusk * 0.75);
      float topLit = smoothstep(0.45, 0.76, shape + h * 0.18);
      // Silver lining on clouds facing the sun
      cloudBright += uSunColor * pow(sunDot, 6.0) * 0.35;
      vec3 cloudCol = mix(cloudShadow, cloudBright, topLit);
      col = mix(col, cloudCol, cloudMask * 0.92);
    }

    // Layered distant mountains / islands with atmospheric perspective
    if (h < 0.16) {
      vec2 dxz = dir.xz;
      float sunSide = pow(max(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 4.0);

      // Far range: tall, pale, hazy
      float farTop = 0.018 + ridge(dxz, 3.2, 11.0) * 0.085;
      vec3 farCol = mix(uHorizon, mix(uMid, vec3(0.45, 0.5, 0.75), 0.35 + uDusk * 0.3), 0.42);
      farCol += uSunColor * sunSide * 0.08;
      float farMask = 1.0 - smoothstep(farTop - 0.0015, farTop + 0.0015, h);
      float farHaze = smoothstep(farTop, -0.01, h);
      col = mix(col, mix(farCol, uHorizon, farHaze * 0.55), farMask);

      // Near range: lower, a touch darker & cooler
      float nearTop = 0.008 + ridge(dxz, 5.5, 37.0) * 0.05;
      vec3 nearCol = mix(uHorizon, mix(uZenith, vec3(0.3, 0.32, 0.55), 0.3 + uDusk * 0.35), 0.5);
      nearCol += uSunColor * sunSide * 0.06;
      float nearMask = 1.0 - smoothstep(nearTop - 0.0012, nearTop + 0.0012, h);
      float nearHaze = smoothstep(nearTop, -0.01, h);
      col = mix(col, mix(nearCol, uHorizon, nearHaze * 0.5), nearMask);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const GROUND_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    // Subtle rolling hills on the right sakura meadow side (x > 6.5)
    float hillMask = smoothstep(6.0, 28.0, wp.x);
    float hills = (sin(wp.z * 0.045) * 1.4 + cos(wp.x * 0.08 + wp.z * 0.03) * 0.9) * hillMask;
    wp.y += hills;
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GROUND_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uWaterDeep;
  uniform vec3 uWaterShallow;
  uniform vec3 uHorizon;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uTrainPos;
  uniform vec3 uFogColor;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = vWorldPos.xz;
    // Shoreline curves organically along x ~ 5.5 + wave
    float shoreLine = 5.2 + sin(p.y * 0.04) * 2.2 + cos(p.y * 0.09) * 0.9;
    float landBlend = smoothstep(shoreLine - 1.2, shoreLine + 1.8, p.x);

    // === 1. SHIMMERING COASTAL SHALLOW SEA (left side) ===
    float w1 = sin(p.x * 0.5 + uTime * 1.0) * cos(p.y * 0.35 - uTime * 0.8);
    float w2 = sin((p.x + p.y) * 0.25 - uTime * 0.6);
    float ripple = (w1 + w2 * 0.6) * 0.032;

    float distToTrain = length(p - uTrainPos.xz);
    float wake = sin(distToTrain * 2.4 - uTime * 4.2) * exp(-distToTrain * 0.14) * 0.07;

    vec3 normal = normalize(vec3(
      (cos(p.x * 0.5 + uTime * 1.0) * 0.032) + wake * 0.4,
      1.0,
      (sin(p.y * 0.35 - uTime * 0.8) * 0.032) + wake * 0.4
    ));
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.8);

    vec3 waterCol = mix(uWaterDeep, uWaterShallow, clamp(0.45 + ripple * 2.5 + fresnel * 0.5, 0.0, 1.0));
    waterCol = mix(waterCol, uHorizon, fresnel * 0.65);

    vec3 refl = reflect(-viewDir, normal);
    float sunSpec = pow(max(dot(refl, normalize(uSunDir)), 0.0), 42.0);
    waterCol += uSunColor * sunSpec * 0.9;

    // Gentle white shore foam where water meets the green meadow
    float foamBand = smoothstep(shoreLine - 1.5, shoreLine, p.x) * (1.0 - smoothstep(shoreLine, shoreLine + 1.1, p.x));
    waterCol = mix(waterCol, vec3(0.95, 0.99, 1.0), foamBand * 0.48);

    // === 2. SUNLIT SPRING SAKURA MEADOW (right side) ===
    float grassTex = noise(p * 0.55) * 0.6 + noise(p * 1.9) * 0.4;
    float windWave = sin(p.x * 0.35 + p.y * 0.25 - uTime * 1.8) * 0.5 + 0.5;
    vec3 grassDeep = vec3(0.32, 0.64, 0.21);
    vec3 grassBright = vec3(0.62, 0.88, 0.31);
    vec3 grassSun = vec3(0.75, 0.94, 0.42);
    vec3 meadowCol = mix(grassDeep, grassBright, clamp(grassTex * 0.85 + 0.15, 0.0, 1.0));
    meadowCol = mix(meadowCol, grassSun, windWave * 0.25);

    // Soft dappled sakura shade under the tree line (x ~ 11..22)
    float shadeBand = smoothstep(10.0, 14.0, p.x) * (1.0 - smoothstep(20.0, 26.0, p.x));
    meadowCol = mix(meadowCol, vec3(0.24, 0.50, 0.26), shadeBand * 0.32 * (1.0 - grassTex * 0.5));

    // Tiny pink fallen petals on the grass
    float petalSpeck = smoothstep(0.84, 0.95, noise(p * 2.8));
    meadowCol = mix(meadowCol, vec3(0.98, 0.72, 0.82), petalSpeck * 0.45);

    vec3 col = mix(waterCol, meadowCol, landBlend);

    // Atmospheric horizon blend
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = smoothstep(75.0, 250.0, dist);
    col = mix(col, uFogColor, fogFactor);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function OceanAndSky({ progressRef, greyboxMode }: OceanAndSkyProps) {
  const { scene } = useThree();
  const paletteRef = useRef(createPaletteTarget());
  const trainPosTmp = useMemo(() => new THREE.Vector3(), []);

  const skyUniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color('#1867c0') },
      uMid: { value: new THREE.Color('#4ea8ef') },
      uHorizon: { value: new THREE.Color('#cde9ff') },
      uSunColor: { value: new THREE.Color('#fffbe6') },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.28, -0.88).normalize() },
      uTime: { value: 0 },
      uDusk: { value: 0 },
    }),
    []
  );

  const groundUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaterDeep: { value: new THREE.Color('#2e88c7') },
      uWaterShallow: { value: new THREE.Color('#7fd1e8') },
      uHorizon: { value: new THREE.Color('#cde9ff') },
      uSunColor: { value: new THREE.Color('#fffbe6') },
      uSunDir: { value: new THREE.Vector3(-0.35, 0.28, -0.88).normalize() },
      uTrainPos: { value: new THREE.Vector3(0, 0, 0) },
      uFogColor: { value: new THREE.Color('#b8e0ff') },
    }),
    []
  );

  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = progressRef.current;
    const pal = interpolatePalette(p, paletteRef.current);

    const sunElev = THREE.MathUtils.lerp(0.32, 0.14, p);
    const sunX = THREE.MathUtils.lerp(-0.28, -0.45, p);
    skyUniforms.uSunDir.value.set(sunX, sunElev, -0.88).normalize();
    groundUniforms.uSunDir.value.copy(skyUniforms.uSunDir.value);

    skyUniforms.uZenith.value.copy(pal.zenith);
    skyUniforms.uMid.value.copy(pal.mid);
    skyUniforms.uHorizon.value.copy(pal.horizon);
    skyUniforms.uSunColor.value.copy(pal.sun);
    skyUniforms.uTime.value = t;
    skyUniforms.uDusk.value = THREE.MathUtils.smoothstep(p, 0.55, 1.0);

    const trainT = getTrainTFromProgress(p);
    trackCurve.getPointAt(trainT, trainPosTmp);

    groundUniforms.uTime.value = t;
    groundUniforms.uWaterDeep.value.copy(pal.waterDeep);
    groundUniforms.uWaterShallow.value.copy(pal.waterShallow);
    groundUniforms.uHorizon.value.copy(pal.horizon);
    groundUniforms.uSunColor.value.copy(pal.sun);
    groundUniforms.uFogColor.value.copy(pal.fog);
    groundUniforms.uTrainPos.value.copy(trainPosTmp);

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(pal.fog);
    }

    if (dirLightRef.current) {
      dirLightRef.current.color.copy(pal.sun);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(2.3, 1.75, p);
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(pal.horizon);
      hemiLightRef.current.groundColor.set('#5fa843');
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#b8e0ff', greyboxMode ? 0.002 : 0.0046]} />

      <hemisphereLight ref={hemiLightRef} intensity={1.25} color="#cde9ff" groundColor="#5fa843" />
      <directionalLight
        ref={dirLightRef}
        position={[-40, 32, -110]}
        intensity={2.2}
        color="#fffbe6"
      />
      <ambientLight intensity={0.55} color="#eef7ff" />

      {/* Vivid Anime Sky Dome */}
      <mesh position={[0, 0, -100]} renderOrder={-2}>
        <sphereGeometry args={[360, 32, 24]} />
        {greyboxMode ? (
          <meshBasicMaterial color="#1f4c8f" side={THREE.BackSide} />
        ) : (
          <shaderMaterial
            vertexShader={SKY_VERTEX}
            fragmentShader={SKY_FRAGMENT}
            uniforms={skyUniforms}
            side={THREE.BackSide}
            depthWrite={false}
          />
        )}
      </mesh>

      {/* Sunlit Meadow & Coastal Shallow Sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -105]}>
        <planeGeometry args={[520, 520, 72, 72]} />
        {greyboxMode ? (
          <meshStandardMaterial color="#3c7a48" roughness={0.7} />
        ) : (
          <shaderMaterial
            vertexShader={GROUND_VERTEX}
            fragmentShader={GROUND_FRAGMENT}
            uniforms={groundUniforms}
          />
        )}
      </mesh>
    </>
  );
}
