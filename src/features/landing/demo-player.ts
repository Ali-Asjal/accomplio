import type { Edit } from '@/domain/timelapse/edit';
import type { Playback, PlayerState } from '@/media/render/player';

const everyMs = 1000 / 24;

/** Plays a drawing as the app's player plays a video: within its trim, at its speed, in a loop. */
export function createDemoPlayer(lengthMs: number, position: number) {
  let state: PlayerState = { ready: true, playing: false, position };
  let kept: Pick<Edit, 'trim' | 'speed'> = { trim: { start: 0, end: 1 }, speed: 1 };
  let inView = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let last = 0;
  const listeners = new Set<() => void>();

  function set(changes: Partial<PlayerState>) {
    state = { ...state, ...changes };
    for (const listener of listeners) listener();
  }

  function tick() {
    const now = performance.now();
    const next = state.position + ((now - last) * kept.speed) / lengthMs;
    last = now;
    set({ position: next >= kept.trim.end ? kept.trim.start : next });
  }

  /** Moves only while it is both wanted and seen. */
  function follow() {
    clearInterval(timer);
    if (!state.playing || !inView) return;
    last = performance.now();
    timer = setInterval(tick, everyMs);
  }

  const seek = (to: number) => {
    set({ position: Math.min(kept.trim.end, Math.max(kept.trim.start, to)) });
  };

  const playback: Playback = {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    seek,
    play: () => {
      if (state.position >= kept.trim.end) seek(kept.trim.start);
      set({ playing: true });
      follow();
    },
    pause: () => {
      set({ playing: false });
      follow();
    },
  };

  return {
    ...playback,
    show: (edit: Pick<Edit, 'trim' | 'speed'>) => {
      kept = edit;
      seek(state.position);
    },
    setInView: (next: boolean) => {
      inView = next;
      follow();
    },
  };
}
