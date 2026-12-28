'use client';

import type { CSSProperties } from 'react';
import { cn } from '@/components/ui/cn';
import { Progress } from '@/components/ui/progress';
import { milestoneProgress } from '@/domain/goals/progress';
import { goalColorClasses } from '../goals/colors';
import { useDay } from './day-state';

/** The goal with its milestones under the part of the bar that each one stands for. */
export function GoalDemo() {
  const { goal, goalTitle, steps, setDone } = useDay();
  const progress = milestoneProgress(
    steps.map(({ done }) => ({ completedAt: done ? '2026-12-16T10:23:00Z' : null })),
  ) ?? { completed: 0, total: steps.length };
  const finished = progress.completed === progress.total;

  return (
    <div className="mt-14 sm:mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h4 className="text-2xl font-semibold tracking-[-0.02em] wrap-anywhere sm:text-3xl">
          {goalTitle}
        </h4>
        <p
          role="status"
          className={cn(
            'text-lg tabular-nums transition-colors',
            finished ? 'font-medium text-highlight' : 'text-muted-foreground',
          )}
        >
          {progress.completed} of {progress.total} milestones
        </p>
      </div>
      <Progress
        aria-label="How far the goal is"
        value={progress.completed}
        max={progress.total}
        parts={progress.total}
        className="mt-6 h-4 rounded-md sm:h-6"
        indicatorClassName={goalColorClasses[goal.color]}
      />
      <ul
        className="mt-6 grid gap-x-[3px] gap-y-2 sm:grid-cols-[repeat(var(--steps),minmax(0,1fr))]"
        style={{ '--steps': steps.length } as CSSProperties}
      >
        {steps.map((step) => (
          <li key={step.id}>
            <label className="-ml-2 flex cursor-pointer gap-3 rounded-lg p-2 transition-colors hover:bg-muted/60 sm:mr-4">
              <input
                type="checkbox"
                className="mt-1 size-5"
                checked={step.done}
                onChange={(event) => {
                  setDone(step.id, event.target.checked);
                }}
              />
              <span className="flex min-w-0 flex-col">
                <span
                  className={cn(
                    'text-lg leading-snug wrap-anywhere transition-colors',
                    step.done && 'text-muted-foreground line-through',
                  )}
                >
                  {step.title}
                </span>
                {step.due && <span className="text-sm text-muted-foreground">Due {step.due}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
