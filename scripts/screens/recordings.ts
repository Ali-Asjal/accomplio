/**
 * Real recordings to show in the gallery. The camera is the scene drawn for the landing page, so
 * nobody's own footage is needed. The app records it and makes the clip as it would any.
 */
import {
  chromium,
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test';
import { mkdtemp, open, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { site, timeZone, withDatabase } from './account.ts';

/** Stills of the scene, for the sessions in the gallery to have different ones. */
const pictures = 40;
/** Enough for the app to make a clip of, which the other sessions then get a copy of. */
const recordedFrames = 3;

/** Writes the scene from start to end as a film for Chrome to use as a camera, and returns it. */
async function filmScene(browser: Browser, file: string) {
  const context = await browser.newContext({
    viewport: { width: 1660, height: 1000 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto(site, { waitUntil: 'networkidle' });
  const scene = page.getByRole('img', { name: /^Timelapse of/ });
  const position = page.getByRole('slider', { name: 'Position' });
  const last = Number(await position.getAttribute('max'));
  // Only the scene, without a clock or a sticker.
  await page.getByRole('button', { name: 'Revert' }).click();
  await page.addStyleTag({
    content: 'canvas, header { visibility: hidden } [role="img"] { border-radius: 0 !important }',
  });
  await scene.scrollIntoViewIfNeeded();
  const film = await open(file, 'w');
  const taken: Buffer[] = [];
  try {
    for (let index = 0; index < pictures; index += 1) {
      await position.fill(String(Math.round((index / (pictures - 1)) * last)));
      const picture = await sharp(await scene.screenshot())
        .resize(1280, 720, { fit: 'cover' })
        .jpeg({ quality: 88 })
        .toBuffer();
      taken.push(picture);
      // Chrome plays these at 30 pictures a second.
      for (let copy = 0; copy < 30; copy += 1) await film.write(picture);
    }
  } finally {
    await film.close();
  }
  await context.close();
  return taken;
}

const inStore = (page: Page, store: 'frames' | 'renders') =>
  page.evaluate(
    (name) =>
      new Promise<number>((resolve, reject) => {
        const opening = indexedDB.open('accomplio-media');
        opening.onerror = () => {
          reject(new Error('Could not open'));
        };
        opening.onsuccess = () => {
          const count = opening.result.transaction(name).objectStore(name).count();
          count.onsuccess = () => {
            opening.result.close();
            resolve(count.result);
          };
        };
      }),
    store,
  );

async function until(isDone: () => Promise<boolean>, seconds: number) {
  const end = Date.now() + seconds * 1000;
  while (!(await isDone())) {
    if (Date.now() > end) throw new Error(`Not done after ${String(seconds)} seconds.`);
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}

/** Takes the short recording out of the account, whose sample sessions are the ones to show. */
const forget = (sessionId: string) =>
  withDatabase(async (database) => {
    await database.query(`delete from "FocusSession" where "id" = $1`, [sessionId]);
  });

/** Records the scene in the app, in a browser of its own that has it for a camera. */
export async function recordScene(
  browser: Browser,
  account: BrowserContextOptions['storageState'],
) {
  const folder = await mkdtemp(join(tmpdir(), 'accomplio-scene-'));
  const film = join(folder, 'scene.mjpeg');
  const stills = await filmScene(browser, film);
  const recorder = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-video-capture=${film}`,
      // Chrome's separate capture process crashes on the fake camera on Windows.
      '--enable-features=RunVideoCaptureServiceInBrowserProcess',
    ],
  });
  const close = async () => {
    await recorder.close();
    await rm(folder, { recursive: true, force: true });
  };
  try {
    const context = await recorder.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      timezoneId: timeZone,
      locale: 'en-GB',
      reducedMotion: 'reduce',
      permissions: ['camera'],
      storageState: account,
    });
    context.setDefaultTimeout(15_000);
    const page = await context.newPage();
    await page.goto(`${site}/home`, { waitUntil: 'networkidle' });
    const dock = page.getByRole('region', { name: 'Focus session' });
    await dock.getByRole('button', { name: /session controls/i }).click();
    await dock.getByRole('button', { name: 'Start session' }).click();
    await page.getByRole('button', { name: 'Start with recording' }).click();
    await until(async () => (await inStore(page, 'frames')) >= recordedFrames, 20);
    await page.getByRole('button', { name: 'Finish session' }).click();
    await until(async () => (await inStore(page, 'renders')) === 1, 40);
    const response = await page.request.get(`${site}/api/v1/sessions`);
    const { sessions } = (await response.json()) as {
      sessions: { id: string; startedAt: string }[];
    };
    const [latest] = sessions.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    if (!latest) throw new Error('The recording was not saved.');
    await page.close();
    return { context, sessionId: latest.id, stills, close };
  } catch (error) {
    await close();
    throw error;
  }
}

/** Which of the sessions in the gallery were recorded. Nobody records them all. */
const recorded = (index: number) => ![1, 4, 6, 9, 12].includes(index);
/** How many pictures a clip has once it is as long as they get, which takes a quarter of an hour. */
const longest = 900;

/** Gives the sample sessions a copy of the recording, each with a still of its own for a picture. */
export async function fillGallery(
  context: BrowserContext,
  { sessionId, stills }: { sessionId: string; stills: readonly Buffer[] },
) {
  const page = await context.newPage();
  await page.goto(`${site}/sessions`, { waitUntil: 'networkidle' });
  const response = await page.request.get(`${site}/api/v1/sessions`);
  const { sessions } = (await response.json()) as { sessions: { id: string; startedAt: string }[] };
  const clips = sessions
    .filter(({ id }) => id !== sessionId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .flatMap(({ id }, index) => {
      const still = stills[(index * 11 + stills.length - 4) % stills.length];
      return recorded(index) && still ? [{ id, poster: still.toString('base64') }] : [];
    });
  await page.evaluate(
    ({ all, frames }) =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open('accomplio-media');
        opening.onsuccess = () => {
          const change = opening.result.transaction(['captures', 'renders'], 'readwrite');
          const captures = change.objectStore('captures');
          const renders = change.objectStore('renders');
          const capture = captures.getAll() as IDBRequest<Record<string, unknown>[]>;
          const render = renders.getAll() as IDBRequest<Record<string, unknown>[]>;
          render.onsuccess = () => {
            const [firstRender] = render.result;
            renders.clear();
            for (const { id, poster } of all) {
              const bytes = Uint8Array.from(atob(poster), (letter) => letter.charCodeAt(0));
              captures.put({ ...capture.result[0], sessionId: id });
              renders.put({
                ...firstRender,
                id: `clip-${id}`,
                sessionId: id,
                times: Array.from({ length: frames }, (_, index) => index),
                poster: new Blob([bytes], { type: 'image/jpeg' }),
              });
            }
          };
          change.oncomplete = () => {
            opening.result.close();
            resolve();
          };
          change.onerror = () => {
            reject(new Error('Could not add the recordings'));
          };
        };
      }),
    { all: clips, frames: longest },
  );
  await page.close();
  // Only now: the app deletes the footage of a session that is gone.
  await forget(sessionId);
}
