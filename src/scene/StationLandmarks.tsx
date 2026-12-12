import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { WAYPOINTS } from '../config/waypoints';

interface StationLandmarksProps {
  greyboxMode: boolean;
  onSelectStation: (index: number) => void;
}

function PlatformPilings({ width = 8, depth = 11 }: { width?: number; depth?: number }) {
  const hw = width / 2 - 0.7;
  const hd = depth / 2 - 0.8;
  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
    [-hw, 0],
    [hw, 0],
  ];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[Math.max(width, depth) * 0.48, Math.max(width, depth) * 0.56, 32]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.25} />
      </mesh>
      {corners.map(([x, z], i) => (
        <mesh key={i} position={[x, 0.25, z]}>
          <cylinderGeometry args={[0.16, 0.22, 1.3, 8]} />
          <meshStandardMaterial color="#3c2a21" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function PaperLantern({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.34, 10]} />
        <meshStandardMaterial
          color="#ffb570"
          emissive="#ff8c42"
          emissiveIntensity={2.8}
          toneMapped={false}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.09, 0.17, 0.05, 10]} />
        <meshStandardMaterial color="#2b211f" />
      </mesh>
    </group>
  );
}

function GreyboxLandmark({
  position,
  color,
  onClick,
}: {
  position: [number, number, number];
  color: string;
  onClick: () => void;
}) {
  return (
    <group position={position} onClick={onClick}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[7, 1.0, 9]} />
        <meshStandardMaterial color="#475569" wireframe />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[3.5, 3.0, 3.5]} />
        <meshStandardMaterial color={color} wireframe />
      </mesh>
    </group>
  );
}

/** STN-00: Departure Pier */
function DeparturePier({ onClick }: { onClick: () => void }) {
  return (
    <group onClick={onClick}>
      <PlatformPilings width={7.2} depth={11} />
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[7.2, 0.28, 11]} />
        <meshStandardMaterial color="#6d4c3d" roughness={0.85} />
      </mesh>
      <mesh position={[1.4, 2.0, -1.2]}>
        <boxGeometry args={[0.18, 2.4, 0.18]} />
        <meshStandardMaterial color="#3d2c24" />
      </mesh>
      <mesh position={[1.4, 2.0, 2.2]}>
        <boxGeometry args={[0.18, 2.4, 0.18]} />
        <meshStandardMaterial color="#3d2c24" />
      </mesh>
      <mesh position={[1.0, 3.25, 0.5]} rotation={[0, 0, -0.14]}>
        <boxGeometry args={[2.8, 0.16, 4.6]} />
        <meshStandardMaterial color="#354f52" roughness={0.7} />
      </mesh>
      <mesh position={[-1.9, 1.8, 0.5]}>
        <boxGeometry args={[0.1, 1.8, 0.1]} />
        <meshStandardMaterial color="#2b2d42" />
      </mesh>
      <mesh position={[-1.9, 2.35, 0.5]}>
        <boxGeometry args={[0.16, 0.65, 2.1]} />
        <meshStandardMaterial color="#f5ebe0" emissive="#ffd8a8" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0.8, 1.05, 0.5]}>
        <boxGeometry args={[0.75, 0.22, 2.4]} />
        <meshStandardMaterial color="#8d5b4c" />
      </mesh>
      <mesh position={[-0.6, 1.32, -3.2]}>
        <cylinderGeometry args={[0.25, 0.25, 1.0, 10]} />
        <meshStandardMaterial color="#b5383b" roughness={0.45} />
      </mesh>
      <PaperLantern position={[-2.4, 2.2, 4.2]} />
      <PaperLantern position={[-2.4, 2.2, -3.8]} />
    </group>
  );
}

