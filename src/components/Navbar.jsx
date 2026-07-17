import useScrollReveal from "../hooks/useScrollReveal";
import { Link } from "react-router-dom";
export default function Navbar() {
  const { ref, isVisible } = useScrollReveal({
    threshold: 0,
    rootMargin: "0px",
  });

  return (
    <nav
      ref={ref}
      className={`reveal fixed top-0 left-0 right-0 z-50 border-b border-[#232335] bg-[#0B0B0F]/80 backdrop-blur-lg ${isVisible ? "active" : ""
        }`}
    >
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <Link to="/" className="text-2xl font-bold tracking-tight bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] bg-clip-text text-transparent cursor-pointer">
          LinkLore
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
          <Link to="/#home" className="hover:text-white transition-colors duration-300">Home</Link>
          <Link to="/#templates" className="hover:text-white transition-colors duration-300">Templates</Link>
          <Link to="/#pricing" className="hover:text-white transition-colors duration-300">Pricing</Link>
          <Link to="/about" className="hover:text-white transition-colors duration-300">About</Link>
        </div>

        <button className="relative group px-6 py-2.5 rounded-full font-medium text-sm text-white transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer">
          <div className="absolute inset-0 bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] rounded-full opacity-70 group-hover:opacity-100 blur-sm transition-opacity duration-300"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] rounded-full"></div>
          <span className="relative">Create Story</span>
        </button>
      </div>
    </nav>
  );
}
