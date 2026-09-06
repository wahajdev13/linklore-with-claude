import { useEffect, useRef } from 'react';
import { clamp, primeStage, stage, subscribe } from '../../lib/stage';

/**
 * Three-plane particle atmosphere on a single canvas.
 *
 * far   — slow, faint, barely parallaxes. Reads as dust in a lit room.
 * mid   — moderate drift, responds a little to the cursor.
 * near  — fast, bright, magnetically aware of the pointer, and the only layer
 *         that draws connective tissue between particles.
 *
 * Sections drive density / hue / speed / link / glow through `useZone`, so the
 * air genuinely changes as you move down the page instead of looping one canned
 * effect. Everything reads from the shared stage loop — no rAF of its own.
 *
 * Performance notes, since this runs for the entire session:
 *  · particles are drawn from pre-rendered glow sprites, not per-frame gradients
 *  · connections use two batched paths, not one stroke per line
 *  · the count drawn scales with viewport area, so overdraw is bounded at every
 *    width — density is not a device-class guess (see REFERENCE_AREA)
 *  · low tier gets half the frame rate, no links, no pointer forces and no
 *    scroll smear. It does not get fewer particles; area already handles that
 *  · reduced motion, and the `min` tier, render one static frame and then draw
 *    again only if the viewport changes size
 */

const LAYERS = [
  {
    name: 'far',
    base: 64,
    sizeMin: 0.5,
    sizeMax: 1.4,
    depth: 0.14,
    drift: 5,
    alpha: 0.32,
    react: 0.12,
    link: false,
    // Dust does not chase anything. Both shares are zero, which is what used to
    // be expressed as `react > 0.2` and `depth > 0.3` at the two call sites.
    reactShare: 0,
    focusShare: 0,
  },
  {
    name: 'mid',
    base: 46,
    sizeMin: 1,
    sizeMax: 2.4,
    depth: 0.44,
    drift: 11,
    alpha: 0.5,
    react: 0.42,
    link: false,
    reactShare: 0.1,
    focusShare: 0.16,
  },
  {
    name: 'near',
    base: 34,
    sizeMin: 1.7,
    sizeMax: 3.9,
    depth: 1,
    drift: 20,
    alpha: 0.8,
    react: 1,
    link: true,
    reactShare: 0.18,
    focusShare: 0.26,
  },
];

/** Head-room so a zone asking for density 1.5 has particles to show. */
const ALLOC = 1.7;

/**
 * Density is a function of **viewport area**, not of a device-class guess.
 *
 * Sprite size is a per-particle constant, so the additively-blended fill the GPU
 * has to resolve is proportional to the number of particles drawn. Holding
 * *overdraw* constant therefore means scaling the count linearly with area.
 *
 * The budgets in `LAYERS` are tuned for `REFERENCE_AREA`, and used to be applied
 * unchanged to whatever viewport turned up — the only reduction was a flat 0.28
 * on the low tier, which is a guess about the *device* and says nothing about how
 * much screen there is to fill. A 375x812 phone is 304,500px², under a quarter of
 * the reference, and it was being handed the full desktop field: 173 sprite blits
 * and 46 link segments per frame, against 121 and 14 on the 1440x900 desktop the
 * numbers were chosen for. Worse per frame than desktop, on the weaker device.
 *
 * Scaling by area also means a wrong tier is survivable rather than fatal, which
 * matters because the tier is a heuristic and this one has been wrong before.
 */
const REFERENCE_AREA = 1440 * 900;
/**
 * Legibility guard, not a performance one: below this the field reads as an empty
 * canvas rather than as atmosphere, so the smallest phones get the same ~25
 * particles a 360x640 one does.
 */
const AREA_FLOOR = 0.22;

/**
 * Pointer influence: outer reach, equilibrium radius, and gain.
 *
 * The reach used to be 230px — a third of a laptop screen, which meant the
 * cursor was always dragging on something. 170px reads as a halo the pointer
 * carries rather than a weather system.
 */
const POINTER_RADIUS = 170;
const POINTER_REST = 62;
const POINTER_GAIN = 900;

/**
 * Focus-zone gather. This used to be a bare unit-vector pull — no reach limit,
 * no falloff and no rest radius — so every mid and near particle in the document
 * was driven at the focus element at a constant rate and nothing ever stopped
 * it. Measured: a particle closed 393px → 253px in 12s and kept going, which is
 * why the closing CTA ended up wearing a knot of particles.
 */
