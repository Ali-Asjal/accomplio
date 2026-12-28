import type { Session } from '@/contracts/sessions';
import { formatTimer } from '@/domain/sessions/time';
import { shownMs, type Reading } from '@/domain/sessions/timer';

/** The time to show, such as `24:59`, or `+01:10` once it has run past its end. */
export const timerText = (reading: Reading) =>
  `${reading.kind === 'over' ? '+' : ''}${formatTimer(shownMs(reading))}`;

/** What is going on, in a word or two. */
export function stateText({ phase, kind }: Reading, paused: boolean): string {
  if (phase && phase.name !== 'focus') {
    if (kind === 'over') return 'Break’s over';
    return phase.name === 'break' ? 'Short break' : 'Long break';
  }
  if (paused) return 'Paused';
  return kind === 'over' ? 'Time’s up' : 'Focusing';
}

export const isResting = ({ phase }: Reading) => phase !== null && phase.name !== 'focus';

/** Whether the time moves without anyone working, as it does in a break. */
export const isTicking = (session: Session) =>
  session.status === 'ACTIVE' || session.timerMode === 'POMODORO';
