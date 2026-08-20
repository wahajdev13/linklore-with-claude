import useMagnetic from '../../hooks/useMagnetic';

/** Element that leans toward the cursor. Touch and reduced-motion get a no-op. */
export default function Magnetic({
  as: Tag = 'button',
  strength,
  max,
  className = '',
  children,
  ...rest
}) {
  const ref = useMagnetic({ strength, max });

  return (
    <Tag ref={ref} className={`magnet ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
