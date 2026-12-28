'use client';

import { createContext, use, useMemo, useState, type ReactNode } from 'react';
import type { GoalColor } from '@/domain/goals/goal';
import type { Item } from './morning';

export type Step = { id: string; title: string; due: string | null; done: boolean };
type Goal = { title: string; why: string; color: GoalColor };
export type When = Pick<Item, 'startMinute' | 'durationMin'>;
/** When each thing is, by its ID. */
type Times = Readonly<Record<string, When>>;

/** The milestone that the day is about. */
export const mainStep = 'chapters';
/** More than these would not fit side by side under the goal's bar. */
export const mostSteps = 6;
const usualMinutes = 60;

const firstSteps: readonly Step[] = [
  { id: 'plan', title: 'Make a study plan', due: '4 Dec 2026', done: true },
  { id: mainStep, title: 'Study chapters 1 to 5', due: '18 Dec 2026', done: false },
  { id: 'practice', title: 'Take a practice test', due: '22 Jan 2027', done: false },
];

const others: readonly Pick<Item, 'id' | 'title' | 'color' | 'kind'>[] = [
  { id: 'class', title: 'Biology class', color: 'sky', kind: 'EVENT' },
  { id: 'slides', title: 'Make the slides', color: 'orange', kind: 'TASK' },
];

const firstTimes: Times = {
  [mainStep]: { startMinute: 9 * 60, durationMin: 90 },
  class: { startMinute: 11 * 60, durationMin: 90 },
};

function useDayState() {
  const [goal, setGoal] = useState<Goal>({
    title: 'Pass my final exams',
    why: 'Get the grades I need.',
    color: 'indigo',
  });
  const [steps, setSteps] = useState(firstSteps);
  const [times, setTimes] = useState(firstTimes);

  const items = useMemo(() => {
    const timed = (one: Omit<Item, 'startMinute' | 'durationMin'>): Item => ({
      ...one,
      ...(times[one.id] ?? { startMinute: null, durationMin: usualMinutes }),
    });
    return [
      // One that was done without a plan has nothing to do with the calendar.
      ...steps
        .filter(({ id, done }) => !done || (times[id]?.startMinute ?? null) !== null)
        .map(({ id, title, done }) =>
          timed({ id, title, color: goal.color, kind: 'TASK', completed: done }),
        ),
      ...others.map((one) => timed({ ...one, completed: false })),
    ];
  }, [goal.color, steps, times]);

  return {
    goal,
    /** Never empty, for the parts of the page that need something to show. */
    goalTitle: goal.title.trim() || 'Your goal',
    changeGoal: (changes: Partial<Goal>) => {
      setGoal((now) => ({ ...now, ...changes }));
    },
    steps,
    addStep: (title: string) => {
      setSteps((now) => [
        ...now,
        { id: `own-${String(now.length)}`, title, due: null, done: false },
      ]);
    },
    setDone: (id: string, done: boolean) => {
      setSteps((now) => now.map((one) => (one.id === id ? { ...one, done } : one)));
    },
    /** Everything there is to plan, planned or not. */
    items,
    plan: (id: string, when: When) => {
      setTimes((now) => ({ ...now, [id]: when }));
    },
  };
}

const DayContext = createContext<ReturnType<typeof useDayState> | null>(null);

/**
 * One goal and one morning for every part of the page that shows them, so that what is changed in
 * one is there in the next. It lasts as long as the page does.
 */
export function DayProvider({ children }: Readonly<{ children: ReactNode }>) {
  return <DayContext value={useDayState()}>{children}</DayContext>;
}

export function useDay() {
  const day = use(DayContext);
  if (!day) throw new Error('useDay needs a DayProvider.');
  return day;
}
