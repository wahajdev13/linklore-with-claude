import { useState } from "react";
import { Star } from "lucide-react";
import useScrollReveal from "../hooks/useScrollReveal";

// PLACEHOLDER DATA - replace with real customer testimonials
const testimonials = [
  {
    quote:
      "Bhai ne proposal ke liye banwaya tha, ladki ne dekh ke ro di 😭 perfect tha",
    name: "Aryan S.",
    occasion: "Proposal",
    rating: 5.0,
  },
  {
    quote:
      "Honestly didn't expect this quality for the price. My girlfriend cried happy tears. 10/10",
    name: "Priya M.",
    occasion: "Anniversary",
    rating: 4.8,
  },
  {
    quote:
      "Yaar ye cheez toh kamaal hai, birthday gift diya aur sab ne poocha kahan se liya 😂",
    name: "Zaid K.",
    occasion: "Birthday",
    rating: 4.9,
  },
  {
    quote:
      "Sent it on WhatsApp and she called me immediately. Best gift I've ever given.",
    name: "Rohan T.",
    occasion: "Proposal",
    rating: 5.0,
  },
  {
    quote:
      "Itna personal tha, lagaa kisi ne dil se likha ho. Shukriya LinkLore ❤️",
    name: "Fatima R.",
    occasion: "Apology",
    rating: 4.7,
  },
  {
    quote:
      "Delivered in less than a day. The preview was exactly what I wanted before paying.",
    name: "Neha D.",
    occasion: "Birthday",
    rating: 5.0,
  },
  {
    quote:
      "Bhai ne bola bas bhej de link, usne khola aur seedha call aaya 😭❤️",
    name: "Usman A.",
    occasion: "Anniversary",
    rating: 4.9,
  },
  {
    quote:
      "Never thought a website could feel this emotional. Absolutely worth it.",
    name: "Simran P.",
    occasion: "Memories",
    rating: 4.8,
  },
  {
    quote:
      "Maine socha tha normal gift dunga par yeh dekh ke dost bhi emotional ho gaya 😭",
    name: "Kabir V.",
    occasion: "Birthday",
    rating: 5.0,
  },
  {
    quote:
      "The whole experience was smooth — WhatsApp order, quick delivery, beautiful result.",
    name: "Aisha T.",
    occasion: "Proposal",
    rating: 4.6,
  },
  {
    quote:
      "Apology website banwaya tha, usne forgive kar diya turant 😂❤️ kaam aa gaya bhai",
    name: "Hassan M.",
    occasion: "Apology",
    rating: 4.9,
  },
  {
    quote:
      "My parents' anniversary gift sorted in under 24 hours. They still talk about it.",
    name: "Divya R.",
    occasion: "Anniversary",
    rating: 5.0,
  },
  {
    quote:
      "Lagta hi nahi tha ke itna sasta mein itna premium milega. Shocked honestly.",
    name: "Bilal K.",
    occasion: "Memories",
    rating: 4.5,
  },
  {
    quote:
      "She screenshotted every single page and sent it to her friends. That's the review.",
    name: "Vikram S.",
    occasion: "Proposal",
    rating: 5.0,
  },
  {
    quote:
      "Bohot achha kaam kiya hai, next baar bhi yahan se hi lunga. Highly recommend 🙌",
    name: "Sana A.",
    occasion: "Birthday",
    rating: 4.8,
  },
];

// Avatar gradients stay inside the pink/purple brand family so the rows read as
// one system while still giving each occasion its own identity.
const OCCASION_GRADIENT = {
  Proposal: "from-rose-500 to-pink-600",
  Anniversary: "from-fuchsia-500 to-purple-600",
  Birthday: "from-pink-500 to-fuchsia-600",
  Apology: "from-violet-500 to-purple-600",
  Memories: "from-purple-500 to-indigo-600",
};

function getInitials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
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
          className={`h-3.5 w-3.5 ${
            index < filled ? "fill-pink-400" : "fill-white/12"
          }`}
        />
      ))}
    </div>
  );
}

