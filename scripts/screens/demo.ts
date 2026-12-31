/** Makes the moving picture in the README: a block is moved, a milestone ticked and a session run. */
import type { BrowserContext, Locator } from '@playwright/test';
import { join } from 'node:path';
import sharp from 'sharp';
import { now, site } from './account.ts';

const file = join(import.meta.dirname, '../../docs/images/demo.gif');
const width = 960;

/** Films a few steps in a signed-in context, as one picture for each thing that changes. */
export async function filmDemo(context: BrowserContext) {
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const shots: { picture: Buffer; delay: number }[] = [];
  const shoot = async (delay: number) => {
    shots.push({ picture: await page.screenshot(), delay });
  };
  /** Screenshots leave the pointer out, so one is drawn. */
  const pointer = { x: 640, y: 500 };
  const draw = () =>
    page.evaluate(({ x, y }) => {
      const known = document.getElementById('demo-pointer');
      const arrow = known ?? document.createElement('div');
      if (!known) {
        arrow.id = 'demo-pointer';
        arrow.innerHTML =
          '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2v18l5-5 3 7 3-1-3-7h7z" fill="#fff" stroke="#000" stroke-width="1.5"/></svg>';
        document.body.append(arrow);
      }
      arrow.style.cssText = `position:fixed;z-index:9999;pointer-events:none;left:${String(x)}px;top:${String(y)}px`;
    }, pointer);
  const glide = async (x: number, y: number, steps = 6) => {
    const from = { ...pointer };
    for (let step = 1; step <= steps; step += 1) {
      pointer.x = from.x + ((x - from.x) * step) / steps;
      pointer.y = from.y + ((y - from.y) * step) / steps;
      await page.mouse.move(pointer.x, pointer.y);
      await draw();
      await shoot(70);
    }
  };
  const middleOf = async (target: Locator) => {
    const box = await target.boundingBox();
    if (!box) throw new Error('Something to point at is missing.');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const press = async (target: Locator) => {
    const { x, y } = await middleOf(target);
    await glide(x, y);
    await page.mouse.click(x, y);
  };
  const open = async (path: string) => {
    await page.goto(`${site}${path}`, { waitUntil: 'networkidle' });
    await draw();
  };

  await context.addCookies([{ name: 'accomplio-theme', value: 'dark', url: site }]);
  await page.clock.setFixedTime(now);
  await page.addInitScript(() => {
    localStorage.setItem('accomplio:view', 'week');
  });

  await open('/today');
  await page
    .getByRole('main')
    .locator('[data-surface]')
    .first()
    .evaluate((day) => {
      const scroller = day.closest('.overflow-auto');
      if (scroller) scroller.scrollTop = 8.5 * 48;
    });
  await shoot(1400);
  const block = await middleOf(page.getByRole('main').getByText('Make the slides').first());
  await glide(block.x, block.y);
  await page.mouse.down();
  await glide(block.x + 140, block.y + 120, 8);
  await page.mouse.up();
  await page.waitForTimeout(300);
  await shoot(1500);

  await open('/goals');
  await shoot(900);
  await press(page.getByRole('checkbox', { name: /Take a practice test/ }));
  await page.waitForTimeout(400);
  await shoot(1500);

  await open('/sessions?view=stats');
  await page.getByRole('button', { name: 'Month', exact: true }).click();
  await page.waitForTimeout(300);
  await shoot(1800);

  // When there is work on the plan, and not a class.
  const start = Date.parse('2026-12-16T14:05:00Z');
  await page.clock.setFixedTime(start);
  await open('/home');
  await shoot(900);
  await press(page.getByRole('main').getByRole('button', { name: /Start/ }).first());
  await page.waitForTimeout(300);
  await shoot(700);
  await press(page.getByRole('button', { name: 'Start timer only' }));
  await page.getByRole('button', { name: 'Finish session' }).waitFor();
  // Long enough to see the timer run.
  for (let second = 0; second < 4; second += 1) {
    await page.clock.setFixedTime(start + second * 1000);
    await page.waitForTimeout(1100);
    await shoot(1000);
  }
  await page.close();

  const frames = await Promise.all(
    shots.map(({ picture }) => sharp(picture).resize(width).png().toBuffer()),
  );
  await sharp(frames, { join: { animated: true } })
    .gif({ delay: shots.map(({ delay }) => delay), loop: 0, effort: 8, interFrameMaxError: 4 })
    .toFile(file);
  console.log('demo', shots.length, 'pictures');
}
