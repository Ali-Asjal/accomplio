/**
 * Takes the pictures of the app that are on the landing page, in every theme, from the real app
 * with a sample account, and makes the README's moving picture and the one for shared links. Run it again after a page in them changes, with the names of some of them
 * to retake only those:
 *
 *   npm run dev
 *   npm run screens
 *   npm run screens -- week goals
 *
 * It writes to the local database, and refuses any other.
 */
import {
  chromium,
  devices,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { format } from 'prettier';
import sharp from 'sharp';
import { fill, now, site, timeZone } from './account.ts';
import { filmDemo } from './demo.ts';
import { fillGallery, recordScene } from './recordings.ts';
import { takeShareImage } from './share.ts';

const folder = join(import.meta.dirname, '../../src/features/landing/screens');
const themes = ['dark', 'light', 'grey'] as const;

const wide = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 };
const phone = { ...devices['Pixel 7'], viewport: { width: 390, height: 780 } };

type Account = Awaited<ReturnType<typeof signIn>>;

/** A guest with nothing in their account but what is added below. */
async function signIn(browser: Browser) {
  const context = await browser.newContext({ baseURL: site });
  context.setDefaultTimeout(15_000);
  const page = await context.newPage();
  // Without a time zone there is no sample week.
  await page.route('**/api/auth/sign-in/anonymous', async (route) => {
    const headers = await route.request().allHeaders();
    await route.continue({ headers: { ...headers, 'x-time-zone': '' } });
  });
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Continue as guest' }).click();
  await page.waitForURL('**/home');
  await fill(page.request);
  const state = await context.storageState();
  await context.close();
  return state;
}

async function open(browser: Browser, options: BrowserContextOptions, account: Account) {
  const context = await browser.newContext({
    ...options,
    timezoneId: timeZone,
    locale: 'en-GB',
    reducedMotion: 'reduce',
    storageState: account,
  });
  context.setDefaultTimeout(15_000);
  return context;
}

/** Photographs a page in each theme. */
async function take(
  context: BrowserContext,
  { name, path, stored = {}, dock = false, arrange }: Omit<Screen, 'options'>,
) {
  const page = await context.newPage();
  await page.clock.setFixedTime(now);
  await page.addInitScript((values) => {
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  }, stored);
  for (const theme of themes) {
    await context.addCookies([{ name: 'accomplio-theme', value: theme, url: site }]);
    await page.goto(`${site}${path}`, { waitUntil: 'networkidle' });
    await arrange?.(page);
    // The landing page puts a dock that works there instead.
    if (!dock)
      await page.addStyleTag({ content: '[aria-label="Focus session"] { display: none }' });
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.waitForTimeout(150);
    await sharp(await page.screenshot())
      .webp({ quality: 88 })
      .toFile(join(folder, `${name}-${theme}.webp`));
    console.log(name, theme);
  }
  await page.close();
}

/** Puts the calendar's hours where the day begins. */
async function toMorning(page: Page) {
  await page
    .getByRole('main')
    .locator('[data-surface]')
    .first()
    .evaluate((day) => {
      const scroller = day.closest('.overflow-auto');
      if (scroller) scroller.scrollTop = 7 * 48 - 6;
    });
}

/**
 * Notes where the buttons are that the landing page puts its own over, as shares of the picture in
 * percent: from the left, from the top, wide and high.
 */
async function measure(context: BrowserContext) {
  const page = await context.newPage();
  await page.clock.setFixedTime(now);
  const at = async (target: Locator, { width, height }: typeof wide.viewport) => {
    const box = await target.boundingBox();
    if (!box) throw new Error('A button to measure is missing.');
    const share = (part: number, whole: number) => Math.round((part / whole) * 10_000) / 100;
    return [
      share(box.x, width),
      share(box.y, height),
      share(box.width, width),
      share(box.height, height),
    ];
  };
  const viewsAt = async (size: typeof wide.viewport) => ({
    gallery: await at(page.getByRole('button', { name: 'Gallery' }), size),
    stats: await at(page.getByRole('button', { name: 'Stats' }), size),
  });
  const placeAt = (name: string) =>
    at(
      page.getByRole('navigation', { name: 'Workspace' }).getByRole('link', { name }),
      wide.viewport,
    );

  await page.setViewportSize(wide.viewport);
  await page.goto(`${site}/sessions`, { waitUntil: 'networkidle' });
  const [main = 0] = await at(page.getByRole('main'), wide.viewport);
  const dock = page.getByRole('region', { name: 'Focus session' });
  // To compare with what the landing page's own dock says.
  console.log((await dock.innerText()).replace(/\s+/g, ' '));
  const wideSpots = {
    main,
    home: await placeAt('Home'),
    calendar: await placeAt('Calendar'),
    goals: await placeAt('Goals'),
    sessions: await placeAt('Sessions'),
    ...(await viewsAt(wide.viewport)),
  };
  await page.setViewportSize(phone.viewport);
  const phoneSpots = await viewsAt(phone.viewport);
  await page.close();
  await writeFile(
    join(folder, 'spots.json'),
    await format(JSON.stringify({ wide: wideSpots, phone: phoneSpots }), { parser: 'json' }),
  );
}

const month = (page: Page) =>
  page.getByRole('button', { name: 'Month', exact: true }).click({ timeout: 10_000 });

type Screen = {
  name: string;
  path: string;
  stored?: Record<string, string>;
  options: BrowserContextOptions;
  /** Whether the dock is in the picture. */
  dock?: boolean;
  arrange?: (page: Page) => Promise<void>;
};

const screens: Screen[] = [
  {
    name: 'week',
    path: '/today',
    stored: { 'accomplio:view': 'week' },
    options: wide,
    dock: true,
    arrange: toMorning,
  },
  { name: 'month', path: '/today', stored: { 'accomplio:view': 'month' }, options: wide },
  { name: 'home', path: '/home', options: wide },
  { name: 'goals', path: '/goals', options: wide },
  { name: 'stats', path: '/sessions?view=stats', options: wide, arrange: month },
  { name: 'day-phone', path: '/today', options: phone, dock: true, arrange: toMorning },
  { name: 'month-phone', path: '/today', stored: { 'accomplio:view': 'month' }, options: phone },
  { name: 'home-phone', path: '/home', options: phone },
  { name: 'goals-phone', path: '/goals', options: phone },
  { name: 'stats-phone', path: '/sessions?view=stats', options: phone, arrange: month },
];

const only = process.argv.slice(2);
const wanted = (name: string) => only.length === 0 || only.includes(name);

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const account = await signIn(browser);
  if (wanted('gallery')) {
    // Recordings stay in the browser they were made in, so both sizes come from the same one.
    const { close, context, ...recording } = await recordScene(browser, account);
    await fillGallery(context, recording);
    const resize = (size: typeof wide.viewport) => (page: Page) => page.setViewportSize(size);
    const path = '/sessions';
    await take(context, { name: 'gallery', path, arrange: resize(wide.viewport) });
    await take(context, { name: 'gallery-phone', path, arrange: resize(phone.viewport) });
    await measure(context);
    await close();
  }
  // Side by side, but only a few: the local database answers one request at a time.
  const queue = screens.filter(({ name }) => wanted(name));
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const context = await open(browser, next.options, account);
      await take(context, next);
      await context.close();
    }
  };
  await Promise.all([work(), work(), work()]);
  // Made from the pictures above.
  if (wanted('share')) await takeShareImage(browser);
  // Last, because it changes the account.
  if (wanted('demo')) {
    const context = await open(browser, { viewport: wide.viewport }, account);
    await filmDemo(context);
    await context.close();
  }
} finally {
  await browser.close();
}
