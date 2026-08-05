export function smoothScrollTo(targetId, duration = 700) {
  const targetElement = document.getElementById(targetId);
  if (!targetElement) return;

  const targetPosition = targetElement.getBoundingClientRect().top + window.scrollY;
  const startPosition = window.scrollY;
  const distance = targetPosition - startPosition;
  let start = null;

  // Cubic easing out function for smooth deceleration
  const easeOutCubic = (t) => {
    return 1 - Math.pow(1 - t, 3);
  };

  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = timestamp - start;
    const percentage = Math.min(progress / duration, 1);

    window.scrollTo(0, startPosition + distance * easeOutCubic(percentage));

    if (progress < duration) {
      window.requestAnimationFrame(step);
    } else {
      // Update the URL hash without jumping
      window.history.pushState(null, "", `/#${targetId}`);
    }
  };

  window.requestAnimationFrame(step);
}
