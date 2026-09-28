import { useRef } from 'react';
import { ArrowUpRight, Clock3, Eye, MessageCircle } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import Magnetic from '../fx/Magnetic';
import RevealText from '../fx/RevealText';
import Scene from '../fx/Scene';
import useGoToSection from '../../hooks/useGoToSection';
import usePointerVars from '../../hooks/usePointerVars';
import useTemplates from '../../hooks/useTemplates';
import { sanitizeExternalUrl } from '../../utils/externalUrl';
import hideBrokenThumbnail from '../../utils/imageFallback';

const TRUST = [
  { icon: Clock3, label: '1–2 day delivery' },
  { icon: Eye, label: 'Preview before you pay' },
  { icon: MessageCircle, label: 'Delivered on WhatsApp' },
];

/** Depth, placement and drift for the floating preview cluster. */
const FLOATERS = [
  {
    className: 'left-[6%] top-[4%] w-[54%] rotate-[-7deg]',
    depth: 34,
    lift: 90,
    duration: 9,
    delay: 0,
    z: 'z-20',
  },
  {
    className: 'right-[2%] top-[26%] w-[50%] rotate-[6deg]',
    depth: 20,
    lift: 55,
    duration: 11,
    delay: -3,
    z: 'z-30',
  },
  {
    className: 'left-[18%] bottom-[3%] w-[46%] rotate-[3deg]',
    depth: 10,
    lift: 28,
    duration: 13,
    delay: -6,
    z: 'z-10',
  },
];

const FALLBACK_GRADIENTS = [
  'from-pink-500/45 via-fuchsia-500/25 to-purple-600/40',
  'from-violet-500/40 via-purple-500/25 to-pink-500/40',
  'from-rose-500/40 via-pink-500/25 to-indigo-500/35',
];

/**
 * A miniature website, not a card. The fake chrome does the explaining: whatever
 * is inside this frame is a *site* you can send someone.
 *
 * These sit above the fold, so the images load eagerly. They were `loading:
 * lazy`, which meant the hero's centrepiece arrived as three black rectangles and
 * filled in afterwards — the worst possible first impression.
 */
