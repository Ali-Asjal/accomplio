'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/components/ui/cn';
import type { Edit } from '@/domain/timelapse/edit';
import { videoFps, videoSize } from '@/domain/timelapse/timelapse';
import { drawExtras } from '@/media/render/draw';
import { loadPageFonts } from '@/media/render/fonts';
import type { Extras } from '@/media/render/renderer';
import { DeskScene, sceneFrames } from './desk-scene';

/** The session it is of: from 09:04, for 1h 18m. */
const startSecond = (9 * 60 + 4) * 60;
const workedMs = 78 * 60_000;
/** The longest that the app makes one, which is what a quarter of an hour and more comes to. */
export const clipMs = 30_000;
export const clipFrames = (clipMs / 1000) * videoFps;

const moments = Array.from({ length: clipFrames }, (_, index) => {
  const focusedMs = (workedMs * index) / (clipFrames - 1);
  return { focusedMs, second: startSecond + Math.floor(focusedMs / 1000) };
});

/** What stickers and timers say on it. */
export const extrasFor = (tag: string): Extras => ({
  words: { tag, duration: '1h 18m', date: 'Wed 16 Dec · 09:04' },
  moments,
  totalMs: workedMs,
  clock: '24',
});

/** The drawing's own shape. */
const wide = 16 / 9;

type ClipProps = {
  /** How far through it is, from 0 to 1. */
  position: number;
  edit: Pick<Edit, 'aspectRatio' | 'sticker' | 'timer' | 'focus'>;
  extras: Extras;
  label: string;
  className?: string;
};

/** One frame of a timelapse: drawn footage, under the app's own stickers and timers. */
export function Clip({ position, edit, extras, label, className }: Readonly<ClipProps>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const { aspectRatio, sticker, timer, focus } = edit;
  const { width, height } = videoSize(aspectRatio, 1920, 1080);
  const frame = Math.round(position * (clipFrames - 1));
  /** How many times wider the drawing is than what shows of it. */
  const spare = wide / (width / height);

  useEffect(() => {
    let gone = false;
    void loadPageFonts().then(() => {
      if (!gone) setFontsReady(true);
    });
    return () => {
      gone = true;
    };
  }, []);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context || !fontsReady) return;
    context.clearRect(0, 0, width, height);
    drawExtras(context, width, height, { sticker, timer }, extras, frame);
  }, [frame, sticker, timer, extras, width, height, fontsReady]);

  return (
    <div
      role="img"
      aria-label={label}
      className={cn('relative overflow-hidden bg-black', className)}
      style={{ aspectRatio: aspectRatio.replace(':', ' / ') }}
    >
      <span
        className="absolute inset-y-0 block"
        style={{
          width: `${String(spare * 100)}%`,
          left: `${String((1 - spare) * focus.x * 100)}%`,
        }}
      >
        <DeskScene frame={Math.round(position * (sceneFrames - 1))} />
      </span>
      <canvas ref={canvas} width={width} height={height} className="absolute inset-0 size-full" />
    </div>
  );
}
