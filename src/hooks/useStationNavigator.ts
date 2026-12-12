import { useCallback, useEffect, useRef, useState } from 'react';
import { WAYPOINTS } from '../config/waypoints';
import { BOARDING_END } from '../utils/spline';

/**
 * Station-by-station navigation for the train ride.
 *
 * The page keeps a tall scroll "runway" whose scroll position stores the ride progress, but
 * visitors never scrub it directly: one wheel flick, swipe, arrow key or button press rides the
 * train to the next station along a smooth eased path. Dragging the scrollbar still works and
 * settles onto the nearest station when released. Back/Forward ride to the previous hash.
 */

type Ease = (t: number) => number;
const easeInOutSine: Ease = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
/** Starts already moving: used when redirecting a ride that is under way in the same direction. */
const easeOutSine: Ease = (t) => Math.sin((Math.PI * t) / 2);

export interface RideLeg {
  from: number;
  to: number;
  ms: number;
  ease: Ease;
}

/** Time for a travelling leg of `dist` progress (one station ≈ 0.19 → 1.9s; long jumps capped at 5.2s). */
export function travelMs(dist: number): number {
  return Math.min(5200, Math.max(700, 700 + (dist / 0.19) * 1200));
}

/**
 * Plans a ride as eased legs in progress space. Leaving the intro plays the driver's boarding as
 * its own leg, so the train then departs from a standstill; returning to the intro mirrors that.
 * The first departure gets extra time because the camera swings from the driver to the side view.
 */
export function planRide(startP: number, endP: number, keepMomentum = false): RideLeg[] {
  const legs: RideLeg[] = [];
  if (startP < BOARDING_END && endP > BOARDING_END) {
    legs.push({ from: startP, to: BOARDING_END, ms: 400 + 1800 * ((BOARDING_END - startP) / BOARDING_END), ease: easeInOutSine });
    legs.push({ from: BOARDING_END, to: endP, ms: travelMs(endP - BOARDING_END) + 900, ease: easeInOutSine });
  } else if (startP > BOARDING_END && endP < BOARDING_END) {
    legs.push({ from: startP, to: BOARDING_END, ms: travelMs(startP - BOARDING_END) + 900, ease: easeInOutSine });
    legs.push({ from: BOARDING_END, to: endP, ms: 1500, ease: easeInOutSine });
  } else {
    const within = startP <= BOARDING_END && endP <= BOARDING_END;
    legs.push({ from: startP, to: endP, ms: within ? 1500 : travelMs(Math.abs(endP - startP)), ease: easeInOutSine });
  }
  if (keepMomentum) legs[0].ease = easeOutSine;
  return legs;
}

const LAST = WAYPOINTS.length - 1;
/** Progress tolerance for "already at a station". */
const AT_STATION = 0.004;

