'use client';

import { Minimize2, X } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { modes } from '@/components/layout/modes';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DockFace } from '../sessions/dock-face';
import { StartModeButtons } from '../sessions/start-mode';
import { TimerModes } from '../sessions/timer-modes';
import { isResting, timerText } from '../sessions/timer-words';
import { DemoRecorder, SessionSummary, SessionView, useDemoSession, Window } from './demo-session';
import spots from './screens/spots.json';

export type Screen = 'home' | 'calendar' | 'goals' | 'gallery' | 'stats';
export type Pictures = Readonly<Record<Screen, ReactNode>>;
type Place = 'home' | 'calendar' | 'goals' | 'sessions';

export const placeOf = (screen: Screen): Place =>
  screen === 'gallery' || screen === 'stats' ? 'sessions' : screen;
/** Where a place opens. */
export const screenOf = (place: Place): Screen => (place === 'sessions' ? 'gallery' : place);

/** What the sample account had done by the time in the pictures, and had planned for that day. */
const sampleDay = { focusedMs: 78 * 60_000, plannedMinutes: 180 };

const frame =
  'relative mx-auto max-w-[24rem] overflow-hidden rounded-2xl border bg-background shadow-float sm:max-w-none';

type AppWindowProps = {
  label: string;
  pictures: Pictures;
  screen: Screen;
  onScreen: (screen: Screen) => void;
};

/**
 * Pictures of the app with its own buttons over the ones in them, so that they work where they are:
 * the places in the header, the two views of the sessions, and the dock.
 */
export function AppWindow(props: Readonly<AppWindowProps>) {
  return (
    <DemoRecorder>
      <Contents {...props} />
    </DemoRecorder>
  );
}

