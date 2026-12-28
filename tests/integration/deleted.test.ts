import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as exportAccount } from '@/app/api/v1/account/route';
import { POST as restoreItem } from '@/app/api/v1/deleted/[itemId]/restore/route';
import { DELETE as forgetItem } from '@/app/api/v1/deleted/[itemId]/route';
import { GET as getDeleted } from '@/app/api/v1/deleted/route';
import { DELETE as deleteGoal } from '@/app/api/v1/goals/[goalId]/route';
import { GET as getGoals } from '@/app/api/v1/goals/route';
import { DELETE as deleteMilestone } from '@/app/api/v1/milestones/[milestoneId]/route';
import { accountExportSchema } from '@/contracts/account';
import { deletedListSchema } from '@/contracts/deleted';
import { goalListSchema } from '@/contracts/goals';
import { mostDeletedKept } from '@/domain/account/limits';
import { db } from '@/server/db/client';
import { cleanUp } from '@/server/services/account';
import { call, createGuest, deleteUsers } from './helpers';

type Guest = Awaited<ReturnType<typeof createGuest>>;
const guests: Guest[] = [];
const day = 24 * 60 * 60_000;
const on = (date: string) => new Date(`${date}T00:00:00Z`);

async function newGuest() {
  const guest = await createGuest();
  guests.push(guest);
  // Only what a test puts there.
  await db().goal.deleteMany({ where: { userId: guest.id } });
  return guest;
}

let other: Guest;
beforeAll(async () => {
  other = await newGuest();
});
afterAll(async () => {
  await deleteUsers(guests.map((guest) => guest.id));
  await db().$disconnect();
});

/** A goal with every kind of thing that can hang on it. */
async function fullGoal() {
  const guest = await newGuest();
  const userId = guest.id;
  const ids = {
    goal: crypto.randomUUID(),
    done: crypto.randomUUID(),
    open: crypto.randomUUID(),
    repeat: crypto.randomUUID(),
    otherRepeat: crypto.randomUUID(),
    once: crypto.randomUUID(),
    changedDay: crypto.randomUUID(),
    borrowedDay: crypto.randomUUID(),
  };
  const goalId = ids.goal;
  const milestoneId = ids.open;
  await db().goal.create({
    data: {
      id: goalId,
      userId,
      title: 'Ship it',
      why: 'To show it',
      tag: 'Business',
      color: 'teal',
      status: 'PAUSED',
      targetDate: on('2027-02-12'),
      position: 4,
    },
  });
  await db().milestone.createMany({
    data: [
      { id: ids.done, userId, goalId, title: 'Sketch', position: 0, completedAt: new Date() },
      { id: ids.open, userId, goalId, title: 'Build', position: 1, dueDate: on('2027-01-10') },
    ],
  });
  const time = { startMinute: 540, durationMin: 60 };
  await db().blockSeries.createMany({
    data: [
      // Goes with its milestone.
      {
        id: ids.repeat,
        userId,
        title: 'Practise',
        weekdays: [2],
        startsOn: on('2026-12-22'),
        goalId,
        milestoneId,
        ...time,
      },
      // Stays, with one of its days on the milestone.
      {
        id: ids.otherRepeat,
        userId,
        title: 'Study',
        weekdays: [3],
        startsOn: on('2026-12-23'),
        ...time,
      },
      // Stays, without its goal.
      { userId, title: 'Review', weekdays: [5], startsOn: on('2026-12-25'), goalId, ...time },
    ],
  });
  await db().timeBlock.createMany({
    data: [
      {
        id: ids.once,
        userId,
        title: 'Build',
        kind: 'TASK',
        localDate: on('2026-12-21'),
        goalId,
        milestoneId,
        isImportant: true,
        ...time,
      },
      { userId, title: 'Planning', localDate: on('2026-12-28'), goalId, ...time },
      { userId, title: 'Lunch', localDate: on('2026-12-28'), ...time },
      {
        id: ids.changedDay,
        userId,
        title: 'Practise more',
        localDate: on('2026-12-30'),
        seriesId: ids.repeat,
        occurrenceDate: on('2026-12-29'),
        goalId,
        milestoneId,
        ...time,
      },
      {
        userId,
        title: 'Practise',
        localDate: on('2027-01-05'),
        seriesId: ids.repeat,
        occurrenceDate: on('2027-01-05'),
        isSkipped: true,
        ...time,
      },
      {
        id: ids.borrowedDay,
        userId,
        title: 'Study',
        localDate: on('2026-12-30'),
        seriesId: ids.otherRepeat,
        occurrenceDate: on('2026-12-30'),
        goalId,
        milestoneId,
        ...time,
      },
    ],
  });
  const session = (links: object, hour: number) => ({
    id: crypto.randomUUID(),
    userId,
    title: 'Work',
    status: 'COMPLETED' as const,
    startedAt: new Date(Date.UTC(2026, 11, 21, hour)),
    endedAt: new Date(Date.UTC(2026, 11, 21, hour, 45)),
    ...links,
  });
  await db().focusSession.createMany({
    data: [
      session({ goalId, milestoneId, timeBlockId: ids.once }, 9),
      session({ goalId }, 11),
      session({ timeBlockId: ids.changedDay }, 13),
      session({ goalId, milestoneId, timeBlockId: ids.borrowedDay }, 15),
      session({ tag: 'Content' }, 17),
    ],
  });
  return { guest, ids };
}