const FOCUS_RADIUS = 340;
const FOCUS_REST = 90;
const FOCUS_GAIN = 150;

const LINK_RADIUS = 132;
const SPRITE_SIZE = 64;

/**
 * Sprite tint is quantized into buckets this many degrees wide, and every bucket
 * is built **once** and kept.
 *
 * The predecessor was a threshold — rebuild all four 64x64 radial gradients
 * whenever the blended hue had drifted more than 5deg from the set in hand. The
 * page's zone hues run 316 -> 292 -> 314 -> 322, so a normal scroll crosses that
 * threshold repeatedly, and scrolling back up crosses every one of them again in
 * reverse. Each crossing allocated four canvases, four gradients and four
 * `fillRect`s, then dropped the previous four for the collector to sweep — a
 * steady stream of garbage plus a texture re-upload, arriving *during* a scroll,
 * which is exactly when the device is least able to absorb it.
 *
 * Keyed on the bucket instead, the whole page needs ~6 sets, each built the first
 * time it is reached and reused for the rest of the session. Steady-state cost of
 * a hue sweep is one `Map.get`. The bucket is 6deg rather than the old 5deg
 * epsilon, so the visible step is unchanged in kind and the cache stays small:
 * 6 sets x 4 tones x 64x64x4B is ~384kB, against the 2.5MB the field's own
 * backing store already occupies at 390x844.
 */
const SPRITE_HUE_STEP = 6;
/**
 * Defensive ceiling only. Zone hues are all inside 290-325, so this page reaches
 * ~6 buckets; the cap exists so that adding a wildly different zone hue later
 * cannot grow the cache without bound. Clearing wholesale rather than evicting
 * one entry keeps it branch-free — it can only ever happen after 16 distinct
 * buckets, which no current composition comes close to.
 */
const SPRITE_CACHE_MAX = 16;

/**
 * Low tier renders the field at ~32fps rather than 60, which halves every
 * `clearRect` and every `drawImage` for the whole session.
 *
 * This is a *render* throttle, not a stage throttle: the stage loop keeps
 * running at full rate because `useScene` and the reading-progress rail are
 * bound to it and would visibly step if they were halved. Elapsed time is
 * accumulated across the skipped frame rather than dropped, so the field moves
 * at exactly the same speed — it just resolves in bigger steps. The dust drifts
 * at 5–20px/s, so a 31ms step moves it well under a pixel.
 *
 * 1/32 rather than 1/30 on purpose: 30 divides 60 exactly, so an interval of
 * 1/30 against a 16.67ms frame lands on the boundary and the accumulator
 * alternates between drawing on frame 2 and frame 3. Slightly under keeps it on
 * a clean every-other-frame cadence, and it still degrades gracefully to
 * every-frame if the display itself is at 30Hz.
 */
const LOW_TIER_FRAME_S = 1 / 32;

/**
 * Cadence for a low-tier field nobody is touching, and how long the quiet has to
 * last before dropping to it.
 *
 * 32fps is the rate the field needs while the visitor is *doing* something —
 * scrolling, gathering particles under the cursor. None of that is happening on a
 * page being read, and what is left is autonomous drift at 5–20px/s, which at
 * 12fps advances 0.4–1.7px per step and is indistinguishable from the same motion
 * at 32fps. It is a straight 62% cut in `drawImage` calls for the state a phone
 * spends most of its time in.
 *
 * The half-second delay before dropping matters: a scroll that stops leaves
 * `--pps`, the air blend and the focus gather still resolving for about that long,
 * and halving the cadence underneath them is visible. Ramping back up is
 * immediate, with no hysteresis — a visitor who has just touched the screen must
 * never watch the field catch up.
 */
const IDLE_FRAME_S = 1 / 12;
const IDLE_SETTLE_S = 0.5;
const IDLE_VELOCITY = 12;
const IDLE_FOCUS = 0.04;

const TONES = [
  { hueShift: -26, sat: 88, light: 72 },
  { hueShift: 0, sat: 92, light: 66 },
  { hueShift: 24, sat: 86, light: 70 },
  { hueShift: 48, sat: 80, light: 74 },
];

