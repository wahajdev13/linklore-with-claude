import { useRef } from 'react';
import useRevealRoot from '../../hooks/useRevealRoot';
import useScene from '../../hooks/useScene';
import useZone from '../../hooks/useZone';

/**
 * A section that is wired into the stage: it publishes its atmosphere to the
 * particle field, exposes its own scroll progress as CSS vars (--p / --pc / --pp),
 * and drives the entrance of every `[data-reveal]` inside it.
 */
export default function Scene({
  as: Tag = 'section',
  air,
  focusRef,
  pin = false,
  className = '',
  children,
  ...rest
}) {
  const ref = useRef(null);

  useRevealRoot(ref);
  useZone(ref, air, focusRef);
  useScene(ref, { pin });

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
