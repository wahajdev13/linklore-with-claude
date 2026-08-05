import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import TemplatesSection from '../components/TemplatesSection';
import HowItWorks from '../components/HowItWorks';
import Testimonials from '../components/Testimonials';
import StatsBand from '../components/StatsBand';
import FAQ from '../components/FAQ';
import Footer from '../components/Footer';
import { smoothScrollTo } from "../utils/smoothScroll";

export default function Home() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const target = location.state?.scrollTo;
    if (!target) return;

    const timer = setTimeout(() => smoothScrollTo(target), 100);
    navigate(location.pathname, { replace: true, state: {} });
    return () => clearTimeout(timer);
  }, [location.state]);

  return (
    <div className="min-h-screen bg-transparent text-white font-sans selection:bg-[#EC4899]/30">
      <Navbar/>
      <Hero/>
      <TemplatesSection/>
      <HowItWorks/>
      <Testimonials/>
      <StatsBand/>
      <FAQ/>
      <Footer/>
    </div>
  );
}
