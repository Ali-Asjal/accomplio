import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/contracts/sessions';
import type { Timelapse } from '@/contracts/timelapses';
import { createFrameStore } from '@/media/storage/frame-store';
import { tidyFootage } from './sync';

const thisBrowser = crypto.randomUUID();

const sessionOf = (id: string): Session => ({
  id,
  title: 'Study for exams',
  status: 'COMPLETED',
  startedAt: '2026-12-24T09:00:00.000Z',
  endedAt: '2026-12-24T13:00:00.000Z',
  plannedMinutes: null,
  timerMode: 'STOPWATCH',
  pomodoro: null,
  timeZone: 'UTC',
  reflection: null,
  timeBlockId: null,
  goalId: null,
  milestoneId: null,
  goalTitle: null,
  goalColor: null,
  milestoneTitle: null,
  tag: null,
  captureMode: 'FRAMES',
  segments: [{ startedAt: '2026-12-24T09:00:00.000Z', endedAt: '2026-12-24T13:00:00.000Z' }],
});

/** Details of a clip that this browser made and no longer holds. */
const lostClip = (): Timelapse => ({
  id: crypto.randomUUID(),
  focusSessionId: crypto.randomUUID(),
  deviceId: thisBrowser,
  aspectRatio: '16:9',
  width: 1920,
  height: 1080,
  fps: 30,
  durationMs: 30_000,
  sizeBytes: 1_000_000,
  mimeType: 'video/mp4',
  renderer: 'webcodecs',
  createdAt: '2026-12-24T13:01:00.000Z',
});

type Account = { id: string; sessions?: Session[]; timelapses?: Timelapse[] };

/** Answers as the server would for whoever is signed in, and notes every change it is sent. */
function signedInAs({ id, sessions = [], timelapses = [] }: Account) {
  const changes: string[] = [];
  vi.stubGlobal('fetch', (url: string, { method = 'GET' }: RequestInit = {}) => {
    if (method !== 'GET') changes.push(`${method} ${url}`);
    const body = url.endsWith('/sessions')
      ? { accountId: id, sessions, now: new Date().toISOString() }
      : { accountId: id, timelapses };
    return Promise.resolve(Response.json(body));
  });
  return changes;
}

async function recordedBy(ownerId: string) {
  const store = createFrameStore(ownerId);
  const sessionId = crypto.randomUUID();
  await store.open(sessionId, 0);
  await store.add(sessionId, new Blob(['frame']), 1000);
  return { store, sessionId };
}

beforeEach(() => {
  vi.stubGlobal('window', { localStorage: { getItem: () => thisBrowser, setItem: () => null } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('tidying footage', () => {
  it('leaves it alone once the browser has signed in to another account', async () => {
    const { store, sessionId } = await recordedBy(crypto.randomUUID());
    const changes = signedInAs({ id: crypto.randomUUID(), timelapses: [lostClip()] });

    await expect(tidyFootage(store)).rejects.toThrow('another account');

    expect(await store.find(sessionId)).toMatchObject({ frameCount: 1 });
    expect(await store.frameKeys(sessionId)).toEqual([0]);
    expect(changes).toEqual([]);
  });

  it('leaves the other account’s details alone when it has no footage of its own', async () => {
    const store = createFrameStore(crypto.randomUUID());
    const changes = signedInAs({ id: crypto.randomUUID(), timelapses: [lostClip()] });

    await expect(tidyFootage(store)).rejects.toThrow('another account');

    expect(changes).toEqual([]);
  });

  it('keeps footage of sessions the account has, and deletes that of deleted ones', async () => {
    const ownerId = crypto.randomUUID();
    const { store, sessionId: kept } = await recordedBy(ownerId);
    const { sessionId: deleted } = await recordedBy(ownerId);
    signedInAs({ id: ownerId, sessions: [sessionOf(kept)] });

    await tidyFootage(store);

    expect(await store.find(kept)).not.toBeNull();
    expect(await store.find(deleted)).toBeNull();
  });

  it('removes the details of clips this browser no longer holds', async () => {
    const ownerId = crypto.randomUUID();
    const clip = lostClip();
    const changes = signedInAs({ id: ownerId, timelapses: [clip] });

    await tidyFootage(createFrameStore(ownerId));

    expect(changes).toEqual([`DELETE /api/v1/timelapses/${clip.id}`]);
  });
});
