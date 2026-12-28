'use client';

import { Coffee, Pause, Play, SkipForward, Square } from 'lucide-react';
import type { ElementType, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import type { GoalColor } from '@/domain/goals/goal';
import type { Phase, Pomodoro } from '@/domain/sessions/pomodoro';
import { formatDuration, formatTimer } from '@/domain/sessions/time';
import type { Reading, Timed } from '@/domain/sessions/timer';
import { goalColorClasses } from '../goals/colors';
import { isResting, stateText, timerText } from './timer-words';

/*
 * What a session looks like while it runs and once it is over. The focus view and the wrap-up are
 * made of these, and the landing page shows them too, so they know nothing of accounts or saving.
 */

type SessionHeadingProps = {
  /** What the title is, such as the name of the window it is in. */
  as: ElementType<{ className: string; children: ReactNode }>;
  title: string;
  goalTitle: string | null;
  goalColor: GoalColor | null;
};

/** What is being worked on, and the goal it is for. */
export function SessionHeading({
  as: Title,
  title,
  goalTitle,
  goalColor,
}: Readonly<SessionHeadingProps>) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Title className="editorial text-4xl wrap-anywhere">{title}</Title>
      {goalTitle && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <span
            aria-hidden
            className={cn(
              'size-2.5 shrink-0 rounded-full',
              goalColor ? goalColorClasses[goalColor] : 'bg-primary',
            )}
          />
          <span className="wrap-anywhere">{goalTitle}</span>
        </p>
      )}
    </div>
  );
}

function goneOf(session: Timed, { phase, ms, kind }: Reading, elapsed: number): number | null {
  if (kind === 'over') return 1;
  if (session.pomodoro && phase) {
    const { focusMinutes, breakMinutes, longBreakMinutes } = session.pomodoro;
    const minutes = { focus: focusMinutes, break: breakMinutes, 'long-break': longBreakMinutes };
    return 1 - ms / (minutes[phase.name] * 60_000);
  }
  return session.plannedMinutes === null ? null : elapsed / (session.plannedMinutes * 60_000);
}

/** The rounds up to the next long break, and which of them are done. */
function RoundMarks({ pomodoro, phase }: Readonly<{ pomodoro: Pomodoro; phase: Phase }>) {
  const { longBreakEvery } = pomodoro;
  const done = phase.name === 'focus' ? phase.round - 1 : phase.round;
  // A long break shows the set it ends, not an empty new one.
  const inSet = phase.name === 'long-break' ? longBreakEvery : done % longBreakEvery;
  return (
    <span aria-hidden className="mt-3 flex items-center gap-1.5">
      {Array.from({ length: longBreakEvery }, (_, index) => (
        <span
          key={index}
          className={cn(
            'size-2 rounded-full bg-muted transition-colors',
            index < inSet && 'bg-highlight',
            phase.name === 'focus' && index === inSet && 'ring-2 ring-highlight/60',
          )}
        />
      ))}
      <Coffee
        className={cn(
          'ml-0.5 size-3.5 text-muted-foreground',
          phase.name === 'long-break' && 'text-highlight',
        )}
      />
    </span>
  );
}

type SessionClockProps = {
  session: Timed;
  reading: Reading;
  /** The time worked, without pauses. */
  elapsed: number;
  paused: boolean;
  /** Smaller, to go beside what the camera sees. */
  beside: boolean;
};

