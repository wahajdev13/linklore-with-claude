import { Check, Link2, MousePointerClick, Sparkles } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import Scene from '../fx/Scene';
import useTemplates from '../../hooks/useTemplates';
import { sanitizeExternalUrl } from '../../utils/externalUrl';

const STEPS = [
  {
    number: '01',
    kicker: 'Choose',
    title: 'Pick the story',
    body: 'Browse the gallery and take the one that fits your moment. Every story has a preview, so you know exactly what you are sending before you pay for it.',
    icon: MousePointerClick,
  },
  {
    number: '02',
    kicker: 'Customize',
    title: 'Make it theirs',
    body: 'Keep it exactly as previewed, or hand us their name, your letter, a colour theme and up to eight photos. We build the page around them.',
    icon: Sparkles,
  },
  {
    number: '03',
    kicker: 'Receive',
    title: 'Send the link',
    body: 'Your finished website lands in your WhatsApp within 1–2 days. All that is left is choosing the moment you press send.',
    icon: Link2,
  },
];

/**
 * Each step owns a trapezoid window on the pinned timeline: fade in from `a`, hold
 * `b`→`c`, out by `d`. The windows overlap generously, which is what makes the
 * artifact planes dissolve through each other where they meet. The first and last
 * extend past the ends so the sequence never opens or closes on an empty stage.
 *
 * There is only one window set. An earlier version needed a second, tighter one
 * for the copy, because cross-fading text through a single grid cell printed two
 * headlines on top of each other. The copy panels are a full viewport wide now, so
 * two of them can never occupy the same space and the problem is gone.
 */
const WINDOWS = [
  { a: -1, b: 0, c: 0.2, d: 0.42 },
  { a: 0.22, b: 0.44, c: 0.58, d: 0.8 },
  { a: 0.6, b: 0.82, c: 1.2, d: 2 },
];

/**
 * A trapezoid window as a CSS expression. The reciprocals are baked in as
 * literals because `calc()` cannot divide by a `var()`, and the whole thing is
 * min/clamp so it needs no `abs()` — the result is a plain number that CSS can
 * multiply into any transform.
 */
const focusExpr = ({ a, b, c, d }) =>
  `clamp(0, min((var(--pps, 0) - ${a}) * ${(1 / (b - a)).toFixed(4)}, (${d} - var(--pps, 0)) * ${(1 / (d - c)).toFixed(4)}), 1)`;

const FOCUS_VARS = {
  '--f0': focusExpr(WINDOWS[0]),
  '--f1': focusExpr(WINDOWS[1]),
  '--f2': focusExpr(WINDOWS[2]),
};

/**
 * Plane geometry, expressed as percentages of the stage — the 1400px box that
 * matches `.shell`'s content width, centred and capped. Anchoring in `vw` instead
 * looked correct at 1440 and fell apart at 1920: every plane drifted outward with
 * the viewport, leaving the copy in the left third, the artifact crushed against
 * the right edge, and a third of a screen of nothing between them. Percentages of
 * a capped stage make the composition pixel-identical at every width above 1400
 * and scale it proportionally below.
 *
 * Each plane travels a different distance, and each one's items are spaced by
 * exactly half that distance — which is what keeps every plane in sync at each
 * step centre despite the different rates:
 *
 *   step i is centred when  pps = i / 2
 *   item i sits at          i * (travel / 2)
 *   plane is translated by  pps * -travel
 *   → net offset at step i:  i*(travel/2) − (i/2)*travel  =  0   ✓
 *
 * The artifact plane travels only 25%, so its frames sit 12.5% apart while being
 * 27% wide. That 54% overlap is the cross-dissolve — three elements reading as one
 * object changing state.
 *
 * These numbers were solved, not guessed, against three hard constraints:
 *
 *   1. Copy must never be clipped by the stage edge while fully opaque. A first
 *      attempt gave copy the full rate and it crossed the left edge during its own
 *      plateau — "Make it theirs" rendered as "ke it theirs".
 *   2. Copy must never be lit on top of a visible artifact. Copy travels further
 *      than the near-static artifact band, so it has to cross it; the opacity
 *      window is what keeps it dark while it does.
 *   3. Adjacent artifacts must overlap enough to dissolve rather than cut.
 *
 * At these values: 0px clipped at full opacity, ~147px of dark copy over an
 * artifact at worst, 54% artifact overlap.
 */
const PLANES = {
  numerals: { travel: 10, anchor: 5, lean: 3 },
  artifacts: { travel: 25, anchor: 81, lean: 13 },
  copy: { travel: 41, anchor: 18.5, lean: 6 },
};

