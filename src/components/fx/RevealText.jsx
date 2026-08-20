import { Fragment } from 'react';

/**
 * Masked, line-by-line typographic reveal. Each line clips its own inner span so
 * the text rises out of nothing rather than fading in.
 *
 *   <RevealText as="h1" lines={['Turn memories', <>into <em>websites</em></>]} />
 *   <RevealText words="Some sentence that arrives word by word" />
 */
export default function RevealText({
  as: Tag = 'div',
  lines,
  words,
  delay = 0,
  className = '',
  lineClassName = '',
  ...rest
}) {
  const isWords = typeof words === 'string';
  const items = isWords ? words.split(/\s+/).filter(Boolean) : lines || [];

  return (
    <Tag
      className={`rt ${isWords ? 'rt--words' : ''} ${className}`}
      style={{ '--rt-delay': `${delay}ms` }}
      {...rest}
    >
      {items.map((item, index) => (
        <Fragment key={index}>
          <span className={`rt__line ${lineClassName}`}>
            <span style={{ '--i': index }}>{item}</span>
          </span>
          {isWords && index < items.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  );
}
