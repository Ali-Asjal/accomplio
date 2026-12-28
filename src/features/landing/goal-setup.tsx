'use client';

import { CalendarPlus } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { milestoneProgress } from '@/domain/goals/progress';
import { formatMinute } from '@/domain/schedule/blocks';
import { goalCard, GoalProgress, GoalSpine, GoalSummary, MilestoneLabel } from '../goals/goal-face';
import { ColorPicker } from '../schedule/color-picker';
import { mostSteps, useDay } from './day-state';
import { firstFree } from './morning';

const small = 'shrink-0 text-xs text-muted-foreground tabular-nums';

/** A goal to fill in, beside the card it makes. */
export function GoalSetup() {
  const id = useId();
  const { goal, goalTitle, changeGoal, steps, addStep, setDone, items, plan } = useDay();
  const [typed, setTyped] = useState('');
  const progress = milestoneProgress(
    steps.map(({ done }) => ({ completedAt: done ? '2026-12-16T10:23:00Z' : null })),
  );

  return (
    <div className="mt-12 grid gap-10 sm:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div role="group" aria-label="New goal" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-title`}>Title</Label>
          <Input
            id={`${id}-title`}
            maxLength={120}
            value={goal.title}
            onChange={(event) => {
              changeGoal({ title: event.target.value });
            }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${id}-why`}>Why it matters (optional)</Label>
          <Input
            id={`${id}-why`}
            maxLength={500}
            value={goal.why}
            onChange={(event) => {
              changeGoal({ why: event.target.value });
            }}
          />
        </div>
        <ColorPicker
          value={goal.color}
          onChange={(color) => {
            changeGoal({ color });
          }}
          automatic={false}
          showLegend
        />
        <p className="mt-2 max-w-[24rem] text-sm text-pretty text-muted-foreground">
          Type a goal of your own, and the rest of this page follows it. Nothing here is saved.
        </p>
      </div>

      <Card role="article" aria-label="The goal’s card" className={cn(goalCard, 'self-start')}>
        <GoalSpine color={goal.color} />
        <GoalSummary as="h4" title={goalTitle} why={goal.why.trim() || null} tag={null}>
          Target 12 Feb 2027
        </GoalSummary>
        {progress && (
          <GoalProgress title={goalTitle} color={goal.color} compact={false} {...progress} />
        )}
        <div className="flex flex-col gap-2">
          <ul aria-label="Milestones" className="flex flex-col divide-y divide-border/70">
            {steps.map((step) => {
              const start = items.find((one) => one.id === step.id)?.startMinute ?? null;
              return (
                <li
                  key={step.id}
                  className="flex min-h-10 items-center gap-x-1 py-1 transition-colors hover:bg-muted/40"
                >
                  <MilestoneLabel
                    title={step.title}
                    done={step.done}
                    compact={false}
                    onChange={(done) => {
                      setDone(step.id, done);
                    }}
                  >
                    {step.due && <span className={small}>Due {step.due}</span>}
                    {start !== null && !step.done && (
                      <span className={small}>Planned Wed 16 Dec, {formatMinute(start)}</span>
                    )}
                  </MilestoneLabel>
                  {!step.done && start === null && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-foreground"
                      aria-label={`Add to calendar: ${step.title}`}
                      title="Add to calendar"
                      onClick={(event) => {
                        // This button is about to go, so its milestone takes the focus.
                        event.currentTarget.closest('li')?.querySelector('input')?.focus();
                        const durationMin = 60;
                        plan(step.id, { startMinute: firstFree(items, durationMin), durationMin });
                      }}
                    >
                      <CalendarPlus aria-hidden />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          {steps.length < mostSteps && (
            <form
              aria-label="Add a milestone"
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const title = typed.trim();
                if (!title) return;
                addStep(title);
                setTyped('');
              }}
            >
              <Input
                required
                maxLength={120}
                aria-label="New milestone"
                placeholder="Add a milestone"
                className="min-w-0 flex-1"
                value={typed}
                onChange={(event) => {
                  setTyped(event.target.value);
                }}
              />
              <Button type="submit" variant="outline" size="sm">
                Add
              </Button>
            </form>
          )}
        </div>
      </Card>
    </div>
  );
}