/** Everything the account has that a goal can touch, row by row. */
async function everything({ id: userId }: Guest) {
  const query = { where: { userId }, orderBy: { id: 'asc' } } as const;
  return {
    goals: await db().goal.findMany(query),
    milestones: await db().milestone.findMany(query),
    series: await db().blockSeries.findMany(query),
    blocks: await db().timeBlock.findMany(query),
    sessions: await db().focusSession.findMany({
      ...query,
      // A session keeps the tag it had from its goal, which no longer counts once it has one.
      omit: { tag: true },
    }),
  };
}

const removeGoal = ({ cookie }: Guest, goalId: string) =>
  call(deleteGoal, { cookie, method: 'DELETE', params: { goalId } });
const removeMilestone = ({ cookie }: Guest, milestoneId: string) =>
  call(deleteMilestone, { cookie, method: 'DELETE', params: { milestoneId } });
const restore = ({ cookie }: Guest, itemId: string) =>
  call(restoreItem, { cookie, method: 'POST', params: { itemId } });
const forget = ({ cookie }: Guest, itemId: string) =>
  call(forgetItem, { cookie, method: 'DELETE', params: { itemId } });
const deletedOf = async ({ cookie }: Guest) =>
  deletedListSchema.parse(await (await call(getDeleted, { cookie })).json()).items;
const goalsOf = async ({ cookie }: Guest) =>
  goalListSchema.parse(await (await call(getGoals, { cookie })).json()).goals;

describe('a deleted goal', () => {
  it('comes back with everything that went with it', async () => {
    const { guest, ids } = await fullGoal();
    const before = await everything(guest);

    expect((await removeGoal(guest, ids.goal)).status).toBe(204);
    const without = await everything(guest);
    expect(without.goals).toEqual([]);
    expect(without.milestones).toEqual([]);
    expect(without.blocks.filter((one) => one.goalId === ids.goal && !one.isSkipped)).toEqual([]);
    expect(await goalsOf(guest)).toEqual([]);
    expect(await deletedOf(guest)).toMatchObject([
      {
        id: ids.goal,
        kind: 'GOAL',
        title: 'Ship it',
        color: 'teal',
        milestoneCount: 2,
        goal: null,
      },
    ]);

    expect((await restore(guest, ids.goal)).status).toBe(204);
    expect(await everything(guest)).toEqual(before);
    expect(await deletedOf(guest)).toEqual([]);
  });

  it('leaves alone what has been put on something else since', async () => {
    const { guest, ids } = await fullGoal();
    const { id: userId } = guest;
    await removeGoal(guest, ids.goal);
    const next = await db().goal.create({
      data: { userId, title: 'Another', color: 'red', position: 0 },
    });
    await db().timeBlock.updateMany({
      where: { userId, title: 'Planning' },
      data: { goalId: next.id },
    });
    await db().focusSession.updateMany({ where: { userId }, data: { goalId: next.id } });
    // The repeat that one of its days was on goes for good.
    await db().blockSeries.deleteMany({ where: { id: ids.otherRepeat } });

    expect((await restore(guest, ids.goal)).status).toBe(204);
    const after = await everything(guest);
    expect(after.blocks.find((one) => one.title === 'Planning')?.goalId).toBe(next.id);
    expect(after.sessions.every((one) => one.goalId === next.id)).toBe(true);
    expect(after.blocks.some((one) => one.id === ids.borrowedDay)).toBe(false);
    expect(after.blocks.some((one) => one.id === ids.once)).toBe(true);
  });

  it('can be restored once, however often it is asked for', async () => {
    const { guest, ids } = await fullGoal();
    await removeGoal(guest, ids.goal);

    const answers = await Promise.all([restore(guest, ids.goal), restore(guest, ids.goal)]);

    expect(answers.map((one) => one.status).sort((a, b) => a - b)).toEqual([204, 404]);
    expect(await goalsOf(guest)).toHaveLength(1);
  });
});

