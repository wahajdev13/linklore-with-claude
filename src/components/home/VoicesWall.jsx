import { Star } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import RevealText from '../fx/RevealText';
import driftPx from '../../lib/drift';
import Scene from '../fx/Scene';

// PLACEHOLDER DATA - replace with real customer testimonials
const TESTIMONIALS = [
  {
    quote:
      'Bhai ne proposal ke liye banwaya tha, ladki ne dekh ke ro di 😭 perfect tha',
    name: 'Aryan S.',
    occasion: 'Proposal',
    rating: 5.0,
  },
  {
    quote:
      "Honestly didn't expect this quality for the price. My girlfriend cried happy tears. 10/10",
    name: 'Priya M.',
    occasion: 'Anniversary',
    rating: 4.8,
  },
  {
    quote:
      'Yaar ye cheez toh kamaal hai, girlfriend ko birthday gift diya aur woh bohot khush hui ❤️',
    name: 'Zaid K.',
    occasion: 'Birthday',
    rating: 4.9,
  },
  {
    quote:
      'Sent it on WhatsApp and she called me immediately. Best gift I have ever given.',
    name: 'Rohan T.',
    occasion: 'Proposal',
    rating: 5.0,
  },
  {
    quote:
      "Delivered in less than a day. The preview was exactly what I wanted before paying for my boyfriend's birthday.",
    name: 'Neha D.',
    occasion: 'Birthday',
    rating: 5.0,
  },
  {
    quote: 'Bhai ne bola bas bhej de link, usne khola aur seedha call aaya 😭❤️',
    name: 'Usman A.',
    occasion: 'Anniversary',
    rating: 4.9,
  },
  {
    quote:
      'Maine socha tha normal gift dunga par yeh dekh ke meri girlfriend bhi emotional ho gayi 😭',
    name: 'Kabir V.',
    occasion: 'Birthday',
    rating: 5.0,
  },
  {
    quote:
      'The whole experience was smooth — WhatsApp order, quick delivery, beautiful result.',
    name: 'Aisha T.',
    occasion: 'Proposal',
    rating: 4.6,
  },
  {
    quote:
      "My parents' anniversary gift sorted in under 24 hours. They still talk about it.",
    name: 'Divya R.',
    occasion: 'Anniversary',
    rating: 5.0,
  },
  {
    quote:
      "She screenshotted every single page and sent it to her friends. That's the review.",
    name: 'Vikram S.',
    occasion: 'Proposal',
    rating: 5.0,
  },
  {
    quote:
      'Partner ke birthday ke liye banwaya tha, best decision ever. Highly recommend 🙌',
    name: 'Sana A.',
    occasion: 'Birthday',
    rating: 4.8,
  },
];

const OCCASION_GRADIENT = {
  Proposal: 'from-rose-500 to-pink-600',
  Anniversary: 'from-fuchsia-500 to-purple-600',
  Birthday: 'from-pink-500 to-fuchsia-600',
  Apology: 'from-violet-500 to-purple-600',
  Memories: 'from-purple-500 to-indigo-600',
};

/** Each column drifts at its own rate as the section crosses the viewport — the
 *  same per-element amplitude idea as `src/lib/drift.js`, at column granularity.
 *  Fed to `.drift` as `--drift`; it must not go back into an inline `transform`,
 *  which would put it out of reach of the reduced-motion block. */
const COLUMN_DRIFT = [70, -90, 45];
const COLUMN_TILT = ['rotate-[-1.2deg]', 'rotate-[0.8deg]', 'rotate-[-0.6deg]'];

function getInitials(name) {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function Stars({ rating }) {
  const filled = Math.round(rating);

  return (
    <div className="flex items-center gap-0.5" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <Star
          key={index}
          strokeWidth={0}
          className={`h-3 w-3 ${index < filled ? 'fill-pink-400' : 'fill-white/12'}`}
        />
      ))}
    </div>
  );
}

/**
 * `driftIndex` opts a card into its own scroll drift. The desktop layout drifts
 * whole columns instead, so cards there pass nothing — compounding a per-card
 * drift inside an already-drifting column would double the travel.
 */
