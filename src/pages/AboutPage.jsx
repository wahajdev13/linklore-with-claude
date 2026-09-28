import { HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import SiteFooter from '../components/SiteFooter';
import Atmosphere from '../components/fx/Atmosphere';
import RevealText from '../components/fx/RevealText';
import Scene from '../components/fx/Scene';

const BELIEFS = [
  {
    title: 'Crafted, not mass-produced',
    description:
      'Every site is shaped around the occasion, the relationship, and the feeling behind it — not stamped out from a factory line.',
    Icon: Sparkles,
  },
  {
    title: 'Privacy first',
    description:
      'Personal messages, names, and details are handled with care and kept private. What is shared with us stays protected.',
    Icon: ShieldCheck,
  },
  {
    title: 'Moments over metrics',
    description:
      'We care more about the pause, the smile, and the emotional reaction than any number on a dashboard.',
    Icon: HeartHandshake,
  },
];

const KEEPSAKE = [
  'Built around a specific relationship and story',
  'Designed to be shared, saved, and revisited',
  'Created with the same care the moment deserves',
];

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="relative text-white">
      <Navbar />

      {/* ── Statement ── */}
      <Scene
        air={{ density: 0.75, hue: 314, speed: 0.7, link: 0.4, glow: 1.05, sway: 0.3 }}
        className="relative isolate overflow-hidden pb-[clamp(4rem,10vw,8rem)] pt-[calc(var(--nav-h)+4rem)]"
      >
        <Atmosphere
          vignette
          orbs={[
            {
              size: 640,
              top: '-14%',
              left: '35%',
              color: 'rgba(236,72,153,0.24)',
              duration: 27,
            },
            {
              size: 460,
              top: '30%',
              right: '-8%',
              color: 'rgba(139,92,246,0.2)',
              duration: 34,
              delay: -9,
            },
          ]}
        />

        <span
          aria-hidden="true"
          className="ghost pointer-events-none absolute -top-[2vw] left-1/2 -translate-x-1/2 text-[clamp(5rem,18vw,16rem)]"
        >
          ABOUT
        </span>

        <div className="relative mx-auto max-w-[1480px] px-6 xl:px-10">
          <p className="type-micro text-pink-300/80" data-reveal="rise">
            The people behind it
          </p>

          <RevealText
            as="h1"
            className="type-mega mt-8 max-w-4xl text-white"
            delay={120}
            lines={[
              'More than',
              <span key="b" className="ink-gradient">
                a website
              </span>,
            ]}
          />

          <p
            className="mt-10 max-w-xl text-[1.0625rem] leading-8 text-white/50"
            data-reveal="rise"
            style={{ '--reveal-delay': '420ms' }}
          >
            We build digital gifts for the moments that matter most — because some
            feelings deserve more than a text message.
          </p>
        </div>
      </Scene>

      {/* ── Origin ── */}
      <Scene
        air={{ density: 0.35, hue: 290, speed: 0.5, link: 0.12, glow: 0.85, sway: 0.2 }}
        className="relative isolate overflow-hidden py-[clamp(4rem,10vw,8rem)]"
      >
        <div className="relative mx-auto max-w-[1480px] px-6 xl:px-10">
          <div className="grid grid-cols-12 gap-y-16 lg:gap-x-16">
            <div className="col-span-12 lg:col-span-7">
              <p className="type-micro text-pink-300/70" data-reveal="rise">
                Our story
              </p>

              <h2
                className="type-editorial mt-6 text-[clamp(2rem,4.4vw,3.5rem)] text-white/90"
                data-reveal="mask"
              >
                Why we started
              </h2>

              <div
                className="mt-10 max-w-xl space-y-6 text-[1.0625rem] leading-8 text-white/50"
                data-reveal="rise"
                style={{ '--reveal-delay': '160ms' }}
              >
                <p>
                  Most messages are read once and forgotten. Most gifts, especially
                  online ones, feel temporary. We wanted to create something that
                  could stay with a person long after the moment passed.
                </p>
                <p className="text-white/70">
                  LinkLore began with a simple thought: a meaningful memory deserves a
                  space of its own. Not a generic page, not a rushed gesture, but
                  something built around a real story, real names, and real emotion.
                </p>
                <p>
                  So we started designing personalised websites that people can return
                  to, keep, and feel all over again. The goal was never to make content
                  for the sake of it — it was to make something worth revisiting.
                </p>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-5 lg:pt-24">
              <div
                className="glass rounded-[28px] p-8 md:p-10"
                data-reveal="rise"
                style={{ '--reveal-delay': '240ms' }}
              >
                <p className="type-micro text-pink-200/80">What it means</p>
                <h3 className="type-editorial mt-5 text-3xl text-white">
                  A keepsake, not just a click
                </h3>
                <p className="mt-5 text-[0.9375rem] leading-7 text-white/50">
                  Every LinkLore page is meant to feel personal, intimate and lasting —
                  something someone opens slowly, reads carefully, and comes back to
                  when they want to feel that moment again.
                </p>

                <div className="mt-8 space-y-3">
                  {KEEPSAKE.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-black/20 px-4 py-3"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pink-500/12 text-sm text-pink-300">
                        +
                      </span>
                      <p className="text-[0.875rem] leading-6 text-white/65">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Scene>

      {/* ── Beliefs ── */}
      <Scene
        air={{ density: 0.6, hue: 302, speed: 0.8, link: 0.3, glow: 1, sway: 0.35 }}
        className="relative isolate overflow-hidden py-[clamp(4rem,10vw,8rem)]"
      >
        <div className="relative mx-auto max-w-[1480px] px-6 xl:px-10">
          <div className="max-w-2xl">
            <p className="type-micro text-pink-300/70" data-reveal="rise">
              What we believe
            </p>
            <h2 className="type-major mt-6 text-white" data-reveal="mask">
              The values behind every story
            </h2>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {BELIEFS.map(({ title, description, Icon }, index) => (
              <article
                key={title}
                className={`relative ${index === 1 ? 'md:mt-14' : ''} ${
                  index === 2 ? 'md:-mt-6' : ''
                }`}
                data-reveal="rise"
                style={{ '--reveal-delay': `${index * 130}ms` }}
              >
                <p className="text-[clamp(3rem,5vw,4.5rem)] font-semibold leading-none tracking-[-0.05em]">
                  <span className="ink-gradient">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </p>

                <div className="hairline my-7" />

                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-xl font-semibold tracking-[-0.02em] text-white">
                    {title}
                  </h3>
                  <Icon
                    className="mt-1 h-5 w-5 shrink-0 text-pink-400/70"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>

                <p className="mt-4 text-[0.875rem] leading-7 text-white/60">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </Scene>

      {/* ── Close ── */}
      <Scene
        air={{ density: 1.35, hue: 330, speed: 1, link: 0.85, glow: 1.35, sway: 0.35 }}
        className="relative isolate overflow-hidden pt-[clamp(5rem,12vw,9rem)]"
      >
        <Atmosphere
          orbs={[
            {
              size: 700,
              bottom: '-24%',
              left: '50%',
              color: 'rgba(236,72,153,0.28)',
              duration: 26,
            },
          ]}
          beams={[{ left: '34%', width: 220, rotate: -11, opacity: 0.4, duration: 16 }]}
        />

        <div className="relative mx-auto max-w-[1480px] px-6 text-center xl:px-10">
          <p className="type-micro text-pink-300/80" data-reveal="rise">
            Ready when you are
          </p>

          <RevealText
            as="h2"
            className="type-mega mt-8 text-white"
            delay={120}
            lines={[
              'Make something',
              <span key="b" className="ink-gradient ink-gradient--live">
                unforgettable
              </span>,
            ]}
          />

          <p
            className="mx-auto mt-10 max-w-lg text-[1.0625rem] leading-8 text-white/50"
            data-reveal="rise"
            style={{ '--reveal-delay': '380ms' }}
          >
            Explore the stories, find the one that fits your moment, and turn it into
            something the other person will never forget.
          </p>

          <button
            type="button"
            onClick={() => navigate('/', { state: { scrollToCategory: 'All' } })}
            data-cursor="expand"
            className="sheen cta-glow mt-12 inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-9 py-4 text-base font-semibold text-white transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
            data-reveal="rise"
            style={{ '--reveal-delay': '480ms' }}
          >
            Browse the gallery
          </button>
        </div>

        <SiteFooter className="mt-[clamp(5rem,12vw,9rem)]" />
      </Scene>
    </div>
  );
}
