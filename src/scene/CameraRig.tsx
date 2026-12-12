import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  getBoardingProgress,
  getJourneySegment,
  getTrainTFromProgress,
  smoothDamp,
  trackCurve,
} from '../utils/spline';
import { WAYPOINTS } from '../config/waypoints';
import { introState } from '../utils/intro';

interface CameraRigProps {
  targetProgressRef: React.MutableRefObject<number>;
  smoothProgressRef: React.MutableRefObject<number>;
  onProgressTick: (smoothP: number) => void;
}

const UP = new THREE.Vector3(0, 1, 0);

/** How quickly the ride catches up with the scroll position (seconds, spring smooth time). */
const PROGRESS_SMOOTH_TIME = 0.28;
/** Progress speed (per second) treated as full cruising speed for the ride sway. */
const CRUISE_SPEED = 0.15;

/** Track frame (no bobbing) so the camera never shakes with the train. */
function trackFrame(t: number, pos: THREE.Vector3, fwd: THREE.Vector3, right: THREE.Vector3) {
  const tc = THREE.MathUtils.clamp(t, 0.001, 0.999);
  trackCurve.getPointAt(tc, pos);
  trackCurve.getTangentAt(tc, fwd).normalize();
  right.crossVectors(fwd, UP).normalize();
}

/**
 * A camera shot expressed relative to the train: polar offset (angle around the train,
 * radius, height) plus a look target in (forward, right, worldY). Moving between two shots
 * orbits *around* the train instead of cutting through it.
 */
interface LocalShot {
  angle: number;
  radius: number;
  height: number;
  look: THREE.Vector3;
}

function shotFromLocal(f: number, r: number, y: number, look: [number, number, number]): LocalShot {
  return { angle: Math.atan2(r, f), radius: Math.hypot(f, r), height: y, look: new THREE.Vector3(...look) };
}

const MAX_BEHIND_ANGLE = (135 * Math.PI) / 180;
const MIN_HEIGHT = 4.6;
const MIN_RADIUS = 10.5;

/**
 * Opening shot: front-left of the cab, low, framing the driver standing on the pier
 * (right of frame) so the intro card sits beside him on the left.
 * Its look target is the cab, where he ends up once boarded.
 */
const INTRO_SHOT = shotFromLocal(6.2, -5.0, 2.1, [1.6, 0.2, 1.9]);
/** While he is still on the pier, the camera looks at him instead. */
const DRIVER_LOOK = new THREE.Vector3(0.4, -0.6, 1.7);

const LOCAL_SHOTS: LocalShot[] = (() => {
  const pos = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const d = new THREE.Vector3();
  return WAYPOINTS.map((wp, idx) => {
    if (idx === 0) return INTRO_SHOT;
    trackFrame(wp.trainT, pos, fwd, right);
    d.set(...wp.cameraPosition).sub(pos);
    const f = d.dot(fwd);
    const r = d.dot(right);
    d.set(...wp.lookAt).sub(pos);
    return {
      // Keep the camera beside the train (never directly behind it, where the second carriage sits)
      angle: THREE.MathUtils.clamp(Math.atan2(r, f), -MAX_BEHIND_ANGLE, MAX_BEHIND_ANGLE * -0.15),
      radius: Math.max(Math.hypot(f, r), MIN_RADIUS),
      height: Math.max(wp.cameraPosition[1], MIN_HEIGHT),
      look: new THREE.Vector3(d.dot(fwd), d.dot(right), wp.lookAt[1]),
    };
  });
})();

function shortestAngleDelta(a: number, b: number) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Pure ride pose for a given (smoothed) progress: where the camera sits and what it looks at,
 * before mouse parallax / intro sweep. Also returns how far into a journey leg we are (travel).
 */
const _pos = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _lookLocal = new THREE.Vector3();

