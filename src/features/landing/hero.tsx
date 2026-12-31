import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Diamond } from './diamond';
import type { Entry } from './entry';
import { HeroClip } from './hero-clip';
import { dayPhone, week } from './screens';
import { Shot } from './shot';

export function Hero({ entry }: Readonly<{ entry: Entry }>) {
  return (
    <section
      aria-labelledby="hero-title"
      className="mx-auto max-w-[90rem] px-5 pt-28 sm:px-8 sm:pt-32 lg:px-12 lg:pt-36"
    >
      <div className="grid gap-8 lg:grid-cols-[auto_minmax(18rem,24rem)] lg:items-end lg:justify-between lg:gap-12">
        <h1
          id="hero-title"
          className="landing-headline editorial text-[clamp(3.6rem,13.2vw,8.4rem)] leading-[0.88]! tracking-[-0.035em] whitespace-nowrap lg:text-[clamp(7.25rem,21vw-6.9rem,13rem)]"
        >
          <span className="block overflow-hidden pb-[0.14em]">
            <span className="block">Spend the day</span>
          </span>{' '}
          <span className="-mt-[0.14em] block overflow-hidden pb-[0.2em]">
            <span className="block">
              on purpose
              <Diamond className="landing-stop ml-[0.07em] size-[0.17em]" />
            </span>
          </span>
        </h1>

        <div className="flex max-w-[37rem] flex-col gap-7 lg:pb-7">
          <p className="text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl sm:leading-relaxed lg:text-lg lg:leading-relaxed">
            Plan your goals on a calendar, work on them in focus sessions, and turn on the camera
            when you want a timelapse of the work. Recordings stay in your browser.
          </p>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <Button asChild className="h-12 rounded-full px-7 text-base pointer-coarse:h-12">
                <Link href={entry.href}>{entry.label}</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-full px-6 text-base pointer-coarse:h-12"
              >
                <a href="#day">See how it works</a>
              </Button>
            </div>
            {entry.href === '/sign-in' && (
              <p className="text-sm text-muted-foreground">
                No account needed. Guests start with a sample week.
              </p>
            )}
          </div>
        </div>
      </div>

      <figure className="landing-window relative mx-auto mt-14 max-w-[24rem] sm:mt-16 sm:max-w-none lg:mt-12">
        <div className="relative overflow-hidden rounded-2xl border bg-background shadow-float sm:rounded-3xl">
          <Shot
            urgent
            screen={week}
            phone={dayPhone}
            alt="A week in Accomplio’s calendar, with blocks coloured by goal. Monday to Wednesday show how long was worked in each morning’s block, and a red line marks the time."
            sizes="(max-width: 90rem) 94vw, 84rem"
          />
          <span aria-hidden className="landing-lit absolute inset-x-0 top-0" />
        </div>
        {/* What came of the block it stands beside. */}
        <HeroClip className="absolute -right-2 -bottom-10 w-32 rounded-xl shadow-float ring-1 ring-white/15 sm:-top-10 sm:right-[2.5%] sm:bottom-auto sm:w-[clamp(8.5rem,15%,13rem)] sm:rounded-2xl" />
      </figure>
    </section>
  );
}
