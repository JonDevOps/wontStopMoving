/**
 * 21-Point Moving Company Website & AI-Readiness Audit Engine
 * Used by /api/admin/site-audit inside Wont Stop Moving's Admin Dashboard.
 */

export type AuditPillarKey = 'conversion' | 'trust' | 'seo' | 'ai';
export type AuditImpact = 'High' | 'Medium' | 'Low';
export type AuditPresetId = 'poor' | 'average' | 'upgraded';

export interface AuditCheck {
  id: string;
  pillar: AuditPillarKey;
  title: string;
  weight: number;
  pass: boolean;
  impact: AuditImpact;
  detail: string;
  fix: string;
}

export interface AuditPillarSummary {
  label: string;
  max: number;
  earned: number;
}

export interface MoverSiteConfig {
  companyName: string;
  tagline: string;
  city: string;
  serviceAreas: string[];
  phone: string;
  phoneHref: string;
  email: string;
  usdot: string;
  hourlyRate: number;
  deposit: number;
  rating: string;
  reviewCount: string;
}

export interface AuditDeliverables {
  llmsTxt: string;
  jsonLd: string;
  robotsTxt: string;
  outreachSubject: string;
  outreachBody: string;
  outreachDraft: string;
  siteConfig: MoverSiteConfig;
}

export interface SiteAuditReport {
  mode: 'live' | 'preset';
  presetId?: AuditPresetId;
  auditedAt: string;
  url: string;
  httpStatus?: number;
  companyName: string;
  city: string;
  phone: string;
  contactEmail: string | null;
  usdot: string;
  ttfbMs: number;
  htmlKb: number;
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  pillars: Record<AuditPillarKey, AuditPillarSummary>;
  checks: AuditCheck[];
  deliverables: AuditDeliverables;
}

interface PresetFixture {
  id: AuditPresetId;
  label: string;
  url: string;
  companyName: string;
  city: string;
  phone: string;
  usdot: string;
  hourlyRate: number;
  deposit: number;
  ttfbMs: number;
  htmlBytes: number;
  html: string;
  robotsTxt: string | null;
  sitemapXml: string | null;
  llmsTxt: string | null;
  securityTxt: string | null;
}

