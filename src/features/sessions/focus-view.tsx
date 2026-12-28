'use client';

import { Minimize2 } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useEffectEvent, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { fieldClasses } from '@/components/ui/field';
import type { Session } from '@/contracts/sessions';
import { recoveryEnd } from '@/domain/capture/capture';
import { activeMs } from '@/domain/sessions/time';
import { CameraPanel, CameraPreview } from '../recording/camera-panel';
import { useRecording } from '../recording/context';
import { readingOf, segmentsOf, useSessionChange } from './api';
import { SessionButtons, SessionClock, SessionHeading } from './session-face';
import { dockButtonId } from './session-provider';
import { isTicking } from './timer-words';
import { useTicker } from './use-ticker';

type FocusViewProps = {
  session: Session;
  /** How far the browser's clock is behind the server's. */
  offset: number;
  onMinimise: () => void;
  onFinished: (session: Session) => void;
};

/** The running session and nothing else. */
export function FocusView({ session, offset, onMinimise, onFinished }: Readonly<FocusViewProps>) {
  const change = useSessionChange(session.id);
  const finish = useSessionChange(session.id, onFinished);
  // Saved apart from the buttons: leaving the note to press one must not disable it mid-press.
  const noteChange = useSessionChange(session.id);
  const noteId = useId();
  // Until something is typed here, the saved note shows, even if it arrives late.
  const [draft, setDraft] = useState<string | null>(null);
  const note = draft ?? session.reflection ?? '';
  const [discarding, setDiscarding] = useState(false);
  const paused = session.status === 'PAUSED';
  const { stream } = useRecording();
  const watching = stream !== null;
  const now = useTicker(isTicking(session));
  const elapsed = activeMs(segmentsOf(session), now + offset);
  const reading = readingOf(session, now + offset);
  const { phase } = reading;

  function saveNote() {
    if (draft === null || draft.trim() === (session.reflection ?? '')) return;
    noteChange.mutate({ action: 'note', reflection: draft });
  }

  // Also saved after a pause in typing, so a reload doesn't depend on leaving the box first.
  const saveTyped = useEffectEvent(saveNote);
  useEffect(() => {
    const timer = setTimeout(() => {
      saveTyped();
    }, 800);
    return () => {
      clearTimeout(timer);
    };
  }, [draft]);

  function minimise() {
    saveNote();
    onMinimise();
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) minimise();
      }}
    >
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          data-focus-view
          className="animate-calm-in fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]"
          // What opened the view may be gone by now, so focus goes to the dock.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById(dockButtonId)?.focus();
          }}
        >
          <Button
            variant="ghost"
            size="sm"
            className="self-end text-muted-foreground"
            onClick={minimise}
          >
            <Minimize2 aria-hidden />
            Minimise
          </Button>

          <div
            className={cn(
              'm-auto w-full py-4 text-center',
              watching
                ? 'grid max-w-[100rem] items-center gap-6 short:items-start md:landscape:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_22rem]'
                : 'max-w-md',
            )}
          >
            {stream && <CameraPreview stream={stream} />}
            <div
              className={cn(
                'mx-auto flex w-full max-w-md flex-col items-center',
                watching ? 'gap-4' : 'gap-6 short:gap-4',
              )}
            >
              <SessionHeading
                as={Dialog.Title}
                title={session.title}
                goalTitle={session.goalTitle}
                goalColor={session.goalColor}
              />
              <SessionClock
                session={session}
                reading={reading}
                elapsed={elapsed}
                paused={paused}
                beside={watching}
              />
              <SessionButtons
                autoFocus
                reading={reading}
                paused={paused}
                changing={change.isPending}
                finishing={finish.isPending}
                onToggle={() => {
                  change.mutate({ action: paused ? 'resume' : 'pause' });
                }}
                onFinish={() => {
                  finish.mutate({
                    action: 'complete',
                    reflection: note,
                    // A round left running past its end stops where the break began.
                    ...(phase &&
                      phase.name !== 'focus' &&
                      !paused && { endedAt: new Date(phase.startedAt).toISOString() }),
                  });
                }}
              />

              <CameraPanel
                recovering={finish.isPending}
                onRecover={(lastFrameAt) => {
                  const end = recoveryEnd(
                    segmentsOf(session),
                    lastFrameAt + offset,
                    Date.now() + offset,
                  );
                  finish.mutate({ action: 'recover', endedAt: new Date(end).toISOString() });
                }}
              />

              <div className="flex w-full max-w-md flex-col gap-1 text-left">
                <label htmlFor={noteId} className="text-sm text-muted-foreground">
                  Reflection note (optional)
                </label>
                <textarea
                  id={noteId}
                  rows={3}
                  maxLength={2000}
                  className={`w-full py-2 ${fieldClasses}`}
                  value={note}
                  onChange={(event) => {
                    setDraft(event.target.value);
                  }}
                  onBlur={saveNote}
                />
              </div>

              {(change.error ?? finish.error ?? noteChange.error) && (
                <p role="alert" className="text-sm">
                  {(change.error ?? finish.error ?? noteChange.error)?.message}
                </p>
              )}

              {discarding ? (
                <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
                  <p>Discard this session? Its time won’t be kept.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    autoFocus
                    disabled={change.isPending}
                    onClick={() => {
                      change.mutate({ action: 'discard' });
                    }}
                  >
                    Yes, discard
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDiscarding(false);
                    }}
                  >
                    Keep it
                  </Button>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() => {
                    setDiscarding(true);
                  }}
                >
                  Discard session
                </Button>
              )}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
