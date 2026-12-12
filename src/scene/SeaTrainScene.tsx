import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, SMAA, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { OceanAndSky } from './OceanAndSky';
import { SubmergedRailway } from './SubmergedRailway';
import { SeaTrain } from './SeaTrain';
import { StationLandmarks } from './StationLandmarks';
import { AtmosphereParticles } from './AtmosphereParticles';
import { CameraRig } from './CameraRig';

interface SeaTrainSceneProps {
  targetProgressRef: React.MutableRefObject<number>;
  smoothProgressRef: React.MutableRefObject<number>;
  greyboxMode: boolean;
  onProgressTick: (p: number) => void;
  onSelectStation: (index: number) => void;
}

export function SeaTrainScene({
  targetProgressRef,
  smoothProgressRef,
  greyboxMode,
  onProgressTick,
  onSelectStation,
}: SeaTrainSceneProps) {
  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ fov: 46, near: 0.2, far: 420, position: [-1.6, 2.3, -1.2] }}
        gl={{
          antialias: false,
          powerPreference: 'high-performance',
        }}
      >
        <OceanAndSky progressRef={smoothProgressRef} greyboxMode={greyboxMode} />
        <SubmergedRailway greyboxMode={greyboxMode} />
        <SeaTrain progressRef={smoothProgressRef} greyboxMode={greyboxMode} />
        <StationLandmarks greyboxMode={greyboxMode} onSelectStation={onSelectStation} />
        <AtmosphereParticles greyboxMode={greyboxMode} />
        <CameraRig
          targetProgressRef={targetProgressRef}
          smoothProgressRef={smoothProgressRef}
          onProgressTick={onProgressTick}
        />
        {!greyboxMode && (
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.88} luminanceSmoothing={0.2} />
            <Vignette offset={0.3} darkness={0.5} />
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
            <SMAA />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
