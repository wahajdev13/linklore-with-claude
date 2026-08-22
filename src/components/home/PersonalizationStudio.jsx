import { useRef, useState } from 'react';
import { ArrowUpRight, Heart } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import Magnetic from '../fx/Magnetic';
import Scene from '../fx/Scene';
import Tilt from '../fx/Tilt';
import useGoToCategory from '../../hooks/useGoToCategory';
import usePointerVars from '../../hooks/usePointerVars';
import useTemplates from '../../hooks/useTemplates';

const OCCASIONS = [
  { key: 'Birthday', line: (name) => `Happy birthday, ${name}` },
  { key: 'Proposal', line: (name) => `${name}, there is something I need to ask` },
  { key: 'Anniversary', line: (name) => `One more year with you, ${name}` },
  { key: 'Valentine', line: (name) => `Be mine, ${name}` },
  { key: 'Memories', line: (name) => `For ${name} — every moment, kept` },
  { key: 'Apology', line: (name) => `I am sorry, ${name}` },
];

const PALETTES = [
  { key: 'Blush', from: '#f472b6', to: '#a855f7' },
  { key: 'Orchid', from: '#d946ef', to: '#7c3aed' },
  { key: 'Rosé', from: '#fb7185', to: '#ec4899' },
  { key: 'Midnight', from: '#8b5cf6', to: '#4f46e5' },
];

const CHAPTERS = ['The day we met', 'That one night', 'Us, now'];

/**
 * The interactive beat. Everything else on this page is something to look at;
 * this is something to touch — and what it demonstrates is the actual product
 * differentiator, so the play has a point: type a name, pick a mood, watch a
 * story page assemble itself, then jump straight to that occasion's gallery.
 */
