import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import Scene from '../fx/Scene';
import Tilt from '../fx/Tilt';
import useCurrencyPricing from '../../hooks/useCurrencyPricing';
import useTemplates from '../../hooks/useTemplates';
import { getDiscountedUsdAmount } from '../../utils/currency';
import { sanitizeExternalUrl } from '../../utils/externalUrl';
import hideBrokenThumbnail from '../../utils/imageFallback';
import { isReducedMotion, primeStage, stage, subscribe } from '../../lib/stage';

/** Seconds between automatic advances. `subscribe` hands out `dt` in seconds. */
const ROTATE_S = 5.6;
const MAX_FEATURED = 4;

/**
 * The product reveal: one story fills the viewport while the page keeps scrolling
 * underneath, the frame rising out of perspective on --pp, and the particle field
 * told to gather around the frame itself (focusRef).
 *
 * The scene is 160vh, down from 240–280vh. At that height the visitor scrolled
 * roughly a screen and a half past the point where the animation had finished —
 * dead travel that felt like the page had stopped responding.
 */
export default function FeaturedShowcase() {
  const navigate = useNavigate();
  const { formatUsdPrice } = useCurrencyPricing();
  const { templates, loading } = useTemplates();
  const frameRef = useRef(null);
  const stageRef = useRef(null);
  const [active, setActive] = useState(0);

  /**
   * Pause while the visitor is reading. A ref, not state: nothing in the render
   * output depends on it, and as state it re-rendered the entire section on
   * every pointer enter *and* every leave — which on a touch screen is twice
   * per tap, since a touch fires `pointerenter` on contact and `pointerleave`
   * on release.
   */
  const heldRef = useRef(false);

  /**
   * Whether the spotlight only ever moves when the visitor moves it.
   *
   * Decided once at init rather than in an effect, the way `CountUp` does it in
   * `StatsRibbon`, so nothing has to correct state after the first paint.
   *
   * Low tier means every phone held in portrait — `detectQuality` returns 'low'
   * for `coarse && innerWidth < 900` — and that is the point. Each automatic
   * advance cross-fades two full-bleed image layers over 900ms and relayouts
   * the indicator row for 500ms, every 5.6s, for as long as the section is on
   * screen, on the device that can least afford it and is usually mid-scroll
   * when it arrives. The dots and both arrows still work, so nothing is
   * unreachable — the carousel just waits to be asked.
   */
  const [manualOnly] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (isReducedMotion()) return true;
    primeStage();
    return stage.quality !== 'high';
  });

  const featured = templates.slice(0, MAX_FEATURED);
  const count = featured.length;

  // Only cycle while the scene is actually on screen and nobody is interacting.
  useEffect(() => {
    const node = stageRef.current;
    if (!node || count < 2 || manualOnly) return undefined;

    let unsubscribe = null;
    let elapsed = 0;

    const stop = () => {
      unsubscribe?.();
      unsubscribe = null;
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          stop();
          return;
        }
        if (unsubscribe) return;

        elapsed = 0;
        // The site's one rAF conductor instead of a second clock. `setInterval`
        // kept running in a background tab — throttled to ~1Hz, but still
        // firing, so a tab left open advanced the carousel and re-rendered the
        // section against a page nobody was looking at. rAF simply does not run
        // there, so that stops being a case to handle.
        unsubscribe = subscribe(
          (s, dt) => {
            // Read the pause flag here rather than closing over it. It used to sit
            // in this effect's dependency array, so every hover tore down the
            // IntersectionObserver and built a new one — and `observe()` on a
            // fresh observer schedules an intersection computation, so the cost
            // was paid on the enter and again on the leave.
            if (heldRef.current) return;
            elapsed += dt;
            if (elapsed < ROTATE_S) return;
            elapsed = 0;
            setActive((current) => (current + 1) % count);
          },
          // A timer over accumulated `dt`, so the stage must not sleep under it.
          // `manualOnly` above is decided once at init, so a mid-session tier
          // demotion can leave the carousel running after the particle field has
          // dropped out — and an idle stage would then strand it on one slide.
          // Only subscribed while the section is on screen, so this holds the loop
          // awake for exactly as long as the rotation is visible.
          { continuous: true }
        );
      },
      { threshold: 0.35 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      stop();
    };
  }, [count, manualOnly]);

  const step = (delta) => {
    setActive((current) => (current + delta + count) % count);
  };

  if (!count && !loading) return null;

  const current = featured[Math.min(active, Math.max(count - 1, 0))];
  const discount = Number(current?.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;

  return (
    <Scene
      id="featured"
      focusRef={frameRef}
      air={{ density: 1.45, hue: 316, speed: 0.85, link: 0.95, glow: 1.4, sway: 0.3 }}
      className="pin-scene relative isolate sm:h-[118vh] lg:h-[160vh]"
      pin
      aria-label="Featured story"
    >
      {/* The pin starts at `sm`, for the same reason `HeroScene`'s starts at `lg`:
          a fixed 100svh box with `overflow: hidden` clips anything taller, and
          because it is also `items-center` the excess is cut off the top *and* the
          bottom with no way to scroll to it. Below `sm` the metadata block sits
          outside the frame (see the note on it further down), which is ~215px the
          frame's height cap does not know about — so the section needs 639px at
          320, 653 at 360 and 672 at 390, and it measured 35px clipped at 320x568
          and 6px at 360x640. There is no viewport height that fixes it, because
          the requirement grows with width faster than any threshold could track,
          and shrinking the frame enough to fit would leave a 158px-wide preview as
          the centrepiece. From `sm` up the metadata moves inside the frame and the
          height-aware width cap does its job — 736x414 measured 321px of content
          in 414px of viewport. Only the motion stands down; every element stays.
          `.pin-scene` and `.pin-viewport` must remain on both nodes regardless —
          the reduced-motion block collapses the pin through them. */}
      <div
        ref={stageRef}
        className="pin-viewport flex items-center overflow-hidden pt-[var(--nav-h)] sm:sticky sm:top-0 sm:h-[100svh]"
      >
        <Atmosphere
          vignette
          orbs={[
            {
              size: 780,
              top: '-14%',
              left: '18%',
              color: 'rgba(236,72,153,0.22)',
              duration: 26,
            },
            {
              size: 560,
              bottom: '-18%',
              right: '4%',
              color: 'rgba(168,85,247,0.2)',
              duration: 33,
              delay: -9,
            },
          ]}
          beams={[{ left: '50%', width: 320, rotate: 8, duration: 16 }]}
        />

        <div className="shell relative w-full">
          <div className="flex items-center justify-between gap-6">
            <p className="type-micro text-pink-300/80">002 — In the spotlight</p>
            <p className="type-micro tabular-nums text-white/50">
              {String(Math.min(active + 1, Math.max(count, 1))).padStart(2, '0')}
              <span className="text-white/50"> / {String(count).padStart(2, '0')}</span>
            </p>
          </div>

          <div
            className="relative mt-6"
            onPointerEnter={() => {
              heldRef.current = true;
            }}
            onPointerLeave={() => {
              heldRef.current = false;
            }}
            onFocusCapture={() => {
              heldRef.current = true;
            }}
            onBlurCapture={() => {
              heldRef.current = false;
            }}
          >
            {/* The frame itself: perspective on entry, driven by pinned scroll.
                Width is capped by the height left over after the header, the
                controls and the nav, so a 16:10 frame always fits the viewport
                instead of being clipped by the pinned container. */}
            <Tilt
              max={5}
              className="mx-auto w-full"
              style={{ maxWidth: 'min(1020px, calc((100svh - 18rem) * 1.6))' }}
              innerClassName="relative"
            >
              <div ref={frameRef} className="featured-lift relative">
                <div className="glass relative aspect-[16/10] overflow-hidden rounded-[24px] shadow-[0_50px_130px_-45px_rgba(0,0,0,0.9)]">
                  {loading && !count ? (
                    <div className="skeleton absolute inset-0" />
                  ) : (
                    featured.map((template, index) => {
                      const isActive = index === active;
                      const safeThumbnail = sanitizeExternalUrl(template.thumbnail);
                      return (
                        <div
                          key={template.id}
                          aria-hidden={!isActive}
                          // Opacity and transform only. This used to hold
                          // `filter: blur(14px)` on every inactive slide and
                          // animate it over 1100ms every 5.6s — four permanently
                          // blurred full-size image layers, re-rasterized on
                          // every transition.
                          className="absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{
                            opacity: isActive ? 1 : 0,
                            transform: isActive ? 'scale(1)' : 'scale(1.04)',
                          }}
                        >
                          {safeThumbnail ? (
                            <img
                              src={safeThumbnail}
                              alt={isActive ? template.title : ''}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                              onError={hideBrokenThumbnail}
                            />
                          ) : (
                            <div
                              className={`h-full w-full bg-gradient-to-br ${
                                template.gradient ||
                                'from-pink-500/40 to-purple-600/40'
                              }`}
                            />
                          )}
                        </div>
                      );
                    })
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08),transparent_45%)]" />
                </div>

                {/* Metadata: overlaid inside the frame from `sm` up, stacked
                    beneath it on a phone. It cannot live inside the frame at
                    every width — the block is ~250px tall and a 16:10 frame is
                    only ~214px on a 390px screen, so the title was clipped
                    straight off the top and the description sat on the image. */}
                <div className="mt-5 flex flex-wrap items-end justify-between gap-5 sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0 sm:p-8">
                    <div className="min-w-0">
                      {current?.accent && (
                        <span className="type-micro rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-white/70">
                          {current.accent}
                        </span>
                      )}
                      <h2 className="type-major mt-3.5 max-w-xl text-white">
                        {current?.title || 'Loading the spotlight'}
                      </h2>
                      <p className="mt-2.5 line-clamp-2 max-w-md text-sm leading-6 text-white/55">
                        {current?.description}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-3.5 sm:items-end">
                      <div className="flex items-end gap-2.5">
                        <span className="text-3xl font-semibold tracking-tight text-white">
                          {current
                            ? formatUsdPrice(
                                getDiscountedUsdAmount(
                                  current.price,
                                  current.discount
                                )
                              )
                            : '—'}
                        </span>
                        {hasDiscount && (
                          <span className="type-micro mb-1.5 rounded-full border border-pink-400/30 bg-pink-500/15 px-2.5 py-1 text-pink-200">
                            −{current.discount}%
                          </span>
                        )}
                      </div>

                      {current && (
                        <button
                          type="button"
                          onClick={() => navigate(`/template/${current.id}`)}
                          data-cursor="expand"
                          className="sheen group inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 sm:w-auto"
                        >
                          Open this story
                          <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </button>
                      )}
                    </div>
                </div>
              </div>
            </Tilt>

            {/* Metadata deliberately escaping the frame on both sides. */}
            <p
              aria-hidden="true"
              className="type-micro pointer-events-none absolute -left-2 top-1/2 hidden -translate-y-1/2 text-white/50 xl:block"
              style={{ writingMode: 'vertical-rl' }}
            >
              {current?.category || 'Story'} · hand-built
            </p>

            <div className="mt-7 flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous featured story"
                disabled={count < 2}
                className="glass flex h-11 w-11 items-center justify-center rounded-full text-white/60 transition-colors hover:text-white disabled:opacity-30"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <div
                className="flex items-center gap-2.5"
                role="tablist"
                aria-label="Featured stories"
              >
                {featured.map((template, index) => (
                  <button
                    key={template.id}
                    type="button"
                    role="tab"
                    aria-selected={index === active}
                    aria-label={template.title}
                    onClick={() => setActive(index)}
                    // The visible dot stays a 6px bar; the padding is what makes
                    // it tappable — 44px in BOTH directions. Height alone left it
                    // 14px wide, which is not a target.
                    className="group flex h-11 items-center px-5"
                  >
                    {/* `width`, and deliberately not a transform. `scaleX` is
                        the obvious substitute and is wrong here: the bar is
                        `rounded-full`, so squeezing a 40px pill to 6px squeezes
                        its 3px corner radius with it and the inactive dots stop
                        being round. Reserving a constant 40px footprint instead
                        would leave four dots 74px apart, which is a different
                        design. So the size change stays on `width` — four flex
                        items in a ~350px row, 500ms, and after the gate above it
                        only ever runs on a tap on a device that reported high
                        tier. What it must not stay is `all`, which also enrolled
                        the gradient and every inherited property on the way past.
                        The row does not shift while it runs: both bars carry the
                        same duration and easing, so the outgoing one loses
                        exactly what the incoming one gains and the arrows either
                        side hold still. `background-color` is the white/20
                        fading out — the pink is a `background-image`, and an
                        image cannot interpolate with none, so it swaps. */}
                    <span
                      aria-hidden="true"
                      className={`block h-1.5 rounded-full transition-[width,background-color] duration-500 ${
                        index === active
                          ? 'w-10 bg-gradient-to-r from-pink-400 to-purple-500'
                          : 'w-1.5 bg-white/20 group-hover:bg-white/40'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next featured story"
                disabled={count < 2}
                className="glass flex h-11 w-11 items-center justify-center rounded-full text-white/60 transition-colors hover:text-white disabled:opacity-30"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
}
