import { z } from 'zod';
import type { DeletedItem } from '@/contracts/deleted';
import { mostDeletedKept } from '@/domain/account/limits';
import { keptSince } from '@/domain/goals/deleted';
import { goalStatuses, toColor } from '@/domain/goals/goal';
import { blockKinds } from '@/domain/schedule/blocks';
import { db, type Database } from '../db/client';
import {
  Prisma,
  type BlockSeries,
  type Goal,
  type Milestone,
  type TimeBlock,
} from '../db/generated/prisma/client';
import { NotFoundError } from './errors';
import { requireRoom, requireRoomForMilestone } from './limits';

/*
 * What was deleted is copied out of its tables, and copied back if it is wanted again. Everything
 * else goes on as if it were gone. Every function takes the signed-in user's ID, puts it in every
 * query, and never takes an owner from a copy.
 */

type Copied<Row> = z.ZodType<Omit<Row, 'userId'>>;
const id = z.string();
const link = id.nullable();
const text = z.string().nullable();
const number = z.number().int();
const time = z.coerce.date<string>();

// One of these stops compiling when its table gets a column. Give that a default here, for copies
// made before it.
const goalRow: Copied<Goal> = z.object({
  id,
  title: z.string(),
  why: text,
  tag: text,
  status: z.enum(goalStatuses),
  color: z.string(),
  targetDate: time.nullable(),
  position: number,
  createdAt: time,
  updatedAt: time,
});
const milestoneRow: Copied<Milestone> = z.object({
  id,
  goalId: id,
  title: z.string(),
  position: number,
  dueDate: time.nullable(),
  completedAt: time.nullable(),
});
const entry = {
  id,
  title: z.string(),
  notes: text,
  kind: z.enum(blockKinds),
  color: text,
  startMinute: number.nullable(),
  durationMin: number.nullable(),
  goalId: link,
  milestoneId: link,
  createdAt: time,
};
const seriesRow: Copied<BlockSeries> = z.object({
  ...entry,
  weekdays: z.array(number),
  startsOn: time,
  endsOn: time.nullable(),
});
const blockRow: Copied<TimeBlock> = z.object({
  ...entry,
  localDate: time,
  endDate: time.nullable(),
  isImportant: z.boolean(),
  seriesId: link,
  occurrenceDate: time.nullable(),
  isSkipped: z.boolean(),
});

const contentSchema = z.object({
  /** Missing for a milestone, whose goal stayed. */
  goal: goalRow.nullable(),
  milestones: z.array(milestoneRow),
  series: z.array(seriesRow),
  blocks: z.array(blockRow),
  /** What stayed, but was linked to something that went. */
  links: z.object({
    blocks: z.array(id),
    series: z.array(id),
    sessions: z.array(z.object({ id, goalId: link, milestoneId: link, timeBlockId: link })),
  }),
});
type Content = z.output<typeof contentSchema>;

const idsOf = (rows: readonly { id: string }[]) => rows.map((row) => row.id);

/** Copies what is about to go, and notes what it is linked to. */
async function copy(
  tx: Database,
  userId: string,
  goal: Goal | null,
  milestones: Milestone[],
): Promise<Content> {
  const milestoneIds = idsOf(milestones);
  const series = await tx.blockSeries.findMany({
    where: { userId, milestoneId: { in: milestoneIds } },
  });
  const blocks = await tx.timeBlock.findMany({
    // The changed days of a repeat go with it.
    where: {
      userId,
      OR: [{ milestoneId: { in: milestoneIds } }, { seriesId: { in: idsOf(series) } }],
    },
  });
  const ofGoal = { where: { userId, goalId: goal?.id ?? '' }, select: { id: true } } as const;
  const gone = new Set([...idsOf(series), ...idsOf(blocks)]);
  const staying = (rows: { id: string }[]) => idsOf(rows).filter((one) => !gone.has(one));
  return {
    goal,
    milestones,
    series,
    blocks,
    links: {
      blocks: goal ? staying(await tx.timeBlock.findMany(ofGoal)) : [],
      series: goal ? staying(await tx.blockSeries.findMany(ofGoal)) : [],
      sessions: await tx.focusSession.findMany({
        where: {
          userId,
          OR: [
            ...(goal ? [{ goalId: goal.id }] : []),
            { milestoneId: { in: milestoneIds } },
            { timeBlockId: { in: idsOf(blocks) } },
          ],
        },
        select: { id: true, goalId: true, milestoneId: true, timeBlockId: true },
      }),
    },
  };
}

type About = Pick<
  Prisma.DeletedItemUncheckedCreateInput,
  'id' | 'kind' | 'goalId' | 'title' | 'color' | 'milestoneCount'
>;

