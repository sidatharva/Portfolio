import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { computeTrainPose, getBoardingProgress, getTrainTFromProgress, trackCurve } from '../utils/spline';
import { WAYPOINTS } from '../config/waypoints';

interface SeaTrainProps {
  progressRef: React.MutableRefObject<number>;
  greyboxMode: boolean;
}

const WINDOW_OFFSETS = [-0.65, 0.25, 1.15, 2.0];

const smooth = (x: number) => {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
};
/** Local 0..1 progress of a phase that runs from `start` to `end` of the boarding timeline. */
const phase = (b: number, start: number, end: number) => THREE.MathUtils.clamp((b - start) / (end - start), 0, 1);

// Driver keyframes in lead-car space (X = right, Y = up, Z = towards the back of the train).
// Positions are the driver's hip; feet are 0.5 below.
const STAND_POS = new THREE.Vector3(-1.75, 1.41, -0.9); // on the boarding pier, beside the intro card
const DOOR_OUT = new THREE.Vector3(-1.1, 1.41, -0.55); // at the cab's open side
const DOOR_IN = new THREE.Vector3(-0.42, 1.75, -0.55); // stepped up onto the cab floor
const ABOVE_SEAT = new THREE.Vector3(-0.34, 1.75, -1.5);
const SEAT_POS = new THREE.Vector3(-0.34, 1.4, -1.5);
// Facing angles (rotation about Y; 0 = facing the front of the train)
const YAW_TO_CAMERA = 0.55;
const YAW_TO_TRAIN = -Math.PI / 2;
const YAW_FORWARD = 0;

/**
 * Stylized low-poly anime Driver (Atharva). At the intro he stands on the pier and waves;
 * as the visitor starts the journey he walks over, climbs into the cab and takes his seat.
 */
