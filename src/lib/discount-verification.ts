/**
 * Student, military and senior discounts (5%, one per move) need proof that
 * staff have checked. Shared by the browser and the server.
 *
 * Students and seniors send proof. Staff verify military eligibility in person.
 */

export const DISCOUNT_TYPES = {
  student: {
    label: 'Student',
    proof: 'A current student ID, or an enrollment letter or class schedule from this term, showing your name.',
    validMonths: 12,
  },
  military: {
    label: 'Military',
    proof: 'Request an in-person check, then contact us to arrange it. Bring proof of your military eligibility. Staff will record the outcome without copying your ID.',
    validMonths: 24,
  },
  senior: {
    label: 'Senior (62+)',
    proof: 'A state-issued photo ID showing your name and date of birth. Cover the ID number, address and barcode.',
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
  return v.type === 'senior' ? v.expiresAt === null : typeof v.expiresAt === 'number' && v.expiresAt > now;
}

/** When an approval of this type made at `approvedAt` runs out (null = never). */
export function discountExpiry(type: DiscountType, approvedAt: number): number | null {
  const months = DISCOUNT_TYPES[type].validMonths;
  if (months == null) return null;
  const d = new Date(approvedAt);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.getTime();
}

/** Read selected discount types from current or previously saved quote details. */
export function claimedDiscountTypes(details: Record<string, unknown> | null | undefined): DiscountType[] {
  const flags = { student: details?.isStudent, military: details?.isMilitary, senior: details?.isSenior };
  return (Object.keys(flags) as DiscountType[]).filter(type => flags[type] === true);
}

export type CheckoutDiscountDecision =
  | { blocked: true }
  | { blocked: false; applyDiscount: boolean };

/**
 * What checkout does about the discount:
 * - customers get 5% off when a selection matches an active verification;
 * - customers who claimed it without an active verification are stopped, so
 *   they can verify first or explicitly choose to pay full price;
 * - everyone else pays the normal price.
 */
export function checkoutDiscountDecision(input: {
  claimed: readonly DiscountType[];
  verification: Partial<DiscountVerification> | null | undefined;
  acceptFullPrice: boolean;
  now?: number;
}): CheckoutDiscountDecision {
  if (input.acceptFullPrice || input.claimed.length === 0) return { blocked: false, applyDiscount: false };
  const type = input.verification?.type;
  if (type && input.claimed.includes(type) && isDiscountActive(input.verification, input.now)) {
    return { blocked: false, applyDiscount: true };
  }
  return { blocked: true };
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
