'use client';

import { Hourglass, Timer, TimerReset, type LucideIcon } from 'lucide-react';
import { segmentedGroup, segmentedItem } from '@/components/layout/segmented';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import type { TimerMode } from '@/domain/sessions/timer';

export const timerLabels: Record<TimerMode, string> = {
  STOPWATCH: 'Stopwatch',
  COUNTDOWN: 'Countdown',
  POMODORO: 'Pomodoro',
};

const modes: { mode: TimerMode; Icon: LucideIcon; hint: string }[] = [
  { mode: 'STOPWATCH', Icon: Timer, hint: 'Counts up until you finish.' },
  { mode: 'COUNTDOWN', Icon: Hourglass, hint: 'Counts down, and tells you when time is up.' },
  { mode: 'POMODORO', Icon: TimerReset, hint: 'Rounds of focus with breaks between them.' },
];

/** The ways to time a session, and what the chosen one does. */
export function TimerModes({
  value,
  onChange,
}: Readonly<{ value: TimerMode; onChange: (mode: TimerMode) => void }>) {
  return (
    <div className="@container flex flex-col gap-3">
      <div role="group" aria-label="Timer" className={cn(segmentedGroup, 'w-full')}>
        {modes.map((one) => (
          <Button
            key={one.mode}
            variant="ghost"
            size="sm"
            aria-pressed={value === one.mode}
            className={cn(segmentedItem(value === one.mode), 'min-w-0 flex-1 gap-1.5 px-1.5')}
            onClick={() => {
              onChange(one.mode);
            }}
          >
            <one.Icon aria-hidden className="@max-[20rem]:hidden" />
            {timerLabels[one.mode]}
          </Button>
        ))}
      </div>
      <p className="text-center text-xs text-muted-foreground">
        {modes.find((one) => one.mode === value)?.hint}
      </p>
    </div>
  );
}
