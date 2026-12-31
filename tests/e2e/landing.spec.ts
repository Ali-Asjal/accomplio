import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

const theme = (page: Page) => page.getByRole('group', { name: 'Theme' });

test('the front page asks no other site for anything, and says what it is', async ({
  page,
  baseURL,
}) => {
  const origins = new Set<string>();
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  await page.goto('/', { waitUntil: 'networkidle' });
  // Down to the foot, so that every picture is asked for.
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');

  expect([...origins]).toEqual([baseURL]);
  await expect(page).toHaveTitle('Accomplio: plan your time, move goals forward');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Spend the day on purpose');
  for (const selector of [
    'meta[name="description"]',
    'meta[property="og:title"]',
    'link[rel="canonical"]',
  ]) {
    await expect(page.locator(selector), selector).toHaveCount(1);
  }
  // Search engines and shared links can't use an address without its site.
  for (const [selector, attribute] of [
    ['link[rel="canonical"]', 'href'],
    ['meta[property="og:url"]', 'content'],
    ['meta[property="og:image"]', 'content'],
  ] as const) {
    const address = await page.locator(selector).getAttribute(attribute);
    expect(address, selector).toMatch(new RegExp(`^${baseURL ?? ''}(/|$)`));
  }
});

test('its links and buttons lead where they say', async ({ page }) => {
  await page.goto('/');
  // Every place on the page that is linked to exists.
  const places = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  expect(new Set(places)).toEqual(new Set(['#main', '#day', '#timelapse', '#app']));
  for (const place of places) await expect(page.locator(place)).toHaveCount(1);

  for (const area of [
    page.getByRole('banner'),
    page.getByRole('main'),
    page.getByRole('contentinfo'),
  ]) {
    await expect(area.getByRole('link', { name: 'Try Accomplio' })).toHaveAttribute(
      'href',
      '/sign-in',
    );
  }
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'GitHub' }).first(),
  ).toHaveAttribute('href', 'https://github.com/Ali-Asjal/accomplio');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Latent' })).toHaveAttribute(
    'href',
    'https://trylatent.co/',
  );

  await page.getByRole('main').getByRole('link', { name: 'Try Accomplio' }).click();
  await expect(page).toHaveURL('/sign-in');
  await expect(page.getByRole('button', { name: 'Continue as guest' })).toBeVisible();
});

test('a goal typed in the first step is followed down the page', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('group', { name: 'New goal' })
    .getByRole('textbox', { name: 'Title' })
    .fill('Learn to sail');
  const card = page.getByRole('article', { name: 'The goal’s card' });
  await expect(card.getByRole('heading')).toHaveText('Learn to sail');
  await card.getByRole('textbox', { name: 'New milestone' }).fill('Book the course');
  await page.keyboard.press('Enter');
  await expect(card.getByText('1 of 4 milestones')).toBeVisible();

  // It waits beside the calendar until it is planned, from there or from its card.
  const waiting = page.getByRole('list', { name: 'Unscheduled milestones' });
  await expect(waiting).toContainText('Book the course');
  await card.getByRole('button', { name: 'Add to calendar: Book the course' }).click();
  await expect(card.getByText('Planned Wed 16 Dec, 08:00')).toBeVisible();
  await expect(card.getByRole('checkbox', { name: /^Book the course/ })).toBeFocused();
  await expect(waiting).not.toContainText('Book the course');
  await expect(
    page
      .getByRole('group', { name: 'Wednesday morning' })
      .getByRole('button', { name: /^Book the course/ }),
  ).toContainText('08:00 – 09:00');

  await expect(
    page.getByRole('group', { name: 'A focus session' }).getByText('Learn to sail'),
  ).toBeVisible();
  await expect(
    page.getByRole('group', { name: 'The studio' }).getByRole('textbox', { name: 'Tag' }),
  ).toHaveValue('Learn to sail');

  // Done in one place is done in both.
  await card.getByRole('checkbox', { name: /^Study chapters 1 to 5/ }).check();
  await expect(page.getByRole('status').filter({ hasText: '2 of 4 milestones' })).toBeVisible();
});

