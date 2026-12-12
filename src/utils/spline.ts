import * as THREE from 'three';
import { RAILWAY_TRACK_POINTS, WAYPOINTS, type SkyPalette, type StationWaypoint } from '../config/waypoints';

export const trackCurve = new THREE.CatmullRomCurve3(
  RAILWAY_TRACK_POINTS.map((p) => new THREE.Vector3(...p)),
  false,
  'centripetal',
  0.5
);

export const cameraCurve = new THREE.CatmullRomCurve3(
  WAYPOINTS.map((w) => new THREE.Vector3(...w.cameraPosition)),
  false,
  'centripetal',
  0.5
);

export const lookAtCurve = new THREE.CatmullRomCurve3(
  WAYPOINTS.map((w) => new THREE.Vector3(...w.lookAt)),
  false,
  'centripetal',
  0.5
);

/**
 * Share of the first leg (0 → first station) spent on the opening scene: the driver
 * stands on the pier beside the intro card, then walks over and boards the cab.
 * The train only departs once boarding is complete.
 */
export const BOARDING_END = 0.075;

/** 0..1 progress of the driver's boarding animation. */
export function getBoardingProgress(progress: number): number {
  return THREE.MathUtils.clamp(progress / BOARDING_END, 0, 1);
}

/**
 * Which leg of the journey we are on (from station i to i+1) and how far along it (0..1).
 * The first leg starts only after boarding. Shared by the train and the camera so they
 * always agree on where the train is.
 */
export function getJourneySegment(progress: number): { i: number; alpha: number } {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  for (let i = 0; i < WAYPOINTS.length - 1; i++) {
    const start = i === 0 ? WAYPOINTS[0].progress + BOARDING_END : WAYPOINTS[i].progress;
    const end = WAYPOINTS[i + 1].progress;
    if (p <= end) {
      return { i, alpha: THREE.MathUtils.clamp((p - start) / Math.max(0.0001, end - start), 0, 1) };
    }
  }
  return { i: WAYPOINTS.length - 2, alpha: 1 };
}

/**
 * Maps scroll progress (0..1) to a position along the railway track spline.
 * Linear within each leg so a ride across several stops never stalls at the ones in between;
 * departure and braking come from the navigation tween and the progress spring.
 */
export function getTrainTFromProgress(progress: number): number {
  const { i, alpha } = getJourneySegment(progress);
  return THREE.MathUtils.lerp(WAYPOINTS[i].trainT, WAYPOINTS[i + 1].trainT, alpha);
}

/**
 * Critically damped spring (Unity-style SmoothDamp): starts and stops without jerks and
 * settles without the long crawl of plain exponential damping.
 */
export function smoothDamp(
  current: number,
  target: number,
  velocity: { v: number },
  smoothTime: number,
  dt: number
): number {
  const omega = 2 / Math.max(0.0001, smoothTime);
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity.v + omega * change) * dt;
  velocity.v = (velocity.v - omega * temp) * exp;
  let output = target + (change + temp) * exp;
  // Prevent overshoot
  if ((target - current > 0) === (output > target)) {
    output = target;
    velocity.v = 0;
  }
  return output;
}

/**
 * Computes exact world-space position & forward direction (-Z of train) for any trainT,
 * shared identically by SeaTrain and CameraRig so Cab POV is frame-locked.
 */
