import { useEffect, useRef, useState } from 'react';

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Smoothly counts a number toward `target` whenever it changes (and up from `from` on first
 * render). Returns the in-between value each frame; jumps straight there under reduced motion.
 */
export function useTweenedNumber(target: number, { duration = 900, from = 0 } = {}): number {
  const [value, setValue] = useState(() => (reducedMotion() ? target : from));
  const current = useRef(value);

  useEffect(() => {
    if (reducedMotion() || current.current === target) {
      current.current = target;
      setValue(target);
      return;
    }
    const start = current.current;
    const t0 = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const v = start + (target - start) * easeOutExpo(t);
      current.current = t >= 1 ? target : v;
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}