describe('a deleted milestone', () => {
  it('comes back to its goal with its calendar entries and sessions', async () => {
    const { guest, ids } = await fullGoal();
    const before = await everything(guest);

    expect((await removeMilestone(guest, ids.open)).status).toBe(204);
    expect((await goalsOf(guest))[0]?.milestones).toHaveLength(1);
    expect(await deletedOf(guest)).toMatchObject([
      {
        id: ids.open,
        kind: 'MILESTONE',
        title: 'Build',
        color: 'teal',
        goal: { title: 'Ship it', isDeleted: false },
      },
    ]);

    expect((await restore(guest, ids.open)).status).toBe(204);
    expect(await everything(guest)).toEqual(before);
  });

  it('brings its goal along if that was deleted after it', async () => {
    const { guest, ids } = await fullGoal();
    const before = await everything(guest);
    await removeMilestone(guest, ids.open);
    await removeGoal(guest, ids.goal);
    expect(await deletedOf(guest)).toMatchObject([
      { kind: 'GOAL', milestoneCount: 1 },
      { kind: 'MILESTONE', goal: { title: 'Ship it', isDeleted: true } },
    ]);

    expect((await restore(guest, ids.open)).status).toBe(204);
    expect(await everything(guest)).toEqual(before);
    expect(await deletedOf(guest)).toEqual([]);
  });
});

describe('what is kept', () => {
  it('belongs to one account only', async () => {
    const { guest, ids } = await fullGoal();
    await removeGoal(guest, ids.goal);

    expect(await deletedOf(other)).toEqual([]);
    expect((await restore(other, ids.goal)).status).toBe(404);
    expect((await forget(other, ids.goal)).status).toBe(404);
    expect((await call(getDeleted)).status).toBe(401);
    expect(await deletedOf(guest)).toHaveLength(1);
  });

  it('can be deleted for good, a goal with the milestones deleted from it', async () => {
    const { guest, ids } = await fullGoal();
    await removeMilestone(guest, ids.done);
    await removeGoal(guest, ids.goal);

    expect((await forget(guest, ids.goal)).status).toBe(204);
    expect(await deletedOf(guest)).toEqual([]);
    expect((await restore(guest, ids.goal)).status).toBe(404);
    expect((await restore(guest, ids.done)).status).toBe(404);
  });

  it('is gone after thirty days', async () => {
    const { guest, ids } = await fullGoal();
    await removeMilestone(guest, ids.done);
    await removeGoal(guest, ids.goal);
    const age = (id: string, days: number) =>
      db().deletedItem.update({
        where: { id },
        data: { deletedAt: new Date(Date.now() - days * day) },
      });
    await age(ids.done, 30);
    await age(ids.goal, 29.9);

    // Even before the clean-up has been.
    expect((await deletedOf(guest)).map((one) => one.id)).toEqual([ids.goal]);
    expect((await restore(guest, ids.done)).status).toBe(404);
    await cleanUp();
    expect(await db().deletedItem.count({ where: { userId: guest.id } })).toBe(1);
  });

  it('makes room for new ones, the oldest first', async () => {
    const { guest, ids } = await fullGoal();
    const { id: userId } = guest;
    await db().deletedItem.createMany({
      data: Array.from({ length: mostDeletedKept }, (_, index) => ({
        id: `${userId}-${String(index)}`,
        userId,
        kind: 'GOAL' as const,
        goalId: `${userId}-${String(index)}`,
        title: 'Old',
        content: {},
        deletedAt: new Date(Date.now() - (index + 1) * 60_000),
      })),
    });

    await removeGoal(guest, ids.goal);

    const kept = (await deletedOf(guest)).map((one) => one.id);
    expect(kept).toHaveLength(mostDeletedKept);
    expect(kept[0]).toBe(ids.goal);
    expect(kept).not.toContain(`${userId}-${String(mostDeletedKept - 1)}`);
  });

  it('is in the export, and says nothing of who else there is', async () => {
    const { guest, ids } = await fullGoal();
    await removeGoal(guest, ids.goal);

    const text = await (await call(exportAccount, { cookie: guest.cookie })).text();
    const { deleted } = accountExportSchema.parse(JSON.parse(text));

    expect(deleted).toMatchObject([{ kind: 'GOAL', title: 'Ship it' }]);
    expect(JSON.stringify(deleted[0]?.content)).toContain('To show it');
    expect(text).not.toContain(guest.id);
  });
});
