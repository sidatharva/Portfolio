import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  FileText,
  Maximize2,
  Minimize2,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Stamp,
  TrainFront,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PORTFOLIO_DATA } from '../config/portfolio';
import { WAYPOINTS } from '../config/waypoints';


// Fullscreen helpers with the webkit-prefixed fallback that Safari on iPad/macOS still needs
type WebkitDocument = Document & {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };

const fullscreenSupported =
  typeof document !== 'undefined' &&
  Boolean(document.fullscreenEnabled || (document as WebkitDocument).webkitFullscreenEnabled);

function getFullscreenElement(): Element | null {
  return document.fullscreenElement ?? (document as WebkitDocument).webkitFullscreenElement ?? null;
}

function toggleFullscreen() {
  const doc = document as WebkitDocument;
  const root = document.documentElement as WebkitElement;
  try {
    if (!getFullscreenElement()) {
      if (root.requestFullscreen) void root.requestFullscreen().catch(() => {});
      else void root.webkitRequestFullscreen?.();
    } else if (document.exitFullscreen) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void doc.webkitExitFullscreen?.();
    }
  } catch {
    // Fullscreen can be refused (e.g. inside an iframe); the page keeps working normally
  }
}

interface TopHudBarProps {
  activeIndex: number;
  visitedCount: number;
  editMode: boolean;
  plainView: boolean;
  liteMode: boolean;
  greyboxMode: boolean;
  soundOn: boolean;
  webglSupported: boolean;
  onOpenPass: () => void;
  onOpenUploader: () => void;
  onTogglePlainView: () => void;
  onToggleLiteMode: () => void;
  onToggleGreybox: () => void;
  onToggleSound: () => void;
}

export function TopHudBar({
  activeIndex,
  visitedCount,
  editMode,
  plainView,
  liteMode,
  greyboxMode,
  soundOn,
  webglSupported,
  onOpenPass,
  onOpenUploader,
  onTogglePlainView,
  onToggleLiteMode,
  onToggleGreybox,
  onToggleSound,
}: TopHudBarProps) {
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const activeStation = WAYPOINTS[activeIndex] ?? WAYPOINTS[0];

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(getFullscreenElement()));
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    toggleFullscreen();
  }, []);

  // "F" toggles fullscreen (Esc already exits it natively)
  useEffect(() => {
    if (plainView || !fullscreenSupported) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'f' && e.key !== 'F') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      toggleFullscreen();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [plainView]);

  return (
    <header className="fixed top-0 right-0 left-0 z-40 flex items-start justify-between gap-2 px-4 py-3 sm:px-6 pointer-events-none">
      {/* Left Minimal Identity Pill */}
      <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/25 bg-[#0c1428]/88 px-3.5 py-1.5 shadow-lg">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pink-400/25 text-pink-200">
          <TrainFront className="h-3.5 w-3.5" />
        </span>
        <div className="leading-tight">
          <p className="text-xs font-bold tracking-wide text-amber-50">
            {PORTFOLIO_DATA.owner.fullName}
          </p>
          <p className="font-mono-ticket text-[10px] text-pink-200/80">
            {activeStation.code} • {activeStation.sectionLabel}
          </p>
        </div>
      </div>

      {/* Right Clean Action Bar + Collapsible Options Console */}
      <div className="pointer-events-auto relative flex items-center gap-2">
        {!plainView && fullscreenSupported && (
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen (F or Esc)' : 'Fullscreen (F)'}
            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-[#0c1428]/88 p-2 text-amber-100 shadow-lg transition hover:bg-[#13203d] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-pink-200" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-pink-200" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onTogglePlainView}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-lg transition cursor-pointer ${
            plainView
              ? 'border-amber-300 bg-amber-400 text-[#141b2d]'
              : 'border-white/25 bg-[#0c1428]/88 text-amber-50 hover:bg-[#13203d]'
          }`}
        >
          <FileText className="h-3.5 w-3.5 text-amber-300" />
          <span>{plainView ? 'Back to 3D' : 'Resume'}</span>
        </button>

        <button
          type="button"
          onClick={() => setConsoleOpen((o) => !o)}
          aria-expanded={consoleOpen}
          title="Open display and audio options"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg transition cursor-pointer ${
            consoleOpen
              ? 'border-pink-300/60 bg-pink-400/25 text-pink-100'
              : 'border-white/25 bg-[#0c1428]/88 text-amber-100 hover:bg-[#13203d]'
          }`}
        >
          {consoleOpen ? (
            <X className="h-3.5 w-3.5" />
          ) : (
            <SlidersHorizontal className="h-3.5 w-3.5 text-pink-200" />
          )}
          <span className="hidden sm:inline">Menu</span>
        </button>

        {consoleOpen && (
          <div className="absolute top-12 right-0 w-64 rounded-2xl border border-white/20 bg-[#0b1326]/95 p-3.5 text-amber-50 shadow-2xl">
            <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-mono-ticket text-[10px] tracking-widest text-pink-200 uppercase">
                Options
              </span>
              <span className="font-mono-ticket text-[10px] text-amber-200/65">
                ← / → / Scroll
              </span>
            </div>

            <div className="space-y-1.5">
              {!plainView && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenPass();
                    setConsoleOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-white/10 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Stamp className="h-3.5 w-3.5 text-amber-300" />
                    Profile Card
                  </span>
                  <span className="rounded bg-amber-400/20 px-1.5 py-0.5 font-mono-ticket text-[10px] text-amber-200">
                    {visitedCount}/{WAYPOINTS.length}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleSound}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-white/10 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {soundOn ? (
                    <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-amber-100/60" />
                  )}
                  Ambient Chimes
                </span>
                <span className="font-mono-ticket text-[10px] text-amber-200/80">
                  {soundOn ? 'ON' : 'OFF'}
                </span>
              </button>

              {!plainView && webglSupported && (
                <button
                  type="button"
                  onClick={onToggleLiteMode}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-white/10 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                    Render Mode
                  </span>
                  <span className="font-mono-ticket text-[10px] text-sky-200">
                    {liteMode ? '2D LITE' : '3D WEBGL'}
                  </span>
                </button>
              )}

              {/* Authoring & Debug tools only visible locally or with ?edit */}
              {editMode && (
                <>
                  <div className="my-1 border-t border-white/10 pt-1" />
                  <button
                    type="button"
                    onClick={() => {
                      onOpenUploader();
                      setConsoleOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-white/10 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Plus className="h-3.5 w-3.5 text-emerald-300" />
                      Upload Project
                    </span>
                    <span className="font-mono-ticket text-[10px] text-emerald-300/80">DEV</span>
                  </button>

                  {!plainView && !liteMode && webglSupported && (
                    <button
                      type="button"
                      onClick={onToggleGreybox}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-white/10 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Box className="h-3.5 w-3.5 text-purple-300" />
                        Spline Greybox
                      </span>
                      <span className="font-mono-ticket text-[10px] text-purple-200">
                        {greyboxMode ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
