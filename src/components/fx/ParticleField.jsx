import { useEffect, useRef } from 'react';
import { clamp, primeStage, stage, subscribe } from '../../lib/stage';

/**
 * Three-plane particle atmosphere on a single canvas.
 *
 * far   — slow, faint, barely parallaxes. Reads as dust in a lit room.
 * mid   — moderate drift, responds a little to the cursor.
 * near  — fast, bright, magnetically aware of the pointer, and the only layer
 *         that draws connective tissue between particles.
 *
 * Sections drive density / hue / speed / link / glow through `useZone`, so the
 * air genuinely changes as you move down the page instead of looping one canned
 * effect. Everything reads from the shared stage loop — no rAF of its own.
 *
 * Performance notes, since this runs for the entire session:
 *  · particles are drawn from pre-rendered glow sprites, not per-frame gradients
 *  · connections use two batched paths, not one stroke per line
 *  · low-tier devices get ~40% of the particles, no links, no pointer forces
 *  · reduced motion renders exactly one static frame and then stops
 */

const LAYERS = [
  {
    name: 'far',
    base: 64,
    sizeMin: 0.5,
    sizeMax: 1.4,
    depth: 0.14,
    drift: 5,
    alpha: 0.32,
    react: 0.12,
    link: false,
  },
  {
    name: 'mid',
    base: 46,
    sizeMin: 1,
    sizeMax: 2.4,
    depth: 0.44,
    drift: 11,
    alpha: 0.5,
    react: 0.42,
    link: false,
  },
  {
    name: 'near',
    base: 34,
    sizeMin: 1.7,
    sizeMax: 3.9,
    depth: 1,
    drift: 20,
    alpha: 0.8,
    react: 1,
    link: true,
  },
];

/** Head-room so a zone asking for density 1.5 has particles to show. */
const ALLOC = 1.7;
const POINTER_RADIUS = 230;
const REPEL_RADIUS = 58;
const LINK_RADIUS = 132;
const SPRITE_SIZE = 64;
/** Sprites are rebuilt only when the blended hue has drifted this far. */
const HUE_EPSILON = 5;

const TONES = [
  { hueShift: -26, sat: 88, light: 72 },
  { hueShift: 0, sat: 92, light: 66 },
  { hueShift: 24, sat: 86, light: 70 },
  { hueShift: 48, sat: 80, light: 74 },
];

