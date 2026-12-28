import type { ReactNode } from 'react';
import { cn } from '@/components/ui/cn';
import { Progress } from '@/components/ui/progress';
import type { GoalColor } from '@/domain/goals/goal';
import { goalColorClasses } from './colors';

/*
 * What a goal looks like on its card. The goals page and the landing page are both made of these,
 * so they know nothing of accounts or saving.
 */

/** For the card itself, beside what `Card` gives it. */
export const goalCard = 'relative flex flex-col gap-3 overflow-hidden pl-5 sm:pl-6';

/** A spine in the goal's colour, like a bound notebook. */
export const GoalSpine = ({ color }: Readonly<{ color: GoalColor }>) => (
  <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1.5', goalColorClasses[color])} />
);

type GoalSummaryProps = {
  as: 'h2' | 'h4';
  titleId?: string;
  title: string;
  why: string | null;
  tag: string | null;
  /** Its dates and times, after the tag. */
  children?: ReactNode;
};

/** What the goal is, and why. */
export function GoalSummary({
  as: Title,
  titleId,
  title,
  why,
  tag,
  children,
}: Readonly<GoalSummaryProps>) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <Title id={titleId} className="text-lg leading-snug font-semibold wrap-anywhere">
        {title}
      </Title>
      {why && <p className="text-sm wrap-anywhere text-muted-foreground">{why}</p>}
      {/* Nothing at all where there is neither. */}
      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground empty:hidden">
        {tag && (
          <span className="rounded-full bg-muted px-2 py-0.5 font-medium">
            <span className="sr-only">Tag: </span>
            {tag}
          </span>
        )}
        {children}
      </p>
    </div>
  );
}

type GoalProgressProps = {
  title: string;
  color: GoalColor;
  completed: number;
  total: number;
  compact: boolean;
};

/** How many of its milestones are done. */
export function GoalProgress({
  title,
  color,
  completed,
  total,
  compact,
}: Readonly<GoalProgressProps>) {
  return (
    <div className="flex items-center gap-3">
      <Progress
        aria-label={`Progress on ${title}`}
        value={completed}
        max={total}
        parts={total}
        indicatorClassName={goalColorClasses[color]}
      />
      <p
        className={cn(
          'shrink-0 text-xs tabular-nums',
          completed === total ? 'font-medium text-highlight' : 'text-muted-foreground',
        )}
      >
        {completed} of {total}
        <span className={cn(compact && 'sr-only')}>
          {' '}
          {total === 1 ? 'milestone' : 'milestones'}
        </span>
      </p>
    </div>
  );
}

type MilestoneLabelProps = {
  title: string;
  done: boolean;
  /** Narrow, so its dates go under its title. */
  compact: boolean;
  onChange: (completed: boolean) => void;
  /** When it is due and planned. */
  children?: ReactNode;
};

/** A milestone, and the box that says it is done. */
export function MilestoneLabel({
  title,
  done,
  compact,
  onChange,
  children,
}: Readonly<MilestoneLabelProps>) {
  return (
    <label
      className={cn(
        'flex min-w-0 flex-1 cursor-pointer gap-x-2.5 text-sm',
        compact ? 'min-h-9 items-start py-2 pointer-coarse:py-3' : 'basis-48 items-center py-1',
      )}
    >
      <input
        type="checkbox"
        className={cn('size-4', compact && 'mt-0.5')}
        checked={done}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <span
        className={cn(
          'flex min-w-0 flex-1',
          compact ? 'flex-col gap-0.5' : 'flex-wrap items-center gap-x-3',
        )}
      >
        <span
          className={cn(
            'min-w-0 wrap-anywhere transition-colors',
            !compact && 'flex-1 basis-32',
            done && 'text-muted-foreground line-through',
          )}
        >
          {title}
        </span>
        {children && <span className="flex flex-wrap gap-x-3">{children}</span>}
      </span>
    </label>
  );
}
