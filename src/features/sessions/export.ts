import type { Session } from '@/contracts/sessions';
import { toCsv } from '@/domain/sessions/csv';
import { activeMs } from '@/domain/sessions/time';
import { saveFile } from '../save-file';
import { segmentsOf } from './api';

/** Saves the session history as a spreadsheet file. It is made in the browser. */
export function downloadSessions(sessions: readonly Session[], now: number) {
  const csv = toCsv([
    ['Title', 'Goal', 'Tag', 'Started', 'Ended', 'Focused minutes', 'Note'],
    ...sessions.map((session) => [
      session.title,
      session.goalTitle ?? '',
      session.tag ?? '',
      session.startedAt,
      session.endedAt ?? '',
      String(Math.round(activeMs(segmentsOf(session), now) / 60_000)),
      session.reflection ?? '',
    ]),
  ]);
  // The mark at the start tells spreadsheets the file is UTF-8.
  saveFile(new Blob(['\uFEFF', csv], { type: 'text/csv' }), 'accomplio-sessions.csv');
}