export const AUDIT_PRESETS: Record<AuditPresetId, PresetFixture> = {
  poor: {
    id: 'poor',
    label: 'Weak Local Mover (Demo)',
    url: 'https://bayvalleyfamilymovers.example',
    companyName: 'Bay Valley Family Movers',
    city: 'Oakland, CA',
    phone: '(510) 555-0194',
    usdot: 'USDOT #3849201',
    hourlyRate: 135,
    deposit: 250,
    ttfbMs: 1420,
    htmlBytes: 184000,
    html: `<!doctype html><html><head><title>Home - Bay Valley</title></head><body>
      <div class="slider">Welcome to Bay Valley Family Movers! Serving the area since 2012.</div>
      <div class="text">Call us for moving help. We move apartments and houses. Email info@bayvalleyfamilymovers.example for details.</div>
      <form><input name="n"><input name="e"><input name="p"><input name="a1"><input name="a2"><input name="d"><input name="s"><input name="m"><button>Send</button></form>
    </body></html>`,
    robotsTxt: null,
    sitemapXml: null,
    llmsTxt: null,
    securityTxt: null,
  },
  average: {
    id: 'average',
    label: 'Regional WordPress Mover (Demo)',
    url: 'https://metroexpressrelocations.example',
    companyName: 'Metro Express Relocations',
    city: 'Austin, TX',
    phone: '(512) 555-0148',
    usdot: 'USDOT #2914082',
    hourlyRate: 145,
    deposit: 250,
    ttfbMs: 890,
    htmlBytes: 122000,
    html: `<!doctype html><html lang="en"><head>
      <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Metro Express Relocations | Austin Moving Company</title>
      <meta name="description" content="Trusted local and long-distance movers in Austin, TX. Licensed and insured.">
      <meta property="og:title" content="Metro Express Relocations">
    </head><body>
      <header><a href="tel:+15125550148">(512) 555-0148</a></header>
      <main>
        <h1>Austin Local & Long-Distance Moving Company</h1>
        <p>Serving Austin, Round Rock, and Cedar Park, TX. 4.8 stars from 140+ Google reviews. Licensed USDOT #2914082.</p>
        <a href="#quote">Request a Free Quote</a>
        <form id="quote">
          <input name="name"><input name="email"><input name="phone"><input name="date"><textarea name="notes"></textarea>
          <button>Submit</button>
        </form>
      </main>
    </body></html>`,
    robotsTxt: `User-agent: *\nDisallow: /wp-admin/\nSitemap: https://metroexpressrelocations.example/sitemap.xml`,
    sitemapXml: `<?xml version="1.0"?><urlset><url><loc>https://metroexpressrelocations.example/</loc></url></urlset>`,
    llmsTxt: null,
    securityTxt: null,
  },
  upgraded: {
    id: 'upgraded',
    label: 'Upgraded Benchmark (Demo)',
    url: 'https://wsm-template-benchmark.example',
    companyName: 'Wont Stop Moving Template',
    city: 'San Francisco Bay Area, CA',
    phone: '(415) 214-5474',
    usdot: 'USDOT #3948120 • MC #1482910',
    hourlyRate: 125,
    deposit: 250,
    ttfbMs: 95,
    htmlBytes: 24500,
    html: `<!doctype html><html lang="en"><head>
      <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Wont Stop Moving Template | Licensed Bay Area Movers — $125/hr</title>
      <meta name="description" content="Licensed & insured local and interstate movers. Transparent $125/hr pricing, instant moving cost calculator, and $250 refundable deposit.">
      <meta property="og:title" content="Wont Stop Moving Template — Instant Moving Quotes">
      <script type="application/ld+json">{"@context":"https://schema.org","@type":"MovingCompany","name":"Wont Stop Moving Template","telephone":"+1-415-214-5474","priceRange":"$$","areaServed":"San Francisco Bay Area, CA"}</script>
    </head><body>
      <header><a href="tel:+14152145474">(415) 214-5474</a><a href="#estimator">Get Instant Quote</a></header>
      <main>
        <h1>Licensed Bay Area Movers with Transparent $125/hr Pricing</h1>
        <p>Verified FMCSA carrier USDOT #3948120 • MC #1482910. 4.9/5 rating across 320+ verified customer reviews. Serving San Francisco, Oakland, San Jose, and interstate routes. $125/hr flat rate, $250 refundable booking deposit.</p>
        <section id="estimator" data-quote-calculator="true">
          <h2>Instant Moving Cost Calculator</h2>
          <form><input name="size"><input name="miles"><input name="email"><button>Lock In Quote</button></form>
        </section>
        <section id="faq">
          <h2>Frequently Asked Questions</h2>
          <details><summary>Are deposits refundable?</summary><p>Yes, refundable with 48+ hours notice.</p></details>
          <details><summary>Are you licensed and insured?</summary><p>Yes, USDOT #3948120 and full cargo coverage.</p></details>
        </section>
      </main>
    </body></html>`,
    robotsTxt: `User-agent: *\nAllow: /\nContent-Signal: ai-train=no, search=yes, ai-input=yes\nSitemap: https://wsm-template-benchmark.example/sitemap.xml`,
    sitemapXml: `<?xml version="1.0"?><urlset><url><loc>https://wsm-template-benchmark.example/</loc></url></urlset>`,
    llmsTxt: `# Wont Stop Moving Template\n> Licensed local & interstate movers ($125/hr).\n- Instant Quote Calculator\n- USDOT #3948120`,
    securityTxt: `Contact: mailto:security@wontstopmoving.com\nExpires: 2027-12-31T00:00:00Z`,
  },
};

const PRIVATE_HOST_RE =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[?::1\]?|169\.254\.|metadata\.google\.internal)/i;

