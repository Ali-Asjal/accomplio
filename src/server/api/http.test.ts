import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRoute } from './http';

vi.mock('../auth/session', () => ({ currentUser: () => Promise.resolve({ id: 'me' }) }));
vi.mock('../services/limits', () => ({ countChange: () => Promise.resolve(null) }));

afterEach(() => vi.restoreAllMocks());

const failing = apiRoute<unknown>(() => Promise.reject(new RangeError('broken')));

describe('a route that fails', () => {
  it.each([
    // Next.js gives a route without IDs no params at all.
    ['/api/v1/horizon', undefined, '/api/v1/horizon'],
    ['/api/v1/goals/g1', { goalId: 'g1' }, '/api/v1/goals/[goalId]'],
  ])('answers %s and logs what went wrong', async (path, params, route) => {
    const lines: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => void lines.push(line));

    const reply = await failing(new Request(`https://accomplio.test${path}`), {
      params: Promise.resolve(params),
    });

    expect(reply.status).toBe(500);
    expect(await reply.json()).toEqual({ error: 'Something went wrong.' });
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? '')).toMatchObject({ event: 'api', route, error: 'RangeError' });
  });
});
