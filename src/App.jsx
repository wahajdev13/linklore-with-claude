import Navbar from './components/Navbar';
import Hero from './components/Hero';
import TemplatesSection from './components/TemplatesSection';

export default function App() {
  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white font-sans selection:bg-[#EC4899]/30">
      <Navbar />
      <Hero />
      <TemplatesSection />
    </div>
  );
}
