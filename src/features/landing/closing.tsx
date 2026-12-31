import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { bell, Dome, wideBell } from '@/components/ui/dome';
import { Logo } from '@/components/ui/logo';
import type { Entry } from './entry';
import { issues, latent, repository } from './links';

const linkClasses =
  'rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline';

/** The last word. The button that answers it is on the dock below. */
export function Closing() {
  return (
    <section
      aria-labelledby="closing-title"
      className="mx-auto flex max-w-[90rem] flex-col items-center px-5 pt-10 text-center sm:px-8 lg:px-12"
    >
      <h2
        id="closing-title"
        className="editorial max-w-[12ch] text-[clamp(3.5rem,11vw,11rem)] leading-[0.9]! tracking-[-0.035em] text-balance"
      >
        What is the next hour for?
      </h2>
      <p className="mt-8 max-w-[32rem] text-lg leading-relaxed text-pretty text-muted-foreground">
        Plan it, work on it, and see what you got done.
      </p>
    </section>
  );
}

/** The app's own dock, grown to hold the foot of the page. */
export function SiteFooter({ entry }: Readonly<{ entry: Entry }>) {
  const isNew = entry.href === '/sign-in';
  return (
    <footer className="overflow-hidden pt-20 sm:pt-28">
      <div className="landing-rise relative">
        {/* Wider than the page, so that its sides come down outside the links at its foot. */}
        <div aria-hidden className="absolute inset-y-0 -inset-x-[12%] sm:-inset-x-[22%]">
          <Dome path={wideBell} className="sm:hidden" />
          <Dome path={bell} className="max-sm:hidden" />
        </div>
        <div className="relative flex flex-col items-center px-5 pt-14 text-center sm:pt-20">
          <Button asChild className="h-14 rounded-full px-10 text-lg pointer-coarse:h-14">
            <Link href={entry.href}>{entry.label}</Link>
          </Button>
          {isNew && (
            <p className="mt-4 text-sm text-muted-foreground">
              Start as a guest, or sign in to keep your work.
            </p>
          )}
          <div className="mt-24 flex w-full max-w-[90rem] flex-col items-center gap-x-8 gap-y-6 text-sm sm:mt-32 lg:flex-row lg:justify-between lg:px-7">
            <p className="flex items-center gap-2.5">
              <span aria-hidden>
                <Logo className="size-7" line={22} />
              </span>
              <span className="editorial text-xl">Accomplio</span>
            </p>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap justify-center gap-x-7 gap-y-3">
                {isNew && (
                  <li>
                    <Link href="/sign-in" className={linkClasses}>
                      Sign in
                    </Link>
                  </li>
                )}
                <li>
                  <Link href="/privacy" className={linkClasses}>
                    Privacy
                  </Link>
                </li>
                <li>
                  <a href={repository} rel="noreferrer" className={linkClasses}>
                    Source on GitHub
                  </a>
                </li>
                <li>
                  <a href={issues} rel="noreferrer" className={linkClasses}>
                    Contact and problems
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <p className="mt-10 max-w-[44rem] pb-[max(2rem,env(safe-area-inset-bottom))] text-xs leading-relaxed text-pretty text-muted-foreground">
            Camera-based timelapse recording and aspects of its UI presentation were inspired by{' '}
            <a
              href={latent}
              rel="noreferrer"
              className="rounded-sm underline underline-offset-2 transition-colors hover:text-foreground"
            >
              Latent
            </a>
            , an iOS focus-timelapse app. Accomplio is independently developed and is not affiliated
            with or endorsed by Latent.
          </p>
        </div>
      </div>
    </footer>
  );
}