/** STN-01: Open-Front Blossom Pavilion (Camera enters courtyard facing interior!) */
function LanternPavilion({ onClick }: { onClick: () => void }) {
  return (
    <group onClick={onClick}>
      <PlatformPilings width={9.5} depth={11.0} />
      {/* Wooden Courtyard Deck */}
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[9.5, 0.34, 11.0]} />
        <meshStandardMaterial color="#6d4c3d" roughness={0.85} />
      </mesh>
      {/* Open-Front Pavilion Pillars (front -X completely open to walk inside) */}
      {[
        [-1.8, -2.4],
        [-1.8, 2.4],
        [2.6, -2.4],
        [2.6, 2.4],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 2.1, pz]}>
          <cylinderGeometry args={[0.14, 0.16, 2.6, 8]} />
          <meshStandardMaterial color="#4a3228" />
        </mesh>
      ))}
      {/* Glowing Back Shoji Wall */}
      <mesh position={[2.6, 2.05, 0]}>
        <boxGeometry args={[0.14, 2.3, 4.8]} />
        <meshStandardMaterial color="#fff3cc" emissive="#ffb74d" emissiveIntensity={2.0} toneMapped={false} />
      </mesh>
      {/* Interior Tatami Mat & Low Tea Table */}
      <mesh position={[0.5, 0.94, 0]}>
        <boxGeometry args={[3.6, 0.12, 3.8]} />
        <meshStandardMaterial color="#a3b18a" roughness={0.9} />
      </mesh>
      <mesh position={[0.6, 1.25, 0]}>
        <boxGeometry args={[1.1, 0.14, 1.6]} />
        <meshStandardMaterial color="#583101" roughness={0.75} />
      </mesh>
      {/* Pagoda Roof Overhead */}
      <mesh position={[0.4, 3.95, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.6, 1.65, 4]} />
        <meshStandardMaterial color="#2f3e46" roughness={0.6} />
      </mesh>
      {/* Stylized Sakura Tree on Deck */}
      <group position={[1.4, 0.9, -3.9]}>
        <mesh position={[0, 1.1, 0]} rotation={[0.12, 0, -0.1]}>
          <cylinderGeometry args={[0.16, 0.28, 2.4, 7]} />
          <meshStandardMaterial color="#4a3228" roughness={0.9} />
        </mesh>
        <mesh position={[0.25, 2.45, 0.1]}>
          <dodecahedronGeometry args={[1.45, 1]} />
          <meshStandardMaterial color="#f9b4c7" emissive="#f472b6" emissiveIntensity={0.2} roughness={0.8} />
        </mesh>
        <mesh position={[-0.75, 2.1, -0.35]}>
          <dodecahedronGeometry args={[1.05, 1]} />
          <meshStandardMaterial color="#ffd6e2" emissive="#fbcfe8" emissiveIntensity={0.2} roughness={0.8} />
        </mesh>
      </group>
      <PaperLantern position={[-2.0, 2.5, -2.5]} />
      <PaperLantern position={[-2.0, 2.5, 2.5]} />
    </group>
  );
}

/** STN-02: Open-Bay Meadow Workshop (Projects) */
function CoastalWorkshop({ onClick }: { onClick: () => void }) {
  const turbineRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (turbineRef.current) {
      turbineRef.current.rotation.z += delta * 1.6;
    }
  });

  return (
    <group onClick={onClick}>
      <PlatformPilings width={9.2} depth={11.5} />
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[9.2, 0.35, 11.5]} />
        <meshStandardMaterial color="#4a4e5a" roughness={0.75} metalness={0.2} />
      </mesh>
      {/* Open-Front Workshop Bay (pillars + back wall + side walls) */}
      <mesh position={[2.8, 2.25, -0.4]}>
        <boxGeometry args={[0.25, 2.8, 5.4]} />
        <meshStandardMaterial color="#b55d4c" roughness={0.65} />
      </mesh>
      <mesh position={[0.8, 2.25, -3.1]}>
        <boxGeometry args={[4.2, 2.8, 0.25]} />
        <meshStandardMaterial color="#b55d4c" roughness={0.65} />
      </mesh>
      {/* Glowing Blueprint Display inside Open Bay */}
      <mesh position={[2.55, 2.15, -0.4]}>
        <boxGeometry args={[0.1, 1.4, 3.6]} />
        <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={2.4} toneMapped={false} />
      </mesh>
      {/* Workbench inside Bay */}
      <mesh position={[0.9, 1.32, -0.4]}>
        <boxGeometry args={[1.2, 0.85, 2.6]} />
        <meshStandardMaterial color="#8d5b4c" roughness={0.8} />
      </mesh>
      {/* Roof */}
      <mesh position={[0.8, 4.15, -0.4]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[4.2, 1.4, 4]} />
        <meshStandardMaterial color="#334155" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* Smokestack */}
      <mesh position={[2.2, 4.2, -2.5]}>
        <cylinderGeometry args={[0.32, 0.42, 4.4, 10]} />
        <meshStandardMaterial color="#2b2d42" metalness={0.5} roughness={0.5} />
      </mesh>
      {/* Wind Turbine Mast */}
      <mesh position={[-1.6, 3.2, 3.2]}>
        <cylinderGeometry args={[0.12, 0.18, 4.8, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.6} />
      </mesh>
      <group ref={turbineRef} position={[-1.6, 5.4, 3.2]}>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI) / 2]} position={[0, 0, 0.18]}>
            <boxGeometry args={[0.24, 2.2, 0.06]} />
            <meshStandardMaterial color="#f5e6cc" />
          </mesh>
        ))}
      </group>
      <mesh position={[-1.6, 1.35, -3.4]}>
        <boxGeometry args={[1.1, 0.9, 1.1]} />
        <meshStandardMaterial color="#9c6644" roughness={0.85} />
      </mesh>
    </group>
  );
}

