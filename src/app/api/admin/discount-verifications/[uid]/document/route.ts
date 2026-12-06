import { errorResponse, HttpError, isId, requireRole } from '@/lib/server/auth';
import { adminBucket } from '@/lib/server/firebase-admin';
import { getDiscountVerification } from '@/lib/server/discount-verification';

/**
 * The proof a customer uploaded, for staff only, while it's pending review.
 * Served as a non-renderable download-style response: no caching, no sniffing,
 * sandboxed, and only as the type detected at upload.
 */
export async function GET(req: Request, { params }: { params: Promise<{ uid: string }> }) {
  try {
    await requireRole(req, ['admin']);
    const { uid } = await params;
    if (!isId(uid)) throw new HttpError(404, 'Not found.');
    const v = await getDiscountVerification(uid);
    if (v?.status !== 'pending' || !v.documentReady || !v.documentPath || !v.contentType) throw new HttpError(404, 'There is no document to review.');
    const [bytes] = await (await adminBucket()).file(v.documentPath).download().catch(error => {
      if ((error as { code?: unknown }).code === 404) throw new HttpError(404, 'The proof file is missing.');
      throw error;
    });
    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type': v.contentType,
        'Content-Disposition': 'inline; filename="discount-proof"',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; img-src 'self' data: blob:; sandbox",
      },
    });
  } catch (error) { return errorResponse(error); }
}
