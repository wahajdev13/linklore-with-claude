import useScrollReveal from "../hooks/useScrollReveal";
import useGoToSection from "../hooks/useGoToSection";
import { Zap, Eye, MessageCircle } from "lucide-react";

const TRUST_POINTS = [
  { icon: Zap, label: "1-2 Day Delivery" },
  { icon: Eye, label: "Preview Before You Buy" },
  { icon: MessageCircle, label: "Delivered on WhatsApp" },
];

export default function Hero() {
  const { ref, isVisible } = useScrollReveal();
  const goToSection = useGoToSection();

  return (
    <section
      id="home"
      ref={ref}
      className={`reveal relative min-h-[100svh] flex items-center justify-center overflow-hidden px-6 py-24 text-white sm:py-28 ${
        isVisible ? "active" : ""
      }`}
    >

      {/* Background glow blobs — slow float for ambient life */}
      <div aria-hidden="true" className="animate-float-slow pointer-events-none absolute w-[500px] h-[500px] bg-pink-500/20 blur-[140px] rounded-full top-10 left-1/2 -translate-x-1/2" />
      <div aria-hidden="true" className="animate-float-slower pointer-events-none absolute w-[400px] h-[400px] bg-purple-500/20 blur-[120px] rounded-full bottom-10 right-10" />
      <div aria-hidden="true" className="animate-float-slow pointer-events-none absolute w-[300px] h-[300px] bg-fuchsia-500/12 blur-[110px] rounded-full -bottom-20 -left-20" style={{ animationDelay: "-6s" }} />

      {/* subtle grid overlay */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:24px_24px] opacity-30" />

      {/* content */}
      <div className="relative z-10 text-center max-w-3xl">

        {/* badge */}
        <div className="hero-anim inline-flex items-center px-4 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md text-sm text-gray-300 mb-6" style={{ animationDelay: "80ms" }}>
          <span className="mr-2 flex h-1.5 w-1.5 rounded-full bg-pink-400 animate-pulse" />
          ✨ Emotional Story Websites
        </div>

        {/* headline */}
        <h1 className="hero-anim text-5xl md:text-7xl font-bold leading-[1.1] tracking-tight" style={{ animationDelay: "180ms" }}>
          Turn{" "}
          <span className="animated-gradient-text bg-gradient-to-r from-pink-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            Memories
          </span>{" "}
          Into Websites
        </h1>

        {/* subtext */}
        <p className="hero-anim mt-6 mx-auto max-w-xl text-gray-400 text-lg leading-relaxed" style={{ animationDelay: "300ms" }}>
          LinkLore creates deeply personal websites for birthdays, proposals,
          anniversaries, and moments that deserve to live forever.
        </p>

        {/* buttons */}
        <div className="hero-anim mt-10 flex flex-col sm:flex-row gap-4 justify-center" style={{ animationDelay: "420ms" }}>
          <button
            onClick={() => goToSection("templates")}
            className="btn-sheen animate-glow-pulse px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 shadow-[0_0_40px_rgba(236,72,153,0.35)] hover:scale-105 active:scale-95 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0f]"
          >
            Start Your Story
          </button>

          <button
            onClick={() => goToSection("how-it-works")}
            className="btn-sheen px-6 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md hover:bg-white/10 hover:border-white/20 hover:scale-105 active:scale-95 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0f]"
          >
            How Stories Are Made
          </button>

        </div>

        {/* trust strip */}
        <div className="mt-12 flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center">
          {TRUST_POINTS.map(({ icon: Icon, label }, index) => (
            <div
              key={label}
              className={`reveal flex items-center gap-2 px-4 py-2 rounded-full border border-[#232335] bg-[#12121A]/80 backdrop-blur-md text-sm font-medium text-white/70 ${isVisible ? "active" : ""}`}
              style={{ transitionDelay: `${120 + index * 100}ms` }}
            >
              <Icon className="w-4 h-4 shrink-0 text-pink-400" aria-hidden="true" />
              <span>{label}</span>
            </div>
          ))}
        </div>

        {/* floating hint */}
        <p
          className={`reveal mt-8 text-xs text-gray-500 ${isVisible ? "active" : ""}`}
          style={{ transitionDelay: "440ms" }}
        >
          No templates. Only emotions, designed.
        </p>

      </div>
    </section>
  );
}
