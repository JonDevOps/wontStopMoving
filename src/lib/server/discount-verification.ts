import { adminDb } from '@/lib/server/firebase-admin';
import { isDiscountType, type DiscountStatus, type DiscountType, type DiscountVerification } from '@/lib/discount-verification';

/** Server-only record: `discountVerifications/{uid}` (customers can read their own; only the server writes). */
export type StoredDiscountVerification = DiscountVerification & {
  uid: string;
  documentPath: string | null;
  contentType: string | null;
  submittedAt: number | null;
  reviewedAt: number | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
};

const millis = (v: unknown): number | null =>
  v && typeof (v as { toMillis?: unknown }).toMillis === 'function' ? (v as { toMillis(): number }).toMillis() : null;

export function toVerification(uid: string, data: Record<string, unknown> | undefined): StoredDiscountVerification | null {
  if (!data || !isDiscountType(data.type)) return null;
  const status = (['pending', 'approved', 'rejected'] as const).includes(data.status as DiscountStatus) ? data.status as DiscountStatus : 'pending';
  return {
    uid,
    type: data.type as DiscountType,
    status,
    expiresAt: millis(data.expiresAt),
    documentPath: typeof data.documentPath === 'string' ? data.documentPath : null,
    contentType: typeof data.contentType === 'string' ? data.contentType : null,
    submittedAt: millis(data.submittedAt),
    reviewedAt: millis(data.reviewedAt),
    reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : null,
    rejectionReason: typeof data.rejectionReason === 'string' ? data.rejectionReason : null,
  };
}

export async function getDiscountVerification(uid: string): Promise<StoredDiscountVerification | null> {
  const snap = await adminDb().doc(`discountVerifications/${uid}`).get();
  return toVerification(uid, snap.data());
}