export function computeTrainPose(
  trainT: number,
  elapsedTime: number,
  outPos: THREE.Vector3,
  outForward: THREE.Vector3,
  phaseOffset = 0
): { bob: number; roll: number } {
  const t = THREE.MathUtils.clamp(trainT, 0.001, 0.999);
  trackCurve.getPointAt(t, outPos);
  trackCurve.getTangentAt(t, outForward).normalize();
  const bob = Math.sin(elapsedTime * 3.2 + phaseOffset) * 0.022;
  const roll = Math.sin(elapsedTime * 1.9 + phaseOffset) * 0.012;
  outPos.y += bob;
  return { bob, roll };
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();

export interface InterpolatedPalette {
  zenith: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  sun: THREE.Color;
  waterDeep: THREE.Color;
  waterShallow: THREE.Color;
  fog: THREE.Color;
}

export function createPaletteTarget(): InterpolatedPalette {
  return {
    zenith: new THREE.Color(),
    mid: new THREE.Color(),
    horizon: new THREE.Color(),
    sun: new THREE.Color(),
    waterDeep: new THREE.Color(),
    waterShallow: new THREE.Color(),
    fog: new THREE.Color(),
  };
}

function lerpHex(out: THREE.Color, aHex: string, bHex: string, t: number) {
  _cA.set(aHex);
  _cB.set(bHex);
  out.copy(_cA).lerp(_cB, t);
}

export function interpolatePalette(progress: number, out: InterpolatedPalette): InterpolatedPalette {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let a: SkyPalette = WAYPOINTS[0].palette;
  let b: SkyPalette = WAYPOINTS[WAYPOINTS.length - 1].palette;
  let alpha = 0;

  for (let i = 0; i < WAYPOINTS.length - 1; i++) {
    const curr = WAYPOINTS[i];
    const next = WAYPOINTS[i + 1];
    if (p >= curr.progress && p <= next.progress) {
      a = curr.palette;
      b = next.palette;
      alpha = (p - curr.progress) / Math.max(0.0001, next.progress - curr.progress);
      break;
    }
  }

  lerpHex(out.zenith, a.zenith, b.zenith, alpha);
  lerpHex(out.mid, a.mid, b.mid, alpha);
  lerpHex(out.horizon, a.horizon, b.horizon, alpha);
  lerpHex(out.sun, a.sun, b.sun, alpha);
  lerpHex(out.waterDeep, a.waterDeep, b.waterDeep, alpha);
  lerpHex(out.waterShallow, a.waterShallow, b.waterShallow, alpha);
  lerpHex(out.fog, a.fog, b.fog, alpha);
  return out;
}

/**
 * Returns the nearest waypoint and a 0..1 visibility strength for its overlay card.
 * Hides smoothly while inside the Cab POV transit between stations so you enjoy the ride!
 */
export function getActiveStation(progress: number): {
  station: StationWaypoint;
  index: number;
  strength: number;
} {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let bestIdx = 0;
  let minDist = Infinity;

  for (let i = 0; i < WAYPOINTS.length; i++) {
    const dist = Math.abs(p - WAYPOINTS[i].progress);
    if (dist < minDist) {
      minDist = dist;
      bestIdx = i;
    }
  }

  const threshold = 0.068;
  const strength = THREE.MathUtils.clamp(1 - minDist / threshold, 0, 1);
  return {
    station: WAYPOINTS[bestIdx],
    index: bestIdx,
    strength: strength * strength * (3 - 2 * strength),
  };
}

/**
 * Checks if WebGL is supported and whether the user prefers reduced motion or a constrained device.
 */
export function detectLitePreference(): {
  webglSupported: boolean;
  suggestLite: boolean;
  reducedMotion: boolean;
  reason: string | null;
} {
  if (typeof window === 'undefined') {
    return { webglSupported: true, suggestLite: false, reducedMotion: false, reason: null };
  }

  let webglSupported = false;
  try {
    const canvas = document.createElement('canvas');
    webglSupported = !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    webglSupported = false;
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;

  if (!webglSupported) {
    return { webglSupported: false, suggestLite: true, reducedMotion, reason: 'WebGL unavailable' };
  }
  if (reducedMotion) {
    return { webglSupported: true, suggestLite: true, reducedMotion: true, reason: 'Reduced motion enabled' };
  }
  if (lowCores) {
    return { webglSupported: true, suggestLite: false, reducedMotion: false, reason: 'Low CPU core count detected' };
  }
  return { webglSupported: true, suggestLite: false, reducedMotion: false, reason: null };
}
