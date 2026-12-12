import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { WAYPOINTS } from '../config/waypoints';
import { cameraCurve, trackCurve } from '../utils/spline';

interface SubmergedRailwayProps {
  greyboxMode: boolean;
}

const SLEEPER_COUNT = 300;
const POLE_COUNT = 38;
const LANTERN_COUNT = 26;

export function SubmergedRailway({ greyboxMode }: SubmergedRailwayProps) {
  const sleeperRef = useRef<THREE.InstancedMesh>(null);
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const crossbarRef = useRef<THREE.InstancedMesh>(null);
  const lanternPostRef = useRef<THREE.InstancedMesh>(null);
  const lanternGlowRef = useRef<THREE.InstancedMesh>(null);

  // Offset left and right steel rails + overhead catenary wire
  const { leftRailGeo, rightRailGeo, wireGeo } = useMemo(() => {
    const samples = 220;
    const leftPts: THREE.Vector3[] = [];
    const rightPts: THREE.Vector3[] = [];
    const wirePts: THREE.Vector3[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = trackCurve.getPointAt(t);
      const tangent = trackCurve.getTangentAt(t).normalize();
      const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

      leftPts.push(pt.clone().addScaledVector(side, -0.58).setY(0.14));
      rightPts.push(pt.clone().addScaledVector(side, 0.58).setY(0.14));
      // Overhead wire runs along pole side
      wirePts.push(pt.clone().addScaledVector(side, -2.0).setY(4.75));
    }

    const lCurve = new THREE.CatmullRomCurve3(leftPts);
    const rCurve = new THREE.CatmullRomCurve3(rightPts);
    const wCurve = new THREE.CatmullRomCurve3(wirePts);

    return {
      leftRailGeo: new THREE.TubeGeometry(lCurve, 180, 0.055, 6, false),
      rightRailGeo: new THREE.TubeGeometry(rCurve, 180, 0.055, 6, false),
      wireGeo: new THREE.TubeGeometry(wCurve, 160, 0.02, 5, false),
    };
  }, []);

  // Populate InstancedMesh transforms once on mount
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);

    if (sleeperRef.current) {
      for (let i = 0; i < SLEEPER_COUNT; i++) {
        const t = i / (SLEEPER_COUNT - 1);
        const pt = trackCurve.getPointAt(t);
        const tangent = trackCurve.getTangentAt(t).normalize();
        dummy.position.set(pt.x, 0.04, pt.z);
        dummy.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        sleeperRef.current.setMatrixAt(i, dummy.matrix);
      }
      sleeperRef.current.instanceMatrix.needsUpdate = true;
    }

    if (poleRef.current && crossbarRef.current) {
      for (let i = 0; i < POLE_COUNT; i++) {
        const t = (i + 0.5) / POLE_COUNT;
        const pt = trackCurve.getPointAt(t);
        const tangent = trackCurve.getTangentAt(t).normalize();
        const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
        const polePos = pt.clone().addScaledVector(side, -2.45);
        const yaw = Math.atan2(tangent.x, tangent.z);

        dummy.position.set(polePos.x, 2.4, polePos.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poleRef.current.setMatrixAt(i, dummy.matrix);

        // Crossbar extending toward the track
        const barPos = pt.clone().addScaledVector(side, -1.95);
        dummy.position.set(barPos.x, 4.78, barPos.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        crossbarRef.current.setMatrixAt(i, dummy.matrix);
      }
      poleRef.current.instanceMatrix.needsUpdate = true;
      crossbarRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lanternPostRef.current && lanternGlowRef.current) {
      for (let i = 0; i < LANTERN_COUNT; i++) {
        const t = (i + 0.4) / LANTERN_COUNT;
        const pt = trackCurve.getPointAt(t);
        const tangent = trackCurve.getTangentAt(t).normalize();
        const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
        const dir = i % 2 === 0 ? 1 : -1;
        const lPos = pt.clone().addScaledVector(side, dir * (3.6 + (i % 3) * 0.9));

        dummy.position.set(lPos.x, 0.35, lPos.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        lanternPostRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(lPos.x, 0.85, lPos.z);
        dummy.updateMatrix();
        lanternGlowRef.current.setMatrixAt(i, dummy.matrix);
      }
      lanternPostRef.current.instanceMatrix.needsUpdate = true;
      lanternGlowRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  // Subtle lantern bobbing animation via emissive pulse
  const lanternMatRef = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (lanternMatRef.current) {
      lanternMatRef.current.emissiveIntensity =
        2.5 + Math.sin(state.clock.getElapsedTime() * 2.1) * 0.45;
    }
  });

  // Greybox spline debug geometry
  const cameraSplinePoints = useMemo(() => cameraCurve.getPoints(120), []);
  const cameraLineObj = useMemo(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(cameraSplinePoints);
    const mat = new THREE.LineBasicMaterial({ color: '#38bdf8' });
    return new THREE.Line(geo, mat);
  }, [cameraSplinePoints]);

  return (
    <group>
      {/* Left & Right Steel Rails */}
      <mesh geometry={leftRailGeo}>
        <meshStandardMaterial color="#8d99ae" metalness={0.75} roughness={0.35} />
      </mesh>
      <mesh geometry={rightRailGeo}>
        <meshStandardMaterial color="#8d99ae" metalness={0.75} roughness={0.35} />
      </mesh>

      {/* Overhead Catenary Wire */}
      <mesh geometry={wireGeo}>
        <meshBasicMaterial color="#2b2d42" />
      </mesh>

      {/* Instanced Wooden Sleepers */}
      <instancedMesh ref={sleeperRef} args={[undefined, undefined, SLEEPER_COUNT]}>
        <boxGeometry args={[1.65, 0.09, 0.24]} />
        <meshStandardMaterial color={greyboxMode ? '#64748b' : '#4a3525'} roughness={0.88} />
      </instancedMesh>

      {/* Instanced Utility Poles */}
      <instancedMesh ref={poleRef} args={[undefined, undefined, POLE_COUNT]}>
        <cylinderGeometry args={[0.075, 0.11, 5.4, 7]} />
        <meshStandardMaterial color={greyboxMode ? '#475569' : '#3d2c24'} roughness={0.85} />
      </instancedMesh>

      {/* Instanced Pole Crossbars */}
      <instancedMesh ref={crossbarRef} args={[undefined, undefined, POLE_COUNT]}>
        <boxGeometry args={[1.35, 0.07, 0.07]} />
        <meshStandardMaterial color={greyboxMode ? '#94a3b8' : '#2f2420'} roughness={0.8} />
      </instancedMesh>

      {/* Instanced Sea Lantern Posts */}
      <instancedMesh ref={lanternPostRef} args={[undefined, undefined, LANTERN_COUNT]}>
        <cylinderGeometry args={[0.09, 0.14, 0.85, 6]} />
        <meshStandardMaterial color="#2b2d42" roughness={0.7} />
      </instancedMesh>

      {/* Instanced Glowing Sea Lanterns */}
      <instancedMesh ref={lanternGlowRef} args={[undefined, undefined, LANTERN_COUNT]}>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          ref={lanternMatRef}
          color="#ffe082"
          emissive="#ffb347"
          emissiveIntensity={2.6}
          toneMapped={false}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Greybox / Spline Prototype Visualizer */}
      {greyboxMode && (
        <group>
          <primitive object={cameraLineObj} />
          {WAYPOINTS.map((wp) => (
            <group key={wp.id}>
              <mesh position={wp.cameraPosition}>
                <sphereGeometry args={[0.35, 12, 12]} />
                <meshBasicMaterial color="#38bdf8" wireframe />
              </mesh>
              <mesh position={wp.lookAt}>
                <octahedronGeometry args={[0.32, 0]} />
                <meshBasicMaterial color="#f43f5e" wireframe />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
