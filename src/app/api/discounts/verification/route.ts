import { NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import { adminBucket, adminDb } from '@/lib/server/firebase-admin';
import { errorResponse, HttpError, requireRole } from '@/lib/server/auth';
import { allowShared } from '@/lib/server/rate-limit';
import { getDiscountVerification } from '@/lib/server/discount-verification';
import {
  DISCOUNT_PROOF_MAX_BYTES,
  DISCOUNT_PROOF_TYPES,
  isDiscountActive,
  isDiscountType,
  sniffProofType,
} from '@/lib/discount-verification';

/** The signed-in customer's discount verification (no document links). */
export async function GET(req: Request) {
  try {
    const { user } = await requireRole(req, ['customer', 'admin']);
    const v = await getDiscountVerification(user.uid);
    return NextResponse.json({
      verification: v && {
        type: v.type, status: v.status, expiresAt: v.expiresAt, submittedAt: v.submittedAt,
        reviewedAt: v.reviewedAt, rejectionReason: v.rejectionReason, active: isDiscountActive(v),
      },
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return errorResponse(error); }
}

/**
 * Submit proof for a discount: multipart form with `type` (student, military or
 * senior) and `file` (JPEG, PNG, WebP or PDF, up to 10 MB). The file goes to
 * private storage that only the server reads; staff review it, then it's deleted.
 */
export async function POST(req: Request) {
  try {
    const { user } = await requireRole(req, ['customer']);
    if (!(await allowShared(`discount-proof:${user.uid}`, 5, 24 * 60 * 60 * 1000))) {
      throw new HttpError(429, 'You’ve uploaded several documents today. Please wait a day or contact support.');
    }
    const length = Number(req.headers.get('content-length') || 0);
    if (length > DISCOUNT_PROOF_MAX_BYTES + 64 * 1024) throw new HttpError(413, 'That file is too large. Upload one under 10 MB.');

    let form: FormData;
    try { form = await req.formData(); } catch { throw new HttpError(400, 'Upload a file.'); }
    const type = form.get('type');
    const file = form.get('file');
    if (!isDiscountType(type)) throw new HttpError(400, 'Choose student, military or senior.');
    if (!(file instanceof Blob) || file.size === 0) throw new HttpError(400, 'Choose a photo or PDF of your proof.');
    if (file.size > DISCOUNT_PROOF_MAX_BYTES) throw new HttpError(413, 'That file is too large. Upload one under 10 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffProofType(bytes);
    if (!contentType) throw new HttpError(415, 'Upload a JPEG, PNG or WebP photo, or a PDF.');

    const ref = adminDb().doc(`discountVerifications/${user.uid}`);
    const existing = await getDiscountVerification(user.uid);
    if (isDiscountActive(existing)) throw new HttpError(409, 'Your discount is already verified.');

    const bucket = await adminBucket();
    const path = `discountProofs/${user.uid}/${Date.now()}.${DISCOUNT_PROOF_TYPES[contentType]}`;
    await bucket.file(path).save(Buffer.from(bytes), {
      resumable: false,
      contentType,
      metadata: { cacheControl: 'private, no-store', contentDisposition: 'attachment' },
    });
    await ref.set({
      uid: user.uid,
      type,
      status: 'pending',
      documentPath: path,
      contentType,
      submittedAt: FieldValue.serverTimestamp(),
      reviewedAt: null,
      reviewedBy: null,
      rejectionReason: null,
      expiresAt: null,
    });
    // Only one document is kept per customer: remove the one this replaces.
    if (existing?.documentPath && existing.documentPath !== path) {
      await bucket.file(existing.documentPath).delete({ ignoreNotFound: true }).catch(() => {});
    }
    return NextResponse.json({ status: 'pending', type });
  } catch (error) { return errorResponse(error); }
}