function TestimonialCard({ testimonial, isClone }) {
  const gradient =
    OCCASION_GRADIENT[testimonial.occasion] ?? "from-pink-500 to-purple-600";

  return (
    <article
      aria-hidden={isClone ? "true" : undefined}
      className="group relative flex w-[300px] flex-shrink-0 flex-col overflow-hidden rounded-[26px] border border-[#232335] bg-[#12121A]/80 p-7 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-pink-400/40 hover:shadow-[0_20px_60px_rgba(236,72,153,0.16)] sm:w-[340px]"
    >
      {/* top sheen, matches the template and stat cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent"
      />

      {/* oversized quote glyph as texture, not decoration you have to read */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-2 right-5 select-none font-serif text-[104px] leading-none text-white/[0.05] transition-colors duration-300 group-hover:text-pink-400/10"
      >
        &rdquo;
      </span>

      <div className="relative mb-5 flex items-center gap-2">
        <Stars rating={testimonial.rating} />
        <span className="text-xs font-semibold text-white/40">
          {testimonial.rating.toFixed(1)}
        </span>
        <span className="sr-only">out of 5 stars</span>
      </div>

      <blockquote className="relative flex-1 text-[0.9375rem] leading-7 text-white/85">
        {testimonial.quote}
      </blockquote>

      <footer className="relative mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
        <div
          aria-hidden="true"
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${gradient} text-[13px] font-bold text-white shadow-[0_6px_18px_rgba(0,0,0,0.35)]`}
        >
          {getInitials(testimonial.name)}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">
            {testimonial.name}
          </p>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.18em] text-pink-300/70">
            {testimonial.occasion}
          </p>
        </div>
      </footer>
    </article>
  );
}

function MarqueeRow({ items, reverse = false }) {
  // Duplicated so the track can loop seamlessly; the clones are hidden from
  // screen readers to avoid reading every quote twice.
  const loop = [...items, ...items];

  return (
    <div className="testimonials-marquee">
      <div
        className={`testimonials-track flex w-max gap-5 ${
          reverse ? "testimonials-track--reverse" : ""
        }`}
      >
        {loop.map((testimonial, index) => (
          <TestimonialCard
            key={`${testimonial.name}-${testimonial.occasion}-${index}`}
            testimonial={testimonial}
            isClone={index >= items.length}
          />
        ))}
      </div>
    </div>
  );
}

export default function Testimonials() {
  const { ref, isVisible } = useScrollReveal();
  const [isPaused, setIsPaused] = useState(false);
  const midpoint = Math.ceil(testimonials.length / 2);
  const topRow = testimonials.slice(0, midpoint);
  const bottomRow = testimonials.slice(midpoint);

  return (
    <section
      id="testimonials"
      className="relative overflow-hidden bg-transparent py-24 text-white sm:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/10 blur-[150px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20"
      />

      <div className="relative z-10">
        <div
          ref={ref}
          className={`reveal mx-auto mb-14 max-w-3xl px-6 text-center ${
            isVisible ? "active" : ""
          }`}
        >
          <p className="text-sm uppercase tracking-[0.28em] text-pink-400">
            Testimonials
          </p>
          <h2 className="mt-4 bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl">
            What Our Customers Say
          </h2>
          <p className="mt-5 text-base leading-relaxed text-white/60 md:text-lg">
            We turn ordinary moments into unforgettable digital gifts. Here's how our
            handcrafted stories have touched hearts across every occasion.
          </p>
        </div>

        {/* Full-bleed rows: the marquee reads as endless instead of boxed in */}
        <div
          className={`reveal testimonials-rows flex flex-col gap-5 ${
            isVisible ? "active" : ""
          }`}
          data-paused={isPaused}
          style={{ transitionDelay: "120ms" }}
        >
          <MarqueeRow items={topRow} />
          <MarqueeRow items={bottomRow} reverse />
        </div>

        <div className="mt-10 flex justify-center px-6">
          <button
            type="button"
            onClick={() => setIsPaused((paused) => !paused)}
            aria-pressed={isPaused}
            className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-white/60 backdrop-blur-md transition-colors hover:border-white/20 hover:text-white/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0f]"
          >
            {isPaused ? "Resume scrolling" : "Pause scrolling"}
          </button>
        </div>
      </div>

      <style>{`
        .testimonials-marquee {
          overflow: hidden;
          -webkit-mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
          mask-image: linear-gradient(to right, transparent, black 8%, black 92%, transparent);
        }

        .testimonials-track {
          animation: testimonials-marquee 62s linear infinite;
        }

        .testimonials-track--reverse {
          animation-duration: 76s;
          animation-direction: reverse;
        }

        .testimonials-marquee:hover .testimonials-track,
        .testimonials-marquee:focus-within .testimonials-track,
        .testimonials-rows[data-paused="true"] .testimonials-track {
          animation-play-state: paused;
        }

        @keyframes testimonials-marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(calc(-50% - 0.625rem));
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .testimonials-marquee {
            overflow-x: auto;
            scroll-snap-type: x mandatory;
          }

          .testimonials-track {
            animation: none;
          }

          .testimonials-track > * {
            scroll-snap-align: center;
          }
        }
      `}</style>
    </section>
  );
}
