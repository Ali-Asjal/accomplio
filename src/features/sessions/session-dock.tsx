'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Workspace } from '@/components/layout/modes';
import { plannedMinutes } from '@/domain/schedule/outcome';
import { activeMsBetween } from '@/domain/sessions/time';
import { useRecording } from '../recording/context';
import { useToday } from '../schedule/api';
import { readingOf, segmentsOf, useTodaySessions } from './api';
import { DockFace } from './dock-face';
import { dockButtonId, useFocusView } from './session-provider';
import { StartDialog } from './start-dialog';
import { isResting, isTicking, timerText } from './timer-words';
import { useTicker } from './use-ticker';

/** The dock at the foot of every workspace, for the account's own session. */
export function SessionDock({ workspace }: Readonly<{ workspace: Workspace }>) {
  const { data, today, live } = useTodaySessions();
  const { show } = useFocusView();
  const { phase } = useRecording();
  const cameraStopped = ['interrupted', 'disconnected', 'storage-full', 'failed'].includes(phase);
  const [starting, setStarting] = useState(false);
  const plan = useToday();
  const now = useTicker(live !== null && isTicking(live)) + (data?.offset ?? 0);
  const focused =
    today === null
      ? 0
      : (data?.sessions ?? []).reduce(
          (total, session) =>
            total + activeMsBetween(segmentsOf(session), today.getTime(), Infinity, now),
          0,
        );
  const reading = live && readingOf(live, now);

  return (
    <>
      <DockFace
        label="Focus session"
        timer={
          reading && {
            text: timerText(reading),
            state: isResting(reading) ? 'resting' : live.status === 'ACTIVE' ? 'running' : 'paused',
            camera: phase === 'recording' ? 'recording' : cameraStopped ? 'stopped' : null,
          }
        }
        ready={data !== undefined}
        buttonId={dockButtonId}
        focusedMs={focused}
        plannedMinutes={plan ? plannedMinutes(plan.blocks) : 0}
        current={workspace}
        tab={(mode, isCurrent, content) => (
          <Link href={mode.href} aria-current={isCurrent ? 'page' : undefined}>
            {content}
          </Link>
        )}
        onStart={() => {
          setStarting(true);
        }}
        onShow={show}
      />
      <StartDialog
        open={starting}
        onClose={() => {
          setStarting(false);
        }}
      />
    </>
  );
}
