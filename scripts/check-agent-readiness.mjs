import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const origin = 'https://wontstopmoving.com';
const releaseRun = randomUUID();
const representations = {
  html: { accept: 'text/html', contentType: /^text\/html\b/, body: /<html\b/i },
  markdown: { accept: 'text/markdown', contentType: /^text\/markdown\b/, body: /^# Wont Stop Moving\b/ },
};

async function get(path, { expectedStatus = 200, ...options } = {}) {
  const response = await fetch(new URL(path, origin), {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  });
  assert.equal(response.status, expectedStatus, path);
  return response;
}

async function checkHomepage(path, format) {
  const { accept, contentType, body } = representations[format];
  const response = await get(path, { headers: { Accept: accept } });
  assert.match(response.headers.get('content-type') ?? '', contentType, format);
  assert.match(response.headers.get('vary') ?? '', /\bAccept\b/i, format);
  assert.match(await response.text(), body, format);
  if (format === 'html') {
    assert.match(response.headers.get('link') ?? '', /rel="api-catalog"/);
  } else {
    assert.match(response.headers.get('cache-control') ?? '', /\bno-store\b/);
  }
}

for (const formats of [['html', 'markdown'], ['markdown', 'html']]) {
  const path = `/?readiness=${releaseRun}-${formats[0]}`;
  for (const format of [...formats, ...formats]) await checkHomepage(path, format);
}
console.log('PASS homepage HTML and Markdown in both request orders');

const [catalogResponse, ardResponse, disclosureResponse, llmsResponse, robotsResponse, sitemapResponse] = await Promise.all([
  get('/.well-known/api-catalog'),
  get('/.well-known/ard.json'),
  get('/AGENTS.md'),
  get('/llms.txt'),
  get('/robots.txt'),
  get('/sitemap.xml'),
]);
assert.match(catalogResponse.headers.get('content-type') ?? '', /^application\/linkset\+json\b/);
const { linkset } = await catalogResponse.json();
const coverage = linkset.find(entry => entry.anchor === `${origin}/api/movers/locations`);
assert.ok(coverage, 'public coverage API is listed');
const spec = new URL(coverage['service-desc'][0].href, origin);
assert.equal(spec.origin, origin);
const { paths } = await (await get(spec.pathname)).json();
assert.deepEqual(Object.keys(paths), ['/api/movers/locations']);
assert.deepEqual(Object.keys(paths['/api/movers/locations']), ['get']);
const { entries } = await ardResponse.json();
assert.ok(entries.length, 'ARD contains public discovery entries');
for (const entry of entries) assert.equal(new URL(entry.url).origin, origin);
assert.match(await disclosureResponse.text(), /Wont Stop Moving/i);
assert.match(await llmsResponse.text(), /Wont Stop Moving/i);
assert.match(await sitemapResponse.text(), /<(?:urlset|sitemapindex)\b/);
const robots = await robotsResponse.text();
assert.match(robots, /^Disallow:\s*\/dashboard/m);
assert.match(robots, /^Sitemap:\s*https:\/\/wontstopmoving\.com\/sitemap\.xml/m);
await get('/api/admin/site-audit', { expectedStatus: 401 });
console.log('PASS catalog, ARD, disclosure, robots, sitemap, and anonymous admin access');
