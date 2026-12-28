'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useMediaQuery } from '@/components/layout/browser-state';
import { Logo } from '@/components/ui/logo';
import { tagLength } from '@/domain/goals/tag';
import { editedMs, isEdited, uneditedFor, type Edit } from '@/domain/timelapse/edit';
import type { AspectRatio } from '@/domain/timelapse/timelapse';
import { ClipActions, ClipFacts } from '../timelapse/clip-face';
import { EditorTabs } from '../timelapse/editor-tabs';
import { formatClip } from '../timelapse/format';
import { Transport, usePlayerState } from '../timelapse/preview';
import { Clip, clipFrames, clipMs, extrasFor } from './clip';
import { mainStep, useDay } from './day-state';
import { createDemoPlayer } from './demo-player';
import { DeskScene, sceneFrames } from './desk-scene';
import { useSeen } from './use-seen';

const recordedIn: AspectRatio = '16:9';
const ratios: Record<AspectRatio, number> = { '16:9': 16 / 9, '9:16': 9 / 16, '1:1': 1 };
const stillsInStrip = 4;

/** The studio with a clip open. All of it is the app's own but the footage, which is drawn. */
export function StudioDemo() {
  const { goalTitle, steps } = useDay();
  const title = steps.find(({ id }) => id === mainStep)?.title ?? '';
  // Opened partway, when the room is light.
  const [player] = useState(() => createDemoPlayer(clipMs, 0.52));
  const [edit, setEdit] = useState<Edit>({
    ...uneditedFor(recordedIn),
    sticker: 'classic',
    timer: 'clock',
  });
  /** How much of the download is ready, `null` before one and `saved` after it. */
  const [download, setDownload] = useState<number | 'saved' | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const seen = useSeen(stage);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)', false);
  const started = useRef(false);
  // A sticker is about the goal until it is told otherwise, as in the app.
  const tag = edit.tag ?? goalTitle.slice(0, tagLength).trim();
  const extras = useMemo(() => extrasFor(tag), [tag]);

  useEffect(() => {
    player.setInView(seen);
    // By itself it plays only for people who don't mind, and only the first time.
    if (!seen || still || started.current) return;
    started.current = true;
    player.play();
  }, [player, seen, still]);

  useEffect(() => {
    if (typeof download !== 'number') return;
    const timer = setTimeout(() => {
      setDownload(download >= 1 ? 'saved' : Math.min(1, download + 0.05));
    }, 80);
    return () => {
      clearTimeout(timer);
    };
  }, [download]);

  function change(changes: Partial<Edit>) {
    const next = { ...edit, ...changes };
    player.show(next);
    setEdit(next);
    setDownload(null);
  }

  return (
    <div
      role="group"
      aria-label="The studio"
      className="overflow-hidden rounded-2xl border bg-background shadow-float max-sm:-mx-3 sm:rounded-3xl"
    >
      <div className="flex items-center gap-3 px-3 py-2">
        <span aria-hidden>
          <Logo className="block size-8" line={32} />
        </span>
        <p className="min-w-0 truncate font-semibold">{title}</p>
      </div>
      <div className="mx-2 grid gap-5 rounded-t-xl border border-b-0 bg-card p-2 pb-6 sm:p-3 sm:pb-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:p-5 lg:pb-8 xl:grid-cols-[minmax(0,1fr)_27rem]">
        <section aria-label="Preview" className="flex min-w-0 flex-col gap-3">
          {/* A fixed height, so that changing the shape doesn't move the controls. */}
          <div
            ref={stage}
            className="@container-size flex h-[min(60vw,24rem)] items-center justify-center sm:h-[26rem] lg:h-[33rem]"
          >
            <div style={{ width: `min(100cqw, 100cqh * ${String(ratios[edit.aspectRatio])})` }}>
              <Playing player={player} edit={edit} extras={extras} title={title} />
            </div>
          </div>
          <Transport player={player} trim={edit.trim} speed={edit.speed} clipMs={clipMs} />
        </section>
        <div className="flex min-w-0 flex-col gap-4">
          <EditorTabs
            edit={edit}
            extras={extras}
            player={player}
            filmstrip={<Stills />}
            recordedIn={recordedIn}
            onChange={change}
          />
          <ClipActions
            edited={isEdited(edit, recordedIn)}
            progress={typeof download === 'number' ? download : null}
            onRevert={() => {
              change(uneditedFor(recordedIn));
            }}
            onDownload={() => {
              setDownload(0);
            }}
            onCancel={() => {
              setDownload(null);
            }}
          >
            {download === 'saved' && (
              <p role="status" className="text-sm text-muted-foreground">
                In the app, the video is now on your computer. This one is only a drawing, so there
                is nothing to save.
              </p>
            )}
          </ClipActions>
          <section aria-label="Details" className="border-t pt-4 text-sm">
            <ClipFacts
              facts={[
                { name: 'Recorded', value: 'Wed 16 Dec, 09:04' },
                { name: 'Focused', value: '1h 18m' },
                { name: 'Clip', value: `${formatClip(editedMs(clipFrames, edit))} · 1080p` },
                { name: 'Raw frames', value: '2,340' },
              ]}
            />
          </section>
        </div>
      </div>
    </div>
  );
}

type PlayingProps = {
  player: ReturnType<typeof createDemoPlayer>;
  edit: Edit;
  extras: ReturnType<typeof extrasFor>;
  title: string;
};

/** Apart from the rest, which has no need to be drawn again for every frame. */
function Playing({ player, edit, extras, title }: Readonly<PlayingProps>) {
  const { position } = usePlayerState(player);
  return (
    <Clip
      position={position}
      edit={edit}
      extras={extras}
      label={`Timelapse of ${title}`}
      className="rounded-xl"
    />
  );
}

/** The clip from end to end, to trim it by. */
const Stills = () => (
  <span className="flex size-full">
    {Array.from({ length: stillsInStrip }, (_, index) => (
      <span key={index} className="min-w-0 flex-1">
        <DeskScene frame={Math.round(((index + 0.5) / stillsInStrip) * (sceneFrames - 1))} />
      </span>
    ))}
  </span>
);
