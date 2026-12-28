import { expect, it } from 'vitest';
import { daysLeft, keptSince } from './deleted';

const now = Date.parse('2026-12-31T12:00:00Z');
const day = 24 * 60 * 60_000;

it('counts the days left to bring something back', () => {
  expect(daysLeft(now, now)).toBe(30);
  expect(daysLeft(now - 1, now)).toBe(30);
  expect(daysLeft(now - day, now)).toBe(29);
  expect(daysLeft(now - 30 * day + 1, now)).toBe(1);
  expect(daysLeft(now - 30 * day, now)).toBe(0);
  expect(daysLeft(now - 90 * day, now)).toBe(0);
});

it('never says more than there were, for a clock that is a little behind', () => {
  expect(daysLeft(now + 45_000, now)).toBe(30);
});

it('keeps something exactly as long as it has days left', () => {
  for (const age of [0, 29.99, 30, 31]) {
    const deletedAt = now - age * day;
    expect(deletedAt > keptSince(now)).toBe(daysLeft(deletedAt, now) > 0);
  }
});