function PreviewFrame({ template, gradient, label, priority = false }) {
  const safeThumbnail = sanitizeExternalUrl(template?.thumbnail);

  return (
    <div className="glass overflow-hidden rounded-[18px] shadow-[0_30px_80px_-28px_rgba(0,0,0,0.85)]">
      <div className="flex items-center gap-1.5 border-b border-white/[0.07] bg-black/40 px-3 py-2">
        <span className="h-1.5 w-1.5 rounded-full bg-white/20" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
        <span className="h-1.5 w-1.5 rounded-full bg-white/10" />
        <span className="ml-2 truncate text-[8px] tracking-[0.14em] text-white/50">
          linklore.site/{label}
        </span>
      </div>

      <div className="relative aspect-[4/3] overflow-hidden">
        {safeThumbnail ? (
          <img
            src={safeThumbnail}
            alt=""
            loading="eager"
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            onError={hideBrokenThumbnail}
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${gradient}`} />
        )}
        {/* Lighter than it was: the thumbnails are already dark, and a black/75
            scrim on top of them turned the frames into empty boxes. */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
        <div className="absolute inset-x-3 bottom-2.5">
          <p className="type-editorial text-[14px] leading-tight text-white/95">
            {template?.title || 'For the one who kept every ticket stub'}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact by design: the catalog sits immediately below, so the hero's job is to
 * say what this is and get out of the way, not to own a full viewport.
 *
 * On desktop it also recedes. The Scene is 135vh with an inner sticky viewport, so
 * the hero holds still for ~35vh while shrinking, dimming and fading, and the
 * catalog climbs over it. Two structural notes:
 *
 * · The sticky is on an inner div, never on the Scene. `useScene`/`registerZone`
 *   cache the Scene's geometry in document space and `smoothScrollTo` measures the
 *   id target with `getBoundingClientRect().top + scrollY` — making the Scene
 *   itself sticky would break both.
 * · The Scene must NOT carry `overflow: hidden`. On a tall wrapper that becomes the
 *   sticky child's nearest scroll container, and a container that never scrolls
 *   means a sticky that never sticks. The clip moves inward.
 */
export default function HeroScene() {
  const goToSection = useGoToSection();
  const layerRef = useRef(null);
  const { templates } = useTemplates();

  usePointerVars(layerRef);

  const floaters = FLOATERS.map((config, index) => ({
    ...config,
    template: templates[index],
    gradient: FALLBACK_GRADIENTS[index % FALLBACK_GRADIENTS.length],
  }));

  return (
    <Scene
      id="home"
      air={{ density: 1.2, hue: 322, speed: 1.15, link: 0.75, glow: 1.15, sway: 0.55 }}
      className="pin-scene relative isolate lg:h-[135vh]"
      pin
    >
      <div className="pin-viewport lg:sticky lg:top-0 lg:h-[100svh]">
        <div className="hero-recede relative flex h-full min-h-[88svh] flex-col justify-between overflow-hidden rounded-[28px] pb-7 pt-[calc(var(--nav-h)+1rem)]">
          <Atmosphere
            vignette
            orbs={[
              {
                size: 620,
                top: '-16%',
                left: '48%',
                color: 'rgba(236,72,153,0.26)',
                duration: 24,
              },
              {
                size: 520,
                bottom: '-22%',
                right: '-6%',
                color: 'rgba(139,92,246,0.24)',
                duration: 31,
                delay: -8,
              },
              {
                size: 380,
                bottom: '4%',
                left: '-8%',
                color: 'rgba(217,70,239,0.18)',
                duration: 28,
                delay: -14,
              },
            ]}
            beams={[
              { left: '18%', width: 200, rotate: -15, duration: 14 },
              { right: '24%', width: 150, rotate: 12, duration: 18, delay: -5 },
            ]}
          />

          {/* The brand as scenery: bleeds past both edges, drifts on exit. One of
              only two ghost words on the page — six of them was wallpaper. */}
          <div
            aria-hidden="true"
            className="hero-ghost pointer-events-none absolute inset-x-0 bottom-[8%] flex justify-center"
          >
            <span className="ghost ghost--stroke text-[clamp(5rem,22vw,19rem)]">
              LINKLORE
            </span>
          </div>

          <div
            ref={layerRef}
            className="shell relative z-10 grid w-full flex-1 grid-cols-1 items-center gap-y-10 lg:grid-cols-12 lg:gap-x-8"
          >
            {/* ── Foreground copy: indented line by line for a diagonal edge ── */}
            <div className="lg:col-span-7 xl:col-span-6">
              <div
                className="flex items-center gap-3"
                data-reveal="rise"
                style={{ '--reveal-delay': '60ms' }}
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-pink-400/70" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-pink-400" />
                </span>
                <p className="type-micro text-pink-300/90">
                  Emotional story websites
                </p>
              </div>

              <RevealText
                as="h1"
                className="type-mega settle mt-5 text-white"
                  data-settle
                delay={140}
                lines={[
                  <span key="a" className="block">
                    Memories,
                  </span>,
                  <span key="b" className="block pl-[0.1em] text-white/85">
                    turned into
                  </span>,
                  <span
                    key="c"
                    className="ink-gradient ink-gradient--live block pl-[0.2em]"
                  >
                    websites
                  </span>,
                ]}
              />

              <p
                className="mt-6 max-w-[30rem] text-[1.0625rem] leading-8 text-white/55 lg:ml-[0.2em]"
                data-reveal="rise"
                style={{ '--reveal-delay': '460ms' }}
              >
                For proposals, birthdays and anniversaries — a website built around
                one person, hand-made and delivered to your WhatsApp in 1–2 days.
              </p>

              <div
                className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center lg:ml-[0.2em]"
                data-reveal="rise"
                style={{ '--reveal-delay': '560ms' }}
              >
                <Magnetic
                  onClick={() => goToSection('templates')}
                  data-cursor="expand"
                  className="sheen cta-glow group inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-8 py-4 text-[0.9375rem] font-semibold text-white transition-transform duration-300 active:scale-95"
                >
                  Browse the stories
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Magnetic>

                <Magnetic
                  onClick={() => goToSection('how-it-works')}
                  strength={0.18}
                  className="glass inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-[0.9375rem] font-medium text-white/75 transition-colors duration-300 hover:text-white active:scale-95"
                >
                  See how it&rsquo;s made
                </Magnetic>
              </div>

              {/* One frame on a phone, not a cropped cluster.
                  The two-frame version anchored its second card at `-right-6`,
                  which measured a right edge of 400px inside a 390px viewport at
                  every phone size — sliced in half, and silently, because
                  `html` carries `overflow-x: clip` so no scrollbar ever appeared
                  to give it away. Two cards in ~340px were cramped anyway; one
                  at full container width is the centrepiece it is meant to be,
                  and it cannot overflow. */}
              <div
                className="relative mx-auto mt-12 w-full max-w-[400px] lg:hidden"
                data-reveal="rise"
                style={{ '--reveal-delay': '660ms' }}
              >
                <PreviewFrame
                  template={floaters[0].template}
                  gradient={floaters[0].gradient}
                  label="for-her"
                  priority
                />
              </div>
            </div>

            {/* ── Floating cluster: three planes, cursor-aware, drifting ── */}
            <div className="relative hidden h-[500px] lg:col-span-5 lg:block xl:col-span-6 xl:h-[560px]">
              {floaters.map((floater, index) => (
                <div
                  key={index}
                  className={`hero-floater absolute ${floater.className} ${floater.z}`}
                  style={{
                    '--depth': floater.depth,
                    '--lift': `${floater.lift}px`,
                  }}
                >
                  <div
                    className="anim-float h-full"
                    style={{
                      '--float-duration': `${floater.duration}s`,
                      animationDelay: `${floater.delay}s`,
                    }}
                    data-reveal="rise"
                  >
                    <PreviewFrame
                      template={floater.template}
                      gradient={floater.gradient}
                      label={['for-her', 'say-yes', 'happy-birthday'][index]}
                      priority={index < 2}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Base rail: trust, live count, scroll cue ── */}
          <div className="shell relative z-10 w-full">
            <div className="hairline mb-5" />
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <ul className="flex flex-wrap items-center gap-x-7 gap-y-3">
                {TRUST.map(({ icon: Icon, label }, index) => (
                  <li
                    key={label}
                    className="flex items-center gap-2 text-[0.8125rem] text-white/60"
                    data-reveal="rise"
                    style={{ '--reveal-delay': `${700 + index * 80}ms` }}
                  >
                    <Icon
                      className="h-3.5 w-3.5 text-pink-400/80"
                      aria-hidden="true"
                    />
                    {label}
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-6">
                {templates.length > 0 && (
                  <p className="type-micro text-white/50">
                    {templates.length} stories live
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => goToSection('templates')}
                  className="group flex min-h-11 items-center gap-3 text-white/60 transition-colors hover:text-white/80"
                >
                  <span className="type-micro">Scroll</span>
                  <span className="relative block h-8 w-px overflow-hidden bg-white/15">
                    <span className="anim-hint absolute inset-x-0 top-0 block h-3 bg-gradient-to-b from-pink-400 to-transparent" />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* ── Recede furniture ──
                  The edge is a hairline ring, not a filled card: a fill would
                  occlude the particle field. The dim is an overlay's opacity
                  rather than `filter: brightness()`, which the performance
                  contract rules out. Both are invisible until the hero moves. */}
          <div
            aria-hidden="true"
            className="hero-edge pointer-events-none absolute inset-0 z-20 rounded-[28px] border border-white/[0.09]"
          />
          <div
            aria-hidden="true"
            className="hero-dim pointer-events-none absolute inset-0 z-20 bg-[#04040a]"
          />
        </div>
      </div>
    </Scene>
  );
}
