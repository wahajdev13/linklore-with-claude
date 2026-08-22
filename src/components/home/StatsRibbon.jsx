import { useEffect, useRef, useState } from 'react';
import driftPx from '../../lib/drift';
import Scene from '../fx/Scene';

const STATS = [
  { value: 1500, suffix: '+', label: 'Stories crafted', sub: 'Hand-built, never copied' },
  { value: 1000, suffix: '+', label: 'Happy tears', sub: 'Delivered by hand' },
  { value: 850, suffix: '+', label: 'Proposals said yes', sub: 'Opened, then a phone call' },
  { value: 24, suffix: 'h', label: 'Typical turnaround', sub: 'Two days at the outside' },
];

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

function CountUp({ end, suffix }) {
  const ref = useRef(null);
  const [done, setDone] = useState(false);
  // Reduced motion gets the final number immediately, decided at init so no
  // effect has to correct state after the first paint.
  const [value, setValue] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? end
      : 0
  );

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let rafId;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        const duration = 1800;
        const startTime = performance.now();

        const tick = (now) => {
          const progress = Math.min((now - startTime) / duration, 1);
          setValue(Math.round(easeOutCubic(progress) * end));
          if (progress < 1) {
            rafId = requestAnimationFrame(tick);
          } else {
            setDone(true);
          }
        };

        rafId = requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.5 }
    );

    observer.observe(node);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [end]);

  return (
    <span
      ref={ref}
      className={`tabular-nums transition-[text-shadow] duration-700 ${
        done ? '[text-shadow:0_0_32px_rgba(236,72,153,0.6)]' : ''
      }`}
    >
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

/**
 * A thin, hard-edged interruption. The slanted plate cuts the particle field and
 * the numbers are the only thing in it — a breath between the testimonial wall
 * and the FAQ.
 */
export default function StatsRibbon() {
  return (
    <Scene
      id="stats"
      air={{ density: 0.35, hue: 314, speed: 1.3, link: 0.2, glow: 0.8, sway: 0.6 }}
      className="relative isolate overflow-hidden py-16 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="slab slab--diag-up bg-[linear-gradient(100deg,#0a0713_0%,#140d1f_50%,#0a0713_100%)]"
      />
      <div
        aria-hidden="true"
        className="slab slab--diag-up bg-[radial-gradient(ellipse_70%_140%_at_20%_50%,rgba(236,72,153,0.16),transparent_65%)]"
      />

      <div className="shell relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <p className="type-micro text-pink-300/70" data-reveal="rise">
            Moments, counted in feelings
          </p>
          <p className="type-micro text-white/20">Since 2024</p>
        </div>

        <div className="mt-12 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <div
              key={stat.label}
              data-reveal="rise"
              style={{ '--reveal-delay': `${index * 120}ms` }}
            >
              <div className="drift h-full" style={{ '--drift': driftPx(index) }}>
                <div className="card-glow-trace h-full rounded-2xl p-1 transition-[opacity] duration-300">
                  {/* Two clamps, split at the same place the grid is. `1,500+` in
                      tabular-nums is ~3.3× the font size wide, so the old 2.75rem
                      floor rendered 145px into a 116px column at 320 — the second
                      column's number ran past the viewport edge. Below `sm` the
                      number scales with the viewport and tops out at the original
                      size; from `sm` up the clamp is untouched, because raising the
                      `vw` coefficient instead would overflow the four-up desktop
                      row (a 72px numeral needs 238px in a 226px cell at 1024). */}
                  <p className="text-[clamp(2rem,9vw,2.75rem)] font-semibold leading-none tracking-[-0.04em] text-white sm:text-[clamp(2.75rem,6vw,4.5rem)]">
                    <span className="ink-gradient">
                      <CountUp end={stat.value} suffix={stat.suffix} />
                    </span>
                  </p>
                  <div className="hairline my-5" />
                  <p className="text-[0.9375rem] font-medium text-white/80">{stat.label}</p>
                  <p className="mt-1.5 text-[0.8125rem] leading-6 text-white/35">{stat.sub}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Scene>
  );
}
