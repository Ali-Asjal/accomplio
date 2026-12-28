'use client';

import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { moveTrim, type Trim } from '@/domain/timelapse/edit';
import { drawFilmstrip } from '@/media/render/filmstrip';
import type { Playback } from '@/media/render/player';
import { formatClip } from './format';
import { usePlayerState } from './preview';

type TrimTabProps = {
  player: Playback;
  /** The clip's frames side by side, filling the strip. */
  filmstrip: ReactNode;
  trim: Trim;
  clipMs: number;
  onChange: (trim: Trim) => void;
};

const percent = (share: number) => `${String(share * 100)}%`;

/** Evenly spaced frames of a clip. */
export function Filmstrip({ url }: Readonly<{ url: string }>) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const stop = new AbortController();
    const { width, height } = element.getBoundingClientRect();
    element.width = Math.round(width * window.devicePixelRatio);
    element.height = Math.round(height * window.devicePixelRatio);
    void drawFilmstrip(element, url, stop.signal);
    return () => {
      stop.abort();
    };
  }, [url]);
  return <canvas ref={canvas} aria-hidden className="size-full" />;
}

export function TrimTab({ player, filmstrip, trim, clipMs, onChange }: Readonly<TrimTabProps>) {
  const strip = useRef<HTMLDivElement>(null);
  const resume = useRef(false);

  /** Moves an end and shows the frame it now rests on. */
  function move(edge: keyof Trim, to: number) {
    const next = moveTrim(trim, edge, to, clipMs);
    onChange(next);
    player.seek(next[edge]);
  }

  function shareAt(event: PointerEvent) {
    const box = strip.current?.getBoundingClientRect();
    return box ? (event.clientX - box.left) / box.width : 0;
  }

  function onKeyDown(event: KeyboardEvent, edge: keyof Trim) {
    const steps: Partial<Record<string, number>> = {
      ArrowLeft: -100,
      ArrowDown: -100,
      ArrowRight: 100,
      ArrowUp: 100,
      PageDown: -1000,
      PageUp: 1000,
      Home: -clipMs,
      End: clipMs,
    };
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    move(edge, trim[edge] + step / clipMs);
  }

  return (
    <div className="my-auto flex flex-col gap-3">
      <div ref={strip} className="relative mx-3 h-16 select-none">
        <div
          aria-hidden
          className="size-full cursor-pointer overflow-hidden rounded-lg bg-muted"
          onPointerDown={(event) => {
            player.seek(shareAt(event));
          }}
        >
          {filmstrip}
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 rounded-l-lg bg-raised/75"
          style={{ width: percent(trim.start) }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 rounded-r-lg bg-raised/75"
          style={{ width: percent(1 - trim.end) }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 border-y-3 border-primary"
          style={{ left: percent(trim.start), right: percent(1 - trim.end) }}
        />
        <Playhead player={player} />
        {(['start', 'end'] as const).map((edge) => (
          <div
            key={edge}
            role="slider"
            tabIndex={0}
            aria-label={edge === 'start' ? 'Start of the clip' : 'End of the clip'}
            aria-valuemin={0}
            aria-valuemax={Math.round(clipMs)}
            aria-valuenow={Math.round(trim[edge] * clipMs)}
            aria-valuetext={formatClip(trim[edge] * clipMs)}
            className={`absolute inset-y-0 flex w-3 cursor-ew-resize touch-none items-center justify-center bg-primary before:absolute before:-inset-x-2 before:inset-y-0 ${
              edge === 'start' ? '-translate-x-full rounded-l-lg' : 'rounded-r-lg'
            }`}
            style={{ left: percent(trim[edge]) }}
            onKeyDown={(event) => {
              onKeyDown(event, edge);
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              resume.current = player.getState().playing;
              player.pause();
              player.seek(trim[edge]);
            }}
            onPointerMove={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                move(edge, shareAt(event));
              }
            }}
            onLostPointerCapture={() => {
              if (resume.current) player.play();
            }}
          >
            <span aria-hidden className="h-5 w-0.5 rounded-full bg-primary-foreground" />
          </div>
        ))}
      </div>
      <p className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
        <span>
          Keep{' '}
          <strong className="font-semibold text-foreground tabular-nums">
            {formatClip((trim.end - trim.start) * clipMs)}
          </strong>{' '}
          of <span className="tabular-nums">{formatClip(clipMs)}</span>
        </span>
        <span>Drag the handles to trim</span>
      </p>
    </div>
  );
}

function Playhead({ player }: Readonly<{ player: Playback }>) {
  const { position } = usePlayerState(player);
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_3px_rgb(0_0_0/0.8)]"
      style={{ left: percent(position) }}
    />
  );
}
