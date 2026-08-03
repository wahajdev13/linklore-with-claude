import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import TemplatesSection from '../components/TemplatesSection';
import HowItWorks from '../components/HowItWorks';
import Testimonials from '../components/Testimonials';
import StatsBand from '../components/StatsBand';
import FAQ from '../components/FAQ';
import Footer from '../components/Footer';

export default function Home() {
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
