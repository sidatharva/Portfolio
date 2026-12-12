import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

/**
 * Background life for the sea side of the route: a scatter of low-poly islands (one with a
 * lighthouse) and a small flock of gulls that glides alongside the train.
 */

interface IslandSpec {
  position: [number, number, number];
  scale: number;
  trees: number;
  lighthouse?: boolean;
}

const ISLANDS: IslandSpec[] = [
  { position: [-46, 0, -22], scale: 1.0, trees: 2 },
  { position: [-72, 0, -88], scale: 1.6, trees: 3, lighthouse: true },
  { position: [-40, 0, -138], scale: 0.8, trees: 1 },
  { position: [-88, 0, -176], scale: 1.4, trees: 3 },
  { position: [-52, 0, -232], scale: 1.1, trees: 2 },
  { position: [-118, 0, -40], scale: 2.0, trees: 4 },
];

function Island({ position, scale, trees, lighthouse }: IslandSpec) {
  const treeSpots = useMemo(
    () =>
      Array.from({ length: trees }, (_, i) => {
        const a = (i / Math.max(1, trees)) * Math.PI * 2 + scale;
        return [Math.cos(a) * 2.2, Math.sin(a) * 1.6] as [number, number];
      }),
    [trees, scale]
  );

  return (
    <group position={position} scale={scale}>
      {/* Sandy rim */}
      <mesh position={[0, -0.6, 0]} scale={[6.2, 1.4, 4.6]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#e9d3a6" roughness={0.95} flatShading />
      </mesh>
      {/* Grassy hill */}
      <mesh position={[0, 0.2, 0]} scale={[4.8, 2.4, 3.6]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#6fae4f" roughness={0.9} flatShading />
      </mesh>
      {treeSpots.map(([x, z], i) => (
        <group key={i} position={[x, 1.6, z]}>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.15, 0.2, 1.2, 6]} />
            <meshStandardMaterial color="#4a3426" />
          </mesh>
          <mesh position={[0, 1.6, 0]} scale={[1.2, 1, 1.2]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 2 ? '#f3b4c8' : '#4f8f43'} roughness={0.85} flatShading />
          </mesh>
        </group>
      ))}
      {lighthouse && (
        <group position={[1.4, 2.0, -0.6]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.45, 0.65, 3.2, 10]} />
            <meshStandardMaterial color="#f8f5ee" roughness={0.6} />
          </mesh>
          <mesh position={[0, 1.0, 0]}>
            <cylinderGeometry args={[0.6, 0.62, 0.35, 10]} />
            <meshStandardMaterial color="#c2413b" roughness={0.6} />
          </mesh>
          <mesh position={[0, 3.45, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.5, 10]} />
            <meshStandardMaterial color="#fff2c2" emissive="#ffcf70" emissiveIntensity={3.2} toneMapped={false} />
          </mesh>
          <mesh position={[0, 3.95, 0]}>
            <coneGeometry args={[0.55, 0.6, 10]} />
            <meshStandardMaterial color="#c2413b" roughness={0.6} />
          </mesh>
        </group>
      )}
    </group>
  );
}

const BIRD_COUNT = 7;

/** A simple gull: two flat wings that flap around a tiny body. */
function Gull({ index }: { index: number }) {
  const leftWing = useRef<THREE.Mesh>(null);
  const rightWing = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const offset = useMemo(
    () => new THREE.Vector3((index % 3) * 2.2 - 2.2, Math.sin(index * 1.7) * 1.2, Math.floor(index / 3) * 2.4),
    [index]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime + index * 0.37;
    const flap = Math.sin(t * 5.5) * 0.55;
    if (leftWing.current) leftWing.current.rotation.z = flap;
    if (rightWing.current) rightWing.current.rotation.z = -flap;
    if (groupRef.current) {
      groupRef.current.position.set(offset.x, offset.y + Math.sin(t * 0.9) * 0.4, offset.z);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <boxGeometry args={[0.12, 0.1, 0.45]} />
        <meshBasicMaterial color="#f8fafc" />
      </mesh>
      <mesh ref={leftWing} position={[-0.02, 0, 0]}>
        <boxGeometry args={[0.9, 0.02, 0.22]} />
        <meshBasicMaterial color="#e2e8f0" />
      </mesh>
      <mesh ref={rightWing} position={[0.02, 0, 0]}>
        <boxGeometry args={[0.9, 0.02, 0.22]} />
        <meshBasicMaterial color="#e2e8f0" />
      </mesh>
    </group>
  );
}

function GullFlock() {
  const flockRef = useRef<THREE.Group>(null);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const side = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const flock = flockRef.current;
    if (!flock) return;
    const cam = state.camera;
    const t = state.clock.elapsedTime;
    cam.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    side.crossVectors(forward, THREE.Object3D.DEFAULT_UP).normalize();

    // Glide ahead of and above the camera, drifting slowly across the view
    target
      .copy(cam.position)
      .addScaledVector(forward, 38)
      .addScaledVector(side, Math.sin(t * 0.08) * 18 - 6);
    target.y = cam.position.y + 11 + Math.sin(t * 0.3) * 1.5;
    flock.position.lerp(target, 1 - Math.exp(-0.6 * Math.min(delta, 0.05)));
    flock.lookAt(flock.position.x + side.x, flock.position.y, flock.position.z + side.z);
  });

  return (
    <group ref={flockRef} position={[0, 14, -20]}>
      {Array.from({ length: BIRD_COUNT }, (_, i) => (
        <Gull key={i} index={i} />
      ))}
    </group>
  );
}

export function DistantScenery() {
  return (
    <group>
      {ISLANDS.map((spec, i) => (
        <Island key={i} {...spec} />
      ))}
      <GullFlock />
    </group>
  );
}
