/**
 * Makes the picture shown when a link to the site is shared. It is a file and not made as it is asked
 * for, because the tool that would make it can't read the app's fonts or its pictures.
 */
import type { Browser } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { logoGlyph, logoViewBox } from '../../src/domain/brand.ts';

const root = join(import.meta.dirname, '../..');

const embed = async (path: string, type: string) =>
  `data:${type};base64,${(await readFile(join(root, path))).toString('base64')}`;

export async function takeShareImage(browser: Browser) {
  const [serif, sans, week] = await Promise.all([
    embed('public/fonts/instrument-serif-5.3.1.woff2', 'font/woff2'),
    embed('public/fonts/satoshi-variable-1.woff2', 'font/woff2'),
    embed('src/features/landing/screens/week-dark.webp', 'image/webp'),
  ]);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`
    <style>
      @font-face { font-family: Display; src: url(${serif}) }
      @font-face { font-family: Text; src: url(${sans}); font-weight: 300 900 }
      body { margin: 0; height: 630px; overflow: hidden; position: relative; background: #000; color: #f8f4ea }
      header { position: absolute; top: 44px; left: 64px; display: flex; align-items: center; gap: 16px; font: 38px Display }
      header svg { width: 56px }
      h1 { position: absolute; top: 118px; left: 60px; margin: 0; font: 400 118px/1 Display; letter-spacing: -0.025em; white-space: nowrap }
      h1 i { display: inline-block; width: 21px; height: 21px; margin-left: 24px; background: #ffc709; transform: translateY(-12px) rotate(45deg) }
      p { position: absolute; top: 254px; left: 64px; margin: 0; font: 500 28px Text; color: #b9b3a7 }
      img { position: absolute; top: 324px; left: 64px; width: 1072px; border: 1px solid #5c4a10; border-top-color: #ffc709; border-radius: 16px }
    </style>
    <header>
      <svg viewBox="${logoViewBox}">
        <rect x="211" y="209" width="832" height="832" rx="225" fill="#050505" stroke="#ffcb05" stroke-width="24" />
        <path d="${logoGlyph}" fill="#ffc709" />
      </svg>
      Accomplio
    </header>
    <h1>Spend the day on purpose<i></i></h1>
    <p>Goals on a calendar, focus sessions, and private timelapses of the work.</p>
    <img src="${week}" />`);
  await page.evaluate(() => document.fonts.ready);
  await sharp(await page.screenshot())
    .png({ palette: true, quality: 95 })
    .toFile(join(root, 'src/app/opengraph-image.png'));
  await page.close();
  console.log('share');
}
