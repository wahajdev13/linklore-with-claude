import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { smoothScrollTo } from "../utils/smoothScroll";

export default function ScrollToTop() {
  const { pathname, hash, key, state } = useLocation();
  const prevKey = useRef(key);

  useEffect(() => {
    if (prevKey.current === key) return;
    prevKey.current = key;

    // Cross-page navigation with scroll intent handles its own scrolling
    if (state?.scrollTo || state?.scrollToCategory) return;

    if (hash) {
      const id = hash.replace("#", "");
      const timer = setTimeout(() => smoothScrollTo(id), 100);
      return () => clearTimeout(timer);
    }

    window.scrollTo(0, 0);
  }, [pathname, hash, key, state]);

  return null;
}
