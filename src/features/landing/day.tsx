import { CameraOff, HardDrive, MicOff } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SessionsWindow } from './app-window';
import { Chapter } from './chapter';
import { DayProvider } from './day-state';
import { Film } from './film';
import { GoalDemo } from './goal-demo';
import { GoalSetup } from './goal-setup';
import { pictures } from './pictures';
import { PlanDemo } from './plan-demo';
import { SessionDemo } from './session-demo';
import { StudioDemo } from './studio-demo';

const promises: { Icon: typeof CameraOff; title: string; text: ReactNode }[] = [
  {
    Icon: CameraOff,
    title: 'Off until you turn it on',
    text: 'Choose recording when you start, or switch the camera on partway through. It goes off when you pause or finish.',
  },
  {
    Icon: MicOff,
    title: 'Pictures only, no sound',
    text: 'Accomplio saves still pictures. It never records audio or asks for your microphone.',
  },
  {
    Icon: HardDrive,
    title: 'Stored in your browser',
    text: (
      <>
        Stills and clips stay on the device that recorded them and are never uploaded. Your account
        keeps only details such as a clip’s length and size.{' '}
        <Link href="/privacy" className="text-foreground underline underline-offset-4">
          Read the privacy page
        </Link>
        .
      </>
    ),
  },
];

/** What the app does, in the order a day calls for it. The rail down the side is its clock. */
export function Day() {
  return (
    <DayProvider>
      <section
        id="day"
        aria-labelledby="day-title"
        className="mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-12"
      >
        <h2 id="day-title" className="mb-16 text-lg font-medium sm:mb-20 lg:pl-28">
          How it works
          <span className="text-muted-foreground">: one goal, followed through a day.</span>
        </h2>
        <div className="relative lg:pl-28">
          <div aria-hidden className="absolute inset-y-0 left-23 hidden border-l lg:block">
            {/* The time it is, which is however far down you have read. */}
            <span className="sticky top-1/2 -ml-[5.5px] block size-2.5 rounded-full bg-alert" />
          </div>

          <Chapter
            time="07:40"
            title="Start with a goal"
            text={
              <p>
                Say what you want to finish, then split it into milestones: steps small enough to
                sit down and do. They tell you what comes next, and show how far you have come.
              </p>
            }
          >
            <GoalSetup />
          </Chapter>

          <Chapter
            time="07:50"
            title="Give the next step a time"
            text={
              <p>
                Milestones without a time wait beside your calendar. Drop one between your classes
                and meetings, and the day has a plan: what to work on, when, and for how long.
              </p>
            }
          >
            <PlanDemo />
          </Chapter>

          <Chapter
            time="09:04"
            title="Then work on one thing"
            text={
              <p>
                Start a session and the rest of the app clears away, leaving what you are working on
                and the time. Before it begins, you pick a stopwatch, a countdown or Pomodoro
                rounds, and whether the camera records.
              </p>
            }
          >
            <SessionDemo />
            <p className="mx-auto mt-6 max-w-[38rem] text-center text-sm text-pretty text-muted-foreground">
              Try the buttons: the clock and controls are the app’s own. The camera picture is a
              drawing, and nothing here is recorded or saved.
            </p>
          </Chapter>

          <Chapter
            id="timelapse"
            featured
            time="10:22"
            title="See the work you put in"
            text={
              <>
                <p className="font-medium text-foreground">
                  A timer says how long you worked. A timelapse shows it.
                </p>
                <p>
                  With the camera on, Accomplio takes a still picture about once a second, and puts
                  them together into a short clip when you finish. It is there to keep you
                  accountable, and to let you look back on what you really did.
                </p>
              </>
            }
          >
            <div className="mt-12 sm:mt-16">
              <Film />
            </div>
            <div className="mt-20 sm:mt-28">
              <h4 className="max-w-[20ch] text-3xl leading-tight font-medium tracking-[-0.03em] text-balance sm:text-4xl">
                Edit it, then keep it or share it
              </h4>
              <p className="mt-3 mb-10 max-w-[38rem] text-lg leading-relaxed text-pretty text-muted-foreground">
                This is the studio. Trim the clip, change its speed and shape, and add a sticker or
                a running timer. Then download it as a video.
              </p>
              <StudioDemo />
            </div>
            <ul className="mt-16 grid gap-x-12 gap-y-8 sm:mt-20 md:grid-cols-3">
              {promises.map(({ Icon, title, text }) => (
                <li key={title}>
                  <Icon aria-hidden className="size-5 text-highlight" />
                  <h4 className="mt-3 font-semibold">{title}</h4>
                  <p className="mt-1 text-pretty text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-[44rem] text-sm text-pretty text-muted-foreground">
              Recording needs a current version of Chrome or Edge on a computer. Everything else
              works in other browsers too. The footage on this page is a drawing, and the studio
              around it is the app’s own.
            </p>
          </Chapter>

          <Chapter
            time="10:23"
            title="Tick it off, and the goal moves"
            text={
              <p>
                A goal’s progress is the milestones you have finished. The hours you put in are
                shown beside it, but they don’t move the bar. Tick the second one to see.
              </p>
            }
          >
            <GoalDemo />
          </Chapter>

          <Chapter
            time="18:00"
            title="Look back on the day"
            text={
              <p>
                Every session you finish is in the gallery, with its timelapse if you recorded one.
                Stats show your focused time by day, tag and goal, and the calendar shows what you
                worked beside what you planned.
              </p>
            }
            className="sm:pb-28"
          >
            <div className="mt-10 sm:mt-12">
              <SessionsWindow label="Finished sessions in Accomplio" pictures={pictures} />
            </div>
          </Chapter>
        </div>
      </section>
    </DayProvider>
  );
}
