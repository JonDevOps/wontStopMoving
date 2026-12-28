import type { Mover } from '@/lib/registry';
import { HttpError } from './auth';
import { adminDb } from './firebase-admin';
import { docIdForAudit } from './site-audit-store';

export type Recommendation = 'both' | 'recent' | 'missing';

export function reportedDot(usdot: unknown) {
  return typeof usdot === 'string' ? usdot.match(/\bUSDOT\s*#?\s*(\d+)/i)?.[1] : undefined;
}

// Read only saved site signals. Avoid one Firestore read per carrier, and
// refuse partial results if these collections outgrow this bounded query.
const MAX_SIGNALS = 500;
async function savedSignals() {
  const db = adminDb();
  const [sites, audits] = await Promise.all([
    db.collection('registryEnrichment').where('web.site', '>', '').select('web.site').limit(MAX_SIGNALS + 1).get(),
    db.collection('siteAudits').select('usdot', 'dot').limit(MAX_SIGNALS + 1).get(),
  ]);
  if (sites.size > MAX_SIGNALS || audits.size > MAX_SIGNALS) {
    throw new HttpError(503, 'Too many saved records to check recommendations safely. Use All prospects.');
  }
  const websites = new Map<string, string>();
  for (const doc of sites.docs) {
    const site = doc.get('web.site');
    if (typeof site === 'string' && site.trim()) websites.set(doc.id, site.trim());
  }
  const audited = new Set<string>();
  const unattributedHosts = new Set<string>();
  for (const doc of audits.docs) {
    // An explicit carrier ID takes precedence over a number found in page text.
    const savedDot = doc.get('dot');
    const dot = /^dot-(\d+)$/.exec(doc.id)?.[1] ??
      (typeof savedDot === 'string' && /^\d+$/.test(savedDot) ? savedDot : reportedDot(doc.get('usdot')));
    if (dot) audited.add(dot);
    else if (doc.id.startsWith('host-')) unattributedHosts.add(doc.id);
  }
  return { websites, audited, unattributedHosts };
}

// Input is newest FMCSA first. Stable sorting keeps that order within ties.
// A carrier joining FMCSA recently does not establish when it was formed.
export async function recommendProspects(
  movers: Mover[], dates: Map<string, string>, review: Set<string>, missingOnly: boolean,
) {
  const { websites, audited, unattributedHosts } = await savedSignals();
  const since = new Date(Date.now() - 364 * 86_400_000).toISOString().slice(0, 10);
  const reasons = new Map<string, Recommendation>();
  const groups: Record<Recommendation, Mover[]> = { both: [], recent: [], missing: [] };
  for (const mover of movers) {
    const { dot } = mover;
    if (audited.has(dot) || review.has(dot)) continue;
    const site = websites.get(dot) || mover.site;
    const recent = (dates.get(dot) || '') >= since;
    if (site && (missingOnly || !recent || unattributedHosts.has(docIdForAudit(site)))) continue;
    const reason = !recent ? 'missing' : site ? 'recent' : 'both';
    reasons.set(dot, reason);
    groups[reason].push(mover);
  }
  const newest = (a: Mover, b: Mover) => dates.get(b.dot)!.localeCompare(dates.get(a.dot)!);
  return {
    movers: [...groups.both.sort(newest), ...groups.recent.sort(newest), ...groups.missing],
    reasons, websites,
  };
}
