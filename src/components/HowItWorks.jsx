import useScrollReveal from "../hooks/useScrollReveal";
import { MousePointerClick, FileEdit, MessageCircle } from "lucide-react";

export default function HowItWorks() {
  const { ref, isVisible } = useScrollReveal();

  const steps = [
    {
      number: "01",
      title: "Pick a Template",
      description: "Browse our story-based templates and find the one that fits your moment.",
      icon: MousePointerClick
    },
    {
      number: "02",
      title: "Fill the Form",
      description: "Tell us your details — keep it as is, or personalize it with your own names, message, and more.",
      icon: FileEdit
    },
    {
      number: "03",
      title: "Get It on WhatsApp",
      description: "We deliver your finished website link straight to your WhatsApp, ready to share.",
      icon: MessageCircle
    }
  ];

  return (
    <section id="how-it-works" className="relative bg-transparent py-24 sm:py-32 overflow-hidden text-white">
      {/* Background glow effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-pink-500/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20 pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        <div 
          ref={ref}
          className={`reveal text-center max-w-2xl mx-auto mb-20 ${isVisible ? "active" : ""}`}
        >
          <p className="text-sm uppercase tracking-[0.28em] text-pink-400 mb-4 font-semibold">
            How It Works
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            From idea to inbox in three simple steps
          </h2>
        </div>

        <div className="relative">
          {/* Connecting Line (Desktop Only) */}
          <div className="hidden lg:block absolute top-1/2 left-[15%] right-[15%] h-px bg-gradient-to-r from-pink-500/0 via-pink-500/50 to-purple-500/0 -translate-y-1/2 z-0" />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <div 
                  key={index}
                  className={`reveal flex flex-col items-center text-center p-10 rounded-[28px] border border-[#232335] bg-[#12121A]/80 backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:border-pink-400/40 hover:scale-[1.02] shadow-[0_18px_60px_rgba(0,0,0,0.28)] ${isVisible ? "active" : ""}`}
                  style={{ transitionDelay: `${(index + 1) * 150}ms` }}
                >
                  <div className="w-16 h-16 rounded-2xl bg-black/50 border border-white/10 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(236,72,153,0.1)] transition-all">
                    <Icon className="w-8 h-8 text-pink-400" strokeWidth={1.5} />
                  </div>
                  
                  <div className="text-6xl font-black tracking-tighter mb-6 bg-gradient-to-b from-pink-400 to-purple-600 text-transparent bg-clip-text opacity-90 drop-shadow-sm">
                    {step.number}
                  </div>
                  
                  <h3 className="text-2xl font-bold mb-4 tracking-tight">{step.title}</h3>
                  <p className="text-white/60 text-sm leading-relaxed">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
