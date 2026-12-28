'use client';

import { cn } from '@/components/ui/cn';
import { StartModeButtons } from '../sessions/start-mode';
import { TimerModes } from '../sessions/timer-modes';
import { mainStep, useDay } from './day-state';
import { DemoRecorder, SessionSummary, SessionView, useDemoSession, Window } from './demo-session';

/** A focus session to try. It is made of the app's own parts, and none of it is kept. */
export function SessionDemo() {
  return (
    <DemoRecorder>
      <Session />
    </DemoRecorder>
  );
}

function Session() {
  const { goal, goalTitle, steps } = useDay();
  const demo = useDemoSession({
    joined: true,
    // As long as the block it is on. Rounds go by their own lengths.
    lengthOf: (mode) => (mode === 'POMODORO' ? null : 90),
  });
  const title = steps.find(({ id }) => id === mainStep)?.title ?? '';
  const { stage, mode } = demo;

  return (
    <div className="mt-12 sm:mt-16">
      {/* In the app this is asked before a session starts, and here then too. */}
      <div
        className={cn('mx-auto mb-6 max-w-md', stage !== 'running' && 'invisible')}
        inert={stage !== 'running'}
      >
        <TimerModes value={mode} onChange={demo.chooseMode} />
      </div>
      <div
        role="group"
        aria-label="A focus session"
        className="flex min-h-[46rem] items-center rounded-2xl border bg-background p-4 shadow-float sm:min-h-[52rem] sm:p-6 lg:min-h-[36rem]"
      >
        {stage === 'running' && (
          <SessionView
            as="h4"
            demo={demo}
            title={title}
            goalTitle={goalTitle}
            goalColor={goal.color}
          />
        )}
        {stage === 'finished' && (
          <SessionSummary as="h4" demo={demo} title={title} onDone={demo.ask} />
        )}
        {stage === 'choosing' && (
          <Window as="h4" title="How do you want to run it?" focused>
            <TimerModes value={mode} onChange={demo.chooseMode} />
            <StartModeButtons disabled={false} onChoose={demo.start} />
          </Window>
        )}
      </div>
    </div>
  );
}
