/**
 * Image Fallback Utility
 * Provides 100% network-resilient album artwork placeholders and error handlers.
 */

// A sleek, modern SVG placeholder that requires zero network requests and cannot fail or 404
export const DEFAULT_ALBUM_COVER = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
  <defs>
    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="50%" stop-color="#8b5cf6" />
      <stop offset="100%" stop-color="#1e1b4b" />
    </linearGradient>
    <radialGradient id="disc" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.25" />
      <stop offset="70%" stop-color="#000000" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0.9" />
    </radialGradient>
  </defs>
  <rect width="300" height="300" rx="20" fill="url(#grad)" />
  <circle cx="150" cy="150" r="100" fill="url(#disc)" stroke="rgba(255,255,255,0.15)" stroke-width="2" />
  <circle cx="150" cy="150" r="35" fill="#0f0728" stroke="rgba(255,255,255,0.3)" stroke-width="2" />
  <circle cx="150" cy="150" r="12" fill="#ec4899" />
  <!-- Musical Note Icon -->
  <path d="M142 120 v38 a14 14 0 1 0 10 13 v-33 l24 -7 v18 a14 14 0 1 0 10 13 v-38 z" fill="rgba(255,255,255,0.85)" />
</svg>
`)}`

/**
 * Standard onError handler for HTML <img> elements.
 * Prevents recursive error loops by clearing the handler before setting the fallback source.
 */
export const handleImageError = (e) => {
  if (e && e.currentTarget) {
    e.currentTarget.onerror = null
    e.currentTarget.src = DEFAULT_ALBUM_COVER
  }
}

/**
 * Resolves a valid cover URL or returns the fallback placeholder.
 */
export const getCoverImage = (url) => {
  if (!url || typeof url !== 'string' || url.trim() === '' || url === 'undefined' || url === 'null') {
    return DEFAULT_ALBUM_COVER
  }
  return url.trim()
}
