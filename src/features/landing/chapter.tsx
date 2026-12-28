import type { ReactNode } from 'react';
import { cn } from '@/components/ui/cn';

type ChapterProps = {
  id?: string;
  time: string;
  title: string;
  /** What this part of the day is, under its title. */
  text: ReactNode;
  /** For the part that nothing else has: its title is as large as those of the page's sections. */
  featured?: boolean;
  children: ReactNode;
  className?: string;
};

/** One hour of the day the page follows: its time on the rail, and its line across the page. */
export function Chapter({
  id,
  time,
  title,
  text,
  featured = false,
  children,
  className,
}: Readonly<ChapterProps>) {
  return (
    <article
      id={id}
      className={cn('relative pt-16 pb-24 sm:pt-20 sm:pb-36', featured && 'sm:pt-28', className)}
    >
      <span
        aria-hidden
        className="landing-hour absolute top-0 left-0 h-px w-screen origin-left bg-border lg:-left-5"
      />
      <p className="mb-4 text-sm font-medium text-muted-foreground tabular-nums lg:absolute lg:top-0 lg:-left-26 lg:mb-0 lg:w-18 lg:-translate-y-1/2 lg:text-right">
        {time}
      </p>
      <header
        className={cn(
          'grid gap-x-16 gap-y-5 lg:items-end',
          featured
            ? 'gap-y-8 xl:grid-cols-[auto_minmax(20rem,30rem)] xl:justify-between'
            : 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
        )}
      >
        <h3
          className={
            featured
              ? 'editorial text-[clamp(3rem,8vw,7.5rem)] leading-[0.92]! tracking-[-0.03em] text-balance'
              : 'max-w-[16ch] text-[clamp(2.25rem,5.2vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.045em] text-balance'
          }
        >
          {title}
        </h3>
        <div className="flex max-w-[34rem] flex-col gap-4 text-lg leading-relaxed text-pretty text-muted-foreground">
          {text}
        </div>
      </header>
      {children}
    </article>
  );
}
