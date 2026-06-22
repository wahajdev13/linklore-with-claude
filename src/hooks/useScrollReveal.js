import { useEffect, useRef, useState } from "react";

export default function useScrollReveal(options = {}) {
  const {
    threshold = 0.18,
    root = null,
    rootMargin = "0px 0px -10% 0px",
    once = true,
  } = options;

  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;

    if (!node) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);

          if (once) {
            observer.unobserve(entry.target);
          }
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { threshold, root, rootMargin }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [once, root, rootMargin, threshold]);

  return { ref, isVisible };
}
