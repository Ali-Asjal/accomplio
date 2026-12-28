'use client';

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { useMediaQuery } from '@/components/layout/browser-state';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { defaultPomodoro, dueChange, roundsDone } from '@/domain/sessions/pomodoro';
import type { Segment } from '@/domain/sessions/session';
import { activeMs } from '@/domain/sessions/time';
import { readTimer, type Timed, type TimerMode } from '@/domain/sessions/timer';
import { CameraPanel } from '../recording/camera-panel';
import { RecorderContext, useRecorder, useRecording } from '../recording/context';
import {
  SessionButtons,
  SessionClock,
  SessionHeading,
  SessionTotal,
} from '../sessions/session-face';
import { useTicker } from '../sessions/use-ticker';
import { MakingClip } from '../timelapse/making-clip';
import { createDemoRecorder } from './demo-recorder';
import { DeskScene, sceneFrames } from './desk-scene';
import { useSeen } from './use-seen';

const minute = 60_000;

/** How far a session that was joined on the way had got. */
const joinedMs = 42 * minute + 17_000;
const joinedId = 'joined';
const joinedFrame = Math.round((joinedMs / (78 * minute)) * (sceneFrames - 1));

/** That much work up to `now`, and going on. Rounds need the break that would have come between. */
function joinedAt(now: number, mode: TimerMode): Segment[] {
  const running = { startedAt: now, endedAt: null };
  if (mode !== 'POMODORO') return [{ startedAt: now - joinedMs, endedAt: now }, running];
  const round = defaultPomodoro.focusMinutes * minute;
  const second = now - (joinedMs - round);
  const first = second - defaultPomodoro.breakMinutes * minute;
  return [
    { startedAt: first - round, endedAt: first },
    { startedAt: second, endedAt: now },
    running,
  ];
}

const openedAt = Date.now();

/** Gives the sessions inside it a recorder with no camera behind it. */
export function DemoRecorder({ children }: Readonly<{ children: ReactNode }>) {
  const [recorder] = useState(() =>
    createDemoRecorder({ sessionId: joinedId, frameCount: joinedMs / 1000 }),
  );
  return <RecorderContext value={recorder}>{children}</RecorderContext>;
}

type Options = {
  /** Whether one is well under way, and being recorded, when the page opens. */
  joined: boolean;
  /** How long it is meant to be, or `null` for no plan. */
  lengthOf: (mode: TimerMode) => number | null;
};

/** A focus session by the app's own rules, which is forgotten with the page. */
export function useDemoSession({ joined, lengthOf }: Readonly<Options>) {
  const recorder = useRecorder();
  const { stream, phase: camera, frameCount } = useRecording();
  const [stage, setStage] = useState<'none' | 'choosing' | 'running' | 'finished'>(
    joined ? 'running' : 'none',
  );
  const [id, setId] = useState(joinedId);
  const [mode, setMode] = useState<TimerMode>('STOPWATCH');
  const [segments, setSegments] = useState<readonly Segment[]>(() =>
    joined ? joinedAt(openedAt, 'STOPWATCH') : [],
  );
  /** How much of the clip is made, or `null` when there is none to make. */
  const [making, setMaking] = useState<number | null>(null);

  const session: Timed = {
    timerMode: mode,
    pomodoro: mode === 'POMODORO' ? defaultPomodoro : null,
    plannedMinutes: lengthOf(mode),
  };
  const running = stage === 'running';
  const paused = segments.at(-1)?.endedAt !== null;
  const now = useTicker(running && (!paused || mode === 'POMODORO'));
  const reading = readTimer(session, segments, now);

  useEffect(() => {
    if (joined) void recorder.recordWhenStarted(joinedId);
    return () => {
      void recorder.sync(null);
    };
  }, [recorder, joined]);
  useEffect(() => {
    void recorder.sync(running ? { id, status: paused ? 'PAUSED' : 'ACTIVE' } : null);
  }, [recorder, running, id, paused]);

  const pauseAt = (at: number) => {
    setSegments((past) => past.map((one) => ({ ...one, endedAt: one.endedAt ?? at })));
  };
  const goOn = () => {
    setSegments((past) => [...past, { startedAt: Date.now(), endedAt: null }]);
  };

  // Rounds end and begin by themselves, except that the camera never comes back on by itself.
  const due = running && session.pomodoro ? dueChange(segments, session.pomodoro, now) : null;
  const follow = useEffectEvent(() => {
    if (due?.action === 'pause') pauseAt(due.at);
    else if (due && camera !== 'paused') goOn();
  });
  useEffect(() => {
    const timer = setTimeout(() => {
      follow();
    });
    return () => {
      clearTimeout(timer);
    };
  }, [due?.action]);

  // As long as it takes to notice. The app makes the real one in the background.
  useEffect(() => {
    if (making === null) return;
    const timer = setTimeout(() => {
      setMaking(making >= 1 ? null : Math.min(1, making + 0.04));
    }, 90);
    return () => {
      clearTimeout(timer);
    };
  }, [making]);

  return {
    stage,
    /** Whether it was started here, not joined. */
    isOwn: id !== joinedId,
    session,
    segments,
    reading,
    elapsed: activeMs(segments, now),
    paused,
    camera,
    watching: stream !== null,
    making,
    mode,
    /** Another way to time it, which starts it over. */
    chooseMode: (next: TimerMode) => {
      setMode(next);
      if (!running) return;
      const at = Date.now();
      setSegments(id === joinedId ? joinedAt(at, next) : [{ startedAt: at, endedAt: null }]);
    },
    ask: () => {
      setStage('choosing');
    },
    /** Puts away the question or the summary. */
    close: () => {
      setMaking(null);
      setStage('none');
    },
    start: (record: boolean) => {
      const next = `own ${String(Date.now())}`;
      setId(next);
      setSegments([{ startedAt: Date.now(), endedAt: null }]);
      setStage('running');
      if (record) void recorder.recordWhenStarted(next);
    },
    toggle: () => {
      if (paused) goOn();
      else pauseAt(Date.now());
    },
    finish: () => {
      const { phase } = reading;
      pauseAt(phase && phase.name !== 'focus' ? phase.startedAt : Date.now());
      // One still is not a timelapse, in the app either.
      setMaking(frameCount > 1 ? 0 : null);
      setStage('finished');
    },
    cancelClip: () => {
      setMaking(null);
    },
  };
}

