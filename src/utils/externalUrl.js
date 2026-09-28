function toUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;

  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function sanitizeExternalUrl(value) {
  const url = toUrl(value);
  if (!url) return null;

  return url.protocol === 'http:' || url.protocol === 'https:'
    ? url.toString()
    : null;
}

export function isSafeExternalUrl(value) {
  return Boolean(sanitizeExternalUrl(value));
}
