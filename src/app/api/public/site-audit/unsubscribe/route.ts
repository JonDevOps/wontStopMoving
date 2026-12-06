import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/server/firebase-admin';
import { emailRecipientId } from '@/lib/server/email-outbox';

/**
 * RFC 8058 one-click and browser-link unsubscribe handler for site-audit outreach emails.
 * Adds the recipient to `emailSuppressions` so the outbox will never email them again.
 */
async function optOut(token: string | null) {
  if (!token || !/^[a-f0-9]{32,64}$/.test(token)) return null;
  const db = adminDb();
  const ref = db.doc(`siteAuditOptOut/${token}`);
  const snap = await ref.get();
  if (!snap.exists) return null;
  const email = typeof snap.data()?.email === 'string' ? snap.data()!.email.trim().toLowerCase() : '';
  if (!email.includes('@')) return null;

  await Promise.all([
    db.doc(`emailSuppressions/${emailRecipientId(email)}`).set(
      {
        reason: 'site_audit_unsubscribed',
        source: 'site-audit-outreach',
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    ),
    ref.set({ unsubscribedAt: FieldValue.serverTimestamp() }, { merge: true }),
  ]);
  return email;
}

export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get('t');
  const email = await optOut(token);
  return NextResponse.json(
    email ? { unsubscribed: true } : { error: 'Invalid or expired unsubscribe link.' },
    { status: email ? 200 : 400 }
  );
}

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('t');
  const email = await optOut(token);
  const html = email
    ? `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed — Wont Stop Moving</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;color:#0f172a"><h1>You’re unsubscribed</h1><p>We’ve removed your address from Wont Stop Moving website audit outreach and won’t email you again.</p></body></html>`
    : `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribe Link Invalid</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;color:#0f172a"><h1>Link not recognized</h1><p>This unsubscribe link is invalid. Reply “unsubscribe” to any email and we will remove you immediately.</p></body></html>`;
  return new NextResponse(html, {
    status: email ? 200 : 400,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
