import { addDays, daysBetween, weekOf, type LocalDate } from '@/domain/schedule/calendar';
import { weekdayOf } from '@/domain/schedule/blocks';
import { clockAt, isTimeZone, timeAt } from '@/domain/sessions/time-zone';
import { db } from '../db/client';
import { toDate } from './dates';

const minute = 60_000;

/**
 * Gives a new guest something to explore. Dates are relative, so they never look stale. The
 * calendar needs to know where the visitor is, so without a time zone there are only goals.
 */
export async function addSampleData(userId: string, timeZone?: string | null, now = Date.now()) {
  const zone = timeZone && isTimeZone(timeZone) ? timeZone : null;
  const { date: today } = clockAt(now, zone ?? 'UTC');
  const inDays = (days: number) => toDate(addDays(today, days));

  const goals = [
    {
      title: 'Pass my final exams',
      why: 'Get the grades I need.',
      color: 'indigo',
      tag: 'Academics',
      targetDate: inDays(60),
      milestones: [
        { title: 'Make a study plan', completedAt: new Date(now) },
        { title: 'Study chapters 1 to 5', dueDate: inDays(14) },
        { title: 'Take a practice test', dueDate: inDays(45) },
      ],
    },
    {
      title: 'Run a marathon',
      why: 'Get fit, one run at a time.',
      color: 'teal',
      tag: 'Health',
      targetDate: inDays(180),
      milestones: [{ title: 'Run 10 km without stopping', dueDate: inDays(30) }],
    },
  ];

  const ids: string[] = [];
  for (const [position, { milestones, ...goal }] of goals.entries()) {
    const { id } = await db().goal.create({
      data: {
        ...goal,
        userId,
        position,
        milestones: {
          // The composite relation fills in `goalId` and `userId` from the goal.
          create: milestones.map((milestone, index) => ({ ...milestone, position: index })),
        },
      },
      select: { id: true },
    });
    ids.push(id);
  }

  const [exams, running] = ids;
  if (zone && exams && running) await addSampleWeek(userId, { exams, running }, zone, now);
}

/** When each day's deep work really began and how long it lasted, by how many days ago it was. */
const worked = [
  { late: 4, minutes: 78, note: 'Finished chapter 2. Chapter 3 is next.' },
  { late: 0, minutes: 90, note: null },
  { late: 12, minutes: 52, note: 'Slow start, but chapter 1 makes sense now.' },
] as const;

/** Last week and this one: deep work most mornings, a run twice a week, and one day missed. */
async function addSampleWeek(
  userId: string,
  goals: { exams: string; running: string },
  timeZone: string,
  now: number,
) {
  const { date: today, minute: nowMinute } = clockAt(now, timeZone);
  const monday = weekOf(addDays(today, -7))[0] ?? today;
  const plan = { startMinute: 9 * 60, durationMin: 90 };

  const { id: seriesId } = await db().blockSeries.create({
    data: {
      ...plan,
      userId,
      title: 'Study for exams',
      kind: 'DEEP_WORK',
      goalId: goals.exams,
      weekdays: [1, 2, 3, 4, 5],
      startsOn: toDate(monday),
    },
    select: { id: true },
  });
  await db().blockSeries.create({
    data: {
      userId,
      title: 'Morning run',
      kind: 'EVENT',
      goalId: goals.running,
      weekdays: [2, 6],
      startMinute: 7 * 60 + 30,
      durationMin: 45,
      startsOn: toDate(monday),
    },
  });

  // Something still to do today, unless the day is nearly over.
  const later = Math.ceil((nowMinute + 1) / 60) * 60;
  if (later <= 21 * 60) {
    await db().timeBlock.create({
      data: {
        userId,
        title: 'Review my class notes',
        kind: 'DEEP_WORK',
        goalId: goals.exams,
        localDate: toDate(today),
        startMinute: later,
        durationMin: 60,
      },
    });
  }

  // The working days so far, the latest first. The second is left as missed. Today counts once its
  // work would be over, so that nobody is greeted by a missed morning.
  const before: LocalDate[] = [];
  const todayIsDone = nowMinute >= plan.startMinute + plan.durationMin + 15;
  for (let days = todayIsDone ? 0 : 1; days <= daysBetween(monday, today); days += 1) {
    const date = addDays(today, -days);
    if (weekdayOf(date) <= 5) before.push(date);
  }
  const days = before.filter((_, index) => index !== 1);

  for (const [index, date] of days.entries()) {
    const { late, minutes, note } = worked[index % worked.length] ?? worked[0];
    const startedAt = new Date(timeAt(date, plan.startMinute + late, timeZone));
    const endedAt = new Date(startedAt.getTime() + minutes * minute);
    await db().focusSession.create({
      data: {
        id: crypto.randomUUID(),
        title: 'Study for exams',
        status: 'COMPLETED',
        startedAt,
        endedAt,
        timeZone,
        plannedMinutes: plan.durationMin,
        reflection: index < worked.length ? note : null,
        segments: { create: { startedAt, endedAt } },
        user: { connect: { id: userId } },
        goal: { connect: { id: goals.exams } },
        timeBlock: {
          create: {
            ...plan,
            userId,
            title: 'Study for exams',
            kind: 'DEEP_WORK',
            goalId: goals.exams,
            seriesId,
            occurrenceDate: toDate(date),
            localDate: toDate(date),
          },
        },
      },
    });
  }
}
