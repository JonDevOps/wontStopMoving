import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { firebaseConfig } from '../../src/firebase/config';

async function signInStaff(page: Page, role: 'admin' | 'employee') {
  const projectId = 'demo-wsm';
  for (const host of [process.env.FIRESTORE_EMULATOR_HOST, process.env.FIREBASE_AUTH_EMULATOR_HOST]) {
    if (!host || !/^127\.0\.0\.1:\d+$/.test(host)) throw new Error('Staff smoke tests require loopback Firebase emulators.');
  }
  const id = randomUUID();
  const email = `sidebar-${id}@example.test`;
  const password = `fixture-${id}`;
  const app = initializeApp({ projectId }, id);
  // The browser's Firebase config still names the site project in an emulator build.
  const browserApp = initializeApp({ projectId: firebaseConfig.projectId }, `${id}-browser`);
  const databases = [getFirestore(app), getFirestore(browserApp)];
  try {
    const { uid } = await getAuth(app).createUser({ email, password, emailVerified: true });
    await Promise.all(databases.map(db => db.doc(`users/${uid}`).set({ role, email, name: 'Staff fixture' })));
  } finally {
    await Promise.all(databases.map(db => db.terminate()));
    await Promise.all([deleteApp(app), deleteApp(browserApp)]);
  }

  await page.route('https://identitytoolkit.googleapis.com/**', route => route.abort());
  await page.route('https://firestore.googleapis.com/**', route => route.abort());
  await page.goto('/login');
  const portal = role === 'admin' ? 'Admin' : 'Employee';
  await page.getByRole('button', { name: `${portal} Sign In`, exact: true }).click();
  await page.getByLabel('Email Address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: `Sign In as ${portal}` }).click();
  // A cold emulator can take longer than the default assertion timeout to
  // finish the admin invitation check and read the seeded staff profile.
  await expect(page).toHaveURL(new RegExp(`/dashboard/${role}$`), { timeout: 15_000 });
}

test('admin dashboard keeps sidebar scroll and highlights the current page @mobile', async ({ page, isMobile }) => {
  await signInStaff(page, 'admin');
  const openMenu = page.getByRole('button', { name: 'Open admin dashboard menu' });
  const nav = page.getByRole('navigation', { name: 'Admin dashboard' });
  if (isMobile) await openMenu.click();
  const phone = nav.getByRole('link', { name: 'Phone inbox' });
  await nav.evaluate(element => {
    const link = element.querySelector('a[href="/dashboard/admin/phone"]')!;
    element.scrollTop += link.getBoundingClientRect().top - element.getBoundingClientRect().top - 45;
  });
  await phone.scrollIntoViewIfNeeded();
  const scrollTop = await nav.evaluate(element => element.scrollTop);
  expect(scrollTop).toBeGreaterThan(0);
  const sidebar = await nav.elementHandle();

  async function expectSidebar(name: string, expectedScroll: number) {
    if (isMobile) await openMenu.click();
    const active = nav.getByRole('link', { name, exact: true });
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveClass(/bg-accent/);
    await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1);
    await expect.poll(() => nav.evaluate((node, original) => node === original, sidebar)).toBe(true);
    await expect.poll(() => nav.evaluate(node => node.scrollTop)).toBe(expectedScroll);
  }

  if (isMobile) await phone.tap();
  else await phone.click();
  await expect(page.getByRole('heading', { name: 'Business phone' })).toBeVisible();
  await expectSidebar('Phone inbox', scrollTop);
  const serviceDesk = nav.getByRole('link', { name: 'Service Desk' });
  // The next item may need its own scroll on smaller viewports. Measure
  // the position after Playwright has brought that link into view.
  await serviceDesk.scrollIntoViewIfNeeded();
  const serviceScrollTop = await nav.evaluate(element => element.scrollTop);
  expect(serviceScrollTop).toBeGreaterThan(0);
  if (isMobile) await serviceDesk.tap();
  else await serviceDesk.click();
  await expect(page.getByRole('heading', { name: 'Service desk' })).toBeVisible();
  await expectSidebar('Service Desk', serviceScrollTop);

  if (isMobile) await page.getByRole('button', { name: 'Close dashboard menu' }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Business phone' })).toBeVisible();
  await expectSidebar('Phone inbox', serviceScrollTop);
  if (isMobile) await page.getByRole('button', { name: 'Close dashboard menu' }).click();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Service desk' })).toBeVisible();
  await expectSidebar('Service Desk', serviceScrollTop);

  await page.goto('/dashboard/admin/quotes/new');
  await expect(page.getByRole('heading', { name: 'Create custom quote' })).toBeVisible();
  if (isMobile) await openMenu.click();
  await expect(nav.getByRole('link', { name: 'Quotes', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Overview' })).not.toHaveAttribute('aria-current', 'page');

  await page.goto('/dashboard/admin/applications/sidebar-fixture');
  if (isMobile) await openMenu.click();
  await expect(nav.getByRole('link', { name: 'Applications', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('employees retain access to staff lookup through either URL', async ({ page }) => {
  await signInStaff(page, 'employee');
  for (const path of ['/dashboard/employee/lookup', '/dashboard/admin/lookup']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Look up an account' })).toBeVisible();
    const nav = page.getByRole('navigation', { name: 'Employee dashboard' });
    await expect(nav.getByRole('link', { name: 'Look Up Account' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Assign missing account numbers' })).toHaveCount(0);
  }
  await page.goto('/dashboard/admin/phone');
  await expect(page).toHaveURL(/\/dashboard\/employee$/);
});