function VoiceCard({ testimonial, driftIndex = null }) {
  const gradient =
    OCCASION_GRADIENT[testimonial.occasion] ?? 'from-pink-500 to-purple-600';

  return (
    <div className="h-full" data-reveal="rise">
      <div
        className="drift h-full"
        style={driftIndex === null ? undefined : { '--drift': driftPx(driftIndex) }}
      >
        <article
          className="glass card-glow-trace glass-pulse group relative h-full overflow-hidden rounded-[24px] p-7 transition-[border-color,transform] duration-500 hover:border-pink-400/30 card-lift"
        >
          <span
            aria-hidden="true"
            className="type-editorial pointer-events-none absolute -top-6 right-4 select-none text-[7rem] leading-none text-white/[0.045] transition-[translate,color] duration-500 group-hover:text-pink-400/10 group-hover:-translate-y-1"
          >
            &rdquo;
          </span>

      <div className="relative mb-5 flex items-center gap-2">
        <Stars rating={testimonial.rating} />
        <span className="text-[11px] font-semibold text-white/35">
          {testimonial.rating.toFixed(1)}
        </span>
        <span className="sr-only">out of 5 stars</span>
      </div>

      <blockquote className="relative text-[0.9375rem] leading-7 text-white/80">
        {testimonial.quote}
      </blockquote>

      <footer className="relative mt-6 flex items-center gap-3 border-t border-white/[0.08] pt-5">
        <div
          aria-hidden="true"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${gradient} text-[12px] font-bold text-white`}
        >
          {getInitials(testimonial.name)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[0.8125rem] font-semibold text-white">
            {testimonial.name}
          </p>
          <p className="type-micro mt-1 text-pink-300/60">{testimonial.occasion}</p>
        </div>
      </footer>
    </article>
      </div>
    </div>
  );
}

export default function VoicesWall() {
  const average =
    TESTIMONIALS.reduce((sum, item) => sum + item.rating, 0) / TESTIMONIALS.length;

  const columns = [[], [], []];
  TESTIMONIALS.forEach((testimonial, index) => {
    columns[index % 3].push(testimonial);
  });

  return (
    <Scene
      id="testimonials"
      air={{ density: 0.6, hue: 296, speed: 0.7, link: 0.3, glow: 0.95, sway: 0.3 }}
      className="band relative isolate overflow-hidden"
    >
      <Atmosphere
        orbs={[
          {
            size: 760,
            top: '18%',
            left: '30%',
            color: 'rgba(168,85,247,0.14)',
            duration: 33,
          },
        ]}
      />

      <div className="shell relative">
        {/* ── The loudest review, treated as a statement rather than a card ── */}
        <div className="grid grid-cols-12 items-end gap-y-10">
          <div className="col-span-12 lg:col-span-8">
            <p className="type-micro text-pink-300/80" data-reveal="rise">
              004 — In their words
            </p>

            <RevealText
              as="blockquote"
              className="type-editorial mt-8 text-[clamp(2rem,4.6vw,4rem)] text-white/92"
              lines={[
                'She screenshotted every',
                'single page and sent it',
                <span key="c" className="text-white/45">
                  to her friends. That&rsquo;s the review.
                </span>,
              ]}
            />

            <p
              className="type-micro mt-8 text-white/30"
              data-reveal="rise"
              style={{ '--reveal-delay': '400ms' }}
            >
              Vikram S. — Proposal
            </p>
          </div>

          <div className="col-span-12 lg:col-span-3 lg:col-start-10">
            <div
              className="glass rounded-[24px] p-7"
              data-reveal="rise"
              style={{ '--reveal-delay': '260ms' }}
            >
              <p className="text-5xl font-semibold tracking-tight text-white">
                {average.toFixed(1)}
              </p>
              <div className="mt-3">
                <Stars rating={average} />
              </div>
              <p className="mt-4 text-[0.8125rem] leading-6 text-white/45">
                Average across {TESTIMONIALS.length} delivered stories.
              </p>
            </div>
          </div>
        </div>

        {/* ── Desktop: three columns drifting against each other ── */}
        <div className="mt-20 hidden gap-7 lg:grid lg:grid-cols-3">
          {columns.map((column, columnIndex) => (
            <div
              key={columnIndex}
              className={`drift flex flex-col gap-7 ${COLUMN_TILT[columnIndex]}`}
              style={{ '--drift': `${COLUMN_DRIFT[columnIndex]}px` }}
            >
              {column.map((testimonial) => (
                <VoiceCard key={testimonial.name} testimonial={testimonial} />
              ))}
            </div>
          ))}
        </div>

        {/* ── Mobile: a shorter, calmer stack ── */}
        <div className="mt-10 grid gap-6 sm:mt-16 sm:grid-cols-2 lg:hidden">
          {TESTIMONIALS.slice(0, 4).map((testimonial, index) => (
            <VoiceCard
              key={testimonial.name}
              testimonial={testimonial}
              driftIndex={index}
            />
          ))}
        </div>
      </div>
    </Scene>
  );
}
