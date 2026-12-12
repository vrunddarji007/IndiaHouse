import { resolveMediaUrl } from './media-url';

describe('resolveMediaUrl', () => {
  const apiBase = 'http://localhost:3000';

  it('returns empty string for empty input', () => {
    expect(resolveMediaUrl('', apiBase)).toBe('');
    expect(resolveMediaUrl(null, apiBase)).toBe('');
    expect(resolveMediaUrl(undefined, apiBase)).toBe('');
  });

  it('keeps external http/https/data/blob URLs unchanged', () => {
    const googleUrl = 'https://lh3.googleusercontent.com/a/avatar=s96-c';
    expect(resolveMediaUrl(googleUrl, apiBase)).toBe(googleUrl);
    expect(resolveMediaUrl('http://example.com/a.png', apiBase)).toBe('http://example.com/a.png');
    expect(resolveMediaUrl('data:image/png;base64,abc', apiBase)).toBe('data:image/png;base64,abc');
  });

  it('prepends apiBase for relative upload paths', () => {
    expect(resolveMediaUrl('/uploads/profiles/a.png', apiBase)).toBe('http://localhost:3000/uploads/profiles/a.png');
    expect(resolveMediaUrl('uploads/a.webp', apiBase)).toBe('http://localhost:3000/uploads/a.webp');
  });
});
