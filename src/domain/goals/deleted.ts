/** How long a deleted goal or milestone can be brought back. */
export const keptDays = 30;
const day = 24 * 60 * 60_000;

/** What was deleted before this is gone for good. */
export const keptSince = (now: number) => now - keptDays * day;

/**
 * How many days are left to bring it back, counting the one that has begun. The clock that asks can
 * be a little behind the one that deleted it.
 */
export const daysLeft = (deletedAt: number, now: number) =>
  Math.min(keptDays, Math.max(0, Math.ceil((deletedAt - keptSince(now)) / day)));