async function keep(tx: Database, userId: string, about: About, content: Content) {
  // Read by its schema on the way in too, which leaves the owner out of every row.
  const plain: unknown = JSON.parse(JSON.stringify(content));
  const kept: unknown = JSON.parse(JSON.stringify(contentSchema.parse(plain)));
  await tx.deletedItem.create({
    data: { ...about, userId, content: kept as Prisma.InputJsonObject },
  });
  // The oldest make room. A milestone's goal is never among them before it, being deleted later.
  const extra = await tx.deletedItem.findMany({
    where: { userId },
    orderBy: [{ deletedAt: 'desc' }, { id: 'asc' }],
    skip: mostDeletedKept,
    select: { id: true },
  });
  if (extra.length > 0) {
    await tx.deletedItem.deleteMany({ where: { userId, id: { in: idsOf(extra) } } });
  }
}

/**
 * Takes milestones off the calendar. A changed day of a repeat that stays is skipped rather than
 * deleted, which would bring the original day back.
 */
async function removeEntries(tx: Database, userId: string, milestoneIds: string[]) {
  const where = { userId, milestoneId: { in: milestoneIds } };
  await tx.timeBlock.updateMany({
    where: { ...where, seriesId: { not: null } },
    data: { isSkipped: true, milestoneId: null },
  });
  await tx.timeBlock.deleteMany({ where: { ...where, seriesId: null } });
  await tx.blockSeries.deleteMany({ where });
}

export async function deleteGoal(userId: string, goalId: string) {
  await db().$transaction(async (tx) => {
    const goal = await tx.goal.findFirst({ where: { id: goalId, userId } });
    if (!goal) throw new NotFoundError();
    const milestones = await tx.milestone.findMany({ where: { userId, goalId } });
    const content = await copy(tx, userId, goal, milestones);
    await removeEntries(tx, userId, idsOf(milestones));
    // Its sessions stay in the history, and so does what kind of work they were.
    await tx.focusSession.updateMany({ where: { userId, goalId }, data: { tag: goal.tag } });
    const { count } = await tx.goal.deleteMany({ where: { id: goalId, userId } });
    // Another request got there first.
    if (count === 0) throw new NotFoundError();
    const { title, color } = goal;
    const about = { id: goalId, goalId, title, color, milestoneCount: milestones.length };
    await keep(tx, userId, { ...about, kind: 'GOAL' }, content);
  });
}

export async function deleteMilestone(userId: string, milestoneId: string) {
  await db().$transaction(async (tx) => {
    const milestone = await tx.milestone.findFirst({ where: { id: milestoneId, userId } });
    if (!milestone) throw new NotFoundError();
    const content = await copy(tx, userId, null, [milestone]);
    await removeEntries(tx, userId, [milestoneId]);
    const { count } = await tx.milestone.deleteMany({ where: { id: milestoneId, userId } });
    if (count === 0) throw new NotFoundError();
    const { goalId, title } = milestone;
    await keep(tx, userId, { id: milestoneId, kind: 'MILESTONE', goalId, title }, content);
  });
}

const stillKept = (now: number) => ({ deletedAt: { gt: new Date(keptSince(now)) } });

/** What can be brought back, the latest first. */
export async function listDeleted(userId: string, now = Date.now()): Promise<DeletedItem[]> {
  const rows = await db().deletedItem.findMany({
    where: { userId, ...stillKept(now) },
    orderBy: [{ deletedAt: 'desc' }, { id: 'asc' }],
    omit: { content: true },
  });
  const goals = await db().goal.findMany({
    where: { userId, id: { in: rows.map((row) => row.goalId) } },
    select: { id: true, title: true, color: true },
  });
  return rows.map((row) => {
    const goal =
      goals.find((one) => one.id === row.goalId) ??
      rows.find((one) => one.kind === 'GOAL' && one.id === row.goalId);
    return {
      id: row.id,
      kind: row.kind,
      title: row.title,
      color: toColor(goal?.color) ?? 'indigo',
      milestoneCount: row.milestoneCount,
      goal:
        row.kind === 'MILESTONE' && goal
          ? { title: goal.title, isDeleted: !goals.some((one) => one.id === row.goalId) }
          : null,
      deletedAt: row.deletedAt.toISOString(),
    };
  });
}

/** Takes a copy out, so that only one of two requests can use it. */
async function take(tx: Database, userId: string, itemId: string): Promise<Content> {
  const where = { id: itemId, userId, ...stillKept(Date.now()) };
  const row = await tx.deletedItem.findFirst({ where, select: { content: true } });
  const { count } = await tx.deletedItem.deleteMany({ where });
  if (!row || count === 0) throw new NotFoundError('This can’t be brought back any more.');
  return contentSchema.parse(row.content);
}

/** Puts a goal or milestone back as it was. A milestone brings its goal along if that is gone. */
export async function restoreDeleted(userId: string, itemId: string) {
  await db().$transaction(async (tx) => {
    const content = await take(tx, userId, itemId);
    const goalId = content.goal ? null : content.milestones[0]?.goalId;
    if (goalId && (await tx.goal.count({ where: { id: goalId, userId } })) === 0) {
      await putBack(tx, userId, await take(tx, userId, goalId));
    }
    await putBack(tx, userId, content);
  });
}

