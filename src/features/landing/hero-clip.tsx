'use client';

import { useEffect, useState } from 'react';
import { useMediaQuery } from '@/components/layout/browser-state';
import { uneditedFor } from '@/domain/timelapse/edit';
import { Clip, extrasFor } from './clip';

/** The whole morning in under five seconds, at twelve or so pictures a second. */
const pictures = 60;
const everyMs = 80;

// The sticker that can still be read this small.
const edit = { ...uneditedFor('9:16'), sticker: 'duration', timer: 'clock' } as const;
const extras = extrasFor('');

/** A morning's timelapse, which plays through once as the page opens and rests at its end. */
export function HeroClip({ className }: Readonly<{ className: string }>) {
  const [shown, setShown] = useState(0);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)', false);
  const done = shown >= pictures;

  useEffect(() => {
    if (still || done) return;
    const timer = setInterval(() => {
      setShown((now) => now + 1);
    }, everyMs);
    return () => {
      clearInterval(timer);
    };
  }, [still, done]);

  return (
    <Clip
      position={still ? 1 : Math.min(shown / pictures, 1)}
      edit={edit}
      extras={extras}
      label="A timelapse of that morning’s session, cut tall, with the time at the top and a sticker at the bottom."
      className={className}
    />
  );
}
