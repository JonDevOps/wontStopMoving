import { SITE_URL } from '@/lib/seo';
import { CONTENT_SIGNAL } from '@/lib/agent-discovery';

export const dynamic = 'force-static';

export function GET() {
  const rules = [
    'User-agent: *',
    `Content-Signal: ${CONTENT_SIGNAL}`,
    'Allow: /',
    'Disallow: /dashboard',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ];
  return new Response(rules.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