async function putBack(tx: Database, userId: string, content: Content) {
  const { goal, milestones, series, blocks, links } = content;
  if (goal) {
    await requireRoom(tx, userId, 'goals');
    await requireRoom(tx, userId, 'milestones', milestones.length);
  } else if (milestones[0]) await requireRoomForMilestone(tx, userId, milestones[0].goalId);
  await requireRoom(tx, userId, 'repeats', series.length);
  await requireRoom(tx, userId, 'blocks', blocks.length);

  if (goal) await tx.goal.create({ data: { ...goal, userId } });
  await tx.milestone.createMany({ data: milestones.map((row) => ({ ...row, userId })) });

  // A changed day can be on another goal than its repeat, and that one may have gone since.
  const entries = [...series, ...blocks];
  const live = new Set([
    ...idsOf(
      await tx.goal.findMany({
        where: { userId, id: { in: entries.flatMap(({ goalId }) => goalId ?? []) } },
        select: { id: true },
      }),
    ),
    ...idsOf(
      await tx.milestone.findMany({
        where: { userId, id: { in: entries.flatMap(({ milestoneId }) => milestoneId ?? []) } },
        select: { id: true },
      }),
    ),
  ]);
  const linked = <Row extends { goalId: string | null; milestoneId: string | null }>(row: Row) => ({
    ...row,
    userId,
    goalId: row.goalId !== null && live.has(row.goalId) ? row.goalId : null,
    milestoneId: row.milestoneId !== null && live.has(row.milestoneId) ? row.milestoneId : null,
  });
  await tx.blockSeries.createMany({ data: series.map(linked) });
  const repeats = new Set(
    idsOf(
      await tx.blockSeries.findMany({
        where: { userId, id: { in: blocks.flatMap(({ seriesId }) => seriesId ?? []) } },
        select: { id: true },
      }),
    ),
  );
  // Changed days of a repeat that stayed were only skipped.
  const own = new Set(idsOf(series));
  for (const { id: blockId, seriesId, goalId, milestoneId, isSkipped } of blocks.map(linked)) {
    if (seriesId === null || own.has(seriesId)) continue;
    await tx.timeBlock.updateMany({
      where: { id: blockId, userId, isSkipped: true, milestoneId: null },
      data: { goalId, milestoneId, isSkipped },
    });
  }
  await tx.timeBlock.createMany({
    data: blocks
      // Without its repeat, a changed day has nothing to change.
      .filter(({ seriesId }) => seriesId === null || repeats.has(seriesId))
      .map(linked),
    // Those that were only skipped, or a day that has been changed again since.
    skipDuplicates: true,
  });

  if (goal) {
    const data = { goalId: goal.id };
    const unlinked = (ids: string[]) => ({ userId, id: { in: ids }, goalId: null });
    await tx.timeBlock.updateMany({ where: unlinked(links.blocks), data });
    await tx.blockSeries.updateMany({ where: unlinked(links.series), data });
  }
  await relink(tx, userId, 'goalId', links.sessions);
  await relink(tx, userId, 'milestoneId', links.sessions);
  await relink(tx, userId, 'timeBlockId', links.sessions);
}

const tables = { goalId: 'Goal', milestoneId: 'Milestone', timeBlockId: 'TimeBlock' } as const;

/**
 * Links sessions again to what they were on, unless they have been put on something else since. In
 * one statement, because there can be hundreds and each may be on another block.
 */
async function relink(
  tx: Database,
  userId: string,
  column: keyof typeof tables,
  sessions: Content['links']['sessions'],
) {
  const pairs = sessions.flatMap((one) => (one[column] ? [[one.id, one[column]] as const] : []));
  if (pairs.length === 0) return;
  const field = Prisma.raw(`"${column}"`);
  await tx.$executeRaw`
    UPDATE "FocusSession" AS session SET ${field} = target."id"
    FROM unnest(${pairs.map(([from]) => from)}::text[], ${pairs.map(([, to]) => to)}::text[]) AS link("from", "to")
    JOIN ${Prisma.raw(`"${tables[column]}"`)} AS target ON target."id" = link."to" AND target."userId" = ${userId}
    WHERE session."id" = link."from" AND session."userId" = ${userId} AND session.${field} IS NULL`;
}

/** Deletes a copy for good. A goal's milestones that were deleted before it can't do without it. */
export async function forgetDeleted(userId: string, itemId: string) {
  const { count } = await db().deletedItem.deleteMany({
    where: { userId, OR: [{ id: itemId }, { goalId: itemId }] },
  });
  if (count === 0) throw new NotFoundError();
}

/** Deletes every copy whose time is up. */
export async function forgetExpired(now: Date) {
  await db().deletedItem.deleteMany({
    where: { deletedAt: { lte: new Date(keptSince(now.getTime())) } },
  });
}

/** The copies themselves, for an account's owner to download. */
export async function exportDeleted(userId: string) {
  const rows = await db().deletedItem.findMany({
    where: { userId },
    orderBy: [{ deletedAt: 'desc' }, { id: 'asc' }],
  });
  return rows.map(({ kind, title, deletedAt, content }) => ({
    kind,
    title,
    deletedAt: deletedAt.toISOString(),
    content,
  }));
}
