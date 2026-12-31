// Drawn in the browser's copy of the code too, so that the page doesn't carry each still twice.
'use client';

import { ArrowRight } from 'lucide-react';
import { cn } from '@/components/ui/cn';
import { formatMinute } from '@/domain/schedule/blocks';
import { DeskScene, sceneFrames } from './desk-scene';

const stills = 6;
const startMinute = 9 * 60 + 4;
const workedMinutes = 78;

/**
 * What those come to by the app's own rules: a still a second for the first hour, then half of them
 * dropped and one every two seconds after that. No clip is longer than half a minute.
 */
const sums = ['1h 18m of work', '2,340 stills', 'a 30-second clip'];

/** How a session becomes a clip: some of its stills, and how many there were. */
export function Film() {
  return (
    <figure>
      <ol
        aria-label="Stills from the session"
        className="landing-bleed grid grid-cols-3 gap-[3px] overflow-hidden rounded-xl sm:grid-cols-6 lg:rounded-r-none"
      >
        {Array.from({ length: stills }, (_, index) => {
          const share = index / (stills - 1);
          return (
            <li key={index} className="relative aspect-[4/5] bg-black">
              <DeskScene frame={Math.round(share * (sceneFrames - 1))} />
              <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-1.5 py-0.5 text-xs text-white tabular-nums">
                {formatMinute(Math.round(startMinute + share * workedMinutes))}
              </span>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-6">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xl font-medium tracking-[-0.02em] sm:text-2xl">
          {sums.map((sum, index) => (
            <span
              key={sum}
              className={cn('flex items-center gap-4', index === 2 && 'text-highlight')}
            >
              {index > 0 && <ArrowRight aria-label="becomes" className="size-5 shrink-0" />}
              {sum}
            </span>
          ))}
        </p>
        <p className="mt-2 max-w-[38rem] text-pretty text-muted-foreground">
          Accomplio keeps one still a second, and spaces them out once a session passes an hour, so
          long sessions don’t fill your disk.
        </p>
      </figcaption>
    </figure>
  );
}