type DemoSession = ReturnType<typeof useDemoSession>;

/** Which heading a window's title is, by what it is under on the page. */
type Level = 'h3' | 'h4';

type SessionViewProps = Omit<ComponentProps<typeof SessionHeading>, 'as'> & {
  as: Level;
  demo: DemoSession;
  /** What its camera's part of the page is called. */
  cameraLabel?: string;
  /** For a small window, where the camera's picture leaves room for the clock. */
  tight?: boolean;
};

/** The running session as the app shows it, with a drawing for what the camera sees. */
export function SessionView({
  demo,
  cameraLabel,
  tight = false,
  ...heading
}: Readonly<SessionViewProps>) {
  const { watching } = demo;
  return (
    <div className="@container m-auto w-full py-4 text-center">
      <div
        className={cn(
          'mx-auto w-full',
          watching
            ? 'grid items-center gap-6 @min-[46rem]:grid-cols-[minmax(0,1fr)_22rem]'
            : 'max-w-md',
        )}
      >
        {watching && <DrawnPreview className={cn(tight && '@max-[46rem]:max-w-[20rem]')} />}
        <div
          className={cn(
            'mx-auto flex w-full max-w-md flex-col items-center',
            watching ? 'gap-4' : 'gap-6',
          )}
        >
          <SessionHeading {...heading} />
          <SessionClock
            session={demo.session}
            reading={demo.reading}
            elapsed={demo.elapsed}
            paused={demo.paused}
            beside={watching}
          />
          <SessionButtons
            // Not as the page opens, which would scroll down to it.
            autoFocus={demo.isOwn}
            reading={demo.reading}
            paused={demo.paused}
            onToggle={demo.toggle}
            onFinish={demo.finish}
          />
          <CameraPanel label={cameraLabel} recovering={false} onRecover={() => undefined} />
        </div>
      </div>
    </div>
  );
}

/** What a session came to, and its clip being made. */
export function SessionSummary({
  as,
  demo,
  title,
  onDone,
}: Readonly<{ as: Level; demo: DemoSession; title: string; onDone: () => void }>) {
  const { session, segments, making } = demo;
  return (
    <Window as={as} title="Session finished">
      <SessionTotal
        title={title}
        focusedMs={demo.elapsed}
        plannedMinutes={session.plannedMinutes}
        rounds={session.pomodoro && roundsDone(segments, session.pomodoro, 0)}
      />
      {making !== null && (
        <MakingClip waiting={false} progress={making} onCancel={demo.cancelClip} />
      )}
      <Button autoFocus className="self-end" onClick={onDone}>
        Done
      </Button>
    </Window>
  );
}

type WindowProps = {
  as: Level;
  title: string;
  /** Whether its title takes the focus, for one with no button that is the obvious next. */
  focused?: boolean;
  /** What goes beside the title, such as a way to close it. */
  action?: ReactNode;
  children: ReactNode;
};

/** One of the app's windows, in its place in the picture instead of over the page. */
export function Window({
  as: Title,
  title,
  focused = false,
  action,
  children,
}: Readonly<WindowProps>) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focused) heading.current?.focus({ preventScroll: true });
  }, [focused]);
  return (
    <div className="m-auto flex w-full max-w-md animate-pop-in flex-col gap-4 rounded-2xl border bg-raised p-5 shadow-float">
      <div className="flex items-start justify-between gap-3">
        <Title ref={heading} tabIndex={-1} className="text-lg font-semibold outline-none">
          {title}
        </Title>
        {action}
      </div>
      {children}
    </div>
  );
}

const live = { everyMs: 66, unitsPerSecond: 1.6 };

/** What the camera sees, were there one. */
function DrawnPreview({ className }: Readonly<{ className: string }>) {
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeen(box);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)', false);
  const [moment, setMoment] = useState(0);
  const moving = seen && !still;

  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => {
      setMoment((now) => now + (live.everyMs / 1000) * live.unitsPerSecond);
    }, live.everyMs);
    return () => {
      clearInterval(timer);
    };
  }, [moving]);

  return (
    <div
      ref={box}
      role="img"
      aria-label="Camera preview, drawn: someone working at a desk"
      className={cn('mx-auto aspect-video w-full overflow-hidden rounded-xl bg-black', className)}
    >
      <DeskScene frame={joinedFrame} moment={moment} />
    </div>
  );
}
