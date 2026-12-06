/**
 * Student, military and senior discounts (5%, one per move) need proof that
 * staff have checked. Shared by the browser and the server.
 *
 * A customer uploads one document; staff approve or reject it at
 * /dashboard/admin/discounts. The document is deleted once staff decide, and
 * only the outcome is kept in `discountVerifications/{uid}`.
 */

export const DISCOUNT_TYPES = {
  student: {
    label: 'Student',
    proof: 'A current student ID, or an enrollment letter or class schedule from this term, showing your name.',
    validMonths: 12,
  },
  military: {
    label: 'Military',
    proof: 'A military ID, VA card, DD-214, or a letter from your commanding officer showing your name. Cover any ID numbers you don’t need to show.',
    validMonths: 24,
  },
  senior: {
    label: 'Senior (62+)',
    proof: 'A government photo ID showing your name and date of birth. Cover the ID number.',
    validMonths: null,
  },
} as const;

export type DiscountType = keyof typeof DISCOUNT_TYPES;
export type DiscountStatus = 'pending' | 'approved' | 'rejected';

export const isDiscountType = (value: unknown): value is DiscountType =>
  typeof value === 'string' && Object.hasOwn(DISCOUNT_TYPES, value);

export type DiscountVerification = {
  type: DiscountType;
  status: DiscountStatus;
  /** Milliseconds since epoch; null means it never expires. */
  expiresAt: number | null;
};

/** True only for an approved verification that hasn't expired. */
export function isDiscountActive(v: Partial<DiscountVerification> | null | undefined, now = Date.now()): boolean {
  if (!v || v.status !== 'approved' || !isDiscountType(v.type)) return false;
  return v.expiresAt == null || v.expiresAt > now;
}

/** When an approval of this type made at `approvedAt` runs out (null = never). */
export function discountExpiry(type: DiscountType, approvedAt: number): number | null {
  const months = DISCOUNT_TYPES[type].validMonths;
  if (months == null) return null;
  const d = new Date(approvedAt);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.getTime();
}

/** Whether a quote's details ask for a discount. */
export function claimsDiscount(details: Record<string, unknown> | null | undefined): boolean {
  return !!(details && (details.isStudent || details.isMilitary || details.isSenior));
}

export type CheckoutDiscountDecision =
  | { blocked: true }
  | { blocked: false; applyDiscount: boolean };

/**
 * What checkout does about the discount:
 * - verified customers get the 5% (whether or not they ticked the box);
 * - customers who claimed it without an active verification are stopped, so
 *   they can verify first or explicitly choose to pay full price;
 * - everyone else pays the normal price.
 */
export function checkoutDiscountDecision(input: {
  claimed: boolean;
  verification: Partial<DiscountVerification> | null | undefined;
  acceptFullPrice: boolean;
  now?: number;
}): CheckoutDiscountDecision {
  if (isDiscountActive(input.verification, input.now)) return { blocked: false, applyDiscount: true };
  if (input.claimed && !input.acceptFullPrice) return { blocked: true };
  return { blocked: false, applyDiscount: false };
}

/** Upload limits for proof documents. */
export const DISCOUNT_PROOF_MAX_BYTES = 10 * 1024 * 1024;
export const DISCOUNT_PROOF_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
} as const;
export type DiscountProofType = keyof typeof DISCOUNT_PROOF_TYPES;

/**
 * Identifies an upload from its first bytes rather than the name or the type
 * the browser claims. Returns null for anything that isn't JPEG, PNG, WebP or PDF.
 */
export function sniffProofType(bytes: Uint8Array): DiscountProofType | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (bytes.length >= 3 && starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (bytes.length >= 8 && starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (bytes.length >= 12 && starts(0x52, 0x49, 0x46, 0x46) &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  if (bytes.length >= 5 && starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return 'application/pdf';
  return null;
}
