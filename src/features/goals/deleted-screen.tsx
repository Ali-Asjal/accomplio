'use client';

import { ArrowLeft, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Canvas } from '@/components/layout/canvas';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/components/ui/cn';
import { useToast } from '@/components/ui/toast';
import type { DeletedItem } from '@/contracts/deleted';
import { daysLeft, keptDays } from '@/domain/goals/deleted';
import { toLocalDate } from '@/domain/schedule/calendar';
import { dayFormat } from '../schedule/format';
import { useNow } from '../schedule/use-now';
import { goalColorClasses } from './colors';
import { DeleteButton, ErrorMessage } from './controls';
import { useDeleted, useDeletedChange } from './deleted';

/** Goals and milestones that were deleted, to bring back. Reached from Settings. */
export function DeletedScreen() {
  const deleted = useDeleted();
  const toast = useToast();
  const now = useNow();
  const card = useRef<HTMLDivElement>(null);
  /** Where in the list the last one to go was, until the focus has moved on from it. */
  const left = useRef<number | null>(null);
  const items = deleted.data ?? [];

  const change = useDeletedChange(({ item, action }) => {
    left.current = items.findIndex((one) => one.id === item.id);
    toast.show({
      message:
        action === 'forget'
          ? `“${item.title}” is deleted for good.`
          : item.goal?.isDeleted
            ? `“${item.title}” is back, with its goal “${item.goal.title}”.`
            : item.goal
              ? `“${item.title}” is back in “${item.goal.title}”.`
              : `“${item.title}” is back in your goals.`,
    });
  });

  // The button that was pressed is gone, so the next one takes the focus, or the card if none is
  // left. None of them can while the change is still going on.
  const busy = change.isPending;
  useEffect(() => {
    if (busy || left.current === null) return;
    const buttons = card.current?.querySelectorAll<HTMLElement>('[data-restore]') ?? [];
    const next = buttons[Math.min(left.current, buttons.length - 1)];
    (next ?? card.current)?.focus();
    left.current = null;
  }, [busy, deleted.data]);

  return (
    <AppShell
      workspace="settings"
      toolbar={
        <>
          <Button asChild variant="ghost" size="icon">
            <Link href="/settings#goals" aria-label="Back to settings" title="Back to settings">
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
          <h1 className="truncate text-base font-semibold">Deleted goals and milestones</h1>
        </>
      }
    >
      <Canvas className="gap-3 px-3 pt-3">
        <Card
          ref={card}
          tabIndex={-1}
          className="mx-auto flex min-h-64 w-full max-w-3xl flex-col gap-3 outline-none"
        >
          <p className="text-sm text-pretty text-muted-foreground">
            What you delete is kept here for {keptDays} days. Restoring it brings back its calendar
            entries too, and links it to its past sessions again.
          </p>
          <ErrorMessage error={change.error ?? deleted.error} />
          {deleted.isPending && (
            <p role="status" className="m-auto text-sm text-muted-foreground">
              Loading…
            </p>
          )}
          {deleted.data && items.length === 0 && (
            <p className="m-auto text-sm text-muted-foreground">Nothing has been deleted lately.</p>
          )}
          {items.length > 0 && (
            <ul aria-label="Deleted goals and milestones" className="flex flex-col divide-y">
              {items.map((item) => (
                <DeletedRow
                  key={item.id}
                  item={item}
                  now={now}
                  busy={busy}
                  onChange={(action) => {
                    change.mutate({ item, action });
                  }}
                />
              ))}
            </ul>
          )}
        </Card>
      </Canvas>
    </AppShell>
  );
}

const about = ({ kind, goal, milestoneCount }: DeletedItem) => {
  if (kind === 'MILESTONE') return goal ? `Milestone of ${goal.title}` : 'Milestone';
  if (milestoneCount === 0) return 'Goal';
  return `Goal with ${String(milestoneCount)} ${milestoneCount === 1 ? 'milestone' : 'milestones'}`;
};

type DeletedRowProps = {
  item: DeletedItem;
  now: Date | null;
  busy: boolean;
  onChange: (action: 'restore' | 'forget') => void;
};

function DeletedRow({ item, now, busy, onChange }: Readonly<DeletedRowProps>) {
  const deletedAt = new Date(item.deletedAt);
  const days = now ? daysLeft(deletedAt.getTime(), now.getTime()) : null;
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
      <div className="flex min-w-0 flex-1 basis-56 gap-3">
        <span
          aria-hidden
          className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', goalColorClasses[item.color])}
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-sm font-medium wrap-anywhere">{item.title}</p>
          <p className="text-xs wrap-anywhere text-muted-foreground">{about(item)}</p>
          {days !== null && (
            <p className="text-xs text-muted-foreground tabular-nums">
              Deleted {dayFormat.format(toLocalDate(deletedAt))} · {days}{' '}
              {days === 1 ? 'day' : 'days'} left
            </p>
          )}
          {item.goal?.isDeleted && (
            <p className="text-xs text-muted-foreground">Its goal comes back with it.</p>
          )}
        </div>
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
        <Button
          data-restore
          variant="outline"
          size="sm"
          disabled={busy}
          aria-label={`Restore ${item.title}`}
          onClick={() => {
            onChange('restore');
          }}
        >
          <Undo2 aria-hidden />
          Restore
        </Button>
        <DeleteButton
          name={item.title}
          label="Delete for good"
          question="Delete this for good? It can’t be brought back after that."
          onDelete={() => {
            onChange('forget');
          }}
        />
      </div>
    </li>
  );
}
