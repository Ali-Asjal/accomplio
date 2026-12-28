import type { GoalColor } from '@/domain/goals/goal';
import type { BlockKind } from '@/domain/schedule/blocks';
import { placeAt, step } from '@/domain/schedule/grid';
import type { Timed } from '@/domain/schedule/layout';

/** The hours of the morning that the page plans. */
export const open = 8 * 60;
export const close = 14 * 60;

export type Item = {
  id: string;
  title: string;
  color: GoalColor;
  kind: BlockKind;
  completed: boolean;
  durationMin: number;
  /** `null` while it waits to be planned. */
  startMinute: number | null;
};

export const isPlanned = (item: Item): item is Item & Timed => item.startMinute !== null;

/** The nearest place to `startMinute` that is inside the hours shown. */
export const within = (startMinute: number, durationMin: number) =>
  Math.min(Math.max(placeAt(startMinute, durationMin).startMinute, open), close - durationMin);

/** The first time with nothing on, or the start of the day where there is none. */
export function firstFree(items: readonly Item[], durationMin: number) {
  const planned = items.filter(isPlanned);
  for (let start = open; start + durationMin <= close; start += step) {
    const end = start + durationMin;
    if (
      planned.every((one) => one.startMinute >= end || one.startMinute + one.durationMin <= start)
    )
      return start;
  }
  return open;
}
