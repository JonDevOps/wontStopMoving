'use client';

import type { FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

// App Check attaches a reCAPTCHA Enterprise token to Firestore, Storage, Auth
// and Functions requests. Its provider loads Google's reCAPTCHA script
// (~360 KB), so public marketing pages that make none of those requests start
// it lazily: the first useFirestore() or useStorage() call, or a navigation to
// any other page, turns it on. Firestore picks up a late App Check instance
// through onInit; Storage, Auth and Functions look it up on each request.

const SITE_KEY = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY;
const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true';

/** Marketing pages that wait for a real Firebase request before loading reCAPTCHA. */
const DEFERRED_EXACT = new Set(['/', '/careers']);
const DEFERRED_PREFIXES = [
  '/services', '/locations', '/blog', '/moving-reports', '/moving-cost',
  '/about', '/faq', '/reviews', '/check-a-mover', '/privacy', '/terms', '/accessibility',
];

export function isAppCheckDeferredPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return DEFERRED_EXACT.has(path) ||
    DEFERRED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

const started = new WeakSet<FirebaseApp>();

/**
 * Starts App Check for the app once, synchronously, so any request made after
 * this call waits for a token. A no-op off the production host, with the
 * emulators, or without a site key.
 */
export function ensureAppCheck(app: FirebaseApp): void {
  if (started.has(app)) return;
  if (!SITE_KEY || USE_EMULATORS || typeof window === 'undefined' ||
      window.location.hostname !== 'wontstopmoving.com') return;
  started.add(app);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

/** Starts App Check now unless the current page is a deferred marketing page. */
export function ensureAppCheckForPath(app: FirebaseApp, pathname: string): void {
  if (!isAppCheckDeferredPath(pathname)) ensureAppCheck(app);
}
