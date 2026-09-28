import { useEffect, useRef, useState } from 'react';
import driftPx from '../../lib/drift';
import { primeStage, stage, subscribe } from '../../lib/stage';
import Scene from '../fx/Scene';

const STATS = [
  { value: 1500, suffix: '+', label: 'Stories crafted', sub: 'Hand-built, never copied' },
  { value: 1000, suffix: '+', label: 'Happy tears', sub: 'Delivered by hand' },
  { value: 850, suffix: '+', label: 'Proposals said yes', sub: 'Opened, then a phone call' },
  { value: 24, suffix: 'h', label: 'Typical turnaround', sub: 'Two days at the outside' },
];

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const COUNT_S = 1.8;

/**
 * A number that counts up once, when it first comes on screen.
 *
 * The count is written straight to the DOM node and driven off the shared stage
 * loop. It used to be React state advanced by the component's own
 * `requestAnimationFrame` — four of them, one per stat, all firing at the moment
 * the section scrolls into view, which is the busiest frame the page has. That
 * was four extra rAF callbacks and four React re-renders *per frame* for 1.8s,
 * on top of the stage loop and the particle canvas. CLAUDE.md is explicit that a
 * component-level rAF loop is not allowed here, and it also explains why the
 * re-render is worse than it looks: a React render between frames leaves the
 * tree dirty, and the stage's throttled focus rect read is the next thing to
 * call `getBoundingClientRect()`.
 *
 * Two smaller costs went with it. `{value.toLocaleString()}` changes string
 * length as it climbs ("1" → "12" → "1,043"), so the numeral reflowed its
 * paragraph and its grid cell every frame at up to 72px type — and it sits
 * inside `.ink-gradient`, which is `background-clip: text` over a gradient, so
 * each of those frames re-rasterized the glyphs as a mask. `min-w-[Nch]` now
 * reserves the final width up front, so the text box never changes size.
 *
 * Low tier skips the animation entirely and shows the final number: a phone that
 * qualifies as low tier is already spending its frame budget on the field.
 */
function CountUp({ end, suffix }) {
  const ref = useRef(null);
  const [done, setDone] = useState(false);

  // Reduced motion and low tier both get the final number immediately, decided
  // at init so no effect has to correct state after the first paint.
  const [immediate] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    primeStage();
    return stage.quality !== 'high';
  });

  useEffect(() => {
    const node = ref.current;
    if (!node || immediate) return undefined;

    let unsubscribe = null;
    let elapsed = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();

        unsubscribe = subscribe(
          (s, dt) => {
            elapsed += dt;
            const progress = Math.min(elapsed / COUNT_S, 1);
            const value = Math.round(easeOutCubic(progress) * end);
            node.textContent = value.toLocaleString() + suffix;

            if (progress >= 1) {
              unsubscribe?.();
              unsubscribe = null;
              setDone(true);
            }
          },
          // The count is a function of accumulated `dt`, so it must keep the stage
          // awake for the second or so it runs. `immediate` above is decided once at
          // init, so a mid-session tier demotion can leave this subscribed while the
          // particle field drops out — and without this flag the stage would then be
          // free to sleep and freeze a counter partway to its number.
          { continuous: true }
        );
      },
      { threshold: 0.5 }
    );

    observer.observe(node);

    return () => {
      unsubscribe?.();
      observer.disconnect();
    };
  }, [end, suffix, immediate]);

  // `ch` is the digit advance of a tabular-nums face, so reserving the final
  // string's own length is exact and the count cannot reflow anything.
  const finalText = end.toLocaleString() + suffix;

  return (
    <span
      ref={ref}
      className={`stat-glow inline-block tabular-nums transition-[text-shadow] duration-700 ${
        done || immediate ? '[text-shadow:0_0_32px_rgba(236,72,153,0.6)]' : ''
      }`}
      style={{ minWidth: `${finalText.length}ch` }}
    >
      {/* React only owns this text on the render passes it actually runs: the
          initial one, and the single re-render when `done` flips. Both agree
          with what the loop wrote — `0+` before the count starts, the final
          value after it ends — so the imperative writes in between are never
          clobbered and never disagree with the vdom. */}
      {done || immediate ? finalText : `0${suffix}`}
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
          <p className="type-micro text-white/50">Since 2024</p>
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
                  <p className="mt-1.5 text-[0.8125rem] leading-6 text-white/60">{stat.sub}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Scene>
  );
}
