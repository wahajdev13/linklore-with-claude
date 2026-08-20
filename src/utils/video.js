/**
 * Turn whatever the admin pasted into the `videoLink` field into an embeddable
 * YouTube URL, or null if it isn't one. Shared by the preview takeover and the
 * template page so both behave identically.
 */
export function getYouTubeEmbedUrl(url) {
  if (!url) return null;

  const match = String(url).match(
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  );

  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}`;
  }

  return null;
}