export default function PersonalizationStudio() {
  const goToCategory = useGoToCategory();
  const { templates } = useTemplates();
  const layerRef = useRef(null);

  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [palette, setPalette] = useState(PALETTES[0]);

  usePointerVars(layerRef);

  const display = name.trim() || 'your person';
  const image = templates[1]?.thumbnail || templates[0]?.thumbnail;

  return (
    <Scene
      id="studio"
      air={{ density: 1.15, hue: 334, speed: 0.8, link: 0.7, glow: 1.2, sway: 0.4 }}
      className="band relative isolate overflow-hidden"
    >
      <Atmosphere
        orbs={[
          {
            size: 640,
            top: '0%',
            right: '-8%',
            color: 'rgba(217,70,239,0.2)',
            duration: 29,
          },
          {
            size: 520,
            bottom: '-10%',
            left: '2%',
            color: 'rgba(236,72,153,0.16)',
            duration: 35,
            delay: -10,
          },
        ]}
      />

      <div ref={layerRef} className="shell relative">
        <div className="grid grid-cols-12 items-center gap-y-16 lg:gap-x-16">
          {/* ── Controls ── */}
          <div className="col-span-12 lg:col-span-5">
            <p className="type-micro text-pink-300/80" data-reveal="rise">
              004 — The studio
            </p>

            <h2
              className="type-major settle mt-6 text-white"
              data-settle
              data-reveal="mask"
              style={{ '--reveal-delay': '120ms' }}
            >
              Try it on
              <br />
              <span className="type-editorial italic text-white/55">
                right here
              </span>
            </h2>

            <p
              className="mt-6 max-w-md text-[0.9375rem] leading-7 text-white/45"
              data-reveal="rise"
              style={{ '--reveal-delay': '220ms' }}
            >
              A rough taste of what personalisation does. The real one is built by
              hand around your words, your photos and your moment.
            </p>

            <div
              className="mt-12 space-y-9"
              data-reveal="rise"
              style={{ '--reveal-delay': '320ms' }}
            >
              <div>
                <label
                  htmlFor="studio-name"
                  className="type-micro mb-3 block text-white/35"
                >
                  Who is it for?
                </label>
                <input
                  id="studio-name"
                  type="text"
                  value={name}
                  maxLength={22}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Type a name"
                  className="type-editorial w-full max-w-sm border-b border-white/15 bg-transparent pb-3 text-[2rem] text-white transition-colors duration-300 placeholder:text-white/20 focus:border-pink-400/60 focus:outline-none"
                />
              </div>

              <div role="group" aria-label="Occasion">
                <p className="type-micro mb-3 text-white/35">The occasion</p>
                <div className="flex flex-wrap gap-2.5">
                  {OCCASIONS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={occasion.key === item.key}
                      onClick={() => setOccasion(item)}
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-[0.8125rem] transition-all duration-300 ${
                        occasion.key === item.key
                          ? 'border-pink-400/45 bg-pink-500/15 text-white'
                          : 'border-white/[0.08] bg-white/[0.02] text-white/45 hover:border-white/20 hover:text-white/80'
                      }`}
                    >
                      {item.key}
                    </button>
                  ))}
                </div>
              </div>

              <div role="group" aria-label="Colour mood">
                <p className="type-micro mb-3 text-white/35">Colour mood</p>
                <div className="flex flex-wrap items-center gap-3">
                  {PALETTES.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={palette.key === item.key}
                      aria-label={item.key}
                      onClick={() => setPalette(item)}
                      className={`group flex min-h-11 items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-4 transition-all duration-300 ${
                        palette.key === item.key
                          ? 'border-white/25 bg-white/[0.06]'
                          : 'border-transparent hover:border-white/10'
                      }`}
                    >
                      <span
                        className="h-7 w-7 rounded-full"
                        style={{
                          background: `linear-gradient(135deg, ${item.from}, ${item.to})`,
                        }}
                      />
                      <span
                        className={`text-[0.8125rem] transition-colors ${
                          palette.key === item.key
                            ? 'text-white'
                            : 'text-white/40 group-hover:text-white/70'
                        }`}
                      >
                        {item.key}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <Magnetic
                onClick={() => goToCategory(occasion.key)}
                data-cursor="expand"
                className="sheen group inline-flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-7 py-4 text-[0.9375rem] font-medium text-white transition-colors duration-300 hover:border-pink-400/40 hover:bg-pink-500/10"
              >
                Show me {occasion.key.toLowerCase()} stories
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Magnetic>
            </div>
          </div>

          {/* ── Live preview ── */}
          <div className="col-span-12 lg:col-span-7">
            <Tilt
              max={6}
              className="relative"
              innerClassName="relative"
            >
              <div
                style={{
                  transform:
                    'translate3d(calc(var(--px, 0) * -14px), calc(var(--py, 0) * -10px), 0)',
                }}
              >
                {/* Glow bed that takes on the chosen mood. No blur and no
                    `transition-all`: a 90px Gaussian on a box this size is a
                    full repaint, and `transition-all` on an element whose
                    background is a gradient watches every animatable property to
                    animate the one thing gradients can't interpolate anyway. */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-6 rounded-full opacity-60"
                  style={{
                    background: `radial-gradient(circle closest-side, ${palette.from}44, transparent)`,
                  }}
                />

                <div className="glass relative overflow-hidden rounded-[30px] shadow-[0_60px_150px_-50px_rgba(0,0,0,0.95)]">
                  <div className="flex items-center gap-2 border-b border-white/[0.07] bg-black/45 px-4 py-3">
                    <span className="h-2 w-2 rounded-full bg-white/20" />
                    <span className="h-2 w-2 rounded-full bg-white/15" />
                    <span className="h-2 w-2 rounded-full bg-white/10" />
                    <span className="ml-3 truncate rounded-md bg-white/[0.04] px-2.5 py-1 text-[10px] tracking-[0.12em] text-white/35">
                      linklore.site/for-
                      {(name.trim() || 'you').toLowerCase().replace(/\s+/g, '-')}
                    </span>
                  </div>

                  {/* The 16:11 ratio is a cap, not a floor: it gives the box a
                      definite height and anything taller is simply clipped by the
                      `overflow-hidden` next to it. At 320 the copy, the chapter
                      list and the photo slots need 257px inside a 186px box, so
                      the slots and half the chapters were cut off — and because
                      the ratio is width-driven, no amount of viewport height
                      helped. `min-h-fit` does not repair it (Chrome resolves
                      `min-height: fit-content` to nothing in the block axis, and
                      it measured the same 71px clipped), so the ratio is scoped to
                      the widths where the content actually fits inside it: from
                      `sm` up, where the narrowest case still leaves ~100px spare.
                      Below that the box takes its height from its content. */}
                  <div className="relative overflow-hidden sm:aspect-[16/11]">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover opacity-45"
                      />
                    ) : null}

                    <div
                      className="absolute inset-0"
                      style={{
                        background: `linear-gradient(150deg, ${palette.from}40, ${palette.to}55 45%, rgba(4,4,10,0.92) 100%)`,
                      }}
                    />

                    <div className="relative flex h-full flex-col justify-between p-6 sm:p-10">
                      <div className="flex items-center justify-between">
                        <span
                          className="type-micro rounded-full border px-3 py-1.5 transition-colors duration-700"
                          style={{
                            borderColor: `${palette.from}55`,
                            color: '#fff',
                            background: `${palette.from}22`,
                          }}
                        >
                          {occasion.key}
                        </span>
                        <Heart
                          className="h-4 w-4 transition-colors duration-700"
                          style={{ color: palette.from }}
                          aria-hidden="true"
                        />
                      </div>

                      <div>
                        {/* key= forces the reveal to replay on every change. */}
                        <p
                          key={`${occasion.key}-${display}`}
                          className="type-editorial anim-line-rise max-w-xl text-[clamp(1.75rem,3.6vw,3.25rem)] leading-[1.05] text-white"
                        >
                          {occasion.line(display)}
                        </p>

                        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                          {CHAPTERS.map((chapter, index) => (
                            <span
                              key={chapter}
                              className="type-micro flex items-center gap-2 text-white/45"
                            >
                              <span
                                className="h-1 w-1 rounded-full"
                                style={{ background: index === 0 ? palette.from : '#ffffff30' }}
                              />
                              {chapter}
                            </span>
                          ))}
                        </div>

                        <div className="mt-7 flex gap-2.5">
                          {[0, 1, 2, 3, 4].map((slot) => (
                            <span
                              key={slot}
                              // `aspect-square`, not a paired `h-*`. Five fixed
                              // widths plus the gaps need 280px and there are only
                              // 224px inside the padding at 320, so as flex items
                              // they shrink — a fixed height then stayed put and
                              // the photo slots rendered as 36x48 rectangles.
                              // Deriving height from the used width keeps them
                              // square at every size, and changes nothing at 390+
                              // where they already fit.
                              className="aspect-square w-12 rounded-xl border border-white/10 sm:w-14"
                              style={{
                                background: `linear-gradient(140deg, ${palette.from}30, ${palette.to}20)`,
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-6 py-4 sm:px-10">
                    <p className="type-micro text-white/25">
                      Built by hand · not generated
                    </p>
                    <p className="type-micro" style={{ color: palette.from }}>
                      {palette.key}
                    </p>
                  </div>
                </div>
              </div>
            </Tilt>
          </div>
        </div>
      </div>
    </Scene>
  );
}
