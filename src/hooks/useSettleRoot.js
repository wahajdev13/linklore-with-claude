import { useEffect } from 'react';

/**
 * One IntersectionObserver per section, toggling `.is-settled` on every
 * `[data-settle]` node while it sits inside the viewport's centre band. Drives
 * the headline weight/tracking settle in index.css.
 *
 * Deliberately NOT folded into useRevealRoot, which cannot express this: that
 * observer unobserves on first intersection and only ever *adds* a class,
 * because an entrance happens once. A settle has to keep firing and toggle both
 * ways, and it triggers on centre-proximity rather than "properly on screen" —
 * a different rootMargin. Sharing one observer would retime every reveal on the
 * site, since there is one per Scene shared by all of them.
 *
 * Still `threshold: 0` with a symmetric negative rootMargin — pure geometry,
 * never an intersectionRatio. Same reason as useRevealRoot: Chromium computes
 * the intersection rect from the element's clipped paint box, so a ratio
 * threshold deadlocks anything that clips itself.
 *
 * Under reduced motion no class is ever added, and the CSS resolves `.settle` to
 * its final (settled) values instead — which are the plain type-scale values, so
 * the still version is exactly the original typography.
 */
export default function useSettleRoot(ref, { band = 34 } = {}) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-settled', entry.isIntersecting);
        });
      },
      { threshold: 0, rootMargin: `-${band}% 0px -${band}% 0px` }
    );

    const claimed = new WeakSet();
    const collect = () => {
      if (root.matches('[data-settle]') && !claimed.has(root)) {
        claimed.add(root);
        observer.observe(root);
      }
      root.querySelectorAll('[data-settle]').forEach((node) => {
        if (claimed.has(node)) return;
        claimed.add(node);
        observer.observe(node);
      });
    };

    collect();

    // Headlines can arrive after the first paint (Firestore-driven sections).
    const mutations = new MutationObserver(collect);
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [ref, band]);
}
