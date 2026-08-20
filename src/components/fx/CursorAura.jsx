import { useEffect, useRef, useState } from 'react';
import { primeStage, stage, subscribe } from '../../lib/stage';

/**
 * Cursor companion: a lagging volumetric glow plus a tight ring that reacts to
 * what it is over. Any element can address it declaratively:
 *
 *   <button data-cursor="expand">              → ring grows
 *   <article data-cursor="label" data-cursor-label="Open story">
 *
 * The native cursor is deliberately left visible. Hiding it looks slick in a
 * screen recording and quietly breaks the site for anyone relying on it.
 *
 * `pointerover` fires for every element the pointer crosses, so the handler is
 * ref-guarded and only calls setState when the value genuinely changes. Without
 * that guard, dragging the mouse across a paragraph triggered dozens of React
 * renders per second — which also dirtied the DOM between frames and turned the
 * stage's cached reads into forced synchronous layouts.
 */

/** Scale factors against the 26px base ring in index.css. Scaling by transform
 *  keeps this off the layout path; animating width/height would not. */
const RING_SCALE = {
  idle: 1,
  expand: 2.4,
  label: 4.15,
  drag: 2.9,
};

export default function CursorAura() {
  const glowRef = useRef(null);
  const ringRef = useRef(null);
  const stateRef = useRef('idle');
  const labelRef = useRef('');
  const [state, setState] = useState('idle');
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const glow = glowRef.current;
    const ring = ringRef.current;
    if (!glow || !ring) return undefined;

    // Start from the stage's seeded centre rather than 0,0.
    primeStage();
    let ringX = stage.pointer.x;
    let ringY = stage.pointer.y;

    const onOver = (event) => {
      const target = event.target.closest?.('[data-cursor]');
      const nextState = target ? target.dataset.cursor || 'expand' : 'idle';
      const nextLabel = target ? target.dataset.cursorLabel || '' : '';

      if (nextState !== stateRef.current) {
        stateRef.current = nextState;
        setState(nextState);
      }
      if (nextLabel !== labelRef.current) {
        labelRef.current = nextLabel;
        setLabel(nextLabel);
      }
    };

    document.addEventListener('pointerover', onOver, { passive: true });

    const unsubscribe = subscribe((s, dt) => {
      // The glow rides the already-smoothed pointer for a heavy, luxurious lag.
      glow.style.transform = `translate3d(${s.pointer.sx}px, ${s.pointer.sy}px, 0)`;

      // The ring tracks much tighter so clicking still feels precise.
      const t = 1 - Math.exp(-22 * dt);
      ringX += (s.pointer.x - ringX) * t;
      ringY += (s.pointer.y - ringY) * t;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
    });

    return () => {
      document.removeEventListener('pointerover', onOver);
      unsubscribe();
    };
  }, []);

  const scale = RING_SCALE[state] ?? RING_SCALE.expand;

  return (
    <>
      <div ref={glowRef} className="aura" aria-hidden="true">
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            width: 620,
            height: 620,
            background:
              'radial-gradient(circle, rgba(236,72,153,0.075), rgba(139,92,246,0.05) 38%, transparent 66%)',
          }}
        />
      </div>

      <div ref={ringRef} className="aura" data-state={state} aria-hidden="true">
        <div
          className="aura__ring"
          style={{
            '--ring-scale': scale,
            backgroundColor:
              state === 'idle' ? 'transparent' : 'rgba(236,72,153,0.09)',
            opacity: state === 'idle' ? 0.45 : 1,
          }}
        />
        <span className="aura__label type-micro text-white/85">{label}</span>
      </div>
    </>
  );
}
