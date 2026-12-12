import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { getTrainTFromProgress, trackCurve } from '../utils/spline';
import { WAYPOINTS } from '../config/waypoints';
import { introState } from '../utils/intro';

interface CameraRigProps {
  targetProgressRef: React.MutableRefObject<number>;
  smoothProgressRef: React.MutableRefObject<number>;
  onProgressTick: (smoothP: number) => void;
}

const UP = new THREE.Vector3(0, 1, 0);

/** Track frame (no bobbing) so the camera never shakes with the train. */
function trackFrame(t: number, pos: THREE.Vector3, fwd: THREE.Vector3, right: THREE.Vector3) {
  const tc = THREE.MathUtils.clamp(t, 0.001, 0.999);
  trackCurve.getPointAt(tc, pos);
  trackCurve.getTangentAt(tc, fwd).normalize();
  right.crossVectors(fwd, UP).normalize();
}

/**
 * Each station's authored camera/lookAt, re-expressed relative to the train at that stop.
 * Camera offsets are stored in polar form (angle around the train, radius, height) so moving
 * between two stations orbits *around* the train instead of cutting through it.
 */
interface LocalShot {
  angle: number;
  radius: number;
  height: number;
  look: THREE.Vector3; // (forward, right, worldY) in train space
}

const MAX_BEHIND_ANGLE = (135 * Math.PI) / 180;
const MIN_HEIGHT = 4.6;
const MIN_RADIUS = 10.5;

const LOCAL_SHOTS: LocalShot[] = (() => {
  const pos = new THREE.Vector3();
  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const d = new THREE.Vector3();
  return WAYPOINTS.map((wp, idx) => {
    // Intro keeps its close-up of the driver; every other stop gets a roomier side-on shot
    const isIntro = idx === 0;
    trackFrame(wp.trainT, pos, fwd, right);
    d.set(...wp.cameraPosition).sub(pos);
    const f = d.dot(fwd);
    const r = d.dot(right);
    const height = wp.cameraPosition[1];
    d.set(...wp.lookAt).sub(pos);
    return {
      // Keep the camera beside the train (never directly behind it, where the second carriage sits)
      angle: THREE.MathUtils.clamp(Math.atan2(r, f), -MAX_BEHIND_ANGLE, MAX_BEHIND_ANGLE * -0.15),
      radius: isIntro ? Math.hypot(f, r) : Math.max(Math.hypot(f, r), MIN_RADIUS),
      height: isIntro ? height : Math.max(height, MIN_HEIGHT),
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

function segmentAt(p: number): { i: number; alpha: number } {
  for (let i = 0; i < WAYPOINTS.length - 1; i++) {
    const a = WAYPOINTS[i].progress;
    const b = WAYPOINTS[i + 1].progress;
    if (p <= b) return { i, alpha: THREE.MathUtils.clamp((p - a) / Math.max(0.0001, b - a), 0, 1) };
  }
  return { i: WAYPOINTS.length - 2, alpha: 1 };
}

/**
 * One continuous follow camera: it stays with the train the whole ride, orbits smoothly from
 * one station's framing to the next, and eases a little wider while travelling. No cuts into
 * the cab and back, so the view never flips back and forth.
 */
export function CameraRig({ targetProgressRef, smoothProgressRef, onProgressTick }: CameraRigProps) {
  const { camera } = useThree();
  const pos = useMemo(() => new THREE.Vector3(), []);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);
  const camTarget = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const smoothLook = useRef(new THREE.Vector3(...WAYPOINTS[0].lookAt));
  const smoothMouse = useRef({ x: 0, y: 0 });
  const lastEmitValue = useRef(-1);
  const lastEmitTime = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const clock = state.clock.elapsedTime;

    // Calm damped glide towards the scroll target
    smoothProgressRef.current = THREE.MathUtils.clamp(
      THREE.MathUtils.damp(smoothProgressRef.current, targetProgressRef.current, 2.2, dt),
      0,
      1
    );
    const p = smoothProgressRef.current;

    // 1. Where is the train, and which two station shots are we between?
    trackFrame(getTrainTFromProgress(p), pos, fwd, right);
    const { i, alpha } = segmentAt(p);
    const a = LOCAL_SHOTS[i];
    const b = LOCAL_SHOTS[i + 1];
    const e = alpha * alpha * alpha * (alpha * (alpha * 6 - 15) + 10); // smootherstep
    const travel = Math.sin(Math.PI * alpha); // 0 at stations, 1 mid-journey

    // 2. Orbit smoothly from shot A to shot B, easing out a little wider while travelling
    const angle = a.angle + shortestAngleDelta(a.angle, b.angle) * e;
    const radius = THREE.MathUtils.lerp(a.radius, b.radius, e) + travel * 3.2;
    const height = THREE.MathUtils.lerp(a.height, b.height, e) + travel * 1.4;
    camTarget
      .copy(pos)
      .addScaledVector(fwd, Math.cos(angle) * radius)
      .addScaledVector(right, Math.sin(angle) * radius);
    camTarget.y = height;

    // 3. Look target: blend station framings
    // (mid-journey the aim settles on the lead car so the train always stays in frame)
    const lf = THREE.MathUtils.lerp(a.look.x, b.look.x, e) * (1 - travel * 0.5) + travel * 1.5;
    const lr = THREE.MathUtils.lerp(a.look.y, b.look.y, e) * (1 - travel * 0.9);
    lookTarget.copy(pos).addScaledVector(fwd, lf).addScaledVector(right, lr);
    lookTarget.y = THREE.MathUtils.lerp(a.look.z, b.look.z, e);

    // 4. Subtle mouse parallax (sideways along the train's right axis)
    smoothMouse.current.x = THREE.MathUtils.damp(smoothMouse.current.x, state.pointer.x * 0.4, 3.5, dt);
    smoothMouse.current.y = THREE.MathUtils.damp(smoothMouse.current.y, state.pointer.y * 0.2, 3.5, dt);
    camera.position.copy(camTarget).addScaledVector(right, smoothMouse.current.x);
    camera.position.y += smoothMouse.current.y;

    // 5. Opening sweep: start high above the sea and glide down once the ticket curtain lifts
    const introT = introState.startAt ? Math.min(1, (performance.now() - introState.startAt) / 3200) : 0;
    const k = Math.pow(1 - introT, 3);
    if (k > 0.0001) {
      camera.position.y += k * 40;
      camera.position.z += k * 25;
    }

    smoothLook.current.lerp(lookTarget, 1 - Math.exp(-6 * dt));
    camera.lookAt(smoothLook.current);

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
