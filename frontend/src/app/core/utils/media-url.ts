/**
 * Resolves a backend-relative upload path (e.g. "/uploads/...") or external URL
 * (e.g. Google OAuth "https://...") into a valid image src.
 */
export function resolveMediaUrl(url: string | null | undefined, apiBase: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  return `${apiBase}${url.startsWith('/') ? '' : '/'}${url}`;
}
