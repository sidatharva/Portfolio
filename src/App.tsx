import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WAYPOINTS } from './config/waypoints';
import { PORTFOLIO_DATA, type ProjectItem } from './config/portfolio';
import { detectLitePreference, getActiveStation } from './utils/spline';
import { useStationNavigator } from './hooks/useStationNavigator';
import {
  fetchGitHubProjects,
  isEditMode,
  loadCustomProjects,
  mergeAllProjects,
  saveCustomProjects,
} from './utils/github';
import { seaAudio } from './utils/audio';
import { TopHudBar } from './components/TopHudBar';
import { RouteMiniMap } from './components/RouteMiniMap';
import { StationOverlay } from './components/StationOverlay';
import { PassengerPassModal } from './components/PassengerPassModal';
import { ProjectUploadModal } from './components/ProjectUploadModal';
import { PlainResumeView } from './components/PlainResumeView';
import { LiteScene2D } from './components/LiteScene2D';
import { WebGLErrorBoundary } from './components/WebGLErrorBoundary';
import { IntroCurtain } from './components/IntroCurtain';

const SeaTrainScene = lazy(() =>
  import('./scene/SeaTrainScene').then((m) => ({ default: m.SeaTrainScene }))
);

function SceneLoadingFallback() {
  return (
    <div className="fixed inset-0 z-0 flex items-center justify-center bg-gradient-to-b from-[#1867c0] via-[#5fb2f2] to-[#74c747]">
      <div className="rounded-2xl border border-white/25 bg-[#0b1326]/85 px-6 py-4 text-center text-white shadow-xl">
        <p className="font-mono-ticket text-xs tracking-widest text-pink-200 uppercase">
          Loading 3D Scene
        </p>
        <p className="mt-1 text-sm text-slate-200">Preparing railway & sakura meadow...</p>
      </div>
    </div>
  );
}

