/** The sample account in the pictures: three goals, a planned week and six weeks of work. */
import type { Page } from '@playwright/test';
import { join } from 'node:path';
import { Client } from 'pg';

process.loadEnvFile(join(import.meta.dirname, '../../.env'));

export const site = 'http://localhost:3000';
export const timeZone = 'Europe/London';
/** A Wednesday, soon after the session that the page is about. */
export const now = new Date('2026-12-16T10:41:00Z');

const { hostname } = new URL(process.env.DATABASE_URL ?? 'postgres://missing');
if (!['localhost', '127.0.0.1'].includes(hostname)) {
  throw new Error('This writes sample data, so it only runs against a local database.');
}

type Api = Page['request'];

const goals = [
  {
    title: 'Ship a portfolio project',
    why: 'Show what I can build from start to finish.',
    color: 'indigo',
    tag: 'Business',
    targetDate: '2027-02-12',
    milestones: [
      ['Sketch the main screens', '2026-12-04', true],
      ['Build the first working version', '2026-12-18', true],
      ['Put it online', '2027-01-22', false],
    ],
  },
  {
    title: 'Pass the statistics exam',
    why: null,
    color: 'orange',
    tag: 'Academics',
    targetDate: '2027-01-14',
    milestones: [
      ['Finish the lecture notes', '2026-11-20', true],
      ['Problem sets 1 to 5', '2026-12-08', true],
      ['Problem set 6', '2026-12-17', false],
      ['Sit a past paper', '2027-01-06', false],
    ],
  },
  {
    title: 'Run a 10K',
    why: 'More energy during the week.',
    color: 'teal',
    tag: 'Health',
    targetDate: '2027-03-20',
    milestones: [
      ['Run 5 km without stopping', '2026-12-10', true],
      ['Run 8 km', '2027-01-30', false],
    ],
  },
] as const;

/** Adds the goals and the week through the API, and past sessions straight to the database. */
export async function fill(api: Api) {
  const call = async (path: string, method: string, data?: unknown): Promise<unknown> => {
    const response = await api.fetch(`${site}/api/v1${path}`, { method, data });
    if (!response.ok()) throw new Error(`${method} ${path}: ${await response.text()}`);
    return response.status() === 204 ? null : response.json();
  };

  const { goals: samples } = (await call('/goals', 'GET')) as { goals: { id: string }[] };
  for (const { id } of samples) await call(`/goals/${id}`, 'DELETE');

  const ids: string[] = [];
  const steps = new Map<string, string>();
  for (const { milestones, ...goal } of goals) {
    const { id } = (await call('/goals', 'POST', goal)) as { id: string };
    ids.push(id);
    for (const [title, dueDate, completed] of milestones) {
      const step = (await call(`/goals/${id}/milestones`, 'POST', { title, dueDate })) as {
        id: string;
      };
      steps.set(title, step.id);
      if (completed) await call(`/milestones/${step.id}`, 'PATCH', { completed });
    }
  }
  const [project = '', exam = '', run = ''] = ids;

  const at = (hour: number, minutes: number) => ({
    startMinute: hour * 60,
    durationMin: minutes,
  });
  const revision = crypto.randomUUID();
  const allDay = { startMinute: null, durationMin: null };
  const blocks = [
    {
      title: 'Portfolio project',
      kind: 'DEEP_WORK',
      goalId: project,
      date: '2026-11-09',
      ...at(9, 90),
      repeat: 'weekly',
      weekdays: [1, 2, 3, 4, 5],
    },
    {
      title: 'Morning run',
      kind: 'EVENT',
      goalId: run,
      date: '2026-11-10',
      ...at(7.5, 45),
      repeat: 'weekly',
      weekdays: [2, 4, 6],
    },
    {
      title: 'Statistics lecture',
      kind: 'EVENT',
      date: '2026-12-14',
      ...at(11, 90),
      repeat: 'weekly',
      weekdays: [1, 3],
    },
    {
      title: 'Problem set 6',
      kind: 'TASK',
      goalId: exam,
      milestoneId: steps.get('Problem set 6'),
      date: '2026-12-17',
      ...at(13, 120),
    },
    {
      id: revision,
      title: 'Revise chapters 4 and 5',
      kind: 'DEEP_WORK',
      goalId: exam,
      date: '2026-12-15',
      ...at(13.5, 90),
    },
    {
      title: 'Past paper practice',
      kind: 'DEEP_WORK',
      goalId: exam,
      date: '2026-12-16',
      ...at(14, 90),
    },
    { title: 'Lunch with Sam', kind: 'EVENT', date: '2026-12-18', ...at(12, 60) },
    {
      title: 'Write the README',
      kind: 'DEEP_WORK',
      goalId: project,
      date: '2026-12-18',
      ...at(14, 75),
    },
    { title: 'Groceries', kind: 'EVENT', date: '2026-12-19', ...at(11, 45) },
    { title: 'Call home', kind: 'EVENT', date: '2026-12-20', ...at(16, 45) },
    { title: 'Term ends', kind: 'EVENT', color: 'slate', date: '2026-12-18', ...allDay },
    {
      title: 'At my parents’',
      kind: 'EVENT',
      color: 'violet',
      date: '2026-12-19',
      endDate: '2026-12-20',
      ...allDay,
    },
  ];
  for (const block of blocks) await call('/blocks', 'POST', block);

  const { blocks: planned } = (await call('/blocks?from=2026-12-14&to=2026-12-14', 'GET')) as {
    blocks: { title: string; seriesId: string | null }[];
  };
  const mornings = planned.find(({ title }) => title === 'Portfolio project')?.seriesId ?? '';
  const session = (await (await api.get(`${site}/api/auth/get-session`)).json()) as {
    user: { id: string };
  };
  await addSessions(session.user.id, { project, exam, mornings, revision });
}

