'use client';

import { CalendarPlus, Circle, CircleCheck } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { formatMinute, formatSpan } from '@/domain/schedule/blocks';
import { resizeTo, step } from '@/domain/schedule/grid';
import { layoutDay, type Timed } from '@/domain/schedule/layout';
import { goalColorClasses } from '../goals/colors';
import { fillOf } from '../schedule/block-style';
import { useDay, type When } from './day-state';
import { close, firstFree, isPlanned, open, within, type Item } from './morning';

const hours = Array.from({ length: (close - open) / 60 }, (_, index) => open / 60 + index);
const whenOf = ({ startMinute, durationMin }: Item): When => ({ startMinute, durationMin });
const share = (minutes: number) => `${String((minutes / (close - open)) * 100)}%`;

/** What a press on an item is doing, until it is let go. */
type Held = {
  id: string;
  edge: 'move' | 'end';
  /** How far into the item the pointer is, in minutes. */
  grip: number;
  before: When;
};

/**
 * A morning to plan. It has the calendar's own rules for where a block may go and how two at once
 * share the space, but nothing here is saved.
 */
export function PlanDemo() {
  const { items, plan } = useDay();
  /** How it was before the last change, to go back to. */
  const [before, setBefore] = useState<(When & { id: string }) | null>(null);
  const [said, setSaid] = useState('');
  const [held, setHeld] = useState<Held | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  /** What to focus once it is in its new place, because the button that was pressed is gone. */
  const moved = useRef<string | null>(null);
  const instructions = useId();
  const waiting = items.filter((item) => !isPlanned(item));

  function announce({ title }: Item, startMinute: number | null, durationMin: number) {
    setSaid(
      startMinute === null
        ? `${title} is off the calendar`
        : `${title}: ${formatSpan(startMinute, startMinute + durationMin, '24')}`,
    );
  }

  function save(item: Item, changes: Partial<Timed>) {
    const { startMinute, durationMin } = { ...item, ...changes };
    setBefore({ id: item.id, ...whenOf(item) });
    plan(item.id, { startMinute, durationMin });
    announce(item, startMinute, durationMin);
  }

  useEffect(() => {
    if (moved.current === null) return;
    root.current
      ?.querySelector<HTMLElement>(`[data-item="${moved.current}"]`)
      ?.focus({ preventScroll: true });
    moved.current = null;
  }, [items]);

  // Follows the pointer wherever it goes, because what is held can change places on the way.
  useEffect(() => {
    if (!held) return;
    const move = (event: globalThis.PointerEvent) => {
      const box = grid.current?.getBoundingClientRect();
      if (!box) return;
      const minute = open + ((event.clientY - box.top) / box.height) * (close - open);
      const over =
        event.clientX > box.left && event.clientY > box.top - 24 && event.clientY < box.bottom + 24;
      const item = items.find((one) => one.id === held.id);
      if (!item) return;
      const { durationMin, startMinute } = item;
      const next =
        held.edge === 'end' && startMinute !== null
          ? resizeTo(startMinute, Math.min(minute, close))
          : { durationMin, startMinute: over ? within(minute - held.grip, durationMin) : null };
      if (next.startMinute === startMinute && next.durationMin === durationMin) return;
      plan(held.id, next);
    };
    const drop = () => {
      setHeld(null);
      const is = items.find((item) => item.id === held.id);
      const was = held.before;
      if (!is || (is.startMinute === was.startMinute && is.durationMin === was.durationMin)) return;
      setBefore({ id: held.id, ...was });
      announce(is, is.startMinute, is.durationMin);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', drop);
      window.removeEventListener('pointercancel', drop);
    };
  }, [held, items, plan]);

  function hold(event: PointerEvent<HTMLElement>, item: Item, edge: Held['edge'], grip: number) {
    if (event.button !== 0) return;
    setHeld({ id: item.id, edge, grip, before: whenOf(item) });
  }

  function onKeyDown(event: KeyboardEvent, item: Item & Timed) {
    const by = { ArrowUp: -step, ArrowDown: step }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    const end = Math.min(item.startMinute + item.durationMin + by, close);
    save(
      item,
      event.shiftKey
        ? resizeTo(item.startMinute, end)
        : { startMinute: within(item.startMinute + by, item.durationMin) },
    );
  }

  return (
    <div
      ref={root}
      className={cn(
        'mt-12 grid gap-8 sm:mt-16 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10',
        held && 'cursor-grabbing select-none [&_*]:cursor-grabbing',
      )}
    >
      <div className="flex min-w-0 flex-col gap-3">
        <h4 className="text-sm text-muted-foreground">Unscheduled</h4>
        <ul aria-label="Unscheduled milestones" className="flex flex-wrap gap-2 lg:flex-col">
          {waiting.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                data-item={item.id}
                aria-label={`Add to calendar: ${item.title}`}
                className="group flex h-11 cursor-grab items-center gap-2.5 rounded-lg bg-raised pr-3 pl-3.5 text-left text-sm font-medium shadow-lift transition-colors hover:bg-muted lg:w-full"
                onPointerDown={(event) => {
                  // A finger scrolls the page, so there a tap is what plans it.
                  if (event.pointerType === 'mouse')
                    hold(event, item, 'move', item.durationMin / 2);
                }}
                onClick={() => {
                  moved.current = item.id;
                  save(item, { startMinute: firstFree(items, item.durationMin) });
                }}
              >
                <span
                  aria-hidden
                  className={cn('size-2.5 shrink-0 rounded-full', goalColorClasses[item.color])}
                />
                {item.title}
                <CalendarPlus
                  aria-hidden
                  className="ml-auto size-4 text-muted-foreground transition-colors group-hover:text-highlight"
                />
              </button>
            </li>
          ))}
          {waiting.length === 0 && (
            <li className="text-sm text-muted-foreground">Everything is planned.</li>
          )}
        </ul>
        <p
          id={instructions}
          className="mt-2 max-w-[22rem] text-sm text-pretty text-muted-foreground"
        >
          <span className="pointer-coarse:hidden">
            Drag a block to move it, or its lower edge to change its length.{' '}
          </span>
          <span className="hidden pointer-coarse:inline">
            Tap a milestone to plan it, or drag a block by its handle.{' '}
          </span>
          <span className="pointer-coarse:hidden">
            With the keyboard, use the arrow keys, and Shift for the length.
          </span>
        </p>
        <div className="flex min-h-9 items-center gap-2 text-sm">
          <p role="status" className="tabular-nums">
            {said}
          </p>
          {before && (
            <Button
              variant="ghost"
              size="sm"
              className="text-highlight"
              onClick={() => {
                moved.current = before.id;
                const { id, ...when } = before;
                plan(id, when);
                setBefore(null);
                setSaid('Undone');
              }}
            >
              Undo
            </Button>
          )}
        </div>
      </div>

      {/* The hours run off the page, as the day does. */}
      <div className="landing-bleed flex min-w-0">
        <div
          aria-hidden
          className="relative w-13 shrink-0 text-xs text-muted-foreground tabular-nums"
        >
          {hours.map((hour) => (
            <span
              key={hour}
              className="absolute right-3 -translate-y-1/2"
              style={{ top: share(hour * 60 - open) }}
            >
              {formatMinute(hour * 60)}
            </span>
          ))}
        </div>
        <div
          ref={grid}
          role="group"
          aria-label="Wednesday morning"
          className="relative h-[27rem] min-w-0 flex-1 border-l sm:h-[33rem]"
        >
          {hours.map((hour) => (
            <span
              key={hour}
              aria-hidden
              className="absolute inset-x-0 border-t"
              style={{ top: share(hour * 60 - open) }}
            />
          ))}
          <span aria-hidden className="absolute inset-x-0 bottom-0 border-t" />
          {layoutDay(items.filter(isPlanned)).map(({ item, column, columns, span }) => {
            const Mark = item.completed ? CircleCheck : Circle;
            return (
              <div
                key={item.id}
                className={cn(
                  'absolute p-px transition-[top,height] duration-200 ease-smooth motion-reduce:transition-none',
                  held?.id === item.id && 'z-10 transition-none',
                )}
                style={{
                  top: share(item.startMinute - open),
                  height: share(item.durationMin),
                  left: `${String((column / columns) * 100)}%`,
                  width: `${String((span / columns) * 100)}%`,
                }}
              >
                <button
                  type="button"
                  data-item={item.id}
                  aria-describedby={instructions}
                  className={cn(
                    'flex size-full cursor-grab flex-col overflow-hidden rounded-lg px-3 pt-1.5 text-left transition-[filter,box-shadow] hover:brightness-105 sm:px-4 sm:pt-2.5',
                    item.kind === 'TASK' && 'pl-9 sm:pl-11',
                    // It meets the edge of the window there, as if it went on.
                    column + span === columns && 'lg:rounded-r-none',
                    held?.id === item.id && 'shadow-float ring-2 ring-ring',
                    fillOf({
                      color: item.color,
                      goalColor: null,
                      kind: item.kind,
                      completed: item.completed,
                      result: undefined,
                      sessionId: undefined,
                    }),
                  )}
                  onPointerDown={(event) => {
                    if (event.pointerType !== 'mouse') return;
                    const box = event.currentTarget.getBoundingClientRect();
                    const grip = ((event.clientY - box.top) / box.height) * item.durationMin;
                    hold(event, item, 'move', grip);
                  }}
                  onKeyDown={(event) => {
                    onKeyDown(event, item);
                  }}
                >
                  {item.kind === 'TASK' && (
                    <Mark
                      aria-hidden
                      className="absolute top-2 left-4 size-4 sm:top-3.5 sm:left-5"
                    />
                  )}
                  <span className="max-w-full truncate text-sm font-semibold sm:text-lg sm:leading-snug">
                    {item.title}
                  </span>{' '}
                  <span className="text-xs tabular-nums sm:text-sm">
                    {formatSpan(item.startMinute, item.startMinute + item.durationMin, '24')}
                  </span>
                </button>
                {/* The arrow keys do the same as these two, which are for a pointer or a finger. */}
                <span
                  aria-hidden
                  className="absolute inset-x-2 bottom-0 h-2.5 cursor-ns-resize pointer-coarse:hidden"
                  onPointerDown={(event) => {
                    hold(event, item, 'end', 0);
                  }}
                />
                <span
                  aria-hidden
                  className="absolute inset-y-px right-px hidden w-14 touch-none items-center justify-center pointer-coarse:flex"
                  onPointerDown={(event) => {
                    hold(event, item, 'move', item.durationMin / 2);
                  }}
                >
                  <span className="h-7 w-1.5 rounded-full bg-black/35" />
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
