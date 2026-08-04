import { useState } from "react";
import useScrollReveal from "../hooks/useScrollReveal";
import { ChevronDown } from "lucide-react";

const faqData = [
  {
    question: "How do I order?",
    answer: "Pick a template you like, click Buy It Now, and fill out the short form with your details. We'll deliver your finished website link straight to your WhatsApp."
  },
  {
    question: "How fast will I get my website?",
    answer: "Most websites are delivered within 1-2 days after you place your order."
  },
  {
    question: "Can I see a preview before I order?",
    answer: "Yes — every template has a preview video so you know exactly what you're getting before you buy."
  },
  {
    question: "Can I customize my website?",
    answer: "Yes. When ordering, choose \"With Customization\" to personalize names, your message, color theme, and more — or pick \"No Customization\" to get the exact version shown in the preview."
  },
  {
    question: "What if I want a change after my website is delivered?",
    answer: "Changes requested after delivery are treated as a new request and may include an additional charge — just message us on WhatsApp and we'll let you know."
  },
  {
    question: "Do you offer refunds?",
    answer: "Since these are digital products delivered directly to you, we're unable to offer refunds once your website has been delivered."
  },
  {
    question: "Will it work on my phone?",
    answer: "Yes, every template is fully mobile-friendly and looks great on any device."
  },
  {
    question: "How do I pay?",
    answer: "After filling out the order form, you'll be redirected to WhatsApp to confirm your order and arrange payment with us directly."
  }
];

export default function FAQ() {
  const { ref, isVisible } = useScrollReveal();
  const [openIndex, setOpenIndex] = useState(null);

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="relative bg-transparent py-24 sm:py-32 overflow-hidden text-white">
      {/* Background glow effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-500/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20 pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto px-6">
        <div 
          ref={ref}
          className={`reveal text-center mb-16 ${isVisible ? "active" : ""}`}
        >
          <p className="text-sm uppercase tracking-[0.28em] text-pink-400 mb-4 font-semibold">
            Got Questions?
          </p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            Everything you need to know before you order
          </h2>
        </div>

        <div className="space-y-4 relative z-10">
          {faqData.map((faq, index) => {
            const isOpen = openIndex === index;
            
            return (
              <div 
                key={index}
                className={`reveal rounded-2xl border border-[#232335] bg-[#12121A]/80 backdrop-blur-xl transition-all duration-300 ${isVisible ? "active" : ""}`}
                style={{ transitionDelay: `${(index + 1) * 100}ms` }}
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex items-center justify-between p-6 text-left focus:outline-none cursor-pointer active:scale-[0.99] transition-transform focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-inset rounded-2xl"
                >
                  <span className={`font-semibold text-lg transition-colors ${isOpen ? "text-pink-400" : "text-white hover:text-white/80"}`}>
                    {faq.question}
                  </span>
                  <div className={`flex-shrink-0 ml-4 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${isOpen ? "bg-pink-500/10" : "bg-white/5"}`}>
                    <ChevronDown 
                      className={`w-5 h-5 transition-transform duration-300 ${isOpen ? "rotate-180 text-pink-400" : "text-white/50"}`} 
                    />
                  </div>
                </button>
                
                <div 
                  className={`grid transition-all duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                >
                  <div className="overflow-hidden">
                    <p className="p-6 pt-0 text-white/60 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
