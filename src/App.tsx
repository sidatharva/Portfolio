import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WAYPOINTS } from './config/waypoints';
import { PORTFOLIO_DATA, type ProjectItem } from './config/portfolio';
import { detectLitePreference, getActiveStation } from './utils/spline';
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

function getStationIndexFromHash(hash: string): number {
  const clean = hash.replace(/^#/, '').toLowerCase();
  if (!clean) return 0;
  const idx = WAYPOINTS.findIndex(
    (wp) => wp.sectionLabel.toLowerCase() === clean || wp.id.toLowerCase() === clean
  );
  return idx >= 0 ? idx : 0;
}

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
  const tweenRafRef = useRef<number | null>(null);

  const [uiProgress, setUiProgress] = useState(0);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set([WAYPOINTS[0].id]));

  const { station, index: activeIndex, strength } = useMemo(
    () => getActiveStation(uiProgress),
    [uiProgress]
  );

  // Sync URL hash cleanly on arrival at a station without fighting manual scrolling
  useEffect(() => {
    if (plainView || strength < 0.72) return;
    const hash = `#${station.sectionLabel.toLowerCase()}`;
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  }, [plainView, station.sectionLabel, strength]);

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

  // Sync browser scroll with targetProgressRef
  useEffect(() => {
    if (plainView) return;

    const handleScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      targetProgressRef.current = p;
    };

    const cancelAutoTween = () => {
      if (tweenRafRef.current !== null) {
        cancelAnimationFrame(tweenRafRef.current);
        tweenRafRef.current = null;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', cancelAutoTween, { passive: true });
    window.addEventListener('touchstart', cancelAutoTween, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', cancelAutoTween);
      window.removeEventListener('touchstart', cancelAutoTween);
      cancelAutoTween();
    };
  }, [plainView]);

  // Navigate to a station (instant under prefers-reduced-motion, gentle ease-in-out otherwise)
  const handleSelectStation = useCallback(
    (index: number, pushHistory = true) => {
      const wp = WAYPOINTS[index];
      if (!wp) return;
      if (tweenRafRef.current !== null) {
        cancelAnimationFrame(tweenRafRef.current);
        tweenRafRef.current = null;
      }

      if (pushHistory) {
        const nextHash = `#${wp.sectionLabel.toLowerCase()}`;
        if (window.location.hash !== nextHash) {
          window.history.pushState(null, '', nextHash);
        }
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const startY = window.scrollY;
      const endY = wp.progress * maxScroll;

      if (envPref.reducedMotion || Math.abs(endY - startY) < 2) {
        window.scrollTo(0, endY);
        targetProgressRef.current = wp.progress;
        smoothProgressRef.current = wp.progress;
        setUiProgress(wp.progress);
        return;
      }

      const stopsDelta = Math.abs(wp.progress - targetProgressRef.current) / 0.2;
      const duration = Math.min(2800, Math.max(1450, 1450 + (stopsDelta - 1) * 320));
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, startY + (endY - startY) * eased);
        if (t < 1) {
          tweenRafRef.current = requestAnimationFrame(step);
        } else {
          tweenRafRef.current = null;
        }
      };

      tweenRafRef.current = requestAnimationFrame(step);
    },
    [envPref.reducedMotion]
  );

  // Support deep links (#projects, #contact) on load & browser Back/Forward buttons
  useEffect(() => {
    const syncFromHash = () => {
      if (!window.location.hash) return;
      const idx = getStationIndexFromHash(window.location.hash);
      const wp = WAYPOINTS[idx];
      if (!wp) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo(0, wp.progress * maxScroll);
      targetProgressRef.current = wp.progress;
      smoothProgressRef.current = wp.progress;
      setUiProgress(wp.progress);
    };

    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  // Keyboard arrow navigation between stations
  useEffect(() => {
    if (plainView || passOpen || uploaderOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleSelectStation(Math.min(WAYPOINTS.length - 1, activeIndex + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handleSelectStation(Math.max(0, activeIndex - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, handleSelectStation, passOpen, plainView, uploaderOpen]);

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
              onSelectStation={(idx) => handleSelectStation(idx)}
            />
          ) : (
            <WebGLErrorBoundary onError={() => setLiteMode(true)}>
              <Suspense fallback={<SceneLoadingFallback />}>
                <SeaTrainScene
                  targetProgressRef={targetProgressRef}
                  smoothProgressRef={smoothProgressRef}
                  greyboxMode={greyboxMode}
                  onProgressTick={setUiProgress}
                  onSelectStation={(idx) => handleSelectStation(idx)}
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
            onSelectStation={(idx) => handleSelectStation(idx)}
            onOpenPlainView={() => setPlainView(true)}
            onOpenUploader={() => setUploaderOpen(true)}
            onRefreshGitHub={() => void handleRefreshGitHub(true)}
            onDeleteCustomProject={handleDeleteCustomProject}
          />

          <RouteMiniMap
            progress={uiProgress}
            activeIndex={activeIndex}
            onSelectStation={(idx) => handleSelectStation(idx)}
          />

          <PassengerPassModal
            isOpen={passOpen}
            visitedIds={visitedIds}
            onClose={() => setPassOpen(false)}
            onSelectStation={(idx) => handleSelectStation(idx)}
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
