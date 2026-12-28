'use client';

import { ChevronDown, Pencil } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { ActionMenu, actionClasses } from '@/components/ui/action-menu';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { smallSelectClasses } from '@/components/ui/field';
import type { Goal } from '@/contracts/goals';
import { keptDays } from '@/domain/goals/deleted';
import { goalStatuses } from '@/domain/goals/goal';
import { milestoneProgress } from '@/domain/goals/progress';
import { formatDuration } from '@/domain/sessions/time';
import { useGoalChange } from './api';
import { goalColorClasses } from './colors';
import { DeleteButton, ErrorMessage, MoveButtons } from './controls';
import { DueDate } from './due-date';
import { StartButton } from '../sessions/start-button';
import { goalCard, GoalProgress, GoalSpine, GoalSummary } from './goal-face';
import { GoalForm } from './goal-form';
import { MilestoneList } from './milestone-list';
import { statusLabels } from './status';

export type GoalPlace = {
  isFirst: boolean;
  isLast: boolean;
  onMove: (step: -1 | 1) => void;
};

type GoalCardProps = {
  goal: Goal;
  /** Focused time in milliseconds, or `null` until it is known. */
  time: { week: number; total: number } | null;
  place: GoalPlace;
  /** Narrow, so what can be done with it is kept in menus. */
  compact: boolean;
  /** Folds it back into a row, where it was opened from one. */
  onCollapse?: () => void;
};

export function GoalCard({ goal, time, place, compact, onCollapse }: Readonly<GoalCardProps>) {
  const titleId = useId();
  const change = useGoalChange();
  const [editing, setEditing] = useState(false);
  const [edited, setEdited] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const progress = milestoneProgress(goal.milestones);

  function close() {
    setEditing(false);
    setEdited(true);
    editButton.current?.focus();
  }

  const remove = (
    <DeleteButton
      inMenu={compact}
      label={compact ? 'Delete goal' : undefined}
      name={goal.title}
      question={`Delete this goal, its milestones and their calendar entries? You can restore them from Settings for ${String(keptDays)} days.`}
      onDelete={() => {
        change.mutate({ method: 'DELETE', path: `/goals/${goal.id}` });
      }}
    />
  );

  return (
    <Card
      role="article"
      aria-labelledby={titleId}
      className={cn(goalCard, 'h-full transition-shadow')}
    >
      <GoalSpine color={goal.color} />
      {editing ? (
        <>
          <h2 id={titleId} className="sr-only">
            {goal.title}
          </h2>
          <GoalForm goal={goal} onSaved={close} onCancel={close} />
        </>
      ) : (
        <div className="flex items-start gap-x-2">
          <GoalSummary as="h2" titleId={titleId} title={goal.title} why={goal.why} tag={goal.tag}>
            {goal.targetDate && (
              <DueDate word="Target" date={goal.targetDate} done={goal.status === 'ACHIEVED'} />
            )}
            {/* Shown for its own sake: only milestones count as progress. */}
            {time && time.total > 0 && (
              <span>
                Focused {formatDuration(time.week)} this week, {formatDuration(time.total)} in total
              </span>
            )}
          </GoalSummary>
          <div className="-mt-1 -mr-1 flex items-center">
            {compact ? (
              <ActionMenu name={goal.title} autoFocus={edited}>
                {() => (
                  <>
                    <Button
                      variant="edit"
                      size="sm"
                      className={actionClasses}
                      onClick={() => {
                        setEditing(true);
                      }}
                    >
                      <Pencil aria-hidden />
                      Edit goal
                    </Button>
                    <MoveButtons name={goal.title} inMenu {...place} />
                    {remove}
                  </>
                )}
              </ActionMenu>
            ) : (
              <MoveButtons name={goal.title} {...place} />
            )}
            {onCollapse && (
              <Button
                variant="ghost"
                size="icon"
                className="size-9 text-muted-foreground"
                autoFocus
                aria-expanded
                aria-label={`Fold ${goal.title}`}
                onClick={onCollapse}
              >
                <ChevronDown aria-hidden className="rotate-180" />
              </Button>
            )}
          </div>
        </div>
      )}

      {progress && (
        <GoalProgress title={goal.title} color={goal.color} compact={compact} {...progress} />
      )}

      <MilestoneList goal={goal} compact={compact} />

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
        <label className="flex items-center gap-2 text-sm">
          <span className={cn('text-muted-foreground', compact && 'sr-only')}>Status</span>
          <select
            className={smallSelectClasses}
            value={goal.status}
            onChange={(event) => {
              change.mutate({
                method: 'PATCH',
                path: `/goals/${goal.id}`,
                body: { status: event.target.value },
              });
            }}
          >
            {goalStatuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {goal.status === 'ACTIVE' && (
            <StartButton
              variant="outline"
              size="sm"
              aria-label={`Start session for ${goal.title}`}
              sessionOn={{ goalId: goal.id }}
            >
              Start session
            </StartButton>
          )}
          {!compact && (
            <>
              <Button
                variant="edit"
                size="sm"
                aria-label={`Edit ${goal.title}`}
                ref={editButton}
                onClick={() => {
                  setEditing(true);
                }}
              >
                Edit
              </Button>
              {remove}
            </>
          )}
        </div>
      </div>
      <ErrorMessage error={change.error} />
    </Card>
  );
}

/** A goal on one line, to see many at once. It opens into its card. */
export function GoalRow({
  goal,
  focused,
  onOpen,
}: Readonly<{ goal: Goal; focused: boolean; onOpen: () => void }>) {
  const progress = milestoneProgress(goal.milestones);
  const next = goal.milestones.find((milestone) => milestone.completedAt === null);
  return (
    <article aria-label={goal.title}>
      <button
        type="button"
        aria-expanded={false}
        autoFocus={focused}
        className="group flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-lg bg-raised py-2 pr-2 pl-4 text-left shadow-lift transition-colors hover:bg-muted"
        onClick={onOpen}
      >
        <span
          aria-hidden
          className={cn('size-2.5 shrink-0 rounded-full', goalColorClasses[goal.color])}
        />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold">{goal.title}</span>
          {next && (
            <span className="truncate text-xs text-muted-foreground">Next: {next.title}</span>
          )}
          {goal.targetDate && (
            <span className="sm:hidden">
              <DueDate
                word="Target"
                date={goal.targetDate}
                done={goal.status === 'ACHIEVED'}
                urgentOnly
              />
            </span>
          )}
        </span>
        {goal.targetDate && (
          <span className="max-sm:hidden">
            <DueDate word="Target" date={goal.targetDate} done={goal.status === 'ACHIEVED'} />
          </span>
        )}
        {progress && (
          <span className="flex w-20 shrink-0 items-center gap-2 text-xs text-muted-foreground tabular-nums sm:w-32">
            <span
              aria-hidden
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted group-hover:bg-background"
            >
              <span
                className={cn('block h-full rounded-full', goalColorClasses[goal.color])}
                style={{ width: `${String((progress.completed / progress.total) * 100)}%` }}
              />
            </span>
            <span>
              <span className="sr-only">Milestones done: </span>
              {progress.completed}/{progress.total}
            </span>
          </span>
        )}
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
    </article>
  );
}
