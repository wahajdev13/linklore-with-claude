import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ClosingScene from '../components/home/ClosingScene';
import FaqScene from '../components/home/FaqScene';
import FeaturedShowcase from '../components/home/FeaturedShowcase';
import HeroScene from '../components/home/HeroScene';
import ProcessSequence from '../components/home/ProcessSequence';
import StatsRibbon from '../components/home/StatsRibbon';
import TemplateUniverse from '../components/home/TemplateUniverse';
import VoicesWall from '../components/home/VoicesWall';
import { smoothScrollTo } from '../utils/smoothScroll';

/**
 * Marketplace-first ordering: the catalog is the second thing on the page, one
 * scroll from the top. Everything that used to sit in front of it — a kinetic
 * occasion band, a quiet story break, and 240vh of pinned featured showcase —
 * was five and a half screens of scrolling before a visitor could see a product.
 *
 *   hero → CATALOG → featured spotlight → how it works
 *   → voices → stats → faq → closing
 *
 * The persuasion still happens, just after the browsing rather than instead of
 * it. Each scene declares its own atmosphere, so the particle field behind the
 * page still shifts as you travel.
 *
 * The interactive studio (004) and the quiet story break (005) were removed at
 * the owner's request: between the catalog and the testimonials they added two
 * more screens of persuasion to scroll past, and the studio's live preview
 * demonstrated a personalisation flow that the actual order form collects over
 * WhatsApp. The section eyebrows below were renumbered to close the gap.
 */
export default function Home() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const target = location.state?.scrollTo;
    if (!target) return undefined;

    const timer = setTimeout(() => smoothScrollTo(target), 100);
    navigate(location.pathname, { replace: true, state: {} });

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  return (
    <div className="relative text-white">
      <Navbar />

      <main>
        <HeroScene />
        <TemplateUniverse />
        <FeaturedShowcase />
        <ProcessSequence />
        <VoicesWall />
        <StatsRibbon />
        <FaqScene />
        <ClosingScene />
      </main>
    </div>
  );
}
