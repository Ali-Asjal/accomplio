import { pictures } from './pictures';
import { ThemePicker } from './theme-picker';
import { Tour } from './tour';

/** The app to click around in, in whichever theme is chosen. */
export function AppTour() {
  return (
    <section
      id="app"
      aria-labelledby="app-title"
      className="mx-auto max-w-[90rem] px-5 pt-20 pb-32 sm:px-8 sm:pt-28 sm:pb-48 lg:px-12"
    >
      <div className="mb-10 grid gap-x-16 gap-y-5 sm:mb-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-end">
        <h2
          id="app-title"
          className="text-[clamp(2.25rem,5.2vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.045em] text-balance"
        >
          Take a look around
        </h2>
        <p className="max-w-[34rem] text-lg leading-relaxed text-pretty text-muted-foreground">
          These are real screens from the app, filled with sample data. Move between them, or start
          a session from the dock at the bottom.
        </p>
      </div>
      <Tour pictures={pictures} />
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-sm text-muted-foreground">
        <p>It comes in three themes, and so does this page.</p>
        <ThemePicker />
      </div>
    </section>
  );
}