function buildSprites(hue) {
  return TONES.map(({ hueShift, sat, light }) => {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
    const ctx = canvas.getContext('2d');
    const mid = SPRITE_SIZE / 2;
    const gradient = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    const h = hue + hueShift;
    gradient.addColorStop(0, `hsla(${h}, ${sat}%, ${light}%, 1)`);
    gradient.addColorStop(0.22, `hsla(${h}, ${sat}%, ${light}%, 0.55)`);
    gradient.addColorStop(0.55, `hsla(${h}, ${sat}%, ${light}%, 0.12)`);
    gradient.addColorStop(1, `hsla(${h}, ${sat}%, ${light}%, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    return canvas;
  });
}

function seed(layer, width, height, quality) {
  const scale = quality === 'high' ? 1 : 0.42;
  const count = Math.max(6, Math.round(layer.base * ALLOC * scale));
  const particles = new Array(count);

  for (let i = 0; i < count; i += 1) {
    particles[i] = {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * layer.drift,
      vy: (Math.random() - 0.5) * layer.drift * 0.7,
      r: layer.sizeMin + Math.random() * (layer.sizeMax - layer.sizeMin),
      tone: Math.floor(Math.random() * TONES.length),
      phase: Math.random() * Math.PI * 2,
      pulse: 0.25 + Math.random() * 0.8,
    };
  }

  return particles;
}

export default function ParticleField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    // Device tier is detected on bind, and the particle budget below depends on
    // it — so initialise the stage before reading it.
    primeStage();

    const quality = stage.quality;
    const interactive =
      quality === 'high' && window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.5);

    let sprites = buildSprites(stage.air.hue);
    let spriteHue = stage.air.hue;

    const layers = LAYERS.map((layer) => ({
      layer,
      particles: seed(layer, width, height, quality),
    }));

    // Reused every frame. The link pass used to allocate two fresh arrays and
    // push particle references into them ~1600 times a frame, which is a steady
    // stream of garbage for the collector to sweep during scrolling. Four floats
    // per segment: x1, y1, x2, y2.
    const linkCapacity = (() => {
      const near = layers[layers.length - 1].particles.length;
      return Math.max(256, ((near * (near - 1)) / 2) * 4);
    })();
    const linkStrong = new Float32Array(linkCapacity);
    const linkFaint = new Float32Array(linkCapacity);

    const resize = (nextWidth, nextHeight, nextDpr) => {
      const scaleX = width ? nextWidth / width : 1;
      const scaleY = height ? nextHeight / height : 1;

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep the composition rather than reseeding into a new random field.
      layers.forEach(({ particles }) => {
        particles.forEach((p) => {
          p.x *= scaleX;
          p.y *= scaleY;
        });
      });
    };

    resize(width, height, dpr);

    const draw = (s, dt) => {
      const air = s.air;

      // Keep sprite tint in step with the blended section hue.
      if (Math.abs(air.hue - spriteHue) > HUE_EPSILON) {
        sprites = buildSprites(air.hue);
        spriteHue = air.hue;
      }

      const scrollBoost = clamp(Math.abs(s.scroll.velocity) / 2200, 0, 1);
      const stretch = 1 + scrollBoost * 2.4;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let li = 0; li < layers.length; li += 1) {
        const { layer, particles } = layers[li];
        const visible = clamp(
          Math.round(particles.length * (air.density / ALLOC)),
          0,
          particles.length
        );

        for (let i = 0; i < visible; i += 1) {
          const p = particles[i];

          // ── motion ──
          const speed = air.speed * dt;
          p.x += p.vx * speed;
          p.y += p.vy * speed;

          // Lateral sway gives the field a breathing, non-linear feel.
          p.x +=
            Math.sin(s.time * 0.4 + p.phase) * air.sway * layer.depth * dt * 26;

          // Scroll drags the planes at different rates — parallax through motion
          // rather than through transform.
          p.y -= s.scroll.velocity * dt * layer.depth * 0.32;

          if (interactive && layer.react > 0.2 && s.pointer.engaged) {
            const dx = s.pointer.sx - p.x;
            const dy = s.pointer.sy - p.y;
            const distSq = dx * dx + dy * dy;

            if (distSq < POINTER_RADIUS * POINTER_RADIUS) {
              const dist = Math.sqrt(distSq) || 1;
              const falloff = 1 - dist / POINTER_RADIUS;
              // Pull from a distance, push away up close: particles orbit the
              // cursor instead of collapsing into it.
              const direction = dist < REPEL_RADIUS ? -1.7 : 1;
              const force = falloff * falloff * layer.react * direction * 150 * dt;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          // Focus zones gather the field around a hero element.
          if (s.focus.strength > 0.04 && layer.depth > 0.3) {
            const fx = s.focus.x - p.x;
            const fy = s.focus.y - p.y;
            const fd = Math.sqrt(fx * fx + fy * fy) || 1;
            const gather = s.focus.strength * layer.depth * 14 * dt;
            p.x += (fx / fd) * gather;
            p.y += (fy / fd) * gather;
          }

          // ── wrap ──
          const margin = p.r * 8;
          if (p.x < -margin) p.x = width + margin;
          else if (p.x > width + margin) p.x = -margin;
          if (p.y < -margin) p.y = height + margin;
          else if (p.y > height + margin) p.y = -margin;

          // ── paint ──
          // Soft edge on the last particle so density changes don't pop.
          const edge = clamp(visible - i, 0, 1);
          const twinkle = 0.72 + Math.sin(s.time * p.pulse + p.phase) * 0.28;
          ctx.globalAlpha = clamp(
            layer.alpha * air.glow * twinkle * edge,
            0,
            1
          );

          const size = p.r * 7;
          const h = size * (layer.depth > 0.3 ? stretch : 1);
          ctx.drawImage(sprites[p.tone], p.x - size / 2, p.y - h / 2, size, h);
        }

        // ── connective tissue (near layer only, high tier only) ──
        if (layer.link && quality === 'high' && air.link > 0.05) {
          let strongLen = 0;
          let faintLen = 0;

          for (let i = 0; i < visible; i += 1) {
            const a = particles[i];
            for (let j = i + 1; j < visible; j += 1) {
              const b = particles[j];
              const dx = a.x - b.x;
              const dy = a.y - b.y;
              const distSq = dx * dx + dy * dy;
              if (distSq > LINK_RADIUS * LINK_RADIUS) continue;

              if (distSq < LINK_RADIUS * LINK_RADIUS * 0.36) {
                if (strongLen + 4 > linkStrong.length) continue;
                linkStrong[strongLen] = a.x;
                linkStrong[strongLen + 1] = a.y;
                linkStrong[strongLen + 2] = b.x;
                linkStrong[strongLen + 3] = b.y;
                strongLen += 4;
              } else {
                if (faintLen + 4 > linkFaint.length) continue;
                linkFaint[faintLen] = a.x;
                linkFaint[faintLen + 1] = a.y;
                linkFaint[faintLen + 2] = b.x;
                linkFaint[faintLen + 3] = b.y;
                faintLen += 4;
              }
            }
          }

          ctx.lineWidth = 1;

          for (let tier = 0; tier < 2; tier += 1) {
            const buffer = tier === 0 ? linkStrong : linkFaint;
            const length = tier === 0 ? strongLen : faintLen;
            if (!length) continue;

            ctx.globalAlpha = air.link * (tier === 0 ? 0.3 : 0.12);
            ctx.strokeStyle = `hsla(${air.hue + 12}, 88%, 74%, 1)`;
            ctx.beginPath();
            for (let k = 0; k < length; k += 4) {
              ctx.moveTo(buffer[k], buffer[k + 1]);
              ctx.lineTo(buffer[k + 2], buffer[k + 3]);
            }
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    // Reduced motion: one still frame of the same composition, then stop.
    if (reduced) {
      draw(stage, 0.016);
      return undefined;
    }

    return subscribe((s, dt) => {
      if (document.hidden) return;

      if (
        s.view.w !== width ||
        s.view.h !== height ||
        s.view.dpr !== dpr
      ) {
        resize(s.view.w, s.view.h, s.view.dpr);
      }

      draw(s, dt);
    });
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