export function App() {
  const envPref = useMemo(() => detectLitePreference(), []);
  const editMode = useMemo(() => isEditMode(), []);
  const [plainView, setPlainView] = useState(false);
  const [liteMode, setLiteMode] = useState(envPref.suggestLite);
  const [greyboxMode, setGreyboxMode] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [uploaderOpen, setUploaderOpen] = useState(false);

  // Hide browser scrollbar chrome in 3D view so the canvas spans edge-to-edge full screen
  useEffect(() => {
    document.documentElement.classList.toggle('scene-fullscreen-fit', !plainView);
    return () => document.documentElement.classList.remove('scene-fullscreen-fit');
  }, [plainView]);

  const [customProjects, setCustomProjects] = useState<ProjectItem[]>(() => loadCustomProjects());
  const [githubProjects, setGithubProjects] = useState<ProjectItem[]>([]);
  const [syncingGitHub, setSyncingGitHub] = useState(false);

  const allProjects = useMemo(
    () => mergeAllProjects(PORTFOLIO_DATA.projects, customProjects, githubProjects),
    [customProjects, githubProjects]
  );

  const handleRefreshGitHub = useCallback(async (force = true) => {
    setSyncingGitHub(true);
    try {
      const repos = await fetchGitHubProjects(PORTFOLIO_DATA.owner.githubUsername, force);
      setGithubProjects(repos);
    } catch {
      // Keep featured projects if offline or rate-limited
    } finally {
      setSyncingGitHub(false);
    }
  }, []);

  useEffect(() => {
    void handleRefreshGitHub(false);
  }, [handleRefreshGitHub]);

  const handleAddCustomProject = useCallback((project: ProjectItem) => {
    setCustomProjects((prev) => {
      const next = [project, ...prev];
      saveCustomProjects(next);
      return next;
    });
  }, []);

  const handleDeleteCustomProject = useCallback((id: string) => {
    setCustomProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveCustomProjects(next);
      return next;
    });
  }, []);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const lastChimeIndexRef = useRef(0);

  const [uiProgress, setUiProgress] = useState(0);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set([WAYPOINTS[0].id]));

  const { station, index: activeIndex, strength } = useMemo(
    () => getActiveStation(uiProgress),
    [uiProgress]
  );

  // Mark station visited & chime on arrival
  useEffect(() => {
    if (strength > 0.72) {
      setVisitedIds((prev) => {
        if (prev.has(station.id)) return prev;
        const next = new Set(prev);
        next.add(station.id);
        return next;
      });
      if (lastChimeIndexRef.current !== activeIndex) {
        lastChimeIndexRef.current = activeIndex;
        seaAudio.playStationChime(activeIndex);
      }
    }
  }, [activeIndex, station.id, strength]);

  // Smooth tweening for 2D Lite Mode when 3D Canvas isn't running CameraRig
  useEffect(() => {
    if (!liteMode || plainView) return;
    let raf = 0;
    const tick = () => {
      const diff = targetProgressRef.current - smoothProgressRef.current;
      if (Math.abs(diff) > 0.0005) {
        smoothProgressRef.current += envPref.reducedMotion ? diff : diff * 0.1;
        setUiProgress(smoothProgressRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [envPref.reducedMotion, liteMode, plainView]);

  // Station-by-station navigation: wheel/swipe/keys/buttons ride to the next stop smoothly
  const { goTo, step, destination } = useStationNavigator({
    mode: plainView ? 'off' : passOpen || uploaderOpen ? 'blocked' : 'active',
    reducedMotion: envPref.reducedMotion,
    targetProgressRef,
    smoothProgressRef,
    onJump: setUiProgress,
  });

  // Stable handler so the memoised 3D scene is not re-rendered on every progress update
  const selectStation = useCallback((idx: number) => goTo(idx), [goTo]);
  // Where the train is heading (while riding) or where it is
  const navIndex = destination ?? activeIndex;
  const stepStation = useCallback((dir: 1 | -1) => step(dir), [step]);

  const handleToggleSound = () => {
    const next = seaAudio.toggle();
    setSoundOn(next);
  };

  return (
    <div className="relative min-h-screen">
      <IntroCurtain />
      <TopHudBar
        activeIndex={activeIndex}
        visitedCount={visitedIds.size}
        editMode={editMode}
        plainView={plainView}
        liteMode={liteMode}
        greyboxMode={greyboxMode}
        soundOn={soundOn}
        webglSupported={envPref.webglSupported}
        onOpenPass={() => setPassOpen(true)}
        onOpenUploader={() => setUploaderOpen(true)}
        onTogglePlainView={() => setPlainView((v) => !v)}
        onToggleLiteMode={() => setLiteMode((v) => !v)}
        onToggleGreybox={() => setGreyboxMode((v) => !v)}
        onToggleSound={handleToggleSound}
      />

      {plainView ? (
        <PlainResumeView
          projects={allProjects}
          editMode={editMode}
          syncingGitHub={syncingGitHub}
          onExitPlainView={() => setPlainView(false)}
          onOpenUploader={() => setUploaderOpen(true)}
          onRefreshGitHub={() => void handleRefreshGitHub(true)}
        />
      ) : (
        <>
          <div style={{ height: '1100vh' }} aria-hidden="true" />

          {liteMode ? (
            <LiteScene2D
              progress={uiProgress}
              activeIndex={activeIndex}
              onSelectStation={selectStation}
            />
          ) : (
            <WebGLErrorBoundary onError={() => setLiteMode(true)}>
              <Suspense fallback={<SceneLoadingFallback />}>
                <SeaTrainScene
                  targetProgressRef={targetProgressRef}
                  smoothProgressRef={smoothProgressRef}
                  greyboxMode={greyboxMode}
                  onProgressTick={setUiProgress}
                  onSelectStation={selectStation}
                />
              </Suspense>
            </WebGLErrorBoundary>
          )}

          <StationOverlay
            station={station}
            stationIndex={activeIndex}
            strength={strength}
            editMode={editMode}
            projects={allProjects}
            syncingGitHub={syncingGitHub}
            onSelectStation={selectStation}
            onStep={stepStation}
            onOpenPlainView={() => setPlainView(true)}
            onOpenUploader={() => setUploaderOpen(true)}
            onRefreshGitHub={() => void handleRefreshGitHub(true)}
            onDeleteCustomProject={handleDeleteCustomProject}
          />

          <RouteMiniMap
            progress={uiProgress}
            activeIndex={navIndex}
            onSelectStation={selectStation}
            onStep={stepStation}
          />

          <PassengerPassModal
            isOpen={passOpen}
            visitedIds={visitedIds}
            onClose={() => setPassOpen(false)}
            onSelectStation={selectStation}
          />
        </>
      )}

      {editMode && (
        <ProjectUploadModal
          isOpen={uploaderOpen}
          customProjects={customProjects}
          onClose={() => setUploaderOpen(false)}
          onAddProject={handleAddCustomProject}
        />
      )}
    </div>
  );
}

export default App;
