import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCw, Stamp, TrainFront, X } from 'lucide-react';
import { PORTFOLIO_DATA } from '../config/portfolio';
import { WAYPOINTS } from '../config/waypoints';

interface PassengerPassModalProps {
  isOpen: boolean;
  visitedIds: Set<string>;
  onClose: () => void;
  onSelectStation: (index: number) => void;
}

export function PassengerPassModal({
  isOpen,
  visitedIds,
  onClose,
  onSelectStation,
}: PassengerPassModalProps) {
  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 12 });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060916]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Profile Card"
        tabIndex={-1}
        className="w-full max-w-[440px] outline-none"
        onClick={(e) => e.stopPropagation()}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      >
        <div
          className="relative rounded-2xl border border-amber-300/40 bg-gradient-to-br from-[#f8ecd4] via-[#f2dfc0] to-[#e7cba3] p-6 text-[#2c1e1a] shadow-[0_30px_80px_rgba(0,0,0,0.65)] transition-transform duration-150"
          style={{
            transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          <div className="mb-4 flex items-center justify-between border-b border-dashed border-[#a8383b]/35 pb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#a8383b] text-amber-100">
                <TrainFront className="h-4 w-4" />
              </div>
              <div>
                <p className="font-mono-ticket text-[10px] tracking-[0.2em] text-[#a8383b] uppercase">
                  Profile Card
                </p>
                <h3 className="text-sm font-bold">{PORTFOLIO_DATA.owner.fullName}</h3>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#a8383b]/10 px-2.5 py-1 font-mono-ticket text-[10px] font-bold text-[#a8383b] transition hover:bg-[#a8383b]/20 cursor-pointer"
              >
                <RotateCw className="h-3 w-3" />
                <span>{flipped ? 'STATIONS' : 'PROOF'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close profile card"
                className="rounded-lg p-1.5 text-[#5c4033] transition hover:bg-black/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!flipped ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border-2 border-[#a8383b]/40 bg-[#18223d] font-display text-2xl font-bold text-amber-200 shadow-inner">
                  {PORTFOLIO_DATA.owner.avatarInitials}
                </div>
                <div>
                  <p className="text-xs font-bold text-[#a8383b]">{PORTFOLIO_DATA.owner.role}</p>
                  <p className="mt-0.5 text-xs text-[#5c4033]">
                    ID: <span className="font-mono-ticket">{PORTFOLIO_DATA.owner.passSerial}</span>
                  </p>
                  <p className="mt-1 text-[11px] text-[#6d4c3d]">
                    Jump directly to any section or track visited stops.
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between font-mono-ticket text-[10px] text-[#6d4c3d]">
                  <span>SECTIONS VISITED</span>
                  <span>
                    {visitedIds.size} / {WAYPOINTS.length}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {WAYPOINTS.map((wp, idx) => {
                    const stamped = visitedIds.has(wp.id);
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          onSelectStation(idx);
                          onClose();
                        }}
                        className={`flex flex-col items-center justify-center rounded-xl border p-2.5 text-center transition cursor-pointer ${
                          stamped
                            ? 'border-[#a8383b]/50 bg-[#a8383b]/10 text-[#a8383b]'
                            : 'border-dashed border-[#8d6e63]/40 bg-white/30 text-[#8d6e63] hover:bg-white/50'
                        }`}
                      >
                        <Stamp
                          className={`mb-1 h-4 w-4 ${
                            stamped ? 'text-[#a8383b]' : 'opacity-35'
                          }`}
                        />
                        <span className="font-mono-ticket text-[9px] font-bold">{wp.code}</span>
                        <span className="text-[10px] font-medium leading-tight">
                          {wp.sectionLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="font-mono-ticket text-[10px] tracking-wider text-[#6d4c3d] uppercase">
                Verified Engineering Proof
              </p>
              <div className="space-y-2">
                {PORTFOLIO_DATA.owner.proofPoints.map((pt) => (
                  <div
                    key={pt.label}
                    className="rounded-xl border border-[#a8383b]/20 bg-white/50 p-2.5"
                  >
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#a8383b]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{pt.label}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#3a261f]">{pt.proof}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-dashed border-[#a8383b]/35 bg-white/40 p-3 text-xs text-[#4a3228]">
                <span className="font-semibold text-[#a8383b]">Built With:</span> React Three Fiber,
                custom GLSL shaders, and instanced 3D environments.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