function StylizedDriver({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const rootRef = useRef<THREE.Group>(null);
  const legL = useRef<THREE.Group>(null);
  const legR = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const root = rootRef.current;
    if (!root || !legL.current || !legR.current || !armL.current || !armR.current) return;
    const b = getBoardingProgress(progressRef.current);
    const time = state.clock.elapsedTime;

    const turn = smooth(phase(b, 0.0, 0.15)); // turn from the camera to the train
    const walk = phase(b, 0.15, 0.45); // walk along the pier to the cab
    const hop = phase(b, 0.45, 0.65); // step up into the cab
    const settle = smooth(phase(b, 0.65, 0.82)); // turn to the controls
    const sit = smooth(phase(b, 0.82, 1.0)); // sit down

    // Position
    if (b < 0.45) {
      tmp.lerpVectors(STAND_POS, DOOR_OUT, smooth(walk));
      tmp.y += Math.abs(Math.sin(walk * Math.PI * 4)) * 0.035; // walking bob
    } else if (b < 0.65) {
      tmp.lerpVectors(DOOR_OUT, DOOR_IN, smooth(hop));
      tmp.y += Math.sin(hop * Math.PI) * 0.3; // little hop over the sill
    } else if (b < 0.82) {
      tmp.lerpVectors(DOOR_IN, ABOVE_SEAT, settle);
    } else {
      tmp.lerpVectors(ABOVE_SEAT, SEAT_POS, sit);
    }
    root.position.copy(tmp);

    // Facing
    root.rotation.y =
      b < 0.65
        ? THREE.MathUtils.lerp(YAW_TO_CAMERA, YAW_TO_TRAIN, turn)
        : THREE.MathUtils.lerp(YAW_TO_TRAIN, YAW_FORWARD, settle);

    // Legs: swing while walking/stepping, fold forward when seated
    const stride = b < 0.45 ? Math.sin(walk * Math.PI * 4) * 0.5 : b < 0.82 ? Math.sin(hop * Math.PI) * 0.6 : 0;
    const seated = sit * (Math.PI / 2);
    legL.current.rotation.x = stride + seated;
    legR.current.rotation.x = -stride + seated;

    // Arms: wave hello at the start, swing while walking, reach for the controls once seated
    const wave = 1 - smooth(phase(b, 0.0, 0.1));
    armR.current.rotation.z = wave * (2.5 + Math.sin(time * 6) * 0.35);
    armR.current.rotation.x = (1 - wave) * (-stride * 0.6) + sit * 1.0;
    armL.current.rotation.x = stride * 0.6 * (1 - sit) + sit * 1.0;
  });

  return (
    <group ref={rootRef} position={STAND_POS.toArray()}>
      {/* Legs (pivot at the hip) */}
      {[
        { ref: legL, x: -0.1 },
        { ref: legR, x: 0.1 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0, 0]}>
          <mesh position={[0, -0.24, 0]}>
            <boxGeometry args={[0.13, 0.46, 0.14]} />
            <meshStandardMaterial color="#172033" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.47, -0.04]}>
            <boxGeometry args={[0.14, 0.07, 0.22]} />
            <meshStandardMaterial color="#0b0f19" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* Torso */}
      <mesh position={[0, 0.22, 0]}>
        <boxGeometry args={[0.38, 0.46, 0.24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} />
      </mesh>
      {/* Collar Accent */}
      <mesh position={[0, 0.43, -0.02]}>
        <boxGeometry args={[0.28, 0.08, 0.24]} />
        <meshStandardMaterial color="#f9a8d4" roughness={0.6} />
      </mesh>
      {/* Arms (pivot at the shoulder) */}
      {[
        { ref: armL, x: -0.24 },
        { ref: armR, x: 0.24 },
      ].map(({ ref, x }) => (
        <group key={x} ref={ref} position={[x, 0.42, 0]}>
          <mesh position={[0, -0.17, 0]}>
            <boxGeometry args={[0.1, 0.34, 0.1]} />
            <meshStandardMaterial color="#1e293b" />
          </mesh>
          <mesh position={[0, -0.36, 0]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color="#f7d1b5" roughness={0.65} />
          </mesh>
        </group>
      ))}
      {/* Head */}
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.17, 14, 14]} />
        <meshStandardMaterial color="#f7d1b5" roughness={0.65} />
      </mesh>
      {/* Hair */}
      <mesh position={[0, 0.66, 0.04]}>
        <sphereGeometry args={[0.175, 12, 12]} />
        <meshStandardMaterial color="#1f1b24" roughness={0.8} />
      </mesh>
      {/* Driver Cap */}
      <mesh position={[0, 0.77, -0.02]}>
        <cylinderGeometry args={[0.18, 0.16, 0.1, 14]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.73, -0.16]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.24, 0.03, 0.12]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 0.78, -0.18]}>
        <boxGeometry args={[0.06, 0.04, 0.02]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Driver's seat, fixed in the cab. */
function DriverSeat() {
  return (
    <mesh position={[-0.34, 1.4, -1.32]}>
      <boxGeometry args={[0.42, 0.56, 0.12]} />
      <meshStandardMaterial color="#3b2621" roughness={0.8} />
    </mesh>
  );
}

/**
 * Small wooden boarding pier beside the cab at the opening stop, where the driver waits.
 * Uses the same axes as the train cars (X = right of the train, Z = towards the back).
 */
function BoardingPier() {
  const { position, rotationY } = useMemo(() => {
    const t = THREE.MathUtils.clamp(WAYPOINTS[0].trainT, 0.001, 0.999);
    const p = trackCurve.getPointAt(t);
    const f = trackCurve.getTangentAt(t).normalize();
    return { position: [p.x, 0, p.z] as [number, number, number], rotationY: Math.atan2(-f.x, -f.z) };
  }, []);

  const wood = '#7a5232';
  const woodDark = '#5b3a22';
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Deck (top at y = 1.05) */}
      <mesh position={[-1.75, 1.0, -0.6]}>
        <boxGeometry args={[1.35, 0.1, 4.4]} />
        <meshStandardMaterial color={wood} roughness={0.85} />
      </mesh>
      {/* Plank seams */}
      {[-2.3, -1.6, -0.9, -0.2, 0.5, 1.2].map((z) => (
        <mesh key={z} position={[-1.75, 1.052, z]}>
          <boxGeometry args={[1.34, 0.01, 0.03]} />
          <meshStandardMaterial color={woodDark} roughness={0.9} />
        </mesh>
      ))}
      {/* Posts down into the water */}
      {[-2.6, -0.6, 1.4].flatMap((z) =>
        [-1.15, -2.35].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 0.35, z]}>
            <boxGeometry args={[0.14, 1.4, 0.14]} />
            <meshStandardMaterial color={woodDark} roughness={0.9} />
          </mesh>
        ))
      )}
      {/* Outer railing */}
      {[-2.6, -0.6, 1.4].map((z) => (
        <mesh key={z} position={[-2.38, 1.35, z]}>
          <boxGeometry args={[0.07, 0.6, 0.07]} />
          <meshStandardMaterial color={woodDark} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[-2.38, 1.62, -0.6]}>
        <boxGeometry args={[0.06, 0.06, 4.1]} />
        <meshStandardMaterial color={wood} roughness={0.85} />
      </mesh>
      {/* Warm lantern at the end of the pier */}
      <mesh position={[-2.3, 1.75, 1.4]}>
        <boxGeometry args={[0.06, 1.4, 0.06]} />
        <meshStandardMaterial color="#2b211f" />
      </mesh>
      <mesh position={[-2.3, 2.5, 1.4]}>
        <boxGeometry args={[0.2, 0.26, 0.2]} />
        <meshStandardMaterial color="#ffe3a3" emissive="#ffb347" emissiveIntensity={3} toneMapped={false} />
      </mesh>
    </group>
  );
}