function buildSprites(hue) {
  return TONES.map(({ hueShift, sat, light }) => {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const ctx = canvas.getContext('2d');
    const mid = SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    const h = hue + hueShift;
    gradient.addColorStop(0, `hsla(${h}, ${sat}%, ${light}%, 1)`);
    gradient.addColorStop(0.22, `hsla(${h}, ${sat}%, ${light}%, 0.55)`);
    gradient.addColorStop(0.55, `hsla(${h}, ${sat}%, ${light}%, 0.12)`);
    gradient.addColorStop(1, `hsla(${h}, ${sat}%, ${light}%, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return canvas;
  });
}

/**
 * Sprite sets, keyed by hue bucket and shared across mounts.
 *
 * Module scope rather than effect scope on purpose: React's StrictMode mounts
 * every effect twice in development, and an effect-scoped cache would throw the
 * first mount's sprites away and rebuild all of them.
 */
const spriteCache = new Map();

const hueBucket = (hue) => Math.round(hue / SPRITE_HUE_STEP);

function spritesFor(hue) {
  const bucket = hueBucket(hue);
  const cached = spriteCache.get(bucket);
  if (cached) return cached;

  if (spriteCache.size >= SPRITE_CACHE_MAX) spriteCache.clear();

  // Built from the bucket's own centre, not the incoming hue, so a bucket looks
  // identical no matter which side it was first reached from.
  const built = buildSprites(bucket * SPRITE_HUE_STEP);
  spriteCache.set(bucket, built);
  return built;
}

/**
 * Signed radial displacement with a real equilibrium, in px for this frame.
 * Positive pulls toward the anchor, negative pushes away.
 *
 *   (t − rest) · (1 − t)      where t = dist / radius
 *
 * The zero crossings are the entire point. It is zero *at* `rest`, negative
 * inside it and positive outside, and zero again at `radius` so a particle
 * entering the field of influence is not kicked.
 *
 * What this replaces was a hard sign flip at a fixed radius with a different
 * magnitude on each side — `dist < REPEL_RADIUS ? -1.7 : 1`. That has no
 * distance at which the net force is zero, so there was no rest state to reach:
 * a particle was pulled 1.40px inward at 58.01px and shoved 2.38px outward at
 * 57.99px, forever. Measured as a permanent 3.8px oscillation at 60fps and
 * 7.5px at 30fps — and because the displacement is scaled by `dt`, the
 * amplitude was a direct readout of frame time. That is what "the particles
 * shake and it feels like lag" was: the jitter grew every time a frame ran long.
 *
 * The continuous form converges to `rest` exactly, from inside or outside, with
 * **zero** residual jitter at 60, 30 and 20fps — verified by integrating this
 * function over 900 frames at each rate. No damping or velocity term is needed,
 * because the step size goes to zero as the particle approaches the fixed point.
 */
function shellForce(dist, radius, rest, gain, dt) {
  const t = dist / radius;
  return (t - rest / radius) * (1 - t) * gain * dt;
}

/**
 * Allocate a layer's full reference budget. How many of them are actually drawn
 * is decided per frame from the zone density and the viewport area — see `draw`.
 */
function seed(layer, width, height) {
  const count = Math.max(6, Math.round(layer.base * ALLOC));
  const particles = new Array(count);

  for (let i = 0; i < count; i += 1) {
    particles[i] = {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * layer.drift,
      vy: (Math.random() - 0.5) * layer.drift * 0.7,
      r: layer.sizeMin + Math.random() * (layer.sizeMax - layer.sizeMin),
      tone: Math.floor(Math.random() * TONES.length),
      phase: Math.random() * Math.PI * 2,
      pulse: 0.25 + Math.random() * 0.8,
      // Personal multiplier on the rest radius, so captured particles settle
      // across a band instead of onto one circle. A single shared rest radius
      // put every held particle at the same distance — measured as ten of them
      // sitting between 57 and 60px with nothing until 198px, which reads as a
      // hard ring rather than as dust responding to a hand.
      orbit: 0.72 + Math.random() * 0.56,
    };
  }

  return particles;
}

export default function ParticleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    // Device tier is detected on bind, and the frame cadence and DPR cap below
    // both depend on it — so initialise the stage before reading it.
    primeStage();

    let quality = stage.quality;
    let highTier = quality === 'high';
    let frameInterval = highTier ? 0 : LOW_TIER_FRAME_S;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    // Anything below `high` renders at 1x. Sprites are a 64x64 source drawn at
    // `p.r * 7` — 3.5 to 27px — so they are downsampled at every DPR and the extra
    // resolution buys nothing but 2.25x the fill. `stage.measureViewport` holds the
    // same cap for every frame after the first; change both together.
    let dpr = Math.min(window.devicePixelRatio || 1, highTier ? 2 : 1);

    let sprites = spritesFor(stage.air.hue);
    let spriteBucket = hueBucket(stage.air.hue);

    // Caps are a *share* of the layer's own allocation rather than a fixed count.
    // Deliberately not a share of the per-frame `visible` count: that would make
    // pointer reactivity fall with the viewport, and the cap exists to bound how
    // many particles can ever be captured on a screen big enough for it to be a
    // problem. On a narrow viewport `visible` is single-digit and the cap simply
    // stops binding, which is harmless — pointer forces need a fine pointer.
    const buildLayers = () =>
      LAYERS.map((layer) => {
        const particles = seed(layer, width, height);
        return {
          layer,
          particles,
          reactCap: Math.round(particles.length * layer.reactShare),
          focusCap: Math.round(particles.length * layer.focusShare),
        };
      });

    const layers = buildLayers();

    // Reused every frame. The link pass used to allocate two fresh arrays and
    // push particle references into them ~1600 times a frame, which is a steady
    // stream of garbage for the collector to sweep during scrolling. Four floats
    // per segment: x1, y1, x2, y2.
    //
    // Sized for every pair in the linking layer's full allocation. Only `visible`
    // of them are ever scanned and `visible <= particles.length`, so this is a
    // ceiling the pass cannot reach whatever the viewport or tier.
    const linkCapacity = (() => {
      const n = layers[layers.length - 1].particles.length;
      return Math.max(256, ((n * (n - 1)) / 2) * 4);
    })();
    const linkStrong = new Float32Array(linkCapacity);
    const linkFaint = new Float32Array(linkCapacity);

    /**
     * Canvas geometry always follows the viewport. Particle *positions* only
     * follow a **width** change.
     *
     * This split is the fix for the phone shake, and it is worth being precise
     * about why. Hiding or showing the mobile URL bar changes `innerHeight`,
     * which fires `resize`, which updates `stage.view.h`, which lands here. The
     * previous version multiplied every particle's `y` by `nextHeight /
     * height` on any change at all — so a single URL-bar toggle teleported the
     * whole field:
     *
     *   Android Chrome 390x844 -> 745   scaleY 0.8827   93.8px at y=800
     *   Android Chrome 412x915 -> 803   scaleY 0.8776   97.9px at y=800
     *   iOS Safari     390x844 -> 759   scaleY 0.8993   80.6px at y=800
     *
     * And it fires in **both** directions — the bar hides on scroll-down and
     * comes back on scroll-up — so the field snapped down and back up
     * repeatedly *within a single scroll gesture*. That is phone-only,
     * scroll-triggered, and it accounts for both halves of the report at once:
     * the shake, and the lag (each pass also cleared the canvas and reallocated
     * ~2.5MB of backing store).
     *
     * A width change is different in kind: it is an orientation flip or a real
     * window resize, the composition genuinely has to be reshaped, and it is not
     * something that happens mid-scroll. There, both axes rescale as before.
     */
    const resize = (nextWidth, nextHeight, nextDpr) => {
      const prevWidth = width;
      const prevHeight = height;

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      // The inline size overrides `inset-0`, so full coverage depends on these
      // being written on every change, height-only ones included.
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (nextWidth !== prevWidth) {
        const scaleX = prevWidth ? nextWidth / prevWidth : 1;
        const scaleY = prevHeight ? nextHeight / prevHeight : 1;

        // Keep the composition rather than reseeding into a new random field.
        layers.forEach(({ particles }) => {
          particles.forEach((p) => {
            p.x *= scaleX;
            p.y *= scaleY;
          });
        });
        return;
      }

      // Height-only, and shorter than before: every `y` is left exactly where it
      // was, so nothing on screen moves. The band the shrink stranded below the
      // fold is spread back over the new range instead of being left to the
      // draw loop's wrap, which would deposit all of it at `-margin` and read as
      // a clump arriving at the top edge. At 844 -> 745 that is ~11% of the
      // field, relocated where it is already off screen.
      if (nextHeight < prevHeight) {
        layers.forEach(({ particles }) => {
          for (let i = 0; i < particles.length; i += 1) {
            const p = particles[i];
            if (p.y > nextHeight + p.r * 8) p.y = Math.random() * nextHeight;
          }
        });
      }

      // Height-only and taller needs nothing: the strip the bar vacated fills in
      // from ordinary drift and wrapping within a second or so.
    };

    resize(width, height, dpr);

    /**
     * `stage.quality` is re-detected on every resize, orientation change and
     * pointer-capability change, and the tier controls the frame cadence, the
     * links, the pointer forces and the scroll smear — so it has to be followed
     * rather than read once at mount.
     *
     * It no longer touches the particle count, so a flip costs three assignments
     * and the field is never re-seeded. That used to be a rebuild of all three
     * layers, which mattered because the flip arrives on a resize: exactly when
     * the device is least able to absorb 245 fresh allocations. The count follows
     * the viewport continuously instead, through `areaScale` in `draw`.
     */
    const applyQuality = (next) => {
      quality = next;
      highTier = next === 'high';
      // Reset to the *active* low-tier cadence rather than the idle one; the
      // callback re-derives from `quietClock`, which cannot be stale here because
      // it only ever accumulates inside the low-tier branch.
      frameInterval = highTier ? 0 : LOW_TIER_FRAME_S;
    };

    const draw = (s, dt) => {
      const air = s.air;

      // Keep sprite tint in step with the blended section hue. Steady state is
      // one integer compare; a bucket change is a Map hit after first visit.
      const bucket = hueBucket(air.hue);
      if (bucket !== spriteBucket) {
        sprites = spritesFor(air.hue);
        spriteBucket = bucket;
      }

      // Vertical smear on a fast scroll. It triples the additively-blended area
      // (5% → 15% of the canvas, measured at 390x812) at exactly the moment the
      // device is already busy compositing a scroll, so low tier does without.
      const scrollBoost = clamp(Math.abs(s.scroll.velocity) / 2200, 0, 1);
      const stretch = highTier ? 1 + scrollBoost * 2.4 : 1;

      // How much of the reference composition this viewport is worth. Bounds
      // overdraw at every width, and is the reason a mis-detected tier is now a
      // cosmetic problem rather than a 7x one. See REFERENCE_AREA.
      const areaScale = clamp((width * height) / REFERENCE_AREA, AREA_FLOOR, 1);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let li = 0; li < layers.length; li += 1) {
        const { layer, particles, reactCap, focusCap } = layers[li];
        // The single count that governs cost: both the paint loop and the O(n²)
        // link scan are bounded by it, and the soft `edge` fade below means it can
        // change on any frame without popping. Scaling here rather than at seed
        // time is what lets the field thin continuously as a window narrows,
        // without reallocating anything.
        const visible = clamp(
          Math.round(particles.length * (air.density / ALLOC) * areaScale),
          0,
          particles.length
        );

        const pointerLive = highTier && s.finePointer && s.pointer.engaged;
        const focusLive = s.focus.strength > 0.04;

        for (let i = 0; i < visible; i += 1) {
          const p = particles[i];

          // ── motion ──
          const speed = air.speed * dt;
          p.x += p.vx * speed;
          p.y += p.vy * speed;

          // Lateral sway gives the field a breathing, non-linear feel.
          p.x +=
            Math.sin(s.time * 0.4 + p.phase) * air.sway * layer.depth * dt * 26;

          // Scroll drags the planes at different rates — parallax through motion
          // rather than through transform.
          p.y -= s.scroll.velocity * dt * layer.depth * 0.32;

          // ── pointer halo ──
          // Only the first `reactCap` particles of a layer ever respond. The
          // array order is random and fixed, so this is a stable free subset —
          // no sorting, no per-frame bookkeeping. It is also the thing that
          // bounds how many particles can ever collect: the old force captured
          // anything that crossed its radius and had no way to release it (the
          // pull reached 82px/s against a particle's own 20px/s drift), so the
          // count near the cursor only ever went up. Now at most 18 of 245 can
          // gather, and the rest drift past untouched.
          if (pointerLive && i < reactCap) {
            const dx = s.pointer.sx - p.x;
            const dy = s.pointer.sy - p.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < POINTER_RADIUS * POINTER_RADIUS) {
              const dist = Math.sqrt(distSq) || 1;
              const force = shellForce(
                dist,
                POINTER_RADIUS,
                POINTER_REST * p.orbit,
                POINTER_GAIN * layer.react,
                dt
              );
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          // ── focus gather ──
          // Same shell force, same capping. A focus zone now draws a loose ring
          // around its hero element instead of collapsing the field onto it.
          if (focusLive && i < focusCap) {
            const dx = s.focus.x - p.x;
            const dy = s.focus.y - p.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < FOCUS_RADIUS * FOCUS_RADIUS) {
              const dist = Math.sqrt(distSq) || 1;
              const force = shellForce(
                dist,
                FOCUS_RADIUS,
                FOCUS_REST * p.orbit,
                FOCUS_GAIN * s.focus.strength * layer.depth,
                dt
              );
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          // ── wrap ──
          const margin = p.r * 8;
          if (p.x < -margin) p.x = width + margin;
          else if (p.x > width + margin) p.x = -margin;
          if (p.y < -margin) p.y = height + margin;
          else if (p.y > height + margin) p.y = -margin;

          // ── paint ──
          // Soft edge on the last particle so density changes don't pop.
          const edge = clamp(visible - i, 0, 1);
          const twinkle = 0.72 + Math.sin(s.time * p.pulse + p.phase) * 0.28;
          ctx.globalAlpha = clamp(layer.alpha * air.glow * twinkle * edge, 0, 1);

          const size = p.r * 7;
          const h = size * (layer.depth > 0.3 ? stretch : 1);
          ctx.drawImage(sprites[p.tone], p.x - size / 2, p.y - h / 2, size, h);
        }

        // ── connective tissue (near layer only, high tier only) ──
        if (layer.link && highTier && air.link > 0.05) {
          let strongLen = 0;
          let faintLen = 0;

          for (let i = 0; i < visible; i += 1) {
            const a = particles[i];
            for (let j = i + 1; j < visible; j += 1) {
              const b = particles[j];
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const distSq = dx * dx + dy * dy;
              if (distSq > LINK_RADIUS * LINK_RADIUS) continue;

              if (distSq < LINK_RADIUS * LINK_RADIUS * 0.36) {
                if (strongLen + 4 > linkStrong.length) continue;
                linkStrong[strongLen] = a.x;
                linkStrong[strongLen + 1] = a.y;
                linkStrong[strongLen + 2] = b.x;
                linkStrong[strongLen + 3] = b.y;
                strongLen += 4;
              } else {
                if (faintLen + 4 > linkFaint.length) continue;
                linkFaint[faintLen] = a.x;
                linkFaint[faintLen + 1] = a.y;
                linkFaint[faintLen + 2] = b.x;
                linkFaint[faintLen + 3] = b.y;
                faintLen += 4;
              }
            }
          }

          ctx.lineWidth = 1;

          for (let tier = 0; tier < 2; tier += 1) {
            const buffer = tier === 0 ? linkStrong : linkFaint;
            const length = tier === 0 ? strongLen : faintLen;
            if (!length) continue;

            ctx.globalAlpha = air.link * (tier === 0 ? 0.3 : 0.12);
            ctx.strokeStyle = `hsla(${air.hue + 12}, 88%, 74%, 1)`;
            ctx.beginPath();
            for (let k = 0; k < length; k += 4) {
              ctx.moveTo(buffer[k], buffer[k + 1]);
              ctx.lineTo(buffer[k + 2], buffer[k + 3]);
            }
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    /**
     * Keep a parked frame the size of the viewport.
     *
     * The live subscriber below checks the viewport itself, so a still frame is
     * the one state with nothing watching it — and the canvas carries an inline
     * `width`/`height` that overrides `inset-0`, so coverage depends entirely on
     * that check running. Without this, a rotation or a window resize leaves the
     * parked composition at whatever size it was drawn at, with a hard edge where
     * the field stops: measured as a 375x812 frame sitting in a 768x1024 viewport
     * after a governor demotion, the remaining 393px of width and 212px of height
     * simply empty.
     *
     * Deliberately **not** `{ continuous: true }`. A default subscriber does not
     * hold the loop awake, and `resize` / `orientationchange` are already wake
     * sources — so this costs nothing on an idle page (measured: 0 style writes
     * and one 1Hz heartbeat while asleep) and runs on precisely the frames where
     * the size actually changed.
     *
     * `0.016` rather than the real `dt`, for the same reason the first still frame
     * uses it: after a sleep `dt` can be most of a second, and integrating that
     * would slide every particle instead of redrawing the same composition.
     */
    const watchViewport = () =>
      subscribe((s) => {
        if (s.view.w === width && s.view.h === height && s.view.dpr === dpr) return;
        resize(s.view.w, s.view.h, s.view.dpr);
        draw(s, 0.016);
      });

    /**
     * Two ways to end up as a single still frame of the same composition, and the
     * still frame is the point in both: the field is dust and light, not motion, so
     * a frozen one reads as a designed background rather than as something broken.
     *
     * `reduced` is the visitor's stated preference. `min` is the weakest device
     * tier — two cores or less, a gigabyte or less, or Data Saver on — where 41
     * sprite blits twelve times a second is still 41 blits twelve times a second
     * of a battery that has better uses. Neither one draws again, so the canvas
     * costs one `clearRect` for the whole session plus one per viewport change.
     */
    if (reduced || quality === 'min') {
      draw(stage, 0.016);
      const unwatch = watchViewport();
      return () => unwatch();
    }

    let renderClock = 0;
    let quietClock = 0;
    /**
     * Assigned immediately below, and read from inside the callback: a governor
     * demotion to `min` has to be able to unsubscribe the very frame it lands.
     */
    let unsubscribe = null;

    /**
     * Is the visitor doing anything the field should answer promptly?
     *
     * These three are the only stage values `draw` reads that a person controls —
     * scroll velocity, the cursor, and a focus gather. Everything else it draws is
     * autonomous. The fine-pointer term is deliberate: `engaged` goes true for a
     * touch pointer too, and pointer forces are disabled on a coarse pointer
     * anyway, so counting it would hold a phone at the active cadence for a
     * response that is not being rendered.
     */
    const isActive = (s) =>
      Math.abs(s.scroll.velocity) > IDLE_VELOCITY ||
      (s.pointer.engaged && s.finePointer) ||
      s.focus.strength > IDLE_FOCUS;

    unsubscribe = subscribe(
      (s, dt) => {
        if (document.hidden) return;

        if (s.view.w !== width || s.view.h !== height || s.view.dpr !== dpr) {
          resize(s.view.w, s.view.h, s.view.dpr);
        }

        if (s.quality !== quality) applyQuality(s.quality);

        // Demoted to `min` mid-session, by the governor rather than by detection.
        // Draw one last frame — the composition stays exactly where it is, at the
        // DPR the same demotion just lowered — then hand off to the size watcher
        // so the parked frame still follows the viewport.
        //
        // The swap is deliberately subscribe-then-unsubscribe: the other order
        // takes `listeners` through zero, and the unsubscribe closure calls
        // `stop()` there, so the loop would be torn down and restarted for no
        // reason. Both orders are safe — `frame` re-checks `listeners.size` after
        // its write phase — but this one does no work. `Set.forEach` visits an
        // entry added during iteration, so the watcher runs once more this frame
        // and returns immediately, the size being unchanged.
        if (quality === 'min') {
          draw(s, dt);
          const stopLive = unsubscribe;
          unsubscribe = watchViewport();
          stopLive?.();
          return;
        }

        if (frameInterval > 0) {
          if (isActive(s)) {
            quietClock = 0;
            frameInterval = LOW_TIER_FRAME_S;
          } else {
            quietClock += dt;
            if (quietClock >= IDLE_SETTLE_S) frameInterval = IDLE_FRAME_S;
          }

          renderClock += dt;
          if (renderClock < frameInterval) return;
          // Ceiling is the interval itself, not a flat 0.05: an idle step is 83ms,
          // and clamping that to 50ms would discard 40% of the elapsed time on
          // every step — the drift would run slow while idle and visibly jump to
          // speed on the first scroll. Still bounded, so a long stall resumes
          // rather than teleporting a second of travel.
          const step = Math.min(renderClock, Math.max(0.05, frameInterval));
          renderClock = 0;
          draw(s, step);
          return;
        }

        draw(s, dt);
      },
      // Every pixel this draws is a function of elapsed time — twinkle, sway,
      // drift — so it must not be a subscriber the stage is allowed to sleep
      // under. One continuous subscriber keeps the loop awake for everybody,
      // which is why low and high tier behave exactly as they always have and
      // only the two still-frame paths above ever let the stage stop.
      { continuous: true }
    );

    return () => unsubscribe?.();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
