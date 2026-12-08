import { createHash } from 'node:crypto';

export function docIdForAudit(url: string, dot?: string): string {
  const cleanDot = (dot || '').replace(/\D/g, '');
  if (cleanDot) return `dot-${cleanDot}`;
  let host = url.toLowerCase();
  try {
    host = new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    // fallback
  }
  return `host-${createHash('sha256').update(host).digest('hex').slice(0, 16)}`;
}
