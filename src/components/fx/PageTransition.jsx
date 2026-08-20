import { useLocation } from 'react-router-dom';

/**
 * Wraps a page in a fade-and-rise entrance animation that fires on every
 * route change. The key is the full pathname so any navigation — even back to
 * the same path — triggers a fresh entrance.
 *
 * The animation class is in index.css (`page-enter`) and respects the global
 * `prefers-reduced-motion` override, so nothing has to be duplicated here.
 */
export default function PageTransition({ children }) {
  const { pathname } = useLocation();

  return (
    <div key={pathname} className="page-enter">
      {children}
    </div>
  );
}
