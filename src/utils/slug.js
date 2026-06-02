export const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,62}$/

export function normalizeSlug(raw) {
  return raw.trim().toLowerCase().replace(/\s+/g, '-')
}

export function parseSlugInput(raw) {
  const slug = normalizeSlug(raw)
  if (!slug) return { error: 'Enter a note name' }
  if (!SLUG_RE.test(slug)) {
    return { error: 'Use letters, numbers, hyphens, and underscores only' }
  }
  return { slug }
}
