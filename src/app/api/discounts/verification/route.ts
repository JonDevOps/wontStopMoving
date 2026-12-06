import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { adminBucket, adminDb } from '@/lib/server/firebase-admin';
import { errorResponse, HttpError, requireRole } from '@/lib/server/auth';
import { allowShared } from '@/lib/server/rate-limit';
import { getDiscountVerification, toVerification } from '@/lib/server/discount-verification';
import {
  DISCOUNT_PROOF_MAX_BYTES,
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
        canRetryUpload: v.status === 'pending' && v.type !== 'military' && !v.documentReady,
      },
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) { return errorResponse(error); }
}

export const maxDuration = 60;
const uploadLeaseMs = 120_000;

async function readProofForm(req: Request) {
  const max = DISCOUNT_PROOF_MAX_BYTES + 64 * 1024;
  if (Number(req.headers.get('content-length')) > max) throw new HttpError(413, 'Upload one file under 10 MB.');
  if (!req.body) throw new HttpError(400, 'Choose a discount.');
  let size = 0;
  const bounded = req.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > max) controller.error(new HttpError(413, 'Upload one file under 10 MB.'));
      else controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(bounded, { headers: { 'Content-Type': req.headers.get('content-type') || '' } }).formData();
  } catch (error) {
    if (size > max) throw new HttpError(413, 'Upload one file under 10 MB.');
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Choose a discount and send the required proof.');
  }
}

/** Submit student or senior proof, or request a staff check in person for military eligibility. */
export async function POST(req: Request) {
  try {
    const { user } = await requireRole(req, ['customer']);
    if (!(await allowShared(`discount-proof:${user.uid}`, 5, 24 * 60 * 60 * 1000))) {
      throw new HttpError(429, 'You’ve sent several requests today. Please wait a day or contact support.');
    }
    const form = await readProofForm(req);
    const type = form.get('type');
    const file = form.get('file');
    if (!isDiscountType(type)) throw new HttpError(400, 'Choose student, military or senior.');
    let bytes: Uint8Array | null = null;
    let contentType: string | null = null;
    if (type === 'military') {
      if (form.has('file')) throw new HttpError(400, 'Military eligibility is verified in person. Do not upload an ID.');
    } else {
      if (!(file instanceof Blob) || file.size === 0) throw new HttpError(400, 'Choose a photo or PDF of your proof.');
      if (file.size > DISCOUNT_PROOF_MAX_BYTES) throw new HttpError(413, 'Upload one file under 10 MB.');
      bytes = new Uint8Array(await file.arrayBuffer());
      contentType = sniffProofType(bytes);
      if (!contentType) throw new HttpError(415, 'Upload a JPEG, PNG or WebP photo, or a PDF.');
    }

    const db = adminDb();
    const ref = db.doc(`discountVerifications/${user.uid}`);
    const submissionId = randomUUID();
    const proof = await db.runTransaction(async tx => {
      const now = Date.now();
      const uploadLeaseUntil = bytes ? Timestamp.fromMillis(now + uploadLeaseMs) : null;
      const existing = toVerification(user.uid, (await tx.get(ref)).data());
      if (isDiscountActive(existing)) throw new HttpError(409, 'Your discount is already verified.');
      if (existing?.status === 'pending') {
        if (existing.type === 'military' && type === 'military') return null;
        if (existing.type === type && !existing.documentReady && existing.documentPath && existing.submissionId) {
          if (existing.uploadLeaseUntil && existing.uploadLeaseUntil > now) throw new HttpError(409, 'An upload is already running. Try again in a couple of minutes.');
          tx.update(ref, { uploadLeaseUntil });
          return { path: existing.documentPath, id: existing.submissionId };
        }
        throw new HttpError(409, 'A verification is already pending.');
      }
      if (existing?.documentPath) throw new HttpError(409, 'Your previous document is still being removed. Contact support.');
      const path = bytes ? `discountProofs/${user.uid}/${submissionId}` : null;
      tx.set(ref, {
        uid: user.uid, type, submissionId, status: 'pending',
        documentPath: path, contentType: null, documentReady: false, uploadLeaseUntil,
        submittedAt: FieldValue.serverTimestamp(), reviewedAt: null, reviewedBy: null,
        rejectionReason: null, expiresAt: null,
      });
      return path ? { path, id: submissionId } : null;
    });

    if (proof && bytes && contentType) {
      const object = (await adminBucket()).file(proof.path);
      try {
        await object.save(Buffer.from(bytes), {
          resumable: false, contentType,
          preconditionOpts: { ifGenerationMatch: 0 },
          metadata: { cacheControl: 'private, no-store', contentDisposition: 'attachment' },
        });
      } catch (error) {
        // A previous attempt may have uploaded successfully, then lost its Firestore write.
        if ((error as { code?: unknown }).code !== 412) throw error;
        const [metadata] = await object.getMetadata();
        contentType = metadata.contentType ?? null;
        if (!contentType) throw new HttpError(409, 'The upload could not be recovered. Contact support.');
      }
      await db.runTransaction(async tx => {
        const current = toVerification(user.uid, (await tx.get(ref)).data());
        if (current?.submissionId === proof.id && current.status === 'pending') {
          tx.update(ref, { documentReady: true, contentType, uploadLeaseUntil: null });
        }
      });
    }
    return NextResponse.json({ status: 'pending', type });
  } catch (error) { return errorResponse(error); }
}