/** STN-03: Springtime Viaduct Arch & Clocktower (Experience) */
function ClockworkViaduct({ onClick }: { onClick: () => void }) {
  const handRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (handRef.current) {
      handRef.current.rotation.z -= delta * 0.55;
    }
  });

  return (
    <group onClick={onClick}>
      <PlatformPilings width={8.6} depth={12} />
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[8.6, 0.5, 12]} />
        <meshStandardMaterial color="#8d8278" roughness={0.85} />
      </mesh>
      {/* Clocktower set neatly at back-center so camera enters under archway */}
      <mesh position={[1.4, 3.5, -0.5]}>
        <boxGeometry args={[2.6, 5.0, 2.8]} />
        <meshStandardMaterial color="#e5ded5" roughness={0.75} />
      </mesh>
      <mesh position={[1.4, 6.8, -0.5]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[2.3, 1.8, 4]} />
        <meshStandardMaterial color="#3d5a80" roughness={0.5} />
      </mesh>
      {/* Glowing Brass Clock Face facing -X (toward entering camera!) */}
      <mesh position={[0.02, 4.65, -0.5]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.92, 0.92, 0.14, 20]} />
        <meshStandardMaterial color="#fff3b0" emissive="#fbbf24" emissiveIntensity={2.2} toneMapped={false} />
      </mesh>
      <mesh ref={handRef} position={[-0.08, 4.65, -0.5]}>
        <boxGeometry args={[0.08, 0.72, 0.08]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {/* Arched Entrance Pillars */}
      {[-2.4, 2.4].map((zPos, i) => (
        <mesh key={i} position={[-2.2, 2.6, zPos]}>
          <cylinderGeometry args={[0.24, 0.28, 3.6, 10]} />
          <meshStandardMaterial color="#d6ccc2" />
        </mesh>
      ))}
      <mesh position={[-2.2, 4.5, 0]}>
        <boxGeometry args={[0.45, 0.45, 5.4]} />
        <meshStandardMaterial color="#b08968" />
      </mesh>
    </group>
  );
}