test('the morning can be planned with a pointer or the keyboard, and undone', async ({ page }) => {
  await page.goto('/');
  const morning = page.getByRole('group', { name: 'Wednesday morning' });
  const build = morning.getByRole('button', { name: /^Study chapters 1 to 5/ });
  await build.scrollIntoViewIfNeeded();
  await expect(build).toContainText('09:00 – 10:30');

  const box = await build.boundingBox();
  const hour = ((await morning.boundingBox())?.height ?? 0) / 6;
  const from = { x: (box?.x ?? 0) + 200, y: (box?.y ?? 0) + 30 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + hour, { steps: 5 });
  await page.mouse.up();
  await expect(build).toContainText('10:00 – 11:30');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(build).toContainText('09:00 – 10:30');

  await build.press('ArrowUp');
  await build.press('Shift+ArrowDown');
  await expect(build).toContainText('08:45 – 10:30');

  await page.getByRole('button', { name: 'Add to calendar: Make the slides' }).click();
  await expect(morning.getByRole('button', { name: /^Make the slides/ })).toContainText(
    '12:30 – 13:30',
  );
  // The button pressed is gone each time, so the focus goes where its milestone went.
  await expect(morning.getByRole('button', { name: /^Make the slides/ })).toBeFocused();
  await page.getByRole('button', { name: 'Undo' }).press('Enter');
  await expect(
    page.getByRole('button', { name: 'Add to calendar: Make the slides' }),
  ).toBeFocused();
});

test('the session is timed and recorded as it is in the app', async ({ page }) => {
  await page.goto('/');
  const session = page.getByRole('group', { name: 'A focus session' });
  const modes = page.getByRole('group', { name: 'Timer', exact: true });
  const timer = session.getByRole('timer');
  const camera = session.getByRole('img', { name: /^Camera preview/ });
  await expect(session.getByRole('heading')).toHaveText('Study chapters 1 to 5');
  await expect(session.getByText('Pass my final exams')).toBeVisible();
  await expect(timer).toHaveText(/^42:\d\d$/);
  await expect(session.getByText('Recording', { exact: true })).toBeVisible();
  await expect(camera).toBeVisible();

  // The camera goes off with a pause, and comes back with the work.
  await session.getByRole('button', { name: 'Pause' }).click();
  await expect(session.getByText('The camera is off while the session is paused.')).toBeVisible();
  await expect(camera).toBeHidden();
  const held = await timer.textContent();
  await page.waitForTimeout(1100);
  await expect(timer).toHaveText(held ?? '');
  await session.getByRole('button', { name: 'Resume' }).click();
  await expect(camera).toBeVisible();

  await modes.getByRole('button', { name: 'Countdown' }).click();
  await expect(timer).toHaveText(/^47:\d\d$/);
  await modes.getByRole('button', { name: 'Pomodoro' }).click();
  await expect(timer).toHaveText(/^07:\d\d$/);
  await expect(session.getByText(/round 2 · 42m focused/)).toBeVisible();
  await modes.getByRole('button', { name: 'Stopwatch' }).click();

  await session.getByRole('button', { name: 'Finish session' }).click();
  await expect(session.getByRole('heading', { name: 'Session finished' })).toBeVisible();
  await expect(session.getByText('42m', { exact: true })).toBeVisible();
  await expect(session.getByRole('progressbar', { name: 'Video progress' })).toBeVisible();
  await expect(session.getByRole('button', { name: 'Done' })).toBeFocused();
  await page.keyboard.press('Enter');

  // Asked before each session, so the camera is never on by habit.
  await expect(session.getByRole('heading', { name: 'How do you want to run it?' })).toBeFocused();
  await session.getByRole('button', { name: 'Start timer only' }).click();
  await expect(timer).toHaveText(/^00:\d\d$/);
  await expect(camera).toBeHidden();
  await expect(
    session.getByText(/^The camera is off\. Footage stays in this browser/),
  ).toBeVisible();
  await session.getByRole('button', { name: 'Record timelapse' }).click();
  await expect(camera).toBeVisible();
});

test('it never asks for a camera', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => {
      document.documentElement.dataset.askedForCamera = 'yes';
      return Promise.reject(new Error('Not here'));
    };
  });
  await page.goto('/');
  const session = page.getByRole('group', { name: 'A focus session' });
  await session.getByRole('button', { name: 'Turn camera off' }).click();
  await session.getByRole('button', { name: 'Record timelapse' }).click();
  await expect(session.getByRole('img', { name: /^Camera preview/ })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-asked-for-camera', 'yes');
});

