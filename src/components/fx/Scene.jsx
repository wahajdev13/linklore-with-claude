import { useRef } from 'react';
import useRevealRoot from '../../hooks/useRevealRoot';
import useScene from '../../hooks/useScene';
import useSettleRoot from '../../hooks/useSettleRoot';
import useZone from '../../hooks/useZone';

/**
 * A section that is wired into the stage: it publishes its atmosphere to the
 * particle field, exposes its own scroll progress as CSS vars (--p / --pc / --pp),
 * and drives the entrance of every `[data-reveal]` inside it, plus the
 * centre-band settle of every `[data-settle]`.
 *
 * `smooth` overrides how fast `--pps` chases `--pp` for this section only — see
 * useScene. Only meaningful alongside `pin`.
 */
export default function Scene({
  as: Tag = 'section',
  air,
  focusRef,
  pin = false,
  smooth,
  className = '',
  children,
  ...rest
}) {
  const ref = useRef(null);

  useRevealRoot(ref);
  useSettleRoot(ref);
  useZone(ref, air, focusRef);
  useScene(ref, { pin, smooth });

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
