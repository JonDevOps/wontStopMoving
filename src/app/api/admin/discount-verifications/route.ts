import { NextResponse } from 'next/server';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminBucket, adminDb } from '@/lib/server/firebase-admin';
import { errorResponse, HttpError, isId, readJson, requireRole } from '@/lib/server/auth';
import { toVerification } from '@/lib/server/discount-verification';
import { discountExpiry, isDiscountActive } from '@/lib/discount-verification';

/** Discount verifications for staff review: ?status=pending (default), approved or rejected. */
export async function GET(req: Request) {
  try {
    await requireRole(req, ['admin']);
    const status = new URL(req.url).searchParams.get('status') || 'pending';
    if (!['pending', 'approved', 'rejected'].includes(status)) throw new HttpError(400, 'Choose pending, approved or rejected.');
    const db = adminDb();
    const snap = await db.collection('discountVerifications').where('status', '==', status).limit(200).get();
    const users = snap.empty ? [] : await db.getAll(...snap.docs.map(d => db.doc(`users/${d.id}`)), { fieldMask: ['name', 'email'] });
    const byUid = new Map(users.map(u => [u.id, u.data() || {}]));
    const items = snap.docs
      .map(d => toVerification(d.id, d.data()))
      .filter((v): v is NonNullable<typeof v> => v !== null)
      .map(v => ({
        uid: v.uid, type: v.type, status: v.status, active: isDiscountActive(v),
        submittedAt: v.submittedAt, reviewedAt: v.reviewedAt, expiresAt: v.expiresAt,
        rejectionReason: v.rejectionReason, hasDocument: !!v.documentPath,
        name: String(byUid.get(v.uid)?.name || ''), email: String(byUid.get(v.uid)?.email || ''),
      }))
      .sort((a, b) => (a.submittedAt || 0) - (b.submittedAt || 0));
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return errorResponse(error); }
}

/**
 * Approve or reject a pending verification: { uid, decision: 'approve' | 'reject', reason? }.
 * The uploaded document is deleted either way; only the outcome is kept.
 */
export async function POST(req: Request) {
  try {
    const { user } = await requireRole(req, ['admin']);
    const body = await readJson(req);
    const { uid, decision } = body;
    if (!isId(uid)) throw new HttpError(400, 'Choose a customer.');
    if (decision !== 'approve' && decision !== 'reject') throw new HttpError(400, 'Approve or reject.');
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
    if (decision === 'reject' && !reason) throw new HttpError(400, 'Tell the customer why, so they can send the right document.');

    const db = adminDb();
    const ref = db.doc(`discountVerifications/${uid}`);
    const documentPath = await db.runTransaction(async tx => {
      const v = toVerification(uid, (await tx.get(ref)).data());
      if (!v) throw new HttpError(404, 'Verification not found.');
      if (v.status !== 'pending') throw new HttpError(409, 'This verification was already reviewed.');
      const now = Date.now();
      const expiresAt = decision === 'approve' ? discountExpiry(v.type, now) : null;
      tx.update(ref, {
        status: decision === 'approve' ? 'approved' : 'rejected',
        reviewedAt: FieldValue.serverTimestamp(),
        reviewedBy: user.uid,
        rejectionReason: decision === 'reject' ? reason : null,
        expiresAt: expiresAt == null ? null : Timestamp.fromMillis(expiresAt),
        documentPath: null,
        contentType: null,
        documentDeletedAt: FieldValue.serverTimestamp(),
      });
      return v.documentPath;
    });
    if (documentPath) await (await adminBucket()).file(documentPath).delete({ ignoreNotFound: true });
    return NextResponse.json({ ok: true });
  } catch (error) { return errorResponse(error); }
}
