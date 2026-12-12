import { useEffect, useState } from 'react';
import { introState } from '../utils/intro';
import { PORTFOLIO_DATA } from '../config/portfolio';

type Phase = 'show' | 'fade' | 'done';

export function IntroCurtain() {
  const [phase, setPhase] = useState<Phase>(() =>
    sessionStorage.getItem('intro_seen') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'done'
      : 'show'
  );

  useEffect(() => {
    if (phase === 'done' && introState.startAt === 0) introState.startAt = 1; // skip the sweep
    if (phase !== 'show') return;

    const skip = () => setPhase('fade');
    const t = setTimeout(skip, 2600);
    window.addEventListener('keydown', skip);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', skip);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'fade') return;
    introState.startAt = performance.now();
    sessionStorage.setItem('intro_seen', '1');
    const t = setTimeout(() => setPhase('done'), 900);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === 'done') return null;

  return (
    <div
      onClick={() => setPhase('fade')}
      className={`fixed inset-0 z-[60] flex cursor-pointer items-center justify-center bg-[#060916] transition-opacity duration-[900ms] ${
        phase === 'fade' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="intro-ticket rounded-2xl border-2 border-dashed border-pink-300/60 bg-[#0e1526] px-8 py-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 h-11 w-11">
          <img src="/favicon.svg" alt="" className="h-full w-full" />
        </div>
        <p className="font-mono-ticket text-xs tracking-[0.3em] text-pink-200 uppercase">
          Line 01 · Now Departing
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold text-amber-50 sm:text-5xl">
          {PORTFOLIO_DATA.owner.fullName}
        </h1>
        <p className="mt-2 text-sm text-sky-200">Computer Vision · ML · Full-Stack</p>
      </div>
      <span className="absolute right-8 bottom-8 font-mono-ticket text-xs text-amber-100/50">
        click or press any key to skip
      </span>
    </div>
  );
}
