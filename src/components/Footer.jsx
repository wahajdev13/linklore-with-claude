import { MessageCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import useGoToSection from "../hooks/useGoToSection";

const InstagramIcon = ({ size = 24, className = "" }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

export default function Footer() {
  const navigate = useNavigate();
  const goToSection = useGoToSection();

  const goToCategory = (category) => {
    navigate('/', { state: { scrollToCategory: category } });
  };
  return (
    <footer className="bg-transparent border-t border-[#232335] pt-16 pb-8">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-left">
          
          {/* COLUMN 1 — Brand */}
          <div className="flex flex-col">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-pink-400 to-purple-400 text-transparent bg-clip-text">
              LinkLore
            </h2>
            <p className="text-white/50 mt-4 text-sm leading-relaxed">
              We started LinkLore to turn ordinary moments into unforgettable digital gifts — because some memories deserve more than a text message.
            </p>
            <p className="text-white/40 mt-4 text-xs italic">
              Personally crafted, not mass-produced.
            </p>
          </div>

          {/* COLUMN 2 — Quick Links */}
          <div className="flex flex-col">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/40 mb-4">
              Quick Links
            </h3>
            <div className="flex flex-col gap-3">
              <button onClick={() => goToSection('home')} className="cursor-pointer bg-transparent border-none p-0 text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit">Home</button>
              <button onClick={() => goToSection('templates')} className="cursor-pointer bg-transparent border-none p-0 text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit">Templates</button>
              <Link to="/about" className="text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer">About</Link>
              <button onClick={() => goToSection('how-it-works')} className="cursor-pointer bg-transparent border-none p-0 text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit">How It Works</button>
              <button onClick={() => goToSection('faq')} className="cursor-pointer bg-transparent border-none p-0 text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit">FAQ</button>
            </div>
          </div>

          {/* COLUMN 3 — Templates by Occasion */}
          <div className="flex flex-col">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/40 mb-4">
              Browse by Occasion
            </h3>
            <div className="flex flex-col gap-3">
              <button onClick={() => goToCategory('Birthday')} className="text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer">Birthday</button>
              <button onClick={() => goToCategory('Proposal')} className="text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer">Proposal</button>
              <button onClick={() => goToCategory('Anniversary')} className="text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer">Anniversary</button>
              <button onClick={() => goToCategory('Apology')} className="text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer">Apology</button>
              <button onClick={() => goToCategory('Memories')} className="text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer">Memories</button>
            </div>
          </div>

          {/* COLUMN 4 — Get in Touch */}
          <div className="flex flex-col">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white/40 mb-4">
              Get in Touch
            </h3>
            <div className="flex flex-col gap-3">
              <a 
                href="https://wa.me/923012895948" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer"
              >
                <MessageCircle size={16} />
                <span>+92 301 2895948</span>
              </a>
              <a 
                href="https://www.instagram.com/wahajdev13/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-white/60 hover:text-pink-400 transition-colors text-sm w-fit cursor-pointer"
              >
                <InstagramIcon size={16} />
                <span>@wahajdev13</span>
              </a>
              <button
                onClick={() => goToSection('faq')}
                className="cursor-pointer bg-transparent border-none p-0 text-left text-white/60 hover:text-pink-400 transition-colors text-sm w-fit mt-2"
              >
                Refund Policy
              </button>
            </div>
          </div>

        </div>

        {/* BOTTOM BAR */}
        <div className="mt-16 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-white/50">
          <p>© 2026 LinkLore. All rights reserved.</p>
          <p className="text-center sm:text-right">Made with care, one story at a time.</p>
        </div>
      </div>
    </footer>
  );
}