const PALETTE = ['#ec4899', '#a855f7', '#f472b6', '#8b5cf6'];

/** How far a plane slides, and how much it lags vertically under scroll velocity. */
const planeStyle = ({ travel, lean }) => ({
  '--travel': `${-travel}%`,
  '--lean': `${lean}px`,
});

/** Item i on a plane: offset by half the plane's travel per step, so every plane
 *  lands its own item i at rest when `pps` reaches i/2. */
const itemStyle = ({ travel, anchor }, index) => ({
  left: `${anchor + index * (travel / 2)}%`,
  '--focus': `var(--f${index})`,
  '--center': index * 0.5,
});

/** Browser chrome wrapper — the shell every artifact state is built on. */
function Chrome({ image, showUrl = false, url = '', children }) {
  const safeImage = sanitizeExternalUrl(image);

  return (
    <div className="glass h-full w-full overflow-hidden rounded-[18px] shadow-[0_40px_110px_-40px_rgba(0,0,0,0.95)]">
      <div className="flex items-center gap-1.5 border-b border-white/[0.07] bg-black/45 px-3 py-2">
        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/10" />
        {showUrl && (
          <span className="ml-2 truncate rounded bg-white/[0.04] px-2 py-0.5 text-[8px] tracking-[0.12em] text-white/60">
            {url}
          </span>
        )}
      </div>
      <div className="relative h-[calc(100%-1.9rem)]">
        {safeImage ? (
          <img
            src={safeImage}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-pink-500/35 via-fuchsia-500/20 to-purple-600/35" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        {children}
      </div>
    </div>
  );
}

/** The colour wash that arrives with customisation and stays through delivery. */
function Tint() {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 opacity-50 bg-[linear-gradient(150deg,rgba(236,72,153,0.45),rgba(139,92,246,0.35)_55%,transparent)]"
    />
  );
}

/**
 * One artifact per step, each showing the product at that moment of its life:
 * a stack of candidates being chosen between, a page being made specific, a link
 * arriving. Because the artifact plane travels so much more slowly than the copy,
 * consecutive artifacts overlap at the centre and dissolve through each other —
 * so three separate elements read as one object changing state.
 */
function Artifact({ index, images }) {
  if (index === 0) {
    return (
      <div className="relative aspect-[5/4] w-full">
        {/* The candidates not chosen. They fly outward as the choice lands. */}
        <div
          className="seq-ghost absolute inset-0"
          style={{ '--fan-x': '74px', '--fan-y': '-50px', '--fan-r': '7deg' }}
        >
          <Chrome image={images[2] ?? images[0]} />
        </div>
        <div
          className="seq-ghost absolute inset-0"
          style={{ '--fan-x': '-60px', '--fan-y': '-24px', '--fan-r': '-4deg' }}
        >
          <Chrome image={images[1] ?? images[0]} />
        </div>

        <div className="absolute inset-0">
          <Chrome image={images[0]} />
        </div>

        <span className="type-micro absolute -right-4 top-[42%] rounded-full border border-pink-400/45 bg-pink-500/20 px-3 py-1.5 text-pink-100">
          This one
        </span>
      </div>
    );
  }

  if (index === 1) {
    return (
      <div className="relative aspect-[5/4] w-full">
        <div className="absolute inset-0">
          <Chrome image={images[0]} showUrl url="linklore.site/for-ayesha">
            <Tint />
          </Chrome>
        </div>

        <div className="glass absolute -bottom-7 -left-4 w-[72%] space-y-3 rounded-2xl p-4 sm:-left-8">
          <div>
            <p className="type-micro mb-1.5 text-white/50">Their name</p>
            <p className="type-editorial text-xl text-white">
              Ayesha
              <span className="ml-0.5 inline-block h-5 w-0.5 translate-y-0.5 animate-pulse bg-pink-400 align-middle" />
            </p>
          </div>
          <div className="hairline" />
          <div className="flex items-center gap-2">
            {PALETTE.map((color, i) => (
              <span
                key={color}
                className={`h-5 w-5 rounded-full ${
                  i === 1
                    ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-[#12121a]'
                    : ''
                }`}
                style={{ background: color }}
              />
            ))}
            <span className="type-micro ml-auto text-white/50">+ 6 photos</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-[5/4] w-full">
      <div className="absolute inset-0">
        <Chrome image={images[0]} showUrl url="linklore.site/for-ayesha">
          <Tint />
        </Chrome>
      </div>

      <div className="absolute -bottom-6 -left-3 w-[82%] rounded-2xl rounded-bl-md border border-emerald-400/25 bg-emerald-500/[0.14] p-4 sm:-left-7">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/25">
            <Check className="h-3.5 w-3.5 text-emerald-300" />
          </span>
          <p className="text-sm font-medium text-emerald-100">Your story is ready</p>
        </div>
        <p className="mt-2.5 truncate rounded-lg bg-black/35 px-3 py-2 text-xs text-white/65">
          linklore.site/for-ayesha
        </p>
        <p className="type-micro mt-2.5 text-emerald-200/70">Delivered · 1 day</p>
      </div>
    </div>
  );
}

function StepCopy({ step }) {
  const Icon = step.icon;

  return (
    <div className="max-w-md">
      <div className="seq-line flex items-center gap-4" style={{ '--lag': 0 }}>
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-pink-400/25 bg-pink-500/10">
          <Icon className="h-5 w-5 text-pink-300" strokeWidth={1.5} />
        </span>
        <p className="type-micro text-pink-300/80">
          {step.number} — {step.kicker}
        </p>
      </div>

      <h3 className="seq-line type-major mt-7 text-white" style={{ '--lag': 0.12 }}>
        {step.title}
      </h3>

      <p
        className="seq-line mt-5 text-[1.0625rem] leading-8 text-white/50"
        style={{ '--lag': 0.24 }}
      >
        {step.body}
      </p>
    </div>
  );
}

export default function ProcessSequence() {
  const { templates } = useTemplates();
  const images = templates.slice(0, 3).map((template) => template.thumbnail);

  return (
    <Scene
      id="how-it-works"
      air={{ density: 0.75, hue: 306, speed: 1.05, link: 0.4, glow: 1, sway: 0.5 }}
      // Height and smoothing are both pacing, and both were too fast to read.
      //
      // Pin travel is `height − 100vh`, so 280vh gave 180vh for all three steps
      // — 60vh each. Holding the Down arrow scrolls roughly 1200px/s, which at a
      // 900px viewport ran the entire sequence past in about 1.35s, ~0.45s per
      // step. 560vh gives 460vh of travel, ~153vh per step, ~3.4s end to end.
      //
      // `smooth` halves the default rate, doubling the settle time to ~330ms, so
      // the planes keep gliding for a beat after the key comes up. That matters
      // more than the height for a held key: with the default the track stopped
      // dead the instant the input did.
      //
      // Neither number touches the solved plane geometry below — PLANES and the
      // trapezoid WINDOWS are functions of `--pps` over 0→1 and are independent
      // of how long that takes or how much it trails `--pp`.
      className="pin-scene relative isolate lg:h-[560vh]"
      pin
      smooth={3}
    >
      {/* ── Desktop: pinned horizontal sequence ──
          `h-full` is load-bearing. A sticky element can only stick within its
          containing block, and this wrapper is a plain block whose only in-flow
          child is the 100svh sticky div — so without it the wrapper collapses to
          one viewport inside a 560vh Scene and the pin has no travel at all. */}
      <div className="seq-pinned hidden h-full lg:block">
        <div
          className="sticky top-0 h-[100svh] overflow-hidden"
          style={FOCUS_VARS}
        >
          <Atmosphere
            orbs={[
              {
                size: 620,
                top: '10%',
                left: '55%',
                color: 'rgba(236,72,153,0.17)',
                duration: 28,
              },
            ]}
          />

          {/* ── The stage: a centred, capped box that every plane is positioned
                  against. Without it the planes were anchored in `vw` and the
                  whole composition spread apart as the viewport grew. 1400px
                  matches `.shell`'s content width, so the travelling planes line
                  up with the header and the rail. ── */}
          <div className="absolute inset-y-0 left-1/2 w-full max-w-[1400px] -translate-x-1/2">
            {/* ── Background plane: giant numerals, almost still ── */}
            <div
              className="seq-plane pointer-events-none"
              aria-hidden="true"
              style={planeStyle(PLANES.numerals)}
            >
              {STEPS.map((item, index) => (
                <span
                  key={item.number}
                  className="ghost seq-numeral text-[clamp(9rem,22vw,20rem)]"
                  style={itemStyle(PLANES.numerals, index)}
                >
                  {item.number}
                </span>
              ))}
            </div>

            {/* ── Midground plane: the product. Travels slowly, so consecutive
                    frames overlap and dissolve through each other. ── */}
            <div className="seq-plane" style={planeStyle(PLANES.artifacts)}>
              {STEPS.map((item, index) => (
                <div
                  key={item.number}
                  className="seq-artifact"
                  aria-hidden="true"
                  style={itemStyle(PLANES.artifacts, index)}
                >
                  <Artifact index={index} images={images} />
                </div>
              ))}
            </div>

            {/* ── Foreground plane: the explanation, sweeping past ── */}
            <div className="seq-plane" style={planeStyle(PLANES.copy)}>
              {STEPS.map((item, index) => (
                <div
                  key={item.number}
                  className="seq-panel"
                  style={itemStyle(PLANES.copy, index)}
                >
                  <StepCopy step={item} />
                </div>
              ))}
            </div>
          </div>

          {/* ── Header and rail: anchored to the viewport, not travelling ── */}
          <div className="shell absolute inset-x-0 top-[calc(var(--nav-h)+0.5rem)]">
            <div className="flex items-end justify-between gap-8">
              <div>
                <p className="type-micro text-pink-300/80">003 — How it works</p>
                <h2 className="type-editorial mt-4 text-[clamp(1.875rem,3.2vw,3rem)] text-white/90">
                  Three steps, one link.
                </h2>
              </div>

              {/* Cross-fades off the same windows as everything else, so it can
                  never drift out of step with the pin the way an
                  IntersectionObserver-derived counter did. */}
              <p
                className="type-micro flex items-baseline gap-1.5 tabular-nums text-white/50"
                aria-hidden="true"
              >
                <span className="relative inline-block h-[1em] w-[2ch] text-right">
                  {STEPS.map((item, index) => (
                    <span
                      key={item.number}
                      className="seq-tick absolute inset-0"
                      style={{ '--focus': `var(--f${index})` }}
                    >
                      {item.number}
                    </span>
                  ))}
                </span>
                <span className="text-white/50">/ 03</span>
              </p>
            </div>
          </div>

          <div className="shell absolute inset-x-0 bottom-12">
            <div className="relative h-px w-full bg-white/10">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 block w-full origin-left bg-gradient-to-r from-pink-400 to-purple-500"
                style={{ transform: 'scaleX(var(--pps, 0))' }}
              />
              <span aria-hidden="true" className="seq-rail-dot inset-y-0 block">
                <span className="absolute -right-1 top-1/2 block h-2 w-2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_rgba(236,72,153,0.9)]" />
              </span>
            </div>
            <div className="mt-4 flex justify-between">
              {STEPS.map((item, index) => (
                <p
                  key={item.number}
                  className="seq-tick type-micro text-white"
                  style={{ '--focus': `var(--f${index})` }}
                >
                  {item.kicker}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Stacked: mobile, and the reduced-motion path at every width ──
              A horizontal track held still is unreadable — two of the three
              panels sit off-screen with no way to bring them in. So reduced
              motion gets this instead of a frozen pin: same content, same
              artifacts, each already in the state its step describes.

              Because it serves desktop too, it uses `.shell` and goes
              two-column from `md` up. As a bare `px-6` single column it left
              everything crushed against the left edge of a 1920px viewport with
              half a screen of nothing beside it. */}
      <div className="seq-stacked band relative lg:hidden">
        <div className="shell">
          <p className="type-micro text-pink-300/80">003 — How it works</p>
          <h2 className="type-editorial mt-4 text-[2.125rem] leading-tight text-white/90 md:text-[2.75rem]">
            Three steps, one link.
          </h2>

          <div className="mt-10 space-y-12 md:mt-20 md:space-y-28">
            {STEPS.map((item, index) => (
              <div
                key={item.number}
                className="grid items-center gap-12 md:grid-cols-2 md:gap-16"
                data-reveal="rise"
                // Pin this step's window wide open so the shared choreography
                // classes resolve to its finished state with no scroll input.
                style={{ '--focus': 1, '--pps': index * 0.5 }}
              >
                <StepCopy step={item} />

                {/* `ml-8` keeps the artifact's deliberately-overhanging props
                    (the customise card, the delivery bubble) on screen. Flush to
                    the container they hung off the left edge of the page. Their
                    overhang also shrinks below `sm`: at 320 the artifact is
                    already flush with the 24px gutter, so the full -left-8/-7
                    punched 8px and 4px past the viewport edge. */}
                <div className="mx-auto w-full max-w-[300px] sm:max-w-[380px] md:mx-0 md:ml-8 md:max-w-[420px] md:justify-self-end">
                  <Artifact index={index} images={images} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Scene>
  );
}
