import { useId } from 'react';
import { cn } from './cn';

/** One side to the other: up from the bottom edge in an S, over a shallow dome, and down again. */
export const bell = 'M0 100C15 100 13 8 29 3 40 0 60 0 71 3 87 8 85 100 100 100';
/** For phones, where the dome needs nearly all of the width. */
export const wideBell = 'M0 100C2.5 100 1 10 6 3 20 0 80 0 94 3 99 10 97.5 100 100 100';

/** The dome's outline, stretched to fit, with a light along its top that fades into the edge. */
export function Dome({
  path,
  lit = false,
  className,
}: Readonly<{ path: string; lit?: boolean; className: string }>) {
  const light = useId();
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn(
        'absolute inset-0 size-full overflow-visible transition-[filter] duration-300 motion-reduce:transition-none',
        // While it is down it glows a little, so that it isn't missed.
        lit
          ? 'drop-shadow-[0_-3px_14px_color-mix(in_oklab,var(--primary)_45%,transparent)]'
          : 'drop-shadow-[0_-6px_18px_light-dark(rgb(70_54_14/0.14),rgb(0_0_0/0.6))]',
        className,
      )}
    >
      <linearGradient id={light} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="var(--primary)" stopOpacity="0" />
        <stop offset="0.3" stopColor="var(--primary)" stopOpacity={lit ? 1 : 0.8} />
        <stop offset="0.7" stopColor="var(--primary)" stopOpacity={lit ? 1 : 0.8} />
        <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
      </linearGradient>
      {/* Only the shape itself is pointed at, not the empty corners beside it. */}
      <path
        d={`${path}Z`}
        className={cn(
          'pointer-events-auto transition-[fill] duration-300 motion-reduce:transition-none',
          lit
            ? 'fill-[color-mix(in_oklab,var(--primary)_16%,var(--background))]'
            : 'fill-background',
        )}
      />
      <path
        d={path}
        fill="none"
        stroke={`url(#${light})`}
        strokeWidth={lit ? 2 : 1.5}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
