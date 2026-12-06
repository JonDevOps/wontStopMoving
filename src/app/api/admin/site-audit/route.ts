import { NextResponse } from 'next/server';
import { errorResponse, HttpError, readJson, requireRole } from '@/lib/server/auth';
import { runSiteAudit } from '@/lib/site-auditor';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const body = await readJson(req);
    const url = typeof body.url === 'string' ? body.url : undefined;
    const preset = typeof body.preset === 'string' ? body.preset : undefined;
    if (!url && !preset) {
      throw new HttpError(400, 'Provide a moving company website URL or a preset.');
    }
    const report = await runSiteAudit({ url, preset });
    return NextResponse.json(report, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    if (error instanceof HttpError) return errorResponse(error);
    const msg = error instanceof Error ? error.message : 'Site audit failed.';
    return NextResponse.json({ error: msg }, { status: 400, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
