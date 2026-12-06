import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/server/firebase-admin';
import { errorResponse, HttpError, readJson, requireRole } from '@/lib/server/auth';
import { runSiteAudit, type SiteAuditReport } from '@/lib/site-auditor';

export const maxDuration = 30;

export interface SavedSiteAudit {
  id: string;
  url: string;
  companyName: string;
  city: string;
  dot: string | null;
  usdot: string;
  contactEmail: string | null;
  score: number;
  grade: SiteAuditReport['grade'];
  failedCount: number;
  topGaps: string[];
  ttfbMs: number;
  auditedAt: string;
  lastOutreachTo: string | null;
  lastOutreachStatus: string | null;
  lastOutreachSentAt: string | null;
}

function docIdForAudit(url: string, dot?: string): string {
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

export async function GET(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const snap = await adminDb().collection('siteAudits').limit(150).get();
    const audits: SavedSiteAudit[] = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          url: String(data.url || ''),
          companyName: String(data.companyName || ''),
          city: String(data.city || ''),
          dot: typeof data.dot === 'string' && data.dot ? data.dot : null,
          usdot: String(data.usdot || ''),
          contactEmail: typeof data.contactEmail === 'string' && data.contactEmail ? data.contactEmail : null,
          score: Number(data.score ?? 0),
          grade: (data.grade || 'F') as SiteAuditReport['grade'],
          failedCount: Number(data.failedCount ?? 0),
          topGaps: Array.isArray(data.topGaps) ? data.topGaps.slice(0, 3).map(String) : [],
          ttfbMs: Number(data.ttfbMs ?? 0),
          auditedAt: String(data.auditedAt || ''),
          lastOutreachTo: typeof data.lastOutreachTo === 'string' && data.lastOutreachTo ? data.lastOutreachTo : null,
          lastOutreachStatus: typeof data.lastOutreachStatus === 'string' && data.lastOutreachStatus ? data.lastOutreachStatus : null,
          lastOutreachSentAt: typeof data.lastOutreachSentAt === 'string' && data.lastOutreachSentAt ? data.lastOutreachSentAt : null,
        };
      })
      .sort((a, b) => a.score - b.score || b.auditedAt.localeCompare(a.auditedAt));

    return NextResponse.json({ audits }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const body = await readJson(req);
    const url = typeof body.url === 'string' ? body.url : undefined;
    const preset = typeof body.preset === 'string' ? body.preset : undefined;
    const dot = typeof body.dot === 'string' ? body.dot.replace(/\D/g, '').slice(0, 12) : undefined;
    const overrideName = typeof body.companyName === 'string' ? body.companyName.trim().slice(0, 100) : undefined;
    const overrideEmail = typeof body.email === 'string' && body.email.includes('@') ? body.email.trim().toLowerCase().slice(0, 160) : undefined;

    if (!url && !preset) {
      throw new HttpError(400, 'Provide a moving company website URL or a preset.');
    }

    const report = await runSiteAudit({ url, preset });
    if (overrideName) {
      report.companyName = overrideName;
      report.deliverables.siteConfig.companyName = overrideName;
    }
    if (overrideEmail) {
      report.contactEmail = overrideEmail;
    }

    let auditId: string | null = null;
    if (report.mode === 'live') {
      const failed = report.checks.filter((c) => !c.pass);
      const topGaps = failed
        .filter((c) => c.impact === 'High')
        .concat(failed.filter((c) => c.impact !== 'High'))
        .slice(0, 3)
        .map((c) => c.title);

      auditId = docIdForAudit(report.url, dot);
      await adminDb()
        .collection('siteAudits')
        .doc(auditId)
        .set(
          {
            url: report.url,
            companyName: report.companyName,
            city: report.city,
            dot: dot || null,
            usdot: report.usdot,
            ...(report.contactEmail ? { contactEmail: report.contactEmail } : {}),
            score: report.score,
            grade: report.grade,
            failedCount: failed.length,
            topGaps,
            ttfbMs: report.ttfbMs,
            auditedAt: report.auditedAt,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }

    return NextResponse.json({ ...report, auditId }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof HttpError) return errorResponse(error);
    const msg = error instanceof Error ? error.message : 'Site audit failed.';
    return NextResponse.json({ error: msg }, { status: 400, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
