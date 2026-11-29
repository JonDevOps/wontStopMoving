import { CONTENT_SIGNAL, COVERAGE_API_PATH } from '@/lib/agent-discovery';
import { MOVER_REGIONS } from '@/lib/mover-regions';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-static';

export function GET() {
  return Response.json({
    openapi: '3.1.0',
    info: {
      title: `${SITE_NAME} public coverage directory`,
      version: '1.0.0',
      description: 'Find published marketplace city pages. A listed city does not guarantee mover availability.',
    },
    servers: [{ url: SITE_URL }],
    paths: {
      [COVERAGE_API_PATH]: {
        get: {
          operationId: 'listMarketplaceCities',
          summary: 'List marketplace cities for a state, province, or territory.',
          parameters: [{
            name: 'region',
            in: 'query',
            required: true,
            schema: { type: 'string', enum: Object.keys(MOVER_REGIONS) },
            example: 'ca',
          }],
          responses: {
            '200': {
              description: 'Known cities. Browse each city at /movers/{region}/{slug}.',
              content: { 'application/json': { schema: {
                type: 'object',
                required: ['cities'],
                properties: {
                  cities: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['name', 'slug'],
                      properties: { name: { type: 'string' }, slug: { type: 'string' } },
                    },
                  },
                },
              } } },
            },
            '404': { description: 'Unsupported region.' },
          },
        },
      },
    },
  }, { headers: { 'Access-Control-Allow-Origin': '*', 'Content-Signal': CONTENT_SIGNAL } });
}
