import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { computeTrainPose, getTrainTFromProgress } from '../utils/spline';

interface SeaTrainProps {
  progressRef: React.MutableRefObject<number>;
  greyboxMode: boolean;
}

const WINDOW_OFFSETS = [-0.65, 0.25, 1.15, 2.0];

/**
 * Stylized low-poly anime Driver (Atharva) seated cleanly inside the front cab.
 */
function StylizedDriver() {
  return (
    <group position={[-0.34, 1.26, -1.48]}>
      {/* Driver Seat */}
      <mesh position={[0, 0.14, 0.14]}>
        <boxGeometry args={[0.42, 0.56, 0.12]} />
        <meshStandardMaterial color="#3b2621" roughness={0.8} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[0.38, 0.46, 0.24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} />
      </mesh>
      {/* Collar Accent */}
      <mesh position={[0, 0.53, -0.02]}>
        <boxGeometry args={[0.28, 0.08, 0.24]} />
        <meshStandardMaterial color="#f9a8d4" roughness={0.6} />
      </mesh>
      {/* Arms reaching forward toward the brass controls */}
      <mesh position={[0.2, 0.34, -0.18]} rotation={[0.55, 0, 0]}>
        <boxGeometry args={[0.1, 0.34, 0.1]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.2, 0.34, -0.18]} rotation={[0.55, 0, 0]}>
        <boxGeometry args={[0.1, 0.34, 0.1]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.17, 14, 14]} />
        <meshStandardMaterial color="#f7d1b5" roughness={0.65} />
      </mesh>
      {/* Hair */}
      <mesh position={[0, 0.76, 0.04]}>
        <sphereGeometry args={[0.175, 12, 12]} />
        <meshStandardMaterial color="#1f1b24" roughness={0.8} />
      </mesh>
      {/* Driver Cap */}
      <mesh position={[0, 0.87, -0.02]}>
        <cylinderGeometry args={[0.18, 0.16, 0.1, 14]} />
        <meshStandardMaterial color="#1e3a5f" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.83, -0.16]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[0.24, 0.03, 0.12]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 0.88, -0.18]}>
        <boxGeometry args={[0.06, 0.04, 0.02]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

function TrainCar({
  isLead,
  greyboxMode,
  wheelsRef,
  wheelOffset,
}: {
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
          <StylizedDriver />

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
      <group ref={leadRef}>
        <TrainCar isLead={true} greyboxMode={greyboxMode} wheelsRef={wheelsRef} wheelOffset={0} />
      </group>
      <group ref={trailRef}>
        <TrainCar isLead={false} greyboxMode={greyboxMode} wheelsRef={wheelsRef} wheelOffset={4} />
      </group>
    </group>
  );
}