export function normalizeAuditUrl(raw: string): URL {
  let str = String(raw || '').trim();
  if (!str) throw new Error('Enter a moving company website URL or pick a demo preset.');
  if (!/^https?:\/\//i.test(str)) str = `https://${str}`;
  let parsed: URL;
  try {
    parsed = new URL(str);
  } catch {
    throw new Error('Invalid URL format. Example: https://amovingservice.com');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http:// and https:// URLs are supported.');
  }
  if (PRIVATE_HOST_RE.test(parsed.hostname) || parsed.hostname.endsWith('.local') || parsed.hostname.endsWith('.internal')) {
    throw new Error('Private or local network URLs cannot be scanned. Use a public domain or a preset.');
  }
  return parsed;
}

async function fetchText(url: string, timeoutMs = 7000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'WontStopMoving-SiteAudit/1.0 (+https://wontstopmoving.com)',
        Accept: 'text/html,text/plain,application/xml,*/*;q=0.8',
      },
    });
    const finalHost = new URL(res.url || url).hostname;
    if (PRIVATE_HOST_RE.test(finalHost)) {
      return { ok: false, status: 403, finalUrl: url, text: '', bytes: 0, ttfbMs: Date.now() - start, error: 'Blocked redirect to private host' };
    }
    const text = await res.text();
    return {
      ok: res.ok,
      status: res.status,
      finalUrl: res.url || url,
      text: text.slice(0, 350000),
      bytes: text.length,
      ttfbMs: Date.now() - start,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      finalUrl: url,
      text: '',
      bytes: 0,
      ttfbMs: Date.now() - start,
      error: err instanceof Error ? err.message : 'Request failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeBasicEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

interface ExtractedMeta {
  title: string;
  description: string;
  h1s: string[];
  plainText: string;
  phone: string;
  contactEmail: string | null;
  usdot: string | null;
  hourlyRate: number;
  companyName: string;
  city: string;
  hostname: string;
}

const IGNORED_EMAIL_RE = /(example\.com|sentry\.io|wixpress\.com|wordpress\.org|googleapis\.com|cloudflare\.com|noreply@|no-reply@|donotreply@|\.png$|\.jpg$|\.webp$)/i;

function extractContactEmail(html: string, plainText: string): string | null {
  const mailtoMatch = html.match(/href=["']mailto:([^"'?&\s]+@[^"'?&\s]+)["']/i);
  if (mailtoMatch && !IGNORED_EMAIL_RE.test(mailtoMatch[1])) {
    return mailtoMatch[1].trim().toLowerCase();
  }
  const textMatches = plainText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
  for (const candidate of textMatches) {
    if (!IGNORED_EMAIL_RE.test(candidate)) return candidate.trim().toLowerCase();
  }
  return null;
}

function extractMeta(html: string, finalUrl: string): ExtractedMeta {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeBasicEntities(titleMatch[1].replace(/\s+/g, ' ').trim()) : '';

  const descMatch =
    html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
  const description = descMatch ? decodeBasicEntities(descMatch[1].trim()) : '';

  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripHtml(m[1]));
  const plainText = stripHtml(html);

  const phoneMatch = html.match(/href=["']tel:([^"']+)["']/i) || plainText.match(/(\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})/);
  const phone = phoneMatch ? phoneMatch[1].replace(/^\+1/, '').replace(/^-+/, '').trim() : '(555) 234-5678';
  const contactEmail = extractContactEmail(html, plainText);

  const usdotMatch = plainText.match(/\b(?:US\s*DOT|USDOT|DOT)\s*#?:?\s*(\d{5,8})\b/i);
  const mcMatch = plainText.match(/\b(?:MC|ICC)\s*#?:?\s*(\d{5,8})\b/i);

  const rateMatch = plainText.match(/\$(\d{2,3})\s*(?:\/\s*hr|per\s*hour|an\s*hour)/i);
  const hourlyRate = rateMatch ? Number(rateMatch[1]) : 135;

  let hostname = 'localmovers.com';
  try {
    hostname = new URL(finalUrl).hostname.replace(/^www\./, '');
  } catch {
    // fallback
  }

  let companyName = title.split(/[|–—:-]/)[0]?.trim() || '';
  if (!companyName || /^(home|welcome|#1\b)/i.test(companyName) || companyName.length > 48) {
    companyName = hostname
      .split('.')[0]
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const cityMatch = plainText.match(
    /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?,\s*(?:AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY))\b/
  );

  return {
    title,
    description,
    h1s,
    plainText,
    phone,
    contactEmail,
    usdot: usdotMatch ? `USDOT #${usdotMatch[1]}${mcMatch ? ` • MC #${mcMatch[1]}` : ''}` : null,
    hourlyRate,
    companyName,
    city: cityMatch ? cityMatch[1] : 'Your Metro Area',
    hostname,
  };
}

function evaluateChecks(input: {
  url: string;
  html: string;
  robotsTxt: string | null;
  sitemapXml: string | null;
  llmsTxt: string | null;
  securityTxt: string | null;
  ttfbMs: number;
  htmlBytes: number;
  meta: ExtractedMeta;
}) {
  const { url, html, robotsTxt, sitemapXml, llmsTxt, securityTxt, ttfbMs, htmlBytes, meta } = input;
  const lowerHtml = html.toLowerCase();
  const lowerText = meta.plainText.toLowerCase();
  const isHttps = url.startsWith('https://');
  const firstChunk = lowerHtml.slice(0, 5500);

  const formMatch = html.match(/<form[\s\S]*?<\/form>/i);
  const inputCount = formMatch ? (formMatch[0].match(/<(?:input|select|textarea)\b/gi) || []).length : 0;

  const hasQuoteCta = /\b(free quote|instant quote|get a quote|request quote|estimate|book now|lock in quote|book a move)\b/i.test(firstChunk);
  const hasCalculator =
    /data-quote-calculator|calculator|estimator|moving cost|hourly.*estimate|calculate.*move/i.test(lowerHtml) &&
    /(input|select|range|slider)/i.test(lowerHtml);
  const hasTelLink = /href=["']tel:/i.test(html);
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const lowFrictionForm = formMatch ? inputCount >= 2 && inputCount <= 6 : false;
  const hasPricingSignal = /\$\d{2,4}|\b(hourly rate|flat rate|transparent pricing|no hidden fees|deposit)\b/i.test(lowerText);

  const hasUsdot = Boolean(meta.usdot) || /\b(usdot|fmcsa|licensed\s*(?:&|and)\s*insured|cal-t|txdmv)\b/i.test(lowerText);
  const hasLocalPresence =
    meta.city !== 'Your Metro Area' || /\b(serving|service area|local movers|address|street|ave|blvd|suite)\b/i.test(lowerText);
  const hasReviews = /\b(reviews?|testimonials?|stars?|4\.[5-9]|5\.0|google reviews|yelp|verified customers?)\b/i.test(lowerText);
  const hasSecurityTxt = Boolean(securityTxt && /contact:/i.test(securityTxt));

  const titleGood = meta.title.length >= 25 && meta.title.length <= 70 && /\b(mov|relocat|haul|storage|pack)/i.test(meta.title);
  const descGood = meta.description.length >= 70 && meta.description.length <= 170;
  const h1Good = meta.h1s.length === 1 && meta.h1s[0].length >= 12;
  const hasSchema =
    /application\/ld\+json/i.test(html) && /(MovingCompany|LocalBusiness|HomeAndConstructionBusiness)/i.test(html);
  const hasRobots = Boolean(robotsTxt && /user-agent:/i.test(robotsTxt));
  const hasSitemap = Boolean(sitemapXml && /<urlset|<sitemapindex/i.test(sitemapXml));
  const hasOg = /property=["']og:title["']/i.test(html);
  const fastPayload = ttfbMs < 750 && htmlBytes < 140000;

  const hasLlmsTxt = Boolean(llmsTxt && llmsTxt.trim().length >= 30);
  const hasAiSignals = Boolean(
    robotsTxt && /(content-signal|gptbot|claudebot|perplexitybot|oai-searchbot)/i.test(robotsTxt)
  );
  const readableNoJs = meta.plainText.length >= 350 && !/enable javascript to run this app/i.test(lowerText);
  const hasStructuredFaq =
    /<details\b/i.test(html) || /FAQPage/i.test(html) || /\bfrequently asked questions\b/i.test(lowerText);

  const checks: AuditCheck[] = [
    // Conversion (30 pts)
    {
      id: 'quote_cta', pillar: 'conversion', title: 'Above-the-Fold Quote CTA', weight: 6, pass: hasQuoteCta, impact: 'High',
      detail: hasQuoteCta
        ? 'Primary quote or booking CTA appears early in the document.'
        : 'No clear "Get Quote" or "Instant Estimate" CTA detected near the top of the page.',
      fix: 'Add a high-contrast primary quote CTA button in the header and hero section.',
    },
    {
      id: 'cost_calculator', pillar: 'conversion', title: 'Interactive Moving Cost Estimator', weight: 7, pass: hasCalculator, impact: 'High',
      detail: hasCalculator
        ? 'Interactive quote/cost estimation controls detected.'
        : 'No interactive cost or crew estimator found. Visitors bounce to Angi/Thumbtack when they cannot gauge pricing.',
      fix: 'Embed a 30-second instant moving cost calculator (home size + distance + add-ons) before asking for contact info.',
    },
    {
      id: 'tel_link', pillar: 'conversion', title: 'Mobile Click-to-Call (tel:) Link', weight: 5, pass: hasTelLink, impact: 'High',
      detail: hasTelLink
        ? 'Tappable tel: phone link detected for mobile visitors.'
        : 'No clickable <a href="tel:..."> link detected on the page.',
      fix: 'Wrap the header phone number in <a href="tel:+1..."> and pin a mobile call bar.',
    },
    {
      id: 'mobile_viewport', pillar: 'conversion', title: 'Mobile-Responsive Viewport', weight: 4, pass: hasViewport, impact: 'Medium',
      detail: hasViewport
        ? 'Responsive viewport meta tag is configured.'
        : 'Missing <meta name="viewport"> tag—site renders zoomed-out on mobile phones.',
      fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> in <head>.',
    },
    {
      id: 'form_friction', pillar: 'conversion', title: 'Low-Friction Lead Form (2–6 Fields)', weight: 4, pass: lowFrictionForm, impact: 'Medium',
      detail: lowFrictionForm
        ? `Lead form asks ${inputCount} focused fields—strong mobile completion profile.`
        : formMatch
          ? `Lead form has ${inputCount} inputs, creating abandonment friction on mobile.`
          : 'No lead capture form detected on the homepage.',
      fix: 'Limit initial quote intake to 4–5 fields (Move Size, Date, Zip/City, Contact) and collect inventory second.',
    },
    {
      id: 'pricing_clarity', pillar: 'conversion', title: 'Transparent Pricing / Deposit Policy', weight: 4, pass: hasPricingSignal, impact: 'Medium',
      detail: hasPricingSignal
        ? 'Clear pricing, hourly rate, or deposit policy language is visible.'
        : 'No starting hourly rate, flat-rate guidance, or deposit transparency found on page.',
      fix: 'State starting hourly crew rates and refund/deposit terms clearly to remove hidden-fee anxiety.',
    },

    // Trust & FMCSA Compliance (25 pts)
    {
      id: 'https_ssl', pillar: 'trust', title: 'HTTPS / SSL Encryption', weight: 6, pass: isHttps, impact: 'High',
      detail: isHttps ? 'Site loads over HTTPS.' : 'Site is not enforcing HTTPS, triggering browser security warnings.',
      fix: 'Enable Cloudflare Always Use HTTPS + Automatic HTTPS Rewrites ($0 on Cloudflare Free).',
    },
    {
      id: 'usdot_license', pillar: 'trust', title: 'USDOT / MC License & Insurance Proof', weight: 8, pass: hasUsdot, impact: 'High',
      detail: hasUsdot
        ? `License/insurance trust signal detected${meta.usdot ? ` (${meta.usdot})` : ''}.`
        : 'No USDOT, MC, or state mover license number detected on the homepage.',
      fix: 'Display USDOT #, MC/state permit #, and cargo insurance badge prominently in the hero and footer.',
    },
    {
      id: 'local_presence', pillar: 'trust', title: 'Service Area & Physical Location Clarity', weight: 4, pass: hasLocalPresence, impact: 'Medium',
      detail: hasLocalPresence
        ? `Local service area signal detected (${meta.city}).`
        : 'No clear city/state address or service radius detected on the homepage.',
      fix: 'List primary metro, neighborhoods served, and verified business address matching Google Business Profile.',
    },
    {
      id: 'social_proof', pillar: 'trust', title: 'Verified Customer Reviews & Ratings', weight: 5, pass: hasReviews, impact: 'High',
      detail: hasReviews
        ? 'Customer review or rating proof detected.'
        : 'No visible review score or customer testimonials detected on the homepage.',
      fix: 'Feature 3–5 specific customer reviews with move routes and aggregate Google rating.',
    },
    {
      id: 'security_txt', pillar: 'trust', title: 'RFC 9116 security.txt Disclosure', weight: 2, pass: hasSecurityTxt, impact: 'Low',
      detail: hasSecurityTxt
        ? '/.well-known/security.txt is present.'
        : 'No /.well-known/security.txt found.',
      fix: 'Add a static /.well-known/security.txt file with contact email and expiry.',
    },

    // Local SEO & Technical Health (25 pts)
    {
      id: 'seo_title', pillar: 'seo', title: 'Local Moving Keyword <title> Tag', weight: 5, pass: titleGood, impact: 'High',
      detail: titleGood
        ? `Strong title (${meta.title.length} chars): "${meta.title}"`
        : `Title "${meta.title || '(missing)'}" is missing moving keywords or outside optimal 25–70 chars.`,
      fix: 'Format title as "[Company Name] | Licensed [City] Movers & Packing".',
    },
    {
      id: 'meta_desc', pillar: 'seo', title: 'Compelling Meta Description', weight: 3, pass: descGood, impact: 'Medium',
      detail: descGood
        ? `Meta description length (${meta.description.length} chars) is well-sized for Google SERPs.`
        : 'Meta description is missing or outside 70–170 chars.',
      fix: 'Write a 140–155 char description highlighting metro, USDOT status, and instant quote.',
    },
    {
      id: 'single_h1', pillar: 'seo', title: 'Single Semantic <h1> Heading', weight: 3, pass: h1Good, impact: 'Medium',
      detail: h1Good
        ? `Single clear H1 found: "${meta.h1s[0].slice(0, 72)}"`
        : `Found ${meta.h1s.length} H1 tags. Search engines expect one descriptive H1 per page.`,
      fix: 'Use one H1 summarizing primary moving service + target city.',
    },
    {
      id: 'jsonld_schema', pillar: 'seo', title: 'MovingCompany / LocalBusiness JSON-LD', weight: 6, pass: hasSchema, impact: 'High',
      detail: hasSchema
        ? 'Structured MovingCompany / LocalBusiness JSON-LD schema detected.'
        : 'Missing MovingCompany JSON-LD structured data for Google Maps and AI search.',
      fix: 'Paste the auto-generated MovingCompany JSON-LD script from Deliverables into <head>.',
    },
    {
      id: 'robots_sitemap', pillar: 'seo', title: 'robots.txt & sitemap.xml Indexing', weight: 4, pass: hasRobots && hasSitemap && hasOg, impact: 'Medium',
      detail: `robots.txt: ${hasRobots ? 'OK' : 'Missing'} · sitemap.xml: ${hasSitemap ? 'OK' : 'Missing'} · Open Graph: ${hasOg ? 'OK' : 'Missing'}.`,
      fix: 'Publish robots.txt referencing sitemap.xml and add Open Graph meta tags.',
    },
    {
      id: 'speed_payload', pillar: 'seo', title: 'Fast Response & Lean Page Weight', weight: 4, pass: fastPayload, impact: 'Medium',
      detail: `TTFB: ${ttfbMs}ms · HTML size: ${(htmlBytes / 1024).toFixed(1)} KB.${fastPayload ? ' Fast delivery.' : ' Slow or heavy HTML hurts mobile Core Web Vitals.'}`,
      fix: 'Serve pre-rendered static HTML via Cloudflare Pages ($0/mo) or optimized SSR caching.',
    },

    // AI Search & Agent Readiness (20 pts)
    {
      id: 'llms_txt', pillar: 'ai', title: '/llms.txt AI Discovery Manifest', weight: 7, pass: hasLlmsTxt, impact: 'High',
      detail: hasLlmsTxt
        ? '/llms.txt detected — AI assistants can cleanly read services, pricing, and license info.'
        : 'Missing /llms.txt. ChatGPT, Claude, and Perplexity struggle to extract rates and USDOT numbers.',
      fix: 'Deploy the auto-generated /llms.txt file from Deliverables to the site root.',
    },
    {
      id: 'ai_content_signals', pillar: 'ai', title: 'Cloudflare Content-Signal / AI Bot Policy', weight: 5, pass: hasAiSignals, impact: 'Medium',
      detail: hasAiSignals
        ? 'AI crawler / Content-Signal directives configured in robots.txt.'
        : 'No Content-Signal or AI search bot directives in robots.txt.',
      fix: 'Add `Content-Signal: ai-train=no, search=yes, ai-input=yes` to robots.txt.',
    },
    {
      id: 'nojs_readable', pillar: 'ai', title: 'Readable Without Client-Side JS', weight: 4, pass: readableNoJs, impact: 'High',
      detail: readableNoJs
        ? `Static HTML exposes ${meta.plainText.length.toLocaleString()} chars of readable copy to crawlers and AI agents.`
        : 'Minimal readable text in initial HTML — likely an un-prerendered JS SPA that crawlers skip.',
      fix: 'Prerender landing pages as static HTML.',
    },
    {
      id: 'structured_faq', pillar: 'ai', title: 'Answer-Engine FAQ Structure', weight: 4, pass: hasStructuredFaq, impact: 'Medium',
      detail: hasStructuredFaq
        ? 'FAQ or disclosure structure detected for Answer Engine Optimization (AEO).'
        : 'No structured FAQ section found for local moving cost AI Overviews.',
      fix: 'Add a 4–6 question FAQ section covering rates, insurance, deposits, and notice policies.',
    },
  ];

  const pillars: Record<AuditPillarKey, AuditPillarSummary> = {
    conversion: { label: 'Lead Conversion & Quote Speed', max: 30, earned: 0 },
    trust: { label: 'Trust & FMCSA Compliance', max: 25, earned: 0 },
    seo: { label: 'Local SEO & Technical Health', max: 25, earned: 0 },
    ai: { label: 'AI Search & Agent Readiness', max: 20, earned: 0 },
  };

  let totalScore = 0;
  for (const c of checks) {
    if (c.pass) {
      totalScore += c.weight;
      pillars[c.pillar].earned += c.weight;
    }
  }

  const grade: SiteAuditReport['grade'] =
    totalScore >= 90 ? 'A' : totalScore >= 80 ? 'B' : totalScore >= 70 ? 'C' : totalScore >= 55 ? 'D' : 'F';

  return { score: totalScore, grade, pillars, checks };
}

function generateDeliverables(params: {
  url: string;
  companyName: string;
  city: string;
  phone: string;
  usdot: string | null;
  hourlyRate: number;
  deposit: number;
  score: number;
  grade: SiteAuditReport['grade'];
  checks: AuditCheck[];
}): AuditDeliverables {
  const { url, companyName, city, phone, usdot, hourlyRate, deposit, score, grade, checks } = params;
  const safeUsdot = usdot || 'USDOT #[INSERT-NUMBER]';
  const failed = checks.filter((c) => !c.pass);
  const top3 = failed.slice(0, 3);
  const cleanOrigin = url.replace(/\/+$/, '');

  const llmsTxt = `# ${companyName}

> Licensed & insured moving company serving ${city}. Transparent hourly pricing starting at $${hourlyRate}/hr with a refundable $${deposit} booking deposit.

## Quick Facts
- **Business Name:** ${companyName}
- **Primary Service Area:** ${city} & surrounding metro routes
- **License & Compliance:** ${safeUsdot}
- **Phone:** ${phone}
- **Website:** ${cleanOrigin}
- **Starting Rate:** $${hourlyRate}/hr (2-mover crew + equipped truck)
- **Booking Deposit:** $${deposit} (credited to final bill, refundable with 48+ hours notice)

## Core Services
- [Local Residential Moving](${cleanOrigin}/#services): Apartments, condos, and single-family homes
- [Packing & Unpacking](${cleanOrigin}/#services): Full-home or fragile-only packing supplies & crew
- [Commercial & Office Relocation](${cleanOrigin}/#services): Minimal-downtime business moves
- [Instant Moving Cost Estimator](${cleanOrigin}/#estimator): Calculate crew size, hours, and ballpark price in 30 seconds
`;

  const jsonLdObj = {
    '@context': 'https://schema.org',
    '@type': 'MovingCompany',
    name: companyName,
    url: cleanOrigin,
    telephone: phone,
    priceRange: '$$',
    areaServed: { '@type': 'City', name: city },
    description: `Licensed moving company serving ${city}. Transparent $${hourlyRate}/hr crew rates and instant online moving estimates.`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Moving Services',
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Local Residential Moving' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Packing & Unpacking Services' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Commercial & Office Moving' } },
      ],
    },
  };

  const robotsTxt = `User-agent: *
Allow: /

# Cloudflare Content Signals — allow AI search citations without unrestricted model training
Content-Signal: ai-train=no, search=yes, ai-input=yes

Sitemap: ${cleanOrigin}/sitemap.xml
`;

  const issueBullets =
    top3.length > 0
      ? top3.map((c, i) => `${i + 1}. ${c.title} — ${c.detail}`).join('\n')
      : 'Your site already passes core checks! Next opportunity: local city-route SEO pages and monthly monitoring.';

  const outreachSubject = `Quick website scorecard for ${companyName} (${score}/100) + 3 fast booking fixes`;
  const outreachBody = `Hi ${companyName} team,

I run Wont Stop Moving (wontstopmoving.com) and just ran a quick 21-point web & AI-search check on ${cleanOrigin}. Your site scored ${score}/100 (Grade ${grade}).

Since shared leads on Angi/Thumbtack average ~$500 per booked move, fixing a few leaks on your own site is usually the cheapest way to capture more direct bookings. The top gaps I spotted:

${issueBullets}

I already generated your custom /llms.txt file (so ChatGPT & Google AI Overviews cite you accurately), your MovingCompany Google schema, and a live preview of an upgraded site with a 30-second moving cost calculator for ${companyName}.

Happy to send over the 1-page scorecard for free—and if you'd like me to install the full Fix Pack within 48 hours, it's a flat $149 (one direct move pays for it 3x over):
https://buy.stripe.com/8x2eVfejMbS7eUB7i6cV201

Or if you'd rather swap to a fast, $0/month Cloudflare site with a 30-second Moving Cost Estimator, I do turnkey launches for $499:
https://buy.stripe.com/3cI8wR2B46xNfYF8macV202

Want me to send the free scorecard + preview link?

Best,
Jonathan
wontstopmoving.com/audit`;

  const outreachDraft = `DRAFT ONLY — REVIEW & APPROVE BEFORE SENDING
==================================================
Subject: ${outreachSubject}

${outreachBody}`;

  let host = 'localmovers.com';
  try {
    host = new URL(cleanOrigin).hostname.replace(/^www\./, '');
  } catch {
    // fallback
  }

  const siteConfig: MoverSiteConfig = {
    companyName,
    tagline: `Stress-Free Local & Long-Distance Moving in ${city}`,
    city,
    serviceAreas: [city, 'Downtown Metro', 'North Suburbs', 'Eastside', 'Westside', 'Interstate Routes'],
    phone,
    phoneHref: `tel:${phone.replace(/[^\d+]/g, '')}`,
    email: `quotes@${host}`,
    usdot: safeUsdot,
    hourlyRate,
    deposit,
    rating: '4.9',
    reviewCount: '180+',
  };

  return {
    llmsTxt,
    jsonLd: `<script type="application/ld+json">\n${JSON.stringify(jsonLdObj, null, 2)}\n</script>`,
    robotsTxt,
    outreachSubject,
    outreachBody,
    outreachDraft,
    siteConfig,
  };
}

export async function runSiteAudit(input: { url?: string; preset?: string }): Promise<SiteAuditReport> {
  if (input.preset && input.preset in AUDIT_PRESETS) {
    const p = AUDIT_PRESETS[input.preset as AuditPresetId];
    const meta = extractMeta(p.html, p.url);
    const mergedMeta: ExtractedMeta = {
      ...meta,
      companyName: p.companyName,
      city: p.city,
      phone: p.phone,
      usdot: p.id === 'poor' ? null : p.usdot,
      hourlyRate: p.hourlyRate,
    };
    const evalResult = evaluateChecks({
      url: p.url,
      html: p.html,
      robotsTxt: p.robotsTxt,
      sitemapXml: p.sitemapXml,
      llmsTxt: p.llmsTxt,
      securityTxt: p.securityTxt,
      ttfbMs: p.ttfbMs,
      htmlBytes: p.htmlBytes,
      meta: mergedMeta,
    });
    const deliverables = generateDeliverables({
      url: p.url,
      companyName: p.companyName,
      city: p.city,
      phone: p.phone,
      usdot: p.usdot,
      hourlyRate: p.hourlyRate,
      deposit: p.deposit,
      ...evalResult,
    });

    return {
      mode: 'preset',
      presetId: p.id,
      auditedAt: new Date().toISOString(),
      url: p.url,
      companyName: p.companyName,
      city: p.city,
      phone: p.phone,
      contactEmail: meta.contactEmail,
      usdot: mergedMeta.usdot || 'Not detected on page',
      ttfbMs: p.ttfbMs,
      htmlKb: Number((p.htmlBytes / 1024).toFixed(1)),
      ...evalResult,
      deliverables,
    };
  }

  const parsed = normalizeAuditUrl(input.url || '');
  const origin = parsed.origin;

  const [homeRes, robotsRes, sitemapRes, llmsRes, secRes] = await Promise.all([
    fetchText(parsed.href, 9000),
    fetchText(`${origin}/robots.txt`, 5000),
    fetchText(`${origin}/sitemap.xml`, 5000),
    fetchText(`${origin}/llms.txt`, 5000),
    fetchText(`${origin}/.well-known/security.txt`, 5000),
  ]);

  if (!homeRes.ok && !homeRes.text) {
    throw new Error(
      `Could not fetch ${parsed.href} (${homeRes.error || `HTTP ${homeRes.status}`}). Try another public URL or a demo preset.`
    );
  }

  const meta = extractMeta(homeRes.text, homeRes.finalUrl);
  const evalResult = evaluateChecks({
    url: homeRes.finalUrl,
    html: homeRes.text,
    robotsTxt: robotsRes.ok ? robotsRes.text : null,
    sitemapXml: sitemapRes.ok ? sitemapRes.text : null,
    llmsTxt: llmsRes.ok ? llmsRes.text : null,
    securityTxt: secRes.ok ? secRes.text : null,
    ttfbMs: homeRes.ttfbMs,
    htmlBytes: homeRes.bytes,
    meta,
  });

  const deliverables = generateDeliverables({
    url: homeRes.finalUrl,
    companyName: meta.companyName,
    city: meta.city,
    phone: meta.phone,
    usdot: meta.usdot,
    hourlyRate: meta.hourlyRate,
    deposit: 250,
    ...evalResult,
  });

  return {
    mode: 'live',
    auditedAt: new Date().toISOString(),
    url: homeRes.finalUrl,
    httpStatus: homeRes.status,
    companyName: meta.companyName,
    city: meta.city,
    phone: meta.phone,
    contactEmail: meta.contactEmail,
    usdot: meta.usdot || 'Not detected on page',
    ttfbMs: homeRes.ttfbMs,
    htmlKb: Number((homeRes.bytes / 1024).toFixed(1)),
    ...evalResult,
    deliverables,
  };
}
