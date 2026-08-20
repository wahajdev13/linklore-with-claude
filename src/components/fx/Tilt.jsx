import { useEffect, useRef } from 'react';
import { clamp } from '../../lib/stage';

/**
 * Perspective tilt toward the cursor. The rect is measured on enter, and the
 * angles are handed to CSS as --tx/--ty so the transform stays on the compositor.
 */
export default function Tilt({
  as: Tag = 'div',
  max = 7,
  className = '',
  innerClassName = '',
  children,
  ...rest
}) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let rect = null;

    const onEnter = () => {
      rect = outer.getBoundingClientRect();
    };

    const onMove = (event) => {
      if (!rect) rect = outer.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      inner.style.setProperty('--tx', clamp(nx * max * 2, -max, max).toFixed(2));
      inner.style.setProperty('--ty', clamp(-ny * max * 2, -max, max).toFixed(2));
    };

    const onLeave = () => {
      rect = null;
      inner.style.setProperty('--tx', '0');
      inner.style.setProperty('--ty', '0');
    };

    outer.addEventListener('pointerenter', onEnter);
    outer.addEventListener('pointermove', onMove);
    outer.addEventListener('pointerleave', onLeave);

    return () => {
      outer.removeEventListener('pointerenter', onEnter);
      outer.removeEventListener('pointermove', onMove);
      outer.removeEventListener('pointerleave', onLeave);
    };
  }, [max]);

  return (
    <Tag ref={outerRef} className={`tilt ${className}`} {...rest}>
      <div ref={innerRef} className={`tilt__inner ${innerClassName}`}>
        {children}
      </div>
    </Tag>
  );
}
