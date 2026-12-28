import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { continueAsGuest } from './guest';

// Each test changes data, so each gets a guest of its own.
test.use({ storageState: { cookies: [], origins: [] } });

test('deleted goals and milestones can be brought back from Settings', async ({ page }) => {
  await continueAsGuest(page, { week: true });
  await page.goto('/goals');
  const goal = (name: string) => page.getByRole('article', { name });
  await goal('Ship a portfolio project')
    .getByRole('button', { name: 'Delete Put it online' })
    .click();
  const question = page.getByRole('group', { name: /^Delete this/ });
  await expect(question).toContainText('You can restore it from Settings for 30 days.');
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(goal('Ship a portfolio project').getByText('Put it online')).toHaveCount(0);
  await page.getByRole('button', { name: 'Delete Run a 10K' }).click();
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(goal('Run a 10K')).toHaveCount(0);

  // Out of the way, but found from Settings.
  await page.goto('/settings');
  await page.getByRole('link', { name: 'Open deleted goals' }).click();
  await expect(page).toHaveURL('/settings/deleted');
  const list = page.getByRole('list', { name: 'Deleted goals and milestones' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(list.getByRole('listitem').first()).toContainText('Goal with 1 milestone');
  await expect(list.getByRole('listitem').first()).toContainText('30 days left');
  await expect(list.getByRole('listitem').last()).toContainText(
    'Milestone of Ship a portfolio project',
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole('button', { name: 'Restore Run a 10K' }).press('Enter');
  await expect(page.getByText('“Run a 10K” is back in your goals.').first()).toBeVisible();
  const next = page.getByRole('button', { name: 'Restore Put it online' });
  await expect(next).toBeFocused();
  await next.press('Enter');
  await expect(page.getByText('Nothing has been deleted lately.')).toBeVisible();

  await page.goto('/goals');
  await expect(goal('Run a 10K').getByText('Run 5 km without stopping')).toBeVisible();
  await expect(goal('Ship a portfolio project').getByText('Put it online')).toBeVisible();
});

test('a goal brings back what was planned for it, and can be deleted for good', async ({
  page,
}) => {
  await continueAsGuest(page, { week: true });
  const planned = page.getByRole('main').getByRole('button', { name: /^Portfolio project/ });
  await page.goto('/settings/history');
  const log = page.getByRole('main');
  await expect(log).toContainText('Ship a portfolio project');

  await page.goto('/goals');
  await page.getByRole('button', { name: 'Delete Ship a portfolio project' }).click();
  const question = page.getByRole('group', { name: /^Delete this/ });
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('article', { name: 'Ship a portfolio project' })).toHaveCount(0);
  await page.goto('/settings/history');
  await expect(log).toContainText('Portfolio project');
  await expect(log).not.toContainText('Ship a portfolio project');

  await page.goto('/settings/deleted');
  await page.getByRole('button', { name: 'Restore Ship a portfolio project' }).click();
  await expect(page.getByText('Nothing has been deleted lately.')).toBeVisible();
  await page.goto('/settings/history');
  await expect(log).toContainText('Ship a portfolio project');
  await expect(planned.first()).toBeVisible();

  await page.goto('/goals');
  await page.getByRole('button', { name: 'Delete Run a 10K' }).click();
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('article', { name: 'Run a 10K' })).toHaveCount(0);
  await page.goto('/settings/deleted');
  await page.getByRole('button', { name: 'Delete for good: Run a 10K' }).click();
  await question.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Nothing has been deleted lately.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Nothing has been deleted lately.')).toBeVisible();
});
