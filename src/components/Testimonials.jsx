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

export default function Testimonials() {
  const { ref, isVisible } = useScrollReveal();
  const marqueeItems = [...testimonials, ...testimonials];

  return (
    <section
      id="testimonials"
      className="relative overflow-hidden bg-transparent py-24 text-white sm:py-32"
    >
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/10 blur-[150px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20" />

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div
          ref={ref}
          className={`reveal mx-auto mb-14 max-w-3xl text-center ${isVisible ? "active" : ""}`}
        >
          <h2 className="bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl">
            What Our Customers Say
          </h2>
          <p className="mt-5 text-base leading-relaxed text-white/60 md:text-lg">
            We turn ordinary moments into unforgettable digital gifts. Here's how our 
            handcrafted stories have touched hearts across every occasion.
          </p>
        </div>

        <div
          className={`reveal testimonials-marquee ${isVisible ? "active" : ""}`}
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)",
          }}
        >
          <div className="testimonials-track flex w-max gap-6">
            {marqueeItems.map((testimonial, index) => (
              <article
                key={`${testimonial.name}-${testimonial.occasion}-${index}`}
                className="flex w-[290px] flex-shrink-0 flex-col rounded-[28px] border border-[#232335] bg-[#12121A]/80 p-7 backdrop-blur-xl shadow-[0_18px_60px_rgba(0,0,0,0.28)] transition-all duration-300 hover:scale-[1.02] hover:border-pink-500/40 hover:shadow-[0_0_30px_rgba(236,72,153,0.15)] hover:ring-1 hover:ring-pink-500/20"
              >
                <div className="mb-5 flex items-center justify-between gap-4">
                  <span className="rounded-full border border-pink-400/20 bg-pink-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-pink-300">
                    {testimonial.occasion}
                  </span>
                  <div className="flex items-center gap-1.5 text-pink-400">
                    <span className="text-sm font-bold">{testimonial.rating.toFixed(1)}</span>
                    <span className="text-xs">★</span>
                  </div>
                </div>

                <p className="flex-1 text-sm leading-7 text-white">
                  "{testimonial.quote}"
                </p>

                <div className="mt-6 border-t border-white/8 pt-5">
                  <p className="bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-base font-semibold text-transparent">
                    {testimonial.name}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .testimonials-marquee {
          overflow: hidden;
        }

        .testimonials-track {
          animation: testimonials-marquee 55s linear infinite;
        }

        .testimonials-marquee:hover .testimonials-track {
          animation-play-state: paused;
        }

        @keyframes testimonials-marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(calc(-50% - 0.75rem));
          }
        }
      `}</style>
    </section>
  );
}