/** STN-04: Sakura Torii Shrine (rotated to face -X so camera glides straight through!) */
function ToriiShrine({ onClick }: { onClick: () => void }) {
  return (
    <group onClick={onClick} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[8.0, 0.45, 8.6]} />
        <meshStandardMaterial color="#6b7280" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[6.2, 0.35, 6.6]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.88} />
      </mesh>
      {/* Iconic Crimson Torii Gate */}
      <group position={[0, 0.9, -0.8]}>
        <mesh position={[-1.95, 2.2, 0]}>
          <cylinderGeometry args={[0.24, 0.3, 4.6, 12]} />
          <meshStandardMaterial color="#c93b3b" roughness={0.45} />
        </mesh>
        <mesh position={[1.95, 2.2, 0]}>
          <cylinderGeometry args={[0.24, 0.3, 4.6, 12]} />
          <meshStandardMaterial color="#c93b3b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 3.55, 0]}>
          <boxGeometry args={[5.1, 0.32, 0.28]} />
          <meshStandardMaterial color="#c93b3b" roughness={0.45} />
        </mesh>
        <mesh position={[0, 4.45, 0]}>
          <boxGeometry args={[6.2, 0.42, 0.48]} />
          <meshStandardMaterial color="#a82c2c" roughness={0.45} />
        </mesh>
        <mesh position={[0, 4.72, 0]}>
          <boxGeometry args={[6.4, 0.16, 0.56]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      </group>
      {/* Glowing Shrine Altar behind Torii */}
      <mesh position={[0, 1.65, 2.2]}>
        <boxGeometry args={[2.2, 1.5, 1.4]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.75, 2.2]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.9, 1.0, 4]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Stone Lanterns */}
      {[-2.4, 2.4].map((x, idx) => (
        <group key={idx} position={[x, 1.0, -2.5]}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.16, 0.24, 0.9, 6]} />
            <meshStandardMaterial color="#9ca3af" />
          </mesh>
          <mesh position={[0, 1.08, 0]}>
            <boxGeometry args={[0.38, 0.38, 0.38]} />
            <meshStandardMaterial color="#ffe599" emissive="#ffb347" emissiveIntensity={2.8} toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.42, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.42, 0.32, 4]} />
            <meshStandardMaterial color="#6b7280" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** STN-05: Golden Hour Lighthouse (Contact) */
function TwilightLighthouse({ onClick }: { onClick: () => void }) {
  const beamRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (beamRef.current) {
      beamRef.current.rotation.y += delta * 0.65;
    }
  });

  return (
    <group onClick={onClick}>
      <PlatformPilings width={8.0} depth={10.0} />
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[8.0, 0.36, 10.0]} />
        <meshStandardMaterial color="#6d4c3d" roughness={0.85} />
      </mesh>
      <mesh position={[0.4, 3.6, -0.8]}>
        <cylinderGeometry args={[0.95, 1.45, 5.6, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.65} />
      </mesh>
      <mesh position={[0.4, 4.1, -0.8]}>
        <cylinderGeometry args={[1.09, 1.18, 1.1, 14]} />
        <meshStandardMaterial color="#c93b3b" roughness={0.55} />
      </mesh>
      <mesh position={[0.4, 6.75, -0.8]}>
        <cylinderGeometry args={[0.85, 0.85, 0.95, 12]} />
        <meshStandardMaterial color="#fff3b0" emissive="#ffd27a" emissiveIntensity={3.6} toneMapped={false} />
      </mesh>
      <mesh position={[0.4, 7.6, -0.8]}>
        <coneGeometry args={[1.15, 1.0, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} />
      </mesh>
      <group ref={beamRef} position={[0.4, 6.75, -0.8]}>
        <mesh position={[0, 0, 8.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[3.2, 17, 16, 1, true]} />
          <meshBasicMaterial
            color="#fde68a"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group position={[-2.6, 0.16, 3.2]} rotation={[0, 0.45, 0]}>
        <mesh scale={[1, 0.45, 2.1]}>
          <sphereGeometry args={[0.75, 10, 8]} />
          <meshStandardMaterial color="#7f4f24" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

const GREYBOX_COLORS = ['#f59e0b', '#f472b6', '#38bdf8', '#a78bfa', '#ef4444', '#34d399'];

export function StationLandmarks({ greyboxMode, onSelectStation }: StationLandmarksProps) {
  return (
    <group>
      {WAYPOINTS.map((wp, idx) => {
        const handleClick = () => onSelectStation(idx);

        if (greyboxMode) {
          return (
            <GreyboxLandmark
              key={wp.id}
              position={wp.landmarkPosition}
              color={GREYBOX_COLORS[idx % GREYBOX_COLORS.length]}
              onClick={handleClick}
            />
          );
        }

        return (
          <group key={wp.id} position={wp.landmarkPosition}>
            {wp.id === 'welcome' && <DeparturePier onClick={handleClick} />}
            {wp.id === 'about' && <LanternPavilion onClick={handleClick} />}
            {wp.id === 'projects' && <CoastalWorkshop onClick={handleClick} />}
            {wp.id === 'experience' && <ClockworkViaduct onClick={handleClick} />}
            {wp.id === 'achievements' && <ToriiShrine onClick={handleClick} />}
            {wp.id === 'contact' && <TwilightLighthouse onClick={handleClick} />}
          </group>
        );
      })}
    </group>
  );
}
