// Student, military and senior discount verification.
// Pure logic runs anywhere; the API tests need the integration runner (npm run test:support).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  checkoutDiscountDecision,
  claimedDiscountTypes,
  discountExpiry,
  isDiscountActive,
  sniffProofType,
} from '../src/lib/discount-verification.ts';

const NOW = Date.UTC(2026, 11, 6);

test('only an approved, unexpired verification is active', () => {
  assert.equal(isDiscountActive({ type: 'student', status: 'approved', expiresAt: NOW + 1 }, NOW), true);
  assert.equal(isDiscountActive({ type: 'senior', status: 'approved', expiresAt: null }, NOW), true);
  assert.equal(isDiscountActive({ type: 'student', status: 'approved', expiresAt: NOW }, NOW), false);
  assert.equal(isDiscountActive({ type: 'student', status: 'pending', expiresAt: null }, NOW), false);
  assert.equal(isDiscountActive({ type: 'student', status: 'rejected', expiresAt: null }, NOW), false);
  assert.equal(isDiscountActive({ type: 'vip', status: 'approved', expiresAt: null }, NOW), false);
  assert.equal(isDiscountActive(null, NOW), false);
});

test('approvals last 12 months for students, 24 for military, and never expire for seniors', () => {
  assert.equal(new Date(discountExpiry('student', NOW)).toISOString().slice(0, 10), '2027-12-06');
  assert.equal(new Date(discountExpiry('military', NOW)).toISOString().slice(0, 10), '2028-12-06');
  assert.equal(discountExpiry('senior', NOW), null);
});

test('checkout applies the 5% only when verified, and stops unverified claims unless the customer accepts full price', () => {
  const verified = { type: 'student', status: 'approved', expiresAt: NOW + 1 };
  const decide = (claimed, verification, acceptFullPrice = false) =>
    checkoutDiscountDecision({ claimed, verification, acceptFullPrice, now: NOW });
  assert.deepEqual(decide(['student'], verified), { blocked: false, applyDiscount: true });
  assert.deepEqual(decide([], verified), { blocked: false, applyDiscount: false });
  assert.deepEqual(decide(['military'], verified), { blocked: true });
  assert.deepEqual(decide(['student'], verified, true), { blocked: false, applyDiscount: false });
  for (const verification of [null, { type: 'student', status: 'pending' }, { type: 'student', status: 'rejected' }, { type: 'student', status: 'approved', expiresAt: NOW - 1 }]) {
    assert.deepEqual(decide(['student'], verification), { blocked: true });
    assert.deepEqual(decide(['student'], verification, true), { blocked: false, applyDiscount: false });
    assert.deepEqual(decide([], verification), { blocked: false, applyDiscount: false });
  }
  assert.deepEqual(claimedDiscountTypes({ isSenior: true }), ['senior']);
  assert.deepEqual(claimedDiscountTypes({ isStudent: false, isMilitary: 'true' }), []);
  assert.deepEqual(claimedDiscountTypes(null), []);
});

test('uploads are identified by their bytes, not their name or claimed type', () => {
  const b = (...xs) => new Uint8Array(xs);
  assert.equal(sniffProofType(b(0xff, 0xd8, 0xff, 0xe0)), 'image/jpeg');
  assert.equal(sniffProofType(b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), 'image/png');
  assert.equal(sniffProofType(new TextEncoder().encode('RIFF\0\0\0\0WEBPVP8 ')), 'image/webp');
  assert.equal(sniffProofType(new TextEncoder().encode('%PDF-1.7')), 'application/pdf');
  for (const text of ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', '<!doctype html>', 'GIF89a', 'PK\u0003\u0004', '']) {
    assert.equal(sniffProofType(new TextEncoder().encode(text)), null, text);
  }
});

// --- API tests (integration runner only) ---------------------------------
const base = process.env.SUPPORT_TEST_BASE_URL;
const integration = !!(base && process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_AUTH_EMULATOR_HOST);
let ctx;

