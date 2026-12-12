import { ChevronLeft, ChevronRight } from 'lucide-react';
import { WAYPOINTS } from '../config/waypoints';

interface RouteMiniMapProps {
  progress: number;
  activeIndex: number;
  onSelectStation: (index: number) => void;
  /** Next/previous station, counted from where the train is heading */
  onStep: (dir: 1 | -1) => void;
}

export function RouteMiniMap({ progress, activeIndex, onSelectStation, onStep }: RouteMiniMapProps) {
  return (
    <nav
      aria-label="Station route dock"
      className="fixed bottom-3 left-1/2 z-30 -translate-x-1/2 select-none"
    >
      <div className="flex items-center gap-2 rounded-full border border-white/25 bg-[#0c1428]/88 px-3 py-1.5 shadow-xl">
        <button
          type="button"
          disabled={activeIndex === 0}
          onClick={() => onStep(-1)}
          aria-label="Previous station"
          className="rounded-full p-1 text-amber-100/80 transition hover:bg-white/10 hover:text-amber-50 disabled:opacity-30 cursor-pointer disabled:cursor-default"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-1.5">
          {WAYPOINTS.map((wp, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => onSelectStation(idx)}
                title={`${wp.code}: ${wp.sectionLabel}`}
                className={`group flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-pink-300 font-bold text-[#141b2d]'
                    : 'text-amber-100/70 hover:bg-white/10 hover:text-amber-50'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isActive ? 'bg-[#141b2d]' : 'bg-pink-300/60 group-hover:bg-pink-200'
                  }`}
                />
                <span className={isActive ? 'inline' : 'hidden md:inline'}>{wp.sectionLabel}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline font-mono-ticket text-[10px] text-amber-200/65 pl-1">
          {Math.round(progress * 100)}%
        </span>

        <button
          type="button"
          disabled={activeIndex === WAYPOINTS.length - 1}
          onClick={() => onStep(1)}
          aria-label="Next station"
          className="rounded-full p-1 text-amber-100/80 transition hover:bg-white/10 hover:text-amber-50 disabled:opacity-30 cursor-pointer disabled:cursor-default"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
}
