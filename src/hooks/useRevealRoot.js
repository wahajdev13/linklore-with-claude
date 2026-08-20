import { useEffect } from 'react';

/**
 * One IntersectionObserver per section, driving every `[data-reveal]` and `.rt`
 * inside it. Cheaper than a hook per element, and a MutationObserver keeps
 * async content (templates arriving from Firestore) in the system.
 *
 * The trigger is `threshold: 0` plus a negative bottom `rootMargin`, never an
 * intersectionRatio. That is deliberate: Chromium computes the intersection rect
 * from the element's *clipped* paint box, so the clip-path variants (mask,
 * curtain, iris) report `intersectionRatio: 0` no matter how far into the
 * viewport they are. A ratio threshold would deadlock them — they hide
 * themselves, so they never qualify to be shown. The rootMargin achieves the
 * same "wait until it's properly on screen" feel using pure geometry.
 */
export default function useRevealRoot(
  ref,
  { rootMargin = '0px 0px -12% 0px' } = {}
) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;

    const claimed = new WeakSet();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0, rootMargin }
    );

    const collect = () => {
      if (root.matches('[data-reveal], .rt') && !claimed.has(root)) {
        claimed.add(root);
        observer.observe(root);
      }
      root.querySelectorAll('[data-reveal], .rt').forEach((node) => {
        if (claimed.has(node)) return;
        claimed.add(node);
        observer.observe(node);
      });
    };

    collect();

    const mutations = new MutationObserver(collect);
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
    };
  }, [ref, rootMargin]);
}
