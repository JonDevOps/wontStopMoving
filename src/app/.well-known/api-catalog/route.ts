import { CONTENT_SIGNAL, COVERAGE_API_PATH } from '@/lib/agent-discovery';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    linkset: [{
      anchor: `${SITE_URL}${COVERAGE_API_PATH}`,
      'service-desc': [{ href: `${SITE_URL}/openapi.json`, type: 'application/json' }],
      'service-doc': [{ href: `${SITE_URL}/service-area.md`, type: 'text/markdown' }],
    }],
  }, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Content-Signal': CONTENT_SIGNAL,
      'Content-Type': 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
    },
  });
}
