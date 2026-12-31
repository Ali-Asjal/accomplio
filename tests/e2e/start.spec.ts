import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test('the sign-in page loads without third-party requests', async ({ page, baseURL }) => {
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));

  await page.goto('/sign-in', { waitUntil: 'networkidle' });

  await expect(page.getByRole('heading', { level: 1, name: 'Accomplio' })).toBeVisible();
  expect([...origins]).toEqual([baseURL]);
});

test('anyone can read about privacy before signing in', async ({ page, baseURL }) => {
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));

  await page.goto('/sign-in');
  await page.getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL('/privacy');
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy' })).toBeVisible();
  await expect(page).toHaveTitle('Privacy · Accomplio');
  // Only where mail is set up, as it is for these tests.
  await expect(page.getByText('Resend delivers messages')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('link', { name: 'Back to the start' }).click();
  await expect(page).toHaveURL('/');
  expect([...origins]).toEqual([baseURL]);
});
