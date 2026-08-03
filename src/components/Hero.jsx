import useScrollReveal from "../hooks/useScrollReveal";
import { Zap, Eye, MessageCircle } from "lucide-react";

export default function Hero() {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section
      id="home"
      ref={ref}
      className={`reveal relative min-h-screen flex items-center justify-center overflow-hidden text-white ${
        isVisible ? "active" : ""
      }`}
    >

      {/* Background glow blobs */}
      <div className="absolute w-[500px] h-[500px] bg-pink-500/20 blur-[140px] rounded-full top-10 left-1/2 -translate-x-1/2" />
      <div className="absolute w-[400px] h-[400px] bg-purple-500/20 blur-[120px] rounded-full bottom-10 right-10" />

      {/* subtle grid overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:24px_24px] opacity-30" />

      {/* content */}
      <div className="relative z-10 text-center max-w-3xl px-6">

        {/* badge */}
        <div className="inline-flex items-center px-4 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-md text-sm text-gray-300 mb-6">
          ✨ Emotional Story Websites
        </div>

        {/* headline */}
        <h1 className="text-5xl md:text-7xl font-bold leading-tight">
          Turn <span className="bg-gradient-to-r from-pink-400 to-purple-400 text-transparent bg-clip-text">Memories</span> Into Websites
        </h1>

        {/* subtext */}
        <p className="mt-6 text-gray-400 text-lg leading-relaxed">
          LinkLore creates deeply personal websites for birthdays, proposals,
          anniversaries, and moments that deserve to live forever.
        </p>

        {/* buttons */}
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <a
            href="#templates"
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 shadow-[0_0_40px_rgba(236,72,153,0.35)] hover:scale-105 active:scale-95 cursor-pointer transition-all"
          >
            Start Your Story
          </a>

          <a
            href="#templates"
            className="px-6 py-3 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer transition-all"
          >
            Explore Templates
          </a>

        </div>

        {/* trust strip */}
        <div className="mt-12 flex flex-col sm:flex-row gap-4 justify-center items-center">
          <div 
            className={`reveal flex items-center gap-2 px-4 py-2 rounded-full border border-[#232335] bg-[#12121A]/80 backdrop-blur-md text-sm font-medium text-white/70 ${isVisible ? "active" : ""}`}
            style={{ transitionDelay: "100ms" }}
          >
            <Zap className="w-4 h-4 text-pink-400" />
            <span>1-2 Day Delivery</span>
          </div>
          <div 
            className={`reveal flex items-center gap-2 px-4 py-2 rounded-full border border-[#232335] bg-[#12121A]/80 backdrop-blur-md text-sm font-medium text-white/70 ${isVisible ? "active" : ""}`}
            style={{ transitionDelay: "200ms" }}
          >
            <Eye className="w-4 h-4 text-pink-400" />
            <span>Preview Before You Buy</span>
          </div>
          <div 
            className={`reveal flex items-center gap-2 px-4 py-2 rounded-full border border-[#232335] bg-[#12121A]/80 backdrop-blur-md text-sm font-medium text-white/70 ${isVisible ? "active" : ""}`}
            style={{ transitionDelay: "300ms" }}
          >
            <MessageCircle className="w-4 h-4 text-pink-400" />
            <span>Delivered on WhatsApp</span>
          </div>
        </div>

        {/* floating hint */}
        <p className="mt-8 text-xs text-gray-500">
          No templates. Only emotions, designed.
        </p>

      </div>
    </section>
  );
}
