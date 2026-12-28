'use client';

import { ChevronUp, Coffee, Pause, Play, VideoOff } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { modes, type Workspace } from '@/components/layout/modes';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { bell, Dome, wideBell } from '@/components/ui/dome';
import { formatDuration } from '@/domain/sessions/time';

const dockButton = 'h-11 rounded-full sm:px-6 sm:text-base';

/** Which reasons there are for the dock to be up. */
function useRaised(handleId: string) {
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  const [focused, setFocused] = useState(false);
  const section = useRef<HTMLElement>(null);
  const lowering = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(lowering.current);
    },
    [],
  );
  // Held up by a click or a tap, until the next one somewhere else.
  useEffect(() => {
    if (!held) return;
    const release = (event: PointerEvent) => {
      if (!section.current?.contains(event.target as Node)) setHeld(false);
    };
    document.addEventListener('pointerdown', release);
    return () => {
      document.removeEventListener('pointerdown', release);
    };
  }, [held]);

  return {
    raised: hovered || held || focused,
    toggle: () => {
      setHeld(!held);
    },
    events: {
      ref: section,
      onPointerEnter: (event: ReactPointerEvent) => {
        if (event.pointerType !== 'mouse') return;
        clearTimeout(lowering.current);
        setHovered(true);
      },
      onPointerLeave: () => {
        // Long enough to cut a corner without it dropping away.
        lowering.current = setTimeout(() => {
          setHovered(false);
        }, 250);
      },
      onFocus: (event: FocusEvent) => {
        // Focus put back here after a click is not shown, so it doesn't raise the dock either.
        if (event.target.id !== handleId && event.target.matches(':focus-visible')) {
          setFocused(true);
        }
      },
      onBlur: (event: FocusEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setHeld(false);
          setFocused(false);
          document.getElementById(handleId)?.focus();
        } else if ((event.target as Element).id !== handleId) setFocused(true);
      },
    },
  };
}

type Mode = (typeof modes)[number];

type DockFaceProps = {
  label: string;
  /** The running session, or `null` when there is none to go back to. */
  timer: {
    text: string;
    state: 'running' | 'paused' | 'resting';
    camera: 'recording' | 'stopped' | null;
  } | null;
  /** Whether it is known by now if a session is running. */
  ready: boolean;
  /** For putting the focus on the main button from elsewhere. */
  buttonId?: string;
  focusedMs: number;
  plannedMinutes: number;
  current: Workspace;
  /** What leads to a workspace, on phones. Its content is given. */
  tab: (mode: Mode, isCurrent: boolean, content: ReactNode) => ReactElement;
  onStart: () => void;
  onShow: () => void;
};

/**
 * The session controls, in a dome that rises from the bottom edge. Only its top shows until it is
 * pointed at, clicked or reached by keyboard. On phones it is also how to move around, so there it
 * stays up. It knows nothing of accounts, because the landing page has one too.
 */
