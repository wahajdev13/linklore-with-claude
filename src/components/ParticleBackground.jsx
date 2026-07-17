import { useEffect, useRef } from 'react';

// Particle count kept low for performance on integrated GPUs
const PARTICLE_COUNT = 30;

// Pink-to-purple palette colours (matching site's pink-500/purple-600)
const COLOURS = [
  'rgba(236,72,153,',   // pink-500
  'rgba(192,68,196,',   // pink-purple mid
  'rgba(168,85,247,',   // purple-500
  'rgba(139,92,246,',   // violet-500
];

function randomBetween(a, b) {
  return a + Math.random() * (b - a);
}

function createParticle(canvasWidth, canvasHeight) {
  const colour = COLOURS[Math.floor(Math.random() * COLOURS.length)];
  return {
    x: randomBetween(0, canvasWidth),
    y: randomBetween(0, canvasHeight),
    r: randomBetween(1.2, 3.2),           // tiny dots
    alpha: randomBetween(0.06, 0.18),     // 6-18 % opacity max
    dx: randomBetween(-0.12, 0.12),       // very slow drift
    dy: randomBetween(-0.10, 0.10),
    colour,
    // each particle gets its own slow alpha pulse
    pulse: randomBetween(0, Math.PI * 2),
    pulseSpeed: randomBetween(0.003, 0.009),
  };
}

export default function ParticleBackground() {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    particles: [],
    rafId: null,
    paused: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const state = stateRef.current;

    // ── Resize ──────────────────────────────────────────────────────────
    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(document.documentElement);

    // ── Init particles ───────────────────────────────────────────────────
    state.particles = Array.from({ length: PARTICLE_COUNT }, () =>
      createParticle(canvas.width, canvas.height)
    );

    // ── Draw ─────────────────────────────────────────────────────────────
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of state.particles) {
        // Gentle alpha pulse (barely perceptible)
        p.pulse += p.pulseSpeed;
        const alphaMod = p.alpha + Math.sin(p.pulse) * 0.04;

        // Soft-glow: draw a slightly blurred radial gradient circle
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3);
        grd.addColorStop(0, `${p.colour}${Math.min(alphaMod, 0.22).toFixed(3)})`);
        grd.addColorStop(1, `${p.colour}0)`);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3, 0, Math.PI * 2);
        ctx.fillStyle = grd;
        ctx.fill();

        // Move
        p.x += p.dx;
        p.y += p.dy;

        // Wrap around edges with a small margin
        const margin = p.r * 4;
        if (p.x < -margin) p.x = canvas.width + margin;
        if (p.x > canvas.width + margin) p.x = -margin;
        if (p.y < -margin) p.y = canvas.height + margin;
        if (p.y > canvas.height + margin) p.y = -margin;
      }
    }

    // ── Animation loop ────────────────────────────────────────────────────
    function loop() {
      if (!state.paused) draw();
      state.rafId = requestAnimationFrame(loop);
    }
    state.rafId = requestAnimationFrame(loop);

    // ── Pause when tab hidden ─────────────────────────────────────────────
    function handleVisibility() {
      state.paused = document.hidden;
    }
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelAnimationFrame(state.rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      ro.disconnect();
    };
  }, []); // empty deps → mounts once, never re-runs on route change

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        zIndex: -1,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  );
}