before(async () => {
  if (!integration) return;
  const { initializeApp, deleteApp } = await import('firebase/app');
  const { getAuth, connectAuthEmulator, createUserWithEmailAndPassword } = await import('firebase/auth');
  const { initializeApp: initializeAdmin, deleteApp: deleteAdmin } = await import('firebase-admin/app');
  const { getFirestore, Timestamp } = await import('firebase-admin/firestore');
  const { getStorage } = await import('firebase-admin/storage');
  const projectId = 'demo-wsm';
  const adminApp = initializeAdmin({ projectId }, 'discount-tests');
  const db = getFirestore(adminApp);
  const app = initializeApp({ projectId, apiKey: 'fake-api-key', authDomain: `${projectId}.firebaseapp.com` }, 'discount-tests');
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  const make = async (role) => {
    const u = (await createUserWithEmailAndPassword(auth, `discount-${role}-${randomUUID()}@example.com`, 'test-only-password')).user;
    await db.doc(`users/${u.uid}`).set({ role, name: `Test ${role}` });
    return { uid: u.uid, token: await u.getIdToken() };
  };
  ctx = { make, db, Timestamp, bucket: getStorage(adminApp).bucket('demo-wsm.appspot.com'), admin: await make('admin'), customer: await make('customer'), done: async () => { await deleteApp(app); await deleteAdmin(adminApp); } };
});
after(async () => { await ctx?.done(); });

const call = (path, token, body, method = body ? 'POST' : 'GET') => fetch(`${base}${path}`, {
  method,
  headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
  body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
});

test('quote checkout stops an unverified discount claim, allows full price, and applies a verified one', { skip: !integration && 'needs the integration runner' }, async () => {
  const { db, customer } = ctx;
  const { TERMS_VERSION } = await import('../src/lib/terms.ts');
  const quote = await db.collection('quotes').add({
    customerId: customer.uid, status: 'new', moveSize: 'studio', pickupZip: '94103', dropoffZip: '94110',
    details: JSON.stringify({ moveSize: 'studio', pickupZip: '94103', dropoffZip: '94110', isStudent: true, addOns: {} }),
  });
  const pay = (extra = {}) => call('/api/stripe/quote-checkout', customer.token, { quoteId: quote.id, termsAccepted: true, termsVersion: TERMS_VERSION, ...extra });

  const blocked = await pay();
  assert.equal(blocked.status, 409);
  assert.equal((await blocked.json()).code, 'discount_unverified');
  // Choosing full price gets past the discount check (to the disabled test payment setup, never Stripe).
  assert.equal((await pay({ acceptFullPrice: true })).status, 503);
  // A pending verification still doesn't count.
  await db.doc(`discountVerifications/${customer.uid}`).set({ uid: customer.uid, type: 'student', status: 'pending', documentPath: null });
  assert.equal((await pay()).status, 409);
  // Once approved, checkout continues with the discount.
  await db.doc(`discountVerifications/${customer.uid}`).set({ uid: customer.uid, type: 'student', status: 'approved', expiresAt: ctx.Timestamp.fromMillis(Date.now() + 86400000) });
  assert.equal((await pay()).status, 503);
  await db.doc(`discountVerifications/${customer.uid}`).delete();
});