function Contents({ label, pictures, screen, onScreen }: Readonly<AppWindowProps>) {
  const demo = useDemoSession({
    joined: false,
    // A session that is on nothing planned, and the app's usual countdown.
    lengthOf: (mode) => (mode === 'COUNTDOWN' ? 25 : null),
  });
  const { stage, reading } = demo;
  const titleId = useId();
  const dockId = useId();
  const [typed, setTyped] = useState('');
  const title = typed.trim() || 'Focus session';
  /** Whether the running session is out of the way, down in the dock. */
  const [minimised, setMinimised] = useState(false);
  const covered = stage !== 'none' && !(stage === 'running' && minimised);

  // What had the focus is gone once a window over the picture is, so the dock takes it.
  const wasCovered = useRef(false);
  useEffect(() => {
    if (wasCovered.current && !covered) {
      document.getElementById(dockId)?.focus({ preventScroll: true });
    }
    wasCovered.current = covered;
  }, [covered, dockId]);

  const onEscape = (then: () => void) => (event: KeyboardEvent) => {
    if (event.key === 'Escape') then();
  };

  return (
    <div role="group" aria-label={label} className={frame}>
      {pictures[screen]}
      <div inert={covered}>
        {modes.map((mode) => (
          <Spot
            key={mode.workspace}
            name={mode.label}
            at={spots.wide[mode.workspace]}
            pressed={placeOf(screen) === mode.workspace}
            className="rounded-full max-sm:hidden"
            onPress={() => {
              onScreen(screenOf(mode.workspace));
            }}
          />
        ))}
        {placeOf(screen) === 'sessions' && <ViewSpots screen={screen} onScreen={onScreen} />}
        <DockPlace screen={screen}>
          <DockFace
            label="Focus session"
            timer={
              stage === 'running'
                ? {
                    text: timerText(reading),
                    state: isResting(reading) ? 'resting' : demo.paused ? 'paused' : 'running',
                    camera: demo.camera === 'recording' ? 'recording' : null,
                  }
                : null
            }
            ready
            buttonId={dockId}
            focusedMs={sampleDay.focusedMs + (stage === 'running' ? demo.elapsed : 0)}
            plannedMinutes={sampleDay.plannedMinutes}
            current={placeOf(screen)}
            tab={(mode, isCurrent, content) => (
              <button
                type="button"
                aria-pressed={isCurrent}
                onClick={() => {
                  onScreen(screenOf(mode.workspace));
                }}
              >
                {content}
              </button>
            )}
            onStart={demo.ask}
            onShow={() => {
              setMinimised(false);
            }}
          />
        </DockPlace>
      </div>

      {stage === 'running' && !minimised && (
        <div
          role="group"
          aria-label="Running session"
          className="absolute inset-0 z-50 flex animate-calm-in flex-col overflow-y-auto overscroll-contain bg-background p-3 sm:p-4"
          onKeyDown={onEscape(() => {
            setMinimised(true);
          })}
        >
          <Button
            variant="ghost"
            size="sm"
            className="self-end text-muted-foreground"
            onClick={() => {
              setMinimised(true);
            }}
          >
            <Minimize2 aria-hidden />
            Minimise
          </Button>
          <SessionView
            as="h3"
            demo={demo}
            // The session further up the page has one too.
            cameraLabel={`Timelapse, ${label}`}
            tight
            title={title}
            goalTitle={null}
            goalColor={null}
          />
        </div>
      )}
      {(stage === 'choosing' || stage === 'finished') && (
        <div
          className="absolute inset-0 z-50 flex animate-fade-in overflow-y-auto overscroll-contain bg-scrim p-3"
          onKeyDown={onEscape(demo.close)}
        >
          {stage === 'choosing' ? (
            <Window
              as="h3"
              title="Start a session"
              focused
              action={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Close"
                  className="size-8 pointer-coarse:size-10"
                  onClick={demo.close}
                >
                  <X aria-hidden />
                </Button>
              }
            >
              <div className="flex flex-col gap-1">
                <Label htmlFor={titleId}>What are you working on? (optional)</Label>
                <Input
                  id={titleId}
                  maxLength={120}
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value);
                  }}
                />
              </div>
              <TimerModes value={demo.mode} onChange={demo.chooseMode} />
              <StartModeButtons
                disabled={false}
                onChoose={(record) => {
                  setMinimised(false);
                  demo.start(record);
                }}
              />
            </Window>
          ) : (
            <SessionSummary
              as="h3"
              demo={demo}
              title={title}
              onDone={() => {
                setTyped('');
                demo.close();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

type SessionsWindowProps = Pick<AppWindowProps, 'label' | 'pictures'>;

/** The finished sessions, where the only thing to do is to change how they are looked at. */
export function SessionsWindow({ label, pictures }: Readonly<SessionsWindowProps>) {
  const [screen, setScreen] = useState<Screen>('gallery');
  const nothing = () => undefined;
  return (
    <div role="group" aria-label={label} className={frame}>
      {pictures[screen]}
      <ViewSpots screen={screen} onScreen={setScreen} />
      {/* Only part of the picture here. */}
      <div inert aria-hidden>
        <DockPlace screen={screen}>
          <DockFace
            label="Focus session"
            timer={null}
            ready
            {...sampleDay}
            current="sessions"
            tab={(_mode, _isCurrent, content) => <span>{content}</span>}
            onStart={nothing}
            onShow={nothing}
          />
        </DockPlace>
      </div>
    </div>
  );
}

/** The buttons that change between the gallery and the stats, on wide pictures and narrow ones. */
function ViewSpots({ screen, onScreen }: Readonly<Pick<AppWindowProps, 'screen' | 'onScreen'>>) {
  return (['gallery', 'stats'] as const).flatMap((view) =>
    (['wide', 'phone'] as const).map((size) => (
      <Spot
        key={`${view} ${size}`}
        name={view === 'gallery' ? 'Gallery' : 'Stats'}
        at={spots[size][view]}
        pressed={screen === view}
        className={cn('rounded-t-md', size === 'wide' ? 'max-sm:hidden' : 'sm:hidden')}
        onPress={() => {
          onScreen(view);
        }}
      />
    )),
  );
}

/** The foot of the picture's main part, which is where the app has its dock. */
const DockPlace = ({ screen, children }: Readonly<{ screen: Screen; children: ReactNode }>) => (
  <div
    className="@container/main pointer-events-none absolute inset-y-0 right-0 left-0 sm:left-(--main)"
    style={{ '--main': `${String(screen === 'home' ? 0 : spots.wide.main)}%` } as CSSProperties}
  >
    {children}
  </div>
);

type SpotProps = {
  name: string;
  /** Left, top, width and height, as shares of the picture in percent. */
  at: readonly number[];
  pressed: boolean;
  className: string;
  onPress: () => void;
};

/** A button that is already in the picture, made to work. */
function Spot({ name, at: [left, top, width, height], pressed, className, onPress }: SpotProps) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={pressed}
      title={name}
      className={cn(
        'absolute cursor-pointer outline-offset-1 transition-colors hover:bg-foreground/10',
        className,
      )}
      style={{
        left: `${String(left)}%`,
        top: `${String(top)}%`,
        width: `${String(width)}%`,
        height: `${String(height)}%`,
      }}
      onClick={onPress}
    />
  );
}
