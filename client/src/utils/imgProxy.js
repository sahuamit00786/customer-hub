const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function proxyImg(url) {
  if (!url) return null;
  return `${BASE}/api/proxy-image?url=${encodeURIComponent(url)}`;
}
