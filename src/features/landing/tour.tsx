'use client';

import { useState } from 'react';
import { modes } from '@/components/layout/modes';
import { cn } from '@/components/ui/cn';
import { AppWindow, placeOf, screenOf, type Pictures, type Screen } from './app-window';

const texts: Record<(typeof modes)[number]['workspace'], string> = {
  home: 'What to do now, what comes after it, and the goals you are working towards.',
  calendar: 'A day, a week or a month, with events, tasks and deep work in one place.',
  goals: 'Each goal with its milestones, due dates and the time you have given it.',
  sessions: 'Every session you have finished, with its timelapse, and what they add up to.',
};

/** The app's four places, by name above the picture or by their icons in it. */
export function Tour({ pictures }: Readonly<{ pictures: Pictures }>) {
  const [screen, setScreen] = useState<Screen>('home');
  const place = placeOf(screen);
  return (
    <>
      <div
        role="group"
        aria-label="Places in the app"
        className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0"
      >
        {modes.map(({ workspace, label, Icon }) => (
          <button
            key={workspace}
            type="button"
            aria-pressed={place === workspace}
            className="group relative flex h-14 flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-md px-3 text-muted-foreground -outline-offset-2 transition-colors hover:text-foreground aria-pressed:text-foreground sm:text-lg"
            onClick={() => {
              setScreen(screenOf(workspace));
            }}
          >
            <Icon
              aria-hidden
              className="size-4.5 transition-colors group-aria-pressed:text-highlight max-sm:hidden"
            />
            {label}
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-0 bottom-0 h-0.5 scale-x-0 bg-primary transition-transform duration-300 motion-reduce:transition-none',
                place === workspace && 'scale-x-100',
              )}
            />
          </button>
        ))}
      </div>
      <p className="mt-6 mb-6 min-h-14 max-w-[40rem] text-pretty text-muted-foreground sm:min-h-0">
        {texts[place]}
      </p>
      <AppWindow
        label="Intent, to look around in"
        pictures={pictures}
        screen={screen}
        onScreen={setScreen}
      />
    </>
  );
}

/** The app open at the sessions it keeps. */
export function LookBack({ pictures }: Readonly<{ pictures: Pictures }>) {
  const [screen, setScreen] = useState<Screen>('gallery');
  return (
    <AppWindow
      label="Finished sessions in Intent"
      pictures={pictures}
      screen={screen}
      onScreen={setScreen}
    />
  );
}
