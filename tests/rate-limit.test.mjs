// Rate-limit regression tests (GHSA-6w83-h682-7374). The shared limiter test
// needs the Firestore emulator (npm run test:support starts it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowShared, clientIpFromHeaders } from '../src/lib/server/rate-limit.ts';

const h = (xff) => new Headers(xff === undefined ? {} : { 'x-forwarded-for': xff });

test('client IP comes from the load balancer, not from what the client sent', () => {
  // App Hosting's load balancer appends "<client-ip>,<lb-ip>".
  assert.equal(clientIpFromHeaders(h('203.0.113.7, 35.191.0.1')), '203.0.113.7');
  // Spoofed entries on the left are ignored, whatever they say.
  assert.equal(clientIpFromHeaders(h('1.2.3.4, 203.0.113.7, 35.191.0.1')), '203.0.113.7');
  assert.equal(clientIpFromHeaders(h('9.9.9.9, 8.8.8.8, 203.0.113.7, 35.191.0.1')), '203.0.113.7');
  assert.equal(clientIpFromHeaders(h('<script>, 203.0.113.7, 35.191.0.1')), '203.0.113.7');
  // Two different spoofed values from one client land in one bucket.
  assert.equal(
    clientIpFromHeaders(h('10.0.0.1, 198.51.100.9, 35.191.0.1')),
    clientIpFromHeaders(h('172.16.5.5, 198.51.100.9, 35.191.0.1')),
  );
  // With Cloudflare in front too (TRUSTED_PROXY_HOPS=2).
  assert.equal(clientIpFromHeaders(h('1.2.3.4, 203.0.113.7, 172.68.1.1, 35.191.0.1'), 2), '203.0.113.7');
  // IPv6 clients.
  assert.equal(clientIpFromHeaders(h('2001:db8::1, 2606:4700::6810:84e5, 35.191.0.1')), '2606:4700::6810:84e5');
  // No proxy header (local development only), and a lone value.
  assert.equal(clientIpFromHeaders(h()), 'unknown');
  assert.equal(clientIpFromHeaders(h('203.0.113.7')), '203.0.113.7');
  assert.equal(clientIpFromHeaders(h('not an ip, also bad')), 'unknown');
});

test('shared limiter counts across callers and stops at the limit', { skip: !process.env.FIRESTORE_EMULATOR_HOST && 'needs the Firestore emulator' }, async () => {
  const key = `test:${Date.now()}:${Math.random()}`;
  const results = [];
  for (let i = 0; i < 5; i++) results.push(await allowShared(key, 3, 60_000));
  assert.deepEqual(results, [true, true, true, false, false]);
  // A different key has its own budget.
  assert.equal(await allowShared(`${key}:other`, 3, 60_000), true);
});