type Ids = { project: string; exam: string; mornings: string; revision: string };
type Work = {
  title: string;
  goalId: string | null;
  tag: string | null;
  startedAt: Date;
  minutes: number;
  planned: number | null;
  /** The plan it was done for: a day of the repeat, or a block of its own. */
  plan: 'morning' | 'revision' | null;
};

const dayOf = (date: Date) => date.toISOString().slice(0, 10);
const today = dayOf(now);

/** Prisma keeps UTC in columns without a time zone, and `pg` would write this computer's time. */
const utc = (date: Date) => date.toISOString().slice(0, -1);

/** Six weeks of work, the same on every run. */
function pastWork({ project, exam }: Ids): Work[] {
  const lengths = [78, 90, 52, 84, 71, 95, 66];
  const work: Work[] = [];
  const first = Date.UTC(2026, 10, 9);
  for (let day = 0; first + day * 86_400_000 < now.getTime(); day += 1) {
    const midnight = first + day * 86_400_000;
    const date = dayOf(new Date(midnight));
    const weekday = new Date(midnight).getUTCDay();
    const at = (hour: number, minute: number) => new Date(midnight + (hour * 60 + minute) * 60_000);
    // A few mornings go by without it, as they do.
    if (weekday >= 1 && weekday <= 5 && day % 11 !== 7) {
      work.push({
        title: 'Portfolio project',
        goalId: project,
        tag: null,
        startedAt: at(9, date === today ? 4 : ([4, 0, 9, 2, 6][day % 5] ?? 0)),
        minutes: date === today ? 78 : (lengths[day % lengths.length] ?? 60),
        planned: 90,
        plan: 'morning',
      });
    }
    if (date === '2026-12-15' || (date < '2026-12-14' && [2, 4, 0].includes(weekday))) {
      work.push({
        title: 'Statistics',
        goalId: exam,
        tag: null,
        startedAt: at(13, 32 + (day % 5)),
        minutes: date === '2026-12-15' ? 85 : 40 + ((day * 17) % 75),
        planned: 90,
        plan: date === '2026-12-15' ? 'revision' : null,
      });
    }
    if (date < '2026-12-14' && [3, 6].includes(weekday)) {
      work.push({
        title: 'Edit the holiday video',
        goalId: null,
        tag: 'Content',
        startedAt: at(16, 5),
        minutes: 35 + ((day * 23) % 60),
        planned: null,
        plan: null,
      });
    }
  }
  return work;
}

async function addSessions(userId: string, ids: Ids) {
  await withDatabase(async (database) => {
    for (const { title, goalId, tag, startedAt, minutes, planned, plan } of pastWork(ids)) {
      const id = crypto.randomUUID();
      const endedAt = new Date(startedAt.getTime() + minutes * 60_000);
      let blockId = plan === 'revision' ? ids.revision : null;
      if (plan === 'morning') {
        // As the app does when a session starts on a repeat: that day becomes a block of its own.
        blockId = crypto.randomUUID();
        await database.query(
          `insert into "TimeBlock" ("id", "userId", "title", "kind", "localDate", "startMinute", "durationMin", "goalId", "seriesId", "occurrenceDate")
           values ($1, $2, $3, 'DEEP_WORK', $4, 540, 90, $5, $6, $4)`,
          [blockId, userId, title, dayOf(startedAt), goalId, ids.mornings],
        );
      }
      await database.query(
        `insert into "FocusSession" ("id", "userId", "title", "status", "startedAt", "endedAt", "plannedMinutes", "timeZone", "goalId", "tag", "timeBlockId")
         values ($1, $2, $3, 'COMPLETED', $4, $5, $6, $7, $8, $9, $10)`,
        [id, userId, title, utc(startedAt), utc(endedAt), planned, timeZone, goalId, tag, blockId],
      );
      await database.query(
        `insert into "SessionSegment" ("id", "focusSessionId", "startedAt", "endedAt") values ($1, $2, $3, $4)`,
        [crypto.randomUUID(), id, utc(startedAt), utc(endedAt)],
      );
    }
  });
}

/** One connection at a time, which is all that the local database takes. */
export async function withDatabase(work: (database: Client) => Promise<void>) {
  const database = new Client({ connectionString: process.env.DATABASE_URL });
  await database.connect();
  try {
    await work(database);
  } finally {
    await database.end();
  }
}