export function DockFace({
  label,
  timer,
  ready,
  buttonId,
  focusedMs,
  plannedMinutes,
  current,
  tab,
  onStart,
  onShow,
}: Readonly<DockFaceProps>) {
  const handleId = useId();
  const { raised, toggle, events } = useRaised(handleId);

  // On either side of the main button. Wider screens have them in the header.
  const tabs = (some: readonly Mode[]) =>
    some.map((mode) => {
      const isCurrent = current === mode.workspace;
      return (
        <Button
          key={mode.workspace}
          asChild
          variant="ghost"
          className={cn(
            'h-12 min-w-0 flex-1 flex-col gap-0.5 px-0 text-[0.625rem] leading-none text-muted-foreground active:bg-muted sm:hidden pointer-coarse:h-12 [&_svg]:size-5',
            isCurrent && 'text-highlight',
          )}
        >
          {tab(
            mode,
            isCurrent,
            <>
              <mode.Icon aria-hidden />
              {mode.label}
            </>,
          )}
        </Button>
      );
    });

  return (
    <section
      {...events}
      aria-label={label}
      data-raised={raised}
      className="group/dock pointer-events-none absolute inset-x-0 bottom-0 z-40 mx-auto w-full whitespace-nowrap sm:w-max"
    >
      <div
        className={cn(
          'absolute bottom-0 left-1/2 h-full w-full -translate-x-1/2 transition-[width,height] duration-600 ease-spring motion-reduce:transition-none',
          // On the way down it waits for what it holds to fade, so that nothing is left outside it.
          !raised && 'sm:h-11 sm:w-80 sm:delay-100',
        )}
      >
        <Dome path={wideBell} className="sm:hidden" />
        <Dome path={bell} lit={!raised} className="max-sm:hidden" />
        <button
          id={handleId}
          type="button"
          aria-label={raised || timer ? 'Session controls' : 'Start a session, session controls'}
          aria-expanded={raised}
          className={cn(
            'pointer-events-auto absolute inset-x-1/4 top-0 flex h-6 cursor-pointer items-center justify-center gap-2 rounded-t-xl text-sm font-semibold tabular-nums max-sm:hidden',
            !raised && 'h-11',
          )}
          onClick={toggle}
        >
          {!raised && !timer && (
            <>
              <Play aria-hidden className="size-4 fill-highlight text-highlight" />
              Start a session
            </>
          )}
          {!raised && timer && (
            <>
              {timer.camera === 'recording' && (
                <span className="size-2.5 rounded-full bg-alert ring-2 ring-alert/30" />
              )}
              {timer.camera === 'stopped' && <VideoOff className="size-3.5" />}
              {timer.state === 'resting' && (
                <Coffee aria-hidden className="size-4 text-highlight" />
              )}
              <span className="text-base">{timer.text}</span>
            </>
          )}
          <ChevronUp
            aria-hidden
            className={cn(
              'size-4 text-highlight transition-transform duration-300 motion-reduce:transition-none',
              raised && 'rotate-180',
            )}
          />
        </button>
      </div>
      <div
        className={cn(
          'pointer-events-auto relative flex items-center justify-between gap-1 px-3 pt-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] origin-bottom transition-[opacity,scale] duration-200 motion-reduce:transition-none sm:gap-4 sm:px-28 sm:pt-7 sm:pb-3 @min-[60rem]/main:px-36',
          // Never moved out of the window: focus landing on it there would scroll the page.
          raised
            ? // The dome has to be around it first.
              'sm:delay-250 motion-reduce:delay-0'
            : 'sm:pointer-events-none sm:scale-95 sm:opacity-0 sm:duration-100',
        )}
      >
        {tabs(modes.slice(0, 2))}
        {timer ? (
          <Button id={buttonId} className={cn(dockButton, 'tabular-nums')} onClick={onShow}>
            {timer.state === 'resting' ? (
              <Coffee aria-hidden />
            ) : timer.state === 'running' ? (
              <Play aria-hidden />
            ) : (
              <Pause aria-hidden />
            )}
            <span className="sr-only">
              {`Return to session, ${timer.state === 'resting' ? 'on a break' : timer.state} `}
            </span>
            {timer.text}
            {timer.camera === 'recording' && (
              <>
                <span
                  aria-hidden
                  className="size-2.5 rounded-full bg-[#c4281c] ring-2 ring-white"
                />
                <span className="sr-only">, camera recording</span>
              </>
            )}
            {timer.camera === 'stopped' && (
              <>
                <VideoOff aria-hidden />
                <span className="sr-only">, camera stopped</span>
              </>
            )}
          </Button>
        ) : (
          <Button id={buttonId} className={dockButton} disabled={!ready} onClick={onStart}>
            <Play aria-hidden />
            <span>
              Start<span className="max-sm:sr-only"> session</span>
            </span>
          </Button>
        )}
        {tabs(modes.slice(2))}
        {/* Good to know, but the controls come first where there isn't room for both. */}
        <p className="hidden pl-1 text-base text-muted-foreground tabular-nums @min-[46rem]/main:block">
          Focused today:{' '}
          <span className="font-semibold text-foreground">{formatDuration(focusedMs)}</span>
          {plannedMinutes > 0 && <> of {formatDuration(plannedMinutes * 60_000)} planned</>}
        </p>
      </div>
    </section>
  );
}
