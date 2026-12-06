import { NextResponse } from 'next/server';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminBucket, adminDb } from '@/lib/server/firebase-admin';
import { errorResponse, HttpError, isId, readJson, requireRole } from '@/lib/server/auth';
import { getDiscountVerification, toVerification } from '@/lib/server/discount-verification';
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
        rejectionReason: v.rejectionReason, submissionId: v.submissionId,
        hasDocument: v.status === 'pending' && v.documentReady && !!v.documentPath,
        needsCleanup: v.status !== 'pending' && !!v.documentPath,
        name: String(byUid.get(v.uid)?.name || ''), email: String(byUid.get(v.uid)?.email || ''),
      }))
      .sort((a, b) => (a.submittedAt || 0) - (b.submittedAt || 0));
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return errorResponse(error); }
}

/** Record a review decision, or retry the removal of a previously reviewed document. */
export async function POST(req: Request) {
  try {
    const { user } = await requireRole(req, ['admin']);
    const body = await readJson(req);
    const { uid, submissionId, decision } = body;
    if (!isId(uid) || !isId(submissionId)) throw new HttpError(400, 'Choose a verification request.');
    if (decision !== 'approve' && decision !== 'reject' && decision !== 'cleanup') {
      throw new HttpError(400, 'Choose a review action.');
    }
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';
    if (decision === 'reject' && !reason) throw new HttpError(400, 'Tell the customer why, so they can send the right proof.');

    const db = adminDb();
    const ref = db.doc(`discountVerifications/${uid}`);
    const selected = await getDiscountVerification(uid);
    if (!selected) throw new HttpError(404, 'Verification not found.');
    if (selected.submissionId !== submissionId) throw new HttpError(409, 'The request changed. Refresh and try again.');
    if (decision === 'approve' && selected.status === 'pending') {
      if (selected.type === 'military') {
        if (body.verifiedInPerson !== true) throw new HttpError(400, 'Verify military eligibility in person before approving.');
      } else {
        if (!selected.documentReady || !selected.documentPath || !selected.contentType) {
          throw new HttpError(409, 'There is no proof to approve.');
        }
        const [exists] = await (await adminBucket()).file(selected.documentPath).exists();
        if (!exists) throw new HttpError(409, 'The proof file is missing. Reject this request so the customer can try again.');
      }
    }

    const documentPath = await db.runTransaction(async tx => {
      const v = toVerification(uid, (await tx.get(ref)).data());
      if (!v || v.submissionId !== submissionId) throw new HttpError(409, 'The request changed. Refresh and try again.');
      if (decision === 'cleanup') {
        if (v.status === 'pending') throw new HttpError(409, 'Review this request before removing its proof.');
        return v.documentPath;
      }
      if (v.status !== 'pending') throw new HttpError(409, 'This verification was already reviewed.');
      if (v.uploadLeaseUntil && v.uploadLeaseUntil > Date.now()) throw new HttpError(409, 'The customer is uploading proof. Retry in a couple of minutes.');
      const expiresAt = decision === 'approve' ? discountExpiry(v.type, Date.now()) : null;
      tx.update(ref, {
        status: decision === 'approve' ? 'approved' : 'rejected',
        reviewedAt: FieldValue.serverTimestamp(), reviewedBy: user.uid,
        rejectionReason: decision === 'reject' ? reason : null,
        expiresAt: expiresAt === null ? null : Timestamp.fromMillis(expiresAt),
        documentReady: false, contentType: null, uploadLeaseUntil: null,
      });
      return v.documentPath;
    });
    if (documentPath) {
      try {
        await (await adminBucket()).file(documentPath).delete({ ignoreNotFound: true });
        await db.runTransaction(async tx => {
          const v = toVerification(uid, (await tx.get(ref)).data());
          if (v?.submissionId === submissionId && v.documentPath === documentPath) {
            tx.update(ref, { documentPath: null, documentDeletedAt: FieldValue.serverTimestamp() });
          }
        });
      } catch {
        return NextResponse.json({ ok: true, cleanupPending: true });
      }
    }
    return NextResponse.json({ ok: true, cleanupPending: false });
  } catch (error) { return errorResponse(error); }
}