function maxScroll() {
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

function currentProgress() {
  return Math.min(Math.max(window.scrollY / maxScroll(), 0), 1);
}

function nearestStation(p: number) {
  let best = 0;
  for (let i = 1; i < WAYPOINTS.length; i++) {
    if (Math.abs(WAYPOINTS[i].progress - p) < Math.abs(WAYPOINTS[best].progress - p)) best = i;
  }
  return best;
}

/** Whether `target` sits inside an element that can still scroll vertically in direction `dy`. */
function canScrollInside(target: EventTarget | null, dy: number): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      if (dy < 0 && el.scrollTop > 0) return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function stationHash(index: number) {
  return `#${WAYPOINTS[index].sectionLabel.toLowerCase()}`;
}

export function getStationIndexFromHash(hash: string): number {
  const clean = hash.replace(/^#/, '').toLowerCase();
  if (!clean) return 0;
  const idx = WAYPOINTS.findIndex((wp) => wp.sectionLabel.toLowerCase() === clean || wp.id.toLowerCase() === clean);
  return idx >= 0 ? idx : 0;
}

interface NavigatorOptions {
  /** 'active': ride navigation; 'blocked': a modal is open (swallow page scrolling); 'off': plain resume view. */
  mode: 'active' | 'blocked' | 'off';
  reducedMotion: boolean;
  targetProgressRef: React.MutableRefObject<number>;
  smoothProgressRef: React.MutableRefObject<number>;
  /** Called when progress jumps instantly (reduced motion, deep links) so the UI can follow. */
  onJump: (p: number) => void;
}

export function useStationNavigator({ mode, reducedMotion, targetProgressRef, smoothProgressRef, onJump }: NavigatorOptions) {
  const rafRef = useRef<number | null>(null);
  const rideDirRef = useRef(0);
  const destinationRef = useRef<number | null>(null);
  const [destination, setDestination] = useState<number | null>(null);
  /** Our own scrollTo calls also fire scroll events; ignore those for snapping. */
  const selfScrollUntilRef = useRef(0);
  /** Progress of the station the train last stopped at (survives window resizes). */
  const restingProgressRef = useRef(0);
  /** Viewport height the scroll position was last laid out for. */
  const viewportHeightRef = useRef(typeof window === 'undefined' ? 0 : window.innerHeight);

  const cancelRide = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const endRide = useCallback(() => {
    rafRef.current = null;
    rideDirRef.current = 0;
    destinationRef.current = null;
    setDestination(null);
    selfScrollUntilRef.current = performance.now() + 150;
  }, []);

  /** Ride finished at a station: keep the address bar in step without adding history. */
  const arrive = useCallback(
    (index: number) => {
      restingProgressRef.current = WAYPOINTS[index].progress;
      if (window.location.hash !== stationHash(index)) {
        window.history.replaceState(null, '', stationHash(index));
      }
      endRide();
    },
    [endRide]
  );

  const goTo = useCallback(
    (rawIndex: number, opts: { pushHistory?: boolean; instant?: boolean } = {}) => {
      const index = Math.min(Math.max(rawIndex, 0), LAST);
      const { pushHistory = true, instant = false } = opts;
      const endP = WAYPOINTS[index].progress;

      if (pushHistory && window.location.hash !== stationHash(index)) {
        window.history.pushState(null, '', stationHash(index));
      }

      const startP = currentProgress();
      const wasMovingSameWay = rafRef.current !== null && rideDirRef.current === Math.sign(endP - startP);
      cancelRide();

      if (instant || reducedMotion) {
        selfScrollUntilRef.current = performance.now() + 150;
        window.scrollTo(0, endP * maxScroll());
        targetProgressRef.current = endP;
        smoothProgressRef.current = endP;
        onJump(endP);
        arrive(index);
        return;
      }
      if (Math.abs(endP - startP) < 0.0005) {
        targetProgressRef.current = endP;
        arrive(index);
        return;
      }

      const legs = planRide(startP, endP, wasMovingSameWay);
      destinationRef.current = index;
      setDestination(index);
      rideDirRef.current = Math.sign(endP - startP);

      let legIndex = 0;
      let legStart = performance.now();
      const step = (now: number) => {
        const leg = legs[legIndex];
        const t = Math.min(1, (now - legStart) / leg.ms);
        const p = leg.from + (leg.to - leg.from) * leg.ease(t);
        targetProgressRef.current = p;
        window.scrollTo(0, p * maxScroll());
        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else if (legIndex < legs.length - 1) {
          legIndex += 1;
          legStart = now;
          rafRef.current = requestAnimationFrame(step);
        } else {
          arrive(index);
        }
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [arrive, cancelRide, onJump, reducedMotion, smoothProgressRef, targetProgressRef]
  );

  /** Next/previous station, counted from where the train is heading (not where it is now). */
  const step = useCallback(
    (dir: 1 | -1) => {
      if (destinationRef.current !== null) {
        goTo(destinationRef.current + dir);
        return;
      }
      const p = currentProgress();
      if (dir > 0) {
        const ahead = WAYPOINTS.findIndex((wp) => wp.progress > p + AT_STATION);
        goTo(ahead === -1 ? LAST : ahead);
      } else {
        let behind = 0;
        WAYPOINTS.forEach((wp, i) => {
          if (wp.progress < p - AT_STATION) behind = i;
        });
        goTo(behind);
      }
    },
    [goTo]
  );

  // Keep the ride progress in sync with the scroll position; settle stray scrolling onto a station
  useEffect(() => {
    if (mode === 'off') return;
    let snapTimer = 0;
    let resizeFrame = 0;

    // The ride position lives in the scroll offset (pixels), so a viewport resize (entering or
    // leaving fullscreen, rotating a phone, the mobile address bar) would silently move the train.
    // When resting at a station, put the scroll offset back where that station is.
    const restoreAfterResize = () => {
      viewportHeightRef.current = window.innerHeight;
      if (rafRef.current !== null) return; // an active ride recomputes positions every frame
      selfScrollUntilRef.current = performance.now() + 250;
      targetProgressRef.current = restingProgressRef.current;
      window.scrollTo(0, restingProgressRef.current * maxScroll());
    };
    const onResize = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(restoreAfterResize);
    };

    const onScroll = () => {
      if (window.innerHeight !== viewportHeightRef.current) {
        // Scroll clamped by a resize: restore instead of treating it as a scroll
        onResize();
        return;
      }
      targetProgressRef.current = currentProgress();
      if (rafRef.current !== null || performance.now() < selfScrollUntilRef.current) return;
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(() => {
        if (rafRef.current !== null) return;
        const p = currentProgress();
        const i = nearestStation(p);
        if (Math.abs(WAYPOINTS[i].progress - p) > AT_STATION) goTo(i, { pushHistory: false });
      }, 180);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('fullscreenchange', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', onResize);
      window.clearTimeout(snapTimer);
      cancelAnimationFrame(resizeFrame);
    };
  }, [goTo, mode, targetProgressRef]);

  // Coming back from the plain resume view: restore the ride position on the rebuilt runway
  useEffect(() => {
    if (mode === 'off') {
      cancelRide();
      return;
    }
    selfScrollUntilRef.current = performance.now() + 150;
    window.scrollTo(0, targetProgressRef.current * maxScroll());
    // Only on entering/leaving the ride view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode === 'off']);

  // Wheel, touch and keyboard input
  useEffect(() => {
    if (mode === 'off') return;
    const blocked = mode === 'blocked';

    // Wheel: one gesture = one station. A gesture is a stream of wheel events, including the
    // trackpad's momentum tail. A pause only starts a new gesture if the scroll amount is not
    // fading (momentum decays; a fresh flick or wheel notch does not), so a janky frame in the
    // middle of a flick never counts twice.
    let lastWheel = 0;
    let lastAbsDy = 0;
    let lastStepAt = 0;
    let wheelAcc = 0;
    let wheelFired = false;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch-zoom
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      if (Math.abs(e.deltaX) > Math.abs(dy)) return; // horizontal scrolling (e.g. project tabs)
      if (canScrollInside(e.target, dy)) return; // let cards scroll their own content
      e.preventDefault();
      if (blocked) return;
      const now = performance.now();
      const absDy = Math.abs(dy);
      const paused = now - lastWheel > 220;
      const fading = absDy < lastAbsDy * 0.9;
      const reversed = wheelAcc !== 0 && Math.sign(dy) !== Math.sign(wheelAcc);
      const freshFlick = !paused && absDy > 20 && absDy > lastAbsDy * 1.8; // new flick over a momentum tail
      // The last, tiny events of a momentum tail stop shrinking; they can never start a gesture
      const strongEnough = absDy >= 8;
      if ((paused && !fading && strongEnough) || now - lastWheel > 1500 || reversed || freshFlick) {
        wheelAcc = 0;
        wheelFired = false;
      }
      lastWheel = now;
      lastAbsDy = absDy;
      if (wheelFired || now - lastStepAt < 350) return;
      wheelAcc += dy;
      if (Math.abs(wheelAcc) >= 24) {
        wheelFired = true;
        lastStepAt = now;
        step(wheelAcc > 0 ? 1 : -1);
      }
    };

    // Touch: a vertical swipe = one station; inner scrolling and horizontal swipes stay native
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let usedInnerScroll = false;
    const onTouchStart = (e: TouchEvent) => {
      tracking = e.touches.length === 1;
      usedInnerScroll = false;
      if (tracking) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!tracking) return;
      const dx = startX - e.touches[0].clientX;
      const dy = startY - e.touches[0].clientY;
      if (Math.abs(dx) > Math.abs(dy)) return;
      if (canScrollInside(e.target, dy)) {
        usedInnerScroll = true;
        return;
      }
      e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      if (blocked || usedInnerScroll) return;
      const dx = startX - e.changedTouches[0].clientX;
      const dy = startY - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) * 1.2) step(dy > 0 ? 1 : -1);
    };

    // Keyboard
    const onKeyDown = (e: KeyboardEvent) => {
      if (blocked || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const onControl = !!el?.closest('button, a, [role="button"]');
      let dir: 1 | -1 | 0 = 0;
      switch (e.key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
          dir = 1;
          break;
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
          dir = -1;
          break;
        case ' ':
          if (onControl) return; // Space activates the focused button
          dir = e.shiftKey ? -1 : 1;
          break;
        case 'Home':
          e.preventDefault();
          goTo(0);
          return;
        case 'End':
          e.preventDefault();
          goTo(LAST);
          return;
        default:
          return;
      }
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && canScrollInside(el, dir)) return;
      e.preventDefault();
      step(dir);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [goTo, mode, step]);

  // Deep links on load (instant) and Back/Forward (ride there)
  useEffect(() => {
    if (window.location.hash) {
      goTo(getStationIndexFromHash(window.location.hash), { pushHistory: false, instant: true });
    }
    const onHashChange = () => goTo(getStationIndexFromHash(window.location.hash), { pushHistory: false });
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
    // Mount only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop any ride on unmount
  useEffect(() => cancelRide, [cancelRide]);

  return { goTo, step, destination };
}
