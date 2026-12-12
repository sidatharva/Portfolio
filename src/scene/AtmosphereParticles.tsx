import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface AtmosphereParticlesProps {
  greyboxMode: boolean;
}

const PETAL_COUNT = 220;
const CLOUD_COUNT = 34;
const SAKURA_TREE_COUNT = 36;
const FLOWER_COUNT = 240;

export function AtmosphereParticles({ greyboxMode }: AtmosphereParticlesProps) {
  const petalRef = useRef<THREE.InstancedMesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const cloudRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyMainRef = useRef<THREE.InstancedMesh>(null);
  const canopyTopRef = useRef<THREE.InstancedMesh>(null);
  const flowerRef = useRef<THREE.InstancedMesh>(null);
  const mountainRef = useRef<THREE.InstancedMesh>(null);

  const petalSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < PETAL_COUNT; i++) {
      arr.push({
        x: -14 + ((i * 19.7) % 52),
        y: 0.5 + ((i * 11.3) % 11),
        z: 20 - ((i * 17.3) % 245),
        fallSpeed: 0.45 + (i % 6) * 0.12,
        driftSpeed: 0.8 + (i % 5) * 0.25,
        phase: i * 0.91,
        scale: 0.08 + (i % 4) * 0.03,
      });
    }
    return arr;
  }, []);

  const cloudSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      arr.push({
        x: side * (36 + (i % 5) * 18),
        y: 19 + (i % 6) * 4.2,
        z: 25 - i * 8.5,
        sx: 8.5 + (i % 4) * 4.2,
        sy: 3.2 + (i % 3) * 1.4,
        sz: 6.0 + (i % 3) * 2.5,
      });
    }
    return arr;
  }, []);

  const treeSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < SAKURA_TREE_COUNT; i++) {
      // Line the sakura avenue along the sunlit green meadow (x = 12..34)
      const z = 14 - i * 6.8;
      const lane = i % 3;
      const x = 13.5 + lane * 6.2 + Math.sin(i * 2.3) * 2.2;
      const scale = 0.85 + (i % 4) * 0.18;
      arr.push({ x, z, scale, rot: (i * 1.37) % Math.PI });
    }
    return arr;
  }, []);

  const flowerSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < FLOWER_COUNT; i++) {
      const z = 18 - (i * 1.02);
      const x = 7.0 + ((i * 7.13) % 24);
      const s = 0.1 + (i % 3) * 0.04;
      arr.push({ x, z, s });
    }
    return arr;
  }, []);

  const mat = useMemo(() => new THREE.Matrix4(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const quat = useMemo(() => new THREE.Quaternion(), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const scl = useMemo(() => new THREE.Vector3(), []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    if (cloudRef.current) {
      cloudSeeds.forEach((c, i) => {
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, (i % 5) * 0.2, 0);
        dummy.scale.set(c.sx, c.sy, c.sz);
        dummy.updateMatrix();
        cloudRef.current!.setMatrixAt(i, dummy.matrix);
      });
      cloudRef.current.instanceMatrix.needsUpdate = true;
    }

    if (trunkRef.current && canopyMainRef.current && canopyTopRef.current) {
      treeSeeds.forEach((tr, i) => {
        const yBase = 0.35;
        dummy.position.set(tr.x, yBase + 1.8 * tr.scale, tr.z);
        dummy.rotation.set(0.04 * Math.sin(i), tr.rot, 0.05 * Math.cos(i));
        dummy.scale.set(tr.scale, tr.scale, tr.scale);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tr.x, yBase + 4.0 * tr.scale, tr.z);
        dummy.rotation.set(0, tr.rot, 0);
        dummy.scale.set(tr.scale * 1.25, tr.scale * 0.95, tr.scale * 1.25);
        dummy.updateMatrix();
        canopyMainRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tr.x + 0.8 * tr.scale, yBase + 4.7 * tr.scale, tr.z - 0.5 * tr.scale);
        dummy.scale.set(tr.scale * 0.95, tr.scale * 0.78, tr.scale * 0.95);
        dummy.updateMatrix();
        canopyTopRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyMainRef.current.instanceMatrix.needsUpdate = true;
      canopyTopRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerRef.current) {
      flowerSeeds.forEach((f, i) => {
        dummy.position.set(f.x, 0.25, f.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(f.s, f.s * 0.45, f.s);
        dummy.updateMatrix();
        flowerRef.current!.setMatrixAt(i, dummy.matrix);
      });
      flowerRef.current.instanceMatrix.needsUpdate = true;
    }

    if (mountainRef.current) {
      for (let i = 0; i < 14; i++) {
        const x = 65 + (i % 3) * 18;
        const z = 40 - i * 24;
        const s = 18 + (i % 4) * 7;
        dummy.position.set(x, 0, z);
        dummy.rotation.set(0, i * 0.5, 0);
        dummy.scale.set(s * 1.5, s * 0.7, s * 1.5);
        dummy.updateMatrix();
        mountainRef.current.setMatrixAt(i, dummy.matrix);
      }
      mountainRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [cloudSeeds, flowerSeeds, treeSeeds]);

  useFrame((state) => {
    if (greyboxMode) return;
    const t = state.clock.getElapsedTime();

    if (petalRef.current) {
      for (let i = 0; i < PETAL_COUNT; i++) {
        const s = petalSeeds[i];
        // Continuous diagonal spring breeze + gentle flutter
        const y = ((s.y - t * s.fallSpeed) % 11 + 11) % 11 + 0.3;
        const x = s.x - ((t * s.driftSpeed + s.phase) % 18) + 9 + Math.sin(t * 1.6 + s.phase) * 0.8;
        pos.set(x, y, s.z + Math.cos(t * 0.9 + s.phase) * 0.6);
        euler.set(t * 1.8 + s.phase, t * 1.3, s.phase);
        quat.setFromEuler(euler);
        scl.set(s.scale, s.scale * 0.25, s.scale * 1.5);
        mat.compose(pos, quat, scl);
        petalRef.current.setMatrixAt(i, mat);
      }
      petalRef.current.instanceMatrix.needsUpdate = true;
    }

    if (cloudGroupRef.current) {
      cloudGroupRef.current.position.x = Math.sin(t * 0.025) * 6.5;
    }
  });

  if (greyboxMode) return null;

  return (
    <group>
      {/* Drifting Pink Sakura Petals */}
      <instancedMesh ref={petalRef} args={[undefined, undefined, PETAL_COUNT]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffc4d6" side={THREE.DoubleSide} transparent opacity={0.92} />
      </instancedMesh>

      {/* Sakura Tree Trunks */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, SAKURA_TREE_COUNT]}>
        <cylinderGeometry args={[0.24, 0.44, 3.8, 7]} />
        <meshStandardMaterial color="#3b2824" roughness={0.92} />
      </instancedMesh>

      {/* Sakura Blossom Canopies (Main & Top Highlight Layer) */}
      <instancedMesh ref={canopyMainRef} args={[undefined, undefined, SAKURA_TREE_COUNT]}>
        <dodecahedronGeometry args={[2.3, 1]} />
        <meshStandardMaterial
          color="#f7abc1"
          emissive="#f472b6"
          emissiveIntensity={0.14}
          roughness={0.82}
        />
      </instancedMesh>
      <instancedMesh ref={canopyTopRef} args={[undefined, undefined, SAKURA_TREE_COUNT]}>
        <dodecahedronGeometry args={[1.9, 1]} />
        <meshStandardMaterial
          color="#ffd8e4"
          emissive="#fbcfe8"
          emissiveIntensity={0.22}
          roughness={0.78}
        />
      </instancedMesh>

      {/* Meadow Wildflowers */}
      <instancedMesh ref={flowerRef} args={[undefined, undefined, FLOWER_COUNT]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#ffb3c6" />
      </instancedMesh>

      {/* Distant Rolling Blue-Green Mountains */}
      <instancedMesh ref={mountainRef} args={[undefined, undefined, 14]}>
        <coneGeometry args={[1, 1.1, 6]} />
        <meshStandardMaterial color="#5c9ead" roughness={0.95} />
      </instancedMesh>

      {/* Bright White Anime Cumulus Clouds */}
      <group ref={cloudGroupRef}>
        <instancedMesh ref={cloudRef} args={[undefined, undefined, CLOUD_COUNT]}>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive="#dbeafe"
            emissiveIntensity={0.28}
            roughness={0.95}
          />
        </instancedMesh>
      </group>
    </group>
  );
}
