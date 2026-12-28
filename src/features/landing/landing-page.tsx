import { AppTour } from './app-tour';
import { Closing, SiteFooter } from './closing';
import { Day } from './day';
import { entryFor } from './entry';
import { Hero } from './hero';
import { SiteHeader } from './site-header';
import { Thread } from './thread';
import './landing.css';

/** The site's front page. Nothing on it asks another site for anything, or says who is reading. */
export function LandingPage({ signedIn }: Readonly<{ signedIn: boolean }>) {
  const entry = entryFor(signedIn);
  return (
    <div className="landing">
      <a
        href="#main"
        className="fixed top-3 left-3 z-50 -translate-y-20 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:translate-y-0"
      >
        Skip to the page
      </a>
      <SiteHeader entry={entry} />
      <main id="main" className="@container">
        <Hero entry={entry} />
        <Thread />
        <Day />
        <AppTour />
        <Closing />
      </main>
      <SiteFooter entry={entry} />
    </div>
  );
}
