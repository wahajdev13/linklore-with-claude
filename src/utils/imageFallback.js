/**
 * A thumbnail URL can be perfectly well-formed and still dead.
 * `sanitizeExternalUrl` rejects the unsafe ones; nothing catches a 404, and an
 * image that fails to load paints the browser's own broken-image icon over the
 * middle of the card.
 *
 * On error the image hides itself and its frame gets the accent wash painted on
 * instead. Inline rather than the `bg-gradient-to-br ${template.gradient}`
 * sibling the no-thumbnail branches use, because that class fragment is stored
 * in Firestore — Tailwind only emits what it can read in the source, so an
 * arbitrary stored value has no CSS behind it to fall back to.
 */
export default function hideBrokenThumbnail(event) {
  const img = event.currentTarget;
  img.style.display = 'none';

  const frame = img.parentElement;
  if (!frame || frame.dataset.thumbFallback === 'on') return;

  frame.dataset.thumbFallback = 'on';
  frame.style.backgroundImage =
    'linear-gradient(135deg, rgb(236 72 153 / 0.4), rgb(147 51 234 / 0.4))';
}