function TrainCar({
  isLead,
  greyboxMode,
  wheelsRef,
  wheelOffset,
  progressRef,
}: {
  progressRef: React.MutableRefObject<number>;
  isLead: boolean;
  greyboxMode: boolean;
  wheelsRef: React.MutableRefObject<THREE.Mesh[]>;
  wheelOffset: number;
}) {
  if (greyboxMode) {
    return (
      <group>
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[1.65, 1.8, 5.2]} />
          <meshStandardMaterial color={isLead ? '#f59e0b' : '#fb923c'} wireframe />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      {/* Undercarriage / Chassis */}
      <mesh position={[0, 0.36, 0]}>
        <boxGeometry args={[1.62, 0.24, 5.25]} />
        <meshStandardMaterial color="#1e2230" metalness={0.5} roughness={0.6} />
      </mesh>

      {/* Lower Crimson-Terracotta Livery */}
      <mesh position={[0, 0.82, 0]}>
        <boxGeometry args={[1.68, 0.78, 5.15]} />
        <meshStandardMaterial color="#a8383b" roughness={0.45} metalness={0.1} />
      </mesh>

      {/* Brass Beltline Trim */}
      <mesh position={[0, 1.23, 0]}>
        <boxGeometry args={[1.72, 0.07, 5.2]} />
        <meshStandardMaterial color="#e0b25c" metalness={0.6} roughness={0.3} />
      </mesh>

      {/* High Curved Roof (bottom at y=2.36 so Cab Camera at y=1.92 never clips!) */}
      <mesh position={[0, 2.54, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.28]}>
        <cylinderGeometry args={[0.9, 0.9, 5.2, 12]} />
        <meshStandardMaterial color="#4b5162" roughness={0.65} />
      </mesh>

      {isLead ? (
        /* Hollow Panoramic Cab + Passenger Body */
        <group>
          {/* Interior Floor */}
          <mesh position={[0, 1.22, 0]}>
            <boxGeometry args={[1.56, 0.06, 5.05]} />
            <meshStandardMaterial color="#4a3525" roughness={0.85} />
          </mesh>
          {/* Rear Bulkhead Wall */}
          <mesh position={[0, 1.82, 2.5]}>
            <boxGeometry args={[1.64, 1.12, 0.1]} />
            <meshStandardMaterial color="#f5e6cc" roughness={0.55} />
          </mesh>
          {/* Side Walls (wide open glass cab) */}
          {[-0.78, 0.78].map((xSide, idx) => (
            <group key={idx}>
              <mesh position={[xSide, 1.32, 0]}>
                <boxGeometry args={[0.08, 0.18, 5.08]} />
                <meshStandardMaterial color="#f5e6cc" roughness={0.55} />
              </mesh>
              <mesh position={[xSide, 2.34, 0]}>
                <boxGeometry args={[0.08, 0.14, 5.08]} />
                <meshStandardMaterial color="#f5e6cc" roughness={0.55} />
              </mesh>
              {/* Slim Front Corner Pillar */}
              <mesh position={[xSide, 1.82, -2.5]}>
                <boxGeometry args={[0.08, 1.04, 0.08]} />
                <meshStandardMaterial color="#f5e6cc" roughness={0.55} />
              </mesh>
              {/* Mid & Rear Pillars */}
              {[-0.95, 0.0, 0.95, 1.85].map((zPil, k) => (
                <mesh key={k} position={[xSide, 1.82, zPil]}>
                  <boxGeometry args={[0.08, 0.92, 0.16]} />
                  <meshStandardMaterial color="#f5e6cc" roughness={0.55} />
                </mesh>
              ))}
            </group>
          ))}

          {/* Clear Panoramic Front Windshield */}
          <mesh position={[0, 1.82, -2.52]}>
            <boxGeometry args={[1.48, 0.96, 0.02]} />
            <meshStandardMaterial
              color="#e0f2fe"
              transparent
              opacity={0.1}
              depthWrite={false}
            />
          </mesh>

          {/* Driver Control Console & Glowing Gauges */}
          <mesh position={[0, 1.42, -2.14]}>
            <boxGeometry args={[1.42, 0.34, 0.42]} />
            <meshStandardMaterial color="#2b211f" roughness={0.7} />
          </mesh>
          <mesh position={[-0.25, 1.61, -2.04]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[0.42, 0.12, 0.06]} />
            <meshStandardMaterial
              color="#7dd3fc"
              emissive="#38bdf8"
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0.08, 1.68, -2.02]} rotation={[0.3, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.22, 8]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.2} />
          </mesh>

          {/* Warm Cab Lighting so Driver is clearly lit */}
          <pointLight position={[0.1, 2.15, -1.65]} intensity={2.4} distance={5.0} color="#ffe3b3" />

          {/* Driver Character (Atharva) */}
          <DriverSeat />
          <StylizedDriver progressRef={progressRef} />

          {/* Brass Headlamp mounted above windshield */}
          <mesh position={[0, 2.42, -2.62]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.16, 0.16, 12]} />
            <meshStandardMaterial color="#d4a048" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 2.42, -2.71]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial
              color="#fff6cc"
              emissive="#ffd275"
              emissiveIntensity={3.5}
              toneMapped={false}
            />
          </mesh>
          {/* Roof Pantograph */}
          <group position={[0, 2.74, 0.7]}>
            <mesh position={[0, 0.35, 0]} rotation={[0.35, 0, 0]}>
              <boxGeometry args={[0.06, 0.85, 0.06]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <boxGeometry args={[0.95, 0.05, 0.14]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        </group>
      ) : (
        /* Trailing Passenger Car */
        <group>
          <mesh position={[0, 1.82, 0]}>
            <boxGeometry args={[1.64, 1.08, 5.08]} />
            <meshStandardMaterial color="#f5e6cc" roughness={0.55} />
          </mesh>
          {[-1.55, ...WINDOW_OFFSETS].map((zPos, i) => (
            <group key={i}>
              <mesh position={[0.83, 1.78, zPos]}>
                <boxGeometry args={[0.04, 0.56, 0.56]} />
                <meshStandardMaterial
                  color="#ffe9a3"
                  emissive="#ffb347"
                  emissiveIntensity={2.6}
                  toneMapped={false}
                  roughness={0.2}
                />
              </mesh>
              <mesh position={[-0.83, 1.78, zPos]}>
                <boxGeometry args={[0.04, 0.56, 0.56]} />
                <meshStandardMaterial
                  color="#ffe9a3"
                  emissive="#ffb347"
                  emissiveIntensity={2.6}
                  toneMapped={false}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Wheel Bogies */}
      {[-1.75, 1.75].map((zOff, idx) => (
        <group key={idx} position={[0, 0.18, zOff]}>
          {[-0.58, 0.58].map((xOff, j) => (
            <mesh
              key={j}
              ref={(el) => {
                if (el) wheelsRef.current[wheelOffset + idx * 2 + j] = el;
              }}
              position={[xOff, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <cylinderGeometry args={[0.18, 0.18, 0.08, 12]} />
              <meshStandardMaterial color="#2b2d42" metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function SeaTrain({ progressRef, greyboxMode }: SeaTrainProps) {
  const leadRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<THREE.Mesh[]>([]);
  const prevT = useRef(0);

  const posTmp = useMemo(() => new THREE.Vector3(), []);
  const tanTmp = useMemo(() => new THREE.Vector3(), []);
  const lookTmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const tClock = state.clock.getElapsedTime();
    const leadT = getTrainTFromProgress(progressRef.current);
    const trailT = Math.max(0.002, leadT - 0.025);
    const speed = (leadT - prevT.current) * 60;
    prevT.current = leadT;

    if (leadRef.current) {
      const { roll } = computeTrainPose(leadT, tClock, posTmp, tanTmp, 0);
      leadRef.current.position.copy(posTmp);
      lookTmp.copy(posTmp).sub(tanTmp);
      leadRef.current.lookAt(lookTmp.x, posTmp.y, lookTmp.z);
      leadRef.current.rotateZ(roll);
    }

    if (trailRef.current) {
      const { roll } = computeTrainPose(trailT, tClock, posTmp, tanTmp, -0.8);
      trailRef.current.position.copy(posTmp);
      lookTmp.copy(posTmp).sub(tanTmp);
      trailRef.current.lookAt(lookTmp.x, posTmp.y, lookTmp.z);
      trailRef.current.rotateZ(roll);
    }

    for (let i = 0; i < wheelsRef.current.length; i++) {
      const w = wheelsRef.current[i];
      if (w) {
        w.rotation.x += speed * 0.55;
      }
    }
  });

  return (
    <group>
      {!greyboxMode && <BoardingPier />}
      <group ref={leadRef}>
        <TrainCar isLead={true} greyboxMode={greyboxMode} wheelsRef={wheelsRef} wheelOffset={0} progressRef={progressRef} />
      </group>
      <group ref={trailRef}>
        <TrainCar isLead={false} greyboxMode={greyboxMode} wheelsRef={wheelsRef} wheelOffset={4} progressRef={progressRef} />
      </group>
    </group>
  );
}