test('the studio edits its clip as the app does', async ({ page }) => {
  await page.goto('/');
  const studio = page.getByRole('group', { name: 'The studio' });
  const clip = studio.getByRole('img', { name: /^Timelapse of/ });
  const tab = (name: string) => studio.getByRole('tab', { name }).click();
  // These tests ask for less motion, so the clip waits to be played.
  const position = studio.getByRole('slider', { name: 'Position' });
  await position.scrollIntoViewIfNeeded();
  const start = await position.inputValue();
  await page.waitForTimeout(500);
  await expect(position).toHaveValue(start);
  await studio.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(position).not.toHaveValue(start);
  await studio.getByRole('button', { name: 'Pause', exact: true }).click();

  await tab('Ratio');
  for (const [name, ratio] of [
    ['Square 1:1', 1],
    ['Portrait 9:16', 9 / 16],
  ] as const) {
    await studio.getByRole('button', { name }).click();
    await expect
      .poll(async () => {
        const box = await clip.boundingBox();
        return box ? box.width / box.height : 0;
      })
      .toBeCloseTo(ratio, 1);
  }
  await expect(studio.getByRole('slider', { name: 'Crop position' })).toBeVisible();

  await tab('Speed');
  await studio.getByRole('slider', { name: 'Speed' }).fill('2');
  await expect(studio.getByText('0:15 · 1080p')).toBeVisible();
  await tab('Trim');
  await studio.getByRole('slider', { name: 'Start of the clip' }).press('PageUp');
  await expect(studio.getByText('Keep 0:29 of 0:30')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await studio.getByRole('button', { name: 'Download' }).click();
  await expect(studio.getByRole('progressbar', { name: 'Download progress' })).toBeVisible();
  await expect(studio.getByText(/so there is nothing to save/)).toBeVisible();
  await studio.getByRole('button', { name: 'Revert' }).click();
  await expect(studio.getByText('0:30 · 1080p')).toBeVisible();
  await expect(studio.getByRole('button', { name: 'Revert' })).toBeDisabled();
});

test('a theme chosen here changes the pictures, and is kept for the app', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const week = page.getByRole('img', { name: /^A week in Accomplio/ });
  // One of the three shows. The others are never fetched.
  await expect(week).toHaveCount(1);
  await expect(week).toHaveAttribute('src', /week-dark/);

  for (const [name, value] of [
    ['Light', 'light'],
    ['Grey', 'grey'],
  ] as const) {
    await theme(page).getByRole('button', { name }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', value);
    await expect(week).toHaveAttribute('src', new RegExp(`week-${value}`));
    expect((await new AxeBuilder({ page }).analyze()).violations, name).toEqual([]);
  }

  await page.goto('/sign-in');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'grey');
});

/** That a picture of the app shows, and has arrived. */
async function showsPicture(window: Locator, name: RegExp) {
  const picture = window.getByRole('img', { name });
  // It isn't asked for before it is near.
  await picture.scrollIntoViewIfNeeded();
  await expect(picture).toBeVisible();
  await expect
    .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
}

test('the finished sessions change view with the buttons in the picture', async ({ page }) => {
  await page.goto('/');
  const window = page.getByRole('group', { name: 'Finished sessions in Accomplio' });
  await showsPicture(window, /^The gallery of finished sessions/);
  // One of each, where the app has them: at the top on the right, inside the picture.
  const stats = window.getByRole('button', { name: 'Stats' });
  await expect(stats).toHaveCount(1);
  const [frame, box] = [await window.boundingBox(), await stats.boundingBox()];
  expect((box?.y ?? 0) - (frame?.y ?? 0)).toBeLessThan(40);
  await stats.click();
  await showsPicture(window, /^Stats for December/);
  await window.getByRole('button', { name: 'Gallery' }).press('Enter');
  await showsPicture(window, /^The gallery of finished sessions/);

  // Nothing else in it answers. The tour below is for that.
  const live = window.locator('button:visible:not([inert] *)');
  await expect(live).toHaveCount(2);
  const foot = await window.boundingBox();
  await page.mouse.click(
    (foot?.x ?? 0) + (foot?.width ?? 0) * 0.6,
    (foot?.y ?? 0) + (foot?.height ?? 0) - 15,
  );
  await expect(window.getByRole('heading')).toHaveCount(0);
  await expect(window.locator('[data-raised="true"]')).toHaveCount(0);
});