export function computeRidePose(
  p: number,
  outCam: THREE.Vector3,
  outLook: THREE.Vector3,
  outRight?: THREE.Vector3
): { travel: number } {
  trackFrame(getTrainTFromProgress(p), _pos, _fwd, _right);
  const { i, alpha } = getJourneySegment(p);
  const a = LOCAL_SHOTS[i];
  const b = LOCAL_SHOTS[i + 1];
  // Gentle smoothstep: navigation already eases, so a steeper curve would bunch the swing mid-leg
  const e = alpha * alpha * (3 - 2 * alpha);
  // 0 at stations, 1 mid-journey; flat at both ends so passing a station at speed has no kink
  const travel = Math.sin(Math.PI * alpha) ** 2;

  // Orbit smoothly from shot A to shot B, easing out a little wider while travelling
  const angle = a.angle + shortestAngleDelta(a.angle, b.angle) * e;
  const radius = THREE.MathUtils.lerp(a.radius, b.radius, e) + travel * 3.2;
  const height = THREE.MathUtils.lerp(a.height, b.height, e) + travel * 1.4;
  outCam
    .copy(_pos)
    .addScaledVector(_fwd, Math.cos(angle) * radius)
    .addScaledVector(_right, Math.sin(angle) * radius);
  outCam.y = height;

  // Look target: blend station framings; mid-journey the aim settles on the lead car so the
  // train always stays in frame. Before departure it follows the boarding driver.
  _lookLocal.lerpVectors(a.look, b.look, e);
  _lookLocal.x = _lookLocal.x * (1 - travel * 0.5) + travel * 1.5;
  _lookLocal.y *= 1 - travel * 0.9;
  if (i === 0 && alpha === 0) {
    const boarding = getBoardingProgress(p);
    _lookLocal.lerpVectors(DRIVER_LOOK, a.look, boarding * boarding * (3 - 2 * boarding));
  }
  outLook.copy(_pos).addScaledVector(_fwd, _lookLocal.x).addScaledVector(_right, _lookLocal.y);
  outLook.y = _lookLocal.z;
  if (outRight) outRight.copy(_right);
  return { travel };
}

/**
 * One continuous follow camera. It opens on the driver, watches him board, then rides
 * alongside the train for the whole journey, orbiting smoothly from one station's framing
 * to the next and easing a little wider while travelling.
 */
export function CameraRig({ targetProgressRef, smoothProgressRef, onProgressTick }: CameraRigProps) {
  const { camera } = useThree();
  const right = useMemo(() => new THREE.Vector3(), []);
  const camTarget = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const progressVelocity = useRef({ v: 0 });
  const smoothLook = useRef<THREE.Vector3 | null>(null);
  const smoothMouse = useRef({ x: 0, y: 0 });
  const swayRef = useRef(0);
  const lastEmitValue = useRef(-1);
  const lastEmitTime = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const clock = state.clock.elapsedTime;

    // Critically damped spring towards the scroll target: smooth departure, no long crawl
    smoothProgressRef.current = THREE.MathUtils.clamp(
      smoothDamp(smoothProgressRef.current, targetProgressRef.current, progressVelocity.current, PROGRESS_SMOOTH_TIME, dt),
      0,
      1
    );
    const p = smoothProgressRef.current;

    const { travel } = computeRidePose(p, camTarget, lookTarget, right);

    // 4. Subtle mouse parallax (sideways along the train's right axis)
    smoothMouse.current.x = THREE.MathUtils.damp(smoothMouse.current.x, state.pointer.x * 0.35, 3.5, dt);
    smoothMouse.current.y = THREE.MathUtils.damp(smoothMouse.current.y, state.pointer.y * 0.18, 3.5, dt);
    camera.position.copy(camTarget).addScaledVector(right, smoothMouse.current.x);
    camera.position.y += smoothMouse.current.y;

    // Gentle ride sway that grows with the train's speed and settles when it stops
    swayRef.current = THREE.MathUtils.damp(
      swayRef.current,
      Math.min(1, Math.abs(progressVelocity.current.v) / CRUISE_SPEED),
      4,
      dt
    );
    const sway = swayRef.current;
    camera.position.y += Math.sin(clock * 6.3) * 0.035 * sway;
    camera.position.addScaledVector(right, Math.sin(clock * 2.7) * 0.05 * sway);

    // 5. Opening sweep: start high above the sea and glide down once the ticket curtain lifts
    const introT = introState.startAt ? Math.min(1, (performance.now() - introState.startAt) / 3200) : 0;
    const k = Math.pow(1 - introT, 3);
    if (k > 0.0001) {
      camera.position.y += k * 40;
      camera.position.z += k * 25;
    }

    // Light filtering only: the targets are already smooth, so heavy smoothing would just lag
    if (!smoothLook.current) smoothLook.current = lookTarget.clone();
    smoothLook.current.lerp(lookTarget, 1 - Math.exp(-14 * dt));
    camera.lookAt(smoothLook.current);
    camera.rotateZ(Math.sin(clock * 1.9) * 0.006 * sway);

    // Slightly wider lens while moving for a sense of speed
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = 46 + travel * 4;
      if (Math.abs(camera.fov - targetFov) > 0.02) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 3, dt);
        camera.updateProjectionMatrix();
      }
    }

    // Throttle React HUD updates (~20 Hz max)
    const diff = Math.abs(p - lastEmitValue.current);
    if (
      (diff > 0.003 && (clock - lastEmitTime.current > 0.048 || diff > 0.02)) ||
      (diff > 0.0002 && Math.abs(targetProgressRef.current - p) < 0.0005)
    ) {
      lastEmitValue.current = p;
      lastEmitTime.current = clock;
      onProgressTick(p);
    }
  });

  return null;
}
