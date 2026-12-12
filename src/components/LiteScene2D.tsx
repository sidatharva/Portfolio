import { WAYPOINTS } from '../config/waypoints';
import { interpolatePalette, createPaletteTarget } from '../utils/spline';

interface LiteScene2DProps {
  progress: number;
  activeIndex: number;
  onSelectStation: (index: number) => void;
}

export function LiteScene2D({ progress, activeIndex, onSelectStation }: LiteScene2DProps) {
  const pal = interpolatePalette(progress, createPaletteTarget());
  const zenith = `#${pal.zenith.getHexString()}`;
  const mid = `#${pal.mid.getHexString()}`;
  const horizon = `#${pal.horizon.getHexString()}`;

  const trainLeftPct = 10 + progress * 76;

  return (
    <div className="fixed inset-0 z-0 overflow-hidden select-none">
      {/* Vivid Azure Sakura Sky */}
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{
          background: `linear-gradient(180deg, ${zenith} 0%, ${mid} 45%, ${horizon} 62%, #74c747 64%, #4f9b32 100%)`,
        }}
      />

      {/* Bright White Anime Cloud Banks */}
      <div className="pointer-events-none absolute top-[18%] left-[8%] h-24 w-64 rounded-full bg-white/85 blur-[2px]" />
      <div className="pointer-events-none absolute top-[14%] right-[12%] h-28 w-72 rounded-full bg-white/90 blur-[2px]" />

      {/* Distant Rolling Green Hills */}
      <div
        className="absolute right-0 left-0 top-[56%] h-20 opacity-85"
        style={{
          background: 'radial-gradient(ellipse at 30% 100%, #5da844 0%, transparent 70%), radial-gradient(ellipse at 75% 100%, #6cb84a 0%, transparent 65%)',
        }}
      />

      {/* Sakura Tree Canopies along Horizon */}
      <div className="absolute right-0 left-0 top-[55%] flex items-end justify-between px-[6%]">
        {WAYPOINTS.map((wp, idx) => (
          <button
            key={wp.id}
            type="button"
            onClick={() => onSelectStation(idx)}
            title={wp.name}
            className={`group flex flex-col items-center transition cursor-pointer ${
              idx === activeIndex ? 'scale-115 opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            <div className="h-9 w-12 rounded-full bg-[#f9b4c7] border-2 border-white/60 shadow-sm" />
            <div className="h-4 w-2 bg-[#4a3228]" />
          </button>
        ))}
      </div>

      {/* Shimmering Coastal Rail Strip */}
      <div className="absolute right-0 left-0 top-[63.5%] h-3 bg-gradient-to-r from-[#58b4e3] via-[#8bd8f2] to-[#58b4e3] opacity-85" />

      {/* Stylized Vintage Train */}
      <div
        className="animate-float-slow absolute top-[57.5%] -translate-x-1/2 transition-all duration-200"
        style={{ left: `${trainLeftPct}%` }}
      >
        <svg width="150" height="46" viewBox="0 0 150 46" fill="none">
          <rect x="4" y="14" width="64" height="22" rx="4" fill="#a8383b" />
          <rect x="4" y="14" width="64" height="10" rx="3" fill="#f5e6cc" />
          <rect x="74" y="12" width="70" height="24" rx="5" fill="#a8383b" />
          <rect x="74" y="12" width="70" height="11" rx="4" fill="#f5e6cc" />
          {[12, 24, 36, 48, 84, 96, 108, 120].map((x) => (
            <rect key={x} x={x} y="16" width="7" height="6" rx="1" fill="#ffd275" />
          ))}
          <circle cx="144" cy="20" r="3" fill="#fff6cc" />
          <path d="M104 12 L110 4 L118 4" stroke="#e2e8f0" strokeWidth="1.8" />
        </svg>
      </div>

      <div className="fixed bottom-4 left-4 z-10 rounded-full border border-white/40 bg-[#0d1528]/75 px-3 py-1 font-mono-ticket text-[10px] text-amber-100">
        2D LITE MODE
      </div>
    </div>
  );
}
