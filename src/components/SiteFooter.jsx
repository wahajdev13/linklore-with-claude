import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import useGoToCategory from '../hooks/useGoToCategory';
import useGoToSection from '../hooks/useGoToSection';

const OCCASIONS = ['Birthday', 'Proposal', 'Anniversary', 'Apology', 'Memories'];

const InstagramIcon = ({ size = 15 }) => (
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
    aria-hidden="true"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

function NavButton({ children, ...rest }) {
  return (
    <button
      type="button"
      className="footer-link w-fit text-left text-[0.875rem] text-white/45 transition-colors duration-300 hover:text-pink-300"
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * Shared footer. On the homepage it is rendered inside the closing scene so it
 * grows out of that composition; on standalone pages it stands on its own.
 */
export default function SiteFooter({ className = '' }) {
  const goToSection = useGoToSection();
  const goToCategory = useGoToCategory();

  return (
    <footer className={`relative mx-auto max-w-[1480px] px-6 pb-10 xl:px-10 ${className}`}>
      <div className="hairline" />

      <div className="grid grid-cols-1 gap-12 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="brand-mark text-shimmer-hover text-2xl font-bold tracking-tight">LinkLore</p>
          <p className="mt-5 max-w-xs text-[0.875rem] leading-7 text-white/45">
            We started LinkLore to turn ordinary moments into unforgettable digital
            gifts — because some memories deserve more than a text message.
          </p>
          <p className="type-editorial mt-5 text-[0.9375rem] italic text-white/30">
            Personally crafted, not mass-produced.
          </p>
        </div>

        <div>
          <p className="type-micro mb-6 text-white/30">Quick links</p>
          <div className="flex flex-col gap-3.5">
            <NavButton onClick={() => goToSection('home')}>Home</NavButton>
            <NavButton onClick={() => goToSection('templates')}>Templates</NavButton>
            <Link
              to="/about"
              className="footer-link w-fit text-[0.875rem] text-white/45 transition-colors duration-300 hover:text-pink-300"
            >
              About
            </Link>
            <NavButton onClick={() => goToSection('how-it-works')}>
              How it works
            </NavButton>
            <NavButton onClick={() => goToSection('faq')}>FAQ</NavButton>
          </div>
        </div>

        <div>
          <p className="type-micro mb-6 text-white/30">Browse by occasion</p>
          <div className="flex flex-col gap-3.5">
            {OCCASIONS.map((occasion) => (
              <NavButton key={occasion} onClick={() => goToCategory(occasion)}>
                {occasion}
              </NavButton>
            ))}
          </div>
        </div>

        <div>
          <p className="type-micro mb-6 text-white/30">Get in touch</p>
          <div className="flex flex-col gap-3.5">
            <a
              href="https://wa.me/923012895948"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link flex w-fit items-center gap-2 text-[0.875rem] text-white/45 transition-colors duration-300 hover:text-pink-300"
            >
              <MessageCircle size={15} />
              +92 301 2895948
            </a>
            <a
              href="https://www.instagram.com/wahajdev13/"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link flex w-fit items-center gap-2 text-[0.875rem] text-white/45 transition-colors duration-300 hover:text-pink-300"
            >
              <InstagramIcon />
              @wahajdev13
            </a>
            <a
              href="https://wa.me/923012895948?text=Hi%2C%20I%20have%20a%20question%20about%20refunds"
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link w-fit text-left text-[0.875rem] text-white/45 transition-colors duration-300 hover:text-pink-300"
            >
              Refunds &amp; changes
            </a>
          </div>
        </div>
      </div>

      <div className="hairline" />

      <div className="flex flex-col items-center justify-between gap-3 pt-7 text-[0.75rem] text-white/30 sm:flex-row">
        <p>© 2026 LinkLore. All rights reserved.</p>
        <p>Made with care, one story at a time.</p>
      </div>
    </footer>
  );
}
