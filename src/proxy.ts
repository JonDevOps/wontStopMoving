import { NextResponse, type NextRequest } from 'next/server';
import { CONTENT_SIGNAL, HOME_DISCOVERY_LINKS } from '@/lib/agent-discovery';
import { homeMd } from '@/lib/llms';

function prefersMarkdown(accept: string) {
  const quality = new Map<string, number>();
  for (const range of accept.toLowerCase().split(',')) {
    const [type, ...parameters] = range.split(';').map(part => part.trim());
    const weight = parameters.find(param => /^q\s*=/.test(param));
    const value = weight === undefined ? '1' : weight.slice(weight.indexOf('=') + 1).trim();
    if (!/^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?|\.\d{1,3})$/.test(value)) continue;
    quality.set(type, Math.max(Number(value), quality.get(type) ?? 0));
  }
  const markdown = quality.get('text/markdown') ?? 0;
  const html = Math.max(
    quality.get('text/html') ?? quality.get('text/*') ?? quality.get('*/*') ?? 0,
    quality.get('application/xhtml+xml') ?? 0,
  );
  return markdown > 0 && markdown >= html;
}

export function proxy(request: NextRequest) {
  if (
    (request.method !== 'GET' && request.method !== 'HEAD') ||
    !prefersMarkdown(request.headers.get('accept') ?? '')
  ) return NextResponse.next();

  return new Response(request.method === 'HEAD' ? null : homeMd(), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Content-Signal': CONTENT_SIGNAL,
      Link: HOME_DISCOVERY_LINKS,
      Vary: 'Accept',
    },
  });
}

export const config = {
  matcher: [{
    source: '/',
    has: [{
      type: 'header',
      key: 'accept',
      value: '.*[tT][eE][xX][tT]/[mM][aA][rR][kK][dD][oO][wW][nN].*',
    }],
    // Next strips these markers before the proxy handler receives the request.
    missing: [
      { type: 'header', key: 'rsc' },
      { type: 'header', key: 'next-router-state-tree' },
      { type: 'header', key: 'next-router-prefetch' },
      { type: 'header', key: 'next-router-segment-prefetch' },
      { type: 'query', key: '_rsc' },
    ],
  }],
};