test('each part of the app can be reached by its name and from inside the picture', async ({
  page,
}) => {
  await page.goto('/');
  const names = page.getByRole('group', { name: 'Places in the app' });
  const window = page.getByRole('group', { name: 'Accomplio, to look around in' });
  const pictures = [
    ['Calendar', /^December in the calendar/],
    ['Goals', /^Goals as a list/],
    ['Sessions', /^The gallery of finished sessions/],
    ['Home', /^Home on a Wednesday/],
  ] as const;
  for (const from of [names, window]) {
    for (const [name, picture] of pictures) {
      await from.getByRole('button', { name, exact: true }).click();
      await showsPicture(window, picture);
      await expect(names.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true');
    }
  }
});

test('the dock in the picture runs a session', async ({ page }) => {
  await page.goto('/');
  const window = page.getByRole('group', { name: 'Accomplio, to look around in' });
  const dock = window.getByRole('region', { name: 'Focus session' });
  await dock.getByRole('button', { name: /session controls/i }).click();
  await expect(dock).toContainText('Focused today: 1h 18m of 3h planned');
  await dock.getByRole('button', { name: 'Start session', exact: true }).click();
  await expect(window.getByRole('heading', { name: 'Start a session' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(window.getByRole('heading')).toHaveCount(0);
  await expect(dock.getByRole('button', { name: 'Start session', exact: true })).toBeFocused();

  await page.keyboard.press('Enter');
  await window.getByRole('textbox', { name: /^What are you working on/ }).fill('Tie a bowline');
  await window.getByRole('button', { name: 'Start with recording' }).click();
  const running = window.getByRole('group', { name: 'Running session' });
  await expect(running.getByRole('heading')).toHaveText('Tie a bowline');
  await expect(running.getByRole('img', { name: /^Camera preview/ })).toBeVisible();
  await expect(running.getByText(/^[2-9] frames saved/)).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Put away, it goes on in the dock while the rest of the app is looked at.
  await running.getByRole('button', { name: 'Minimise' }).click();
  await window.getByRole('button', { name: 'Goals', exact: true }).click();
  await showsPicture(window, /^Goals as a list/);
  await dock.getByRole('button', { name: /session controls/i }).click();
  await dock.getByRole('button', { name: /^Return to session, running/ }).click();
  await running.getByRole('button', { name: 'Finish session' }).click();
  await expect(window.getByRole('heading', { name: 'Session finished' })).toBeVisible();
  await window.getByRole('button', { name: 'Done' }).click();
  await expect(dock.getByRole('button', { name: 'Start session', exact: true })).toBeFocused();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the menu opens, leads down the page and closes', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Menu' });
    const menu = page.getByRole('navigation', { name: 'Site menu' });
    await expect(menu).toBeHidden();
    await button.tap();
    await expect(menu).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();

    await button.tap();
    await menu.getByRole('link', { name: 'Timelapses' }).tap();
    await expect(menu).toBeHidden();
    await expect(page.getByRole('heading', { name: 'See the work you put in' })).toBeInViewport();
  });

  test('a tap plans a milestone', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('list', { name: 'Unscheduled milestones' })
      .getByRole('button', { name: 'Add to calendar: Take a practice test' })
      .tap();
    await expect(
      page
        .getByRole('group', { name: 'Wednesday morning' })
        .getByRole('button', { name: /^Take a practice test/ }),
    ).toContainText('08:00 – 09:00');
  });

  test('the bar in the picture leads around the app', async ({ page }) => {
    await page.goto('/');
    const window = page.getByRole('group', { name: 'Accomplio, to look around in' });
    await window.getByRole('button', { name: 'Sessions', exact: true }).tap();
    await showsPicture(window, /^The gallery of finished sessions/);
    await window.getByRole('button', { name: 'Stats' }).tap();
    await showsPicture(window, /^Stats for December/);
    await window.getByRole('button', { name: /^Start/ }).tap();
    await window.getByRole('button', { name: 'Start timer only' }).tap();
    await expect(window.getByRole('timer')).toHaveText(/^00:\d\d$/);
  });
});