test('only admins review discount proof, rejections need a reason, and decisions are final', { skip: !integration && 'needs the integration runner' }, async () => {
  const { db, admin, customer } = ctx;
  const ref = db.doc(`discountVerifications/${customer.uid}`);
  const submissionId = randomUUID();
  const decision = { uid: customer.uid, submissionId, decision: 'approve' };
  await ref.set({ uid: customer.uid, submissionId, type: 'student', status: 'pending', documentPath: null, contentType: null });
  assert.equal((await call('/api/admin/discount-verifications', customer.token)).status, 403);
  assert.equal((await call(`/api/admin/discount-verifications/${customer.uid}/document`, customer.token)).status, 403);
  assert.equal((await call('/api/admin/discount-verifications', customer.token, decision)).status, 403);
  assert.equal((await call('/api/admin/discount-verifications', admin.token, decision)).status, 409);
  assert.equal((await call('/api/admin/discount-verifications', admin.token, { ...decision, decision: 'reject' })).status, 400);
  await ref.delete();

  const request = new FormData();
  request.set('type', 'military');
  assert.equal((await call('/api/discounts/verification', customer.token, request)).status, 200);
  const pending = (await ref.get()).data();
  assert.equal(pending.documentPath, null);
  const approval = { ...decision, submissionId: pending.submissionId };
  assert.equal((await call('/api/admin/discount-verifications', admin.token, approval)).status, 400);
  assert.equal((await call('/api/admin/discount-verifications', admin.token, { ...approval, verifiedInPerson: true })).status, 200);
  const saved = (await ref.get()).data();
  assert.equal(saved.status, 'approved');
  assert.equal(saved.reviewedBy, admin.uid);
  assert.equal(saved.documentPath, null);
  const months = (saved.expiresAt.toMillis() - Date.now()) / (30.4 * 86400000);
  assert.ok(months > 23 && months < 25, `military approval should last ~24 months, got ${months}`);
  assert.equal((await call('/api/admin/discount-verifications', admin.token, { ...approval, decision: 'reject', reason: 'x' })).status, 409);
  const mine = await (await call('/api/discounts/verification', customer.token)).json();
  assert.equal(mine.verification.active, true);
  assert.equal(mine.verification.type, 'military');
  assert.equal((await call('/api/discounts/verification', customer.token, request)).status, 409);
  await ref.delete();
});

test('proof uploads are validated before anything is stored', { skip: !integration && 'needs the integration runner' }, async () => {
  const { make, admin } = ctx;
  const customer = await make('customer');
  const upload = (token, type, bytes, name = 'proof.jpg', mime = 'image/jpeg') => {
    const form = new FormData(); form.set('type', type); form.set('file', new Blob([bytes], { type: mime }), name);
    return call('/api/discounts/verification', token, form);
  };
  assert.equal((await upload(null, 'student', new Uint8Array([0xff, 0xd8, 0xff]))).status, 401);
  assert.equal((await upload(admin.token, 'student', new Uint8Array([0xff, 0xd8, 0xff]))).status, 403); // Customers only.
  assert.equal((await upload(customer.token, 'vip', new Uint8Array([0xff, 0xd8, 0xff]))).status, 400);
  // An SVG or HTML file named .jpg with an image type is still refused.
  assert.equal((await upload(customer.token, 'student', new TextEncoder().encode('<svg><script>alert(1)</script></svg>'))).status, 415);
  assert.equal((await upload(customer.token, 'student', new TextEncoder().encode('<!doctype html><script>x</script>'), 'id.png', 'image/png')).status, 415);
  assert.equal((await upload(customer.token, 'student', new Uint8Array(0))).status, 400);
});

test('staff can view and remove student proof, and military requests reject uploads', { skip: !integration && 'needs the integration runner' }, async () => {
  const { make, db, bucket, admin } = ctx;
  const customer = await make('customer');
  const path = `/api/admin/discount-verifications/${customer.uid}/document`;
  const form = new FormData();
  form.set('type', 'military');
  form.set('file', new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/jpeg' }), 'test.jpg');
  assert.equal((await call('/api/discounts/verification', customer.token, form)).status, 400);
  form.set('type', 'student');
  assert.equal((await call('/api/discounts/verification', customer.token, form)).status, 200);
  const ref = db.doc(`discountVerifications/${customer.uid}`);
  const pending = (await ref.get()).data();
  assert.equal(pending.documentReady, true);
  assert.equal((await call('/api/discounts/verification', customer.token, form)).status, 409);
  const [exists] = await bucket.file(pending.documentPath).exists();
  assert.equal(exists, true);
  const response = await call(path, admin.token);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal((await call(path, customer.token)).status, 403);
  const decision = { uid: customer.uid, submissionId: pending.submissionId, decision: 'approve' };
  assert.equal((await call('/api/admin/discount-verifications', admin.token, { ...decision, submissionId: randomUUID() })).status, 409);
  const reviewed = await call('/api/admin/discount-verifications', admin.token, decision);
  assert.equal(reviewed.status, 200);
  assert.equal((await reviewed.json()).cleanupPending, false);
  assert.equal((await bucket.file(pending.documentPath).exists())[0], false);
  assert.equal((await call(path, admin.token)).status, 404);
  assert.equal((await ref.get()).data().documentPath, null);
});