/** The time, what is going on, and how much of the round, break or plan has gone. */
export function SessionClock({
  session,
  reading,
  elapsed,
  paused,
  beside,
}: Readonly<SessionClockProps>) {
  const planned = session.plannedMinutes === null ? null : session.plannedMinutes * 60_000;
  const { phase } = reading;
  const resting = isResting(reading);
  /** From 0 to 1. */
  const gone = goneOf(session, reading, elapsed);
  return (
    <div className="flex flex-col items-center gap-1">
      <p
        role="timer"
        aria-label={resting ? 'Break' : reading.kind === 'worked' ? 'Focused time' : 'Time left'}
        className={cn(
          'text-6xl leading-none min-[22.5rem]:text-7xl font-medium tracking-[-0.045em] tabular-nums transition-colors',
          !beside && 'sm:text-9xl short:text-7xl',
          paused && !resting && 'text-muted-foreground',
          reading.kind === 'over' && 'text-highlight',
        )}
      >
        {timerText(reading)}
      </p>
      <p className="text-sm text-muted-foreground">
        <span role="status">{stateText(reading, paused)}</span>
        {phase && ` · round ${String(phase.round)} · ${formatDuration(elapsed)} focused`}
        {session.timerMode === 'COUNTDOWN' &&
          ` · ${formatDuration(elapsed)} of ${formatDuration(planned ?? 0)}`}
        {reading.kind === 'worked' &&
          planned !== null &&
          ` · planned ${formatDuration(planned)} · ${
            elapsed < planned
              ? `${formatTimer(planned - elapsed)} left`
              : `${formatTimer(elapsed - planned)} over`
          }`}
      </p>
      {gone !== null && (
        <span aria-hidden className="mt-2 h-1.5 w-56 overflow-hidden rounded-full bg-muted">
          <span
            className="block h-full rounded-full bg-primary transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
            style={{ width: `${String(Math.min(gone, 1) * 100)}%` }}
          />
        </span>
      )}
      {session.pomodoro && phase && <RoundMarks pomodoro={session.pomodoro} phase={phase} />}
    </div>
  );
}

type SessionButtonsProps = {
  reading: Reading;
  paused: boolean;
  /** Whether a pause or its end is still being saved, or the finish is. */
  changing?: boolean;
  finishing?: boolean;
  autoFocus?: boolean;
  onToggle: () => void;
  onFinish: () => void;
};

/** Pausing, going on, and finishing. */
export function SessionButtons({
  reading,
  paused,
  changing = false,
  finishing = false,
  autoFocus = false,
  onToggle,
  onFinish,
}: Readonly<SessionButtonsProps>) {
  const { phase } = reading;
  const resting = isResting(reading);
  const over = reading.kind === 'over';
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Button
        autoFocus={autoFocus}
        // Going on is the thing to do once a break is over.
        variant={resting && over ? 'primary' : 'outline'}
        className="rounded-full px-6"
        // A round that has just ended is still being closed.
        disabled={changing || (resting && !paused)}
        onClick={onToggle}
      >
        {resting && !over ? (
          <SkipForward aria-hidden />
        ) : paused ? (
          <Play aria-hidden />
        ) : (
          <Pause aria-hidden />
        )}
        {resting && phase
          ? over
            ? `Start round ${String(phase.round + 1)}`
            : 'Skip break'
          : paused
            ? 'Resume'
            : 'Pause'}
      </Button>
      <Button
        variant={resting && over ? 'outline' : 'primary'}
        className="rounded-full px-6"
        disabled={finishing}
        onClick={onFinish}
      >
        <Square aria-hidden />
        Finish session
      </Button>
    </div>
  );
}

type SessionTotalProps = {
  title: string;
  focusedMs: number;
  plannedMinutes: number | null;
  /** How many whole rounds it had, for a pomodoro. */
  rounds: number | null;
};

/** What a finished session came to. */
export function SessionTotal({
  title,
  focusedMs,
  plannedMinutes,
  rounds,
}: Readonly<SessionTotalProps>) {
  return (
    <div>
      <p className="text-5xl font-semibold tracking-[-0.04em]">{formatDuration(focusedMs)}</p>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        {plannedMinutes !== null && `of ${formatDuration(plannedMinutes * 60_000)} planned · `}
        {rounds !== null && `${String(rounds)} ${rounds === 1 ? 'round' : 'rounds'} · `}
        {title}
      </p>
    </div>
  );
}
