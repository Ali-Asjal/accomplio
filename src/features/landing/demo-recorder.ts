import type { FrameSource } from '@/media/capture/frame-source';
import { createRecorder } from '@/media/capture/recorder';
import type { Capture } from '@/media/storage/frame-store';

/**
 * The app's own recorder with nothing behind it: no camera is opened, and its stills are only
 * counted. So the camera here comes on, pauses and goes off by the same rules as the real one.
 */
export function createDemoRecorder(joined: { sessionId: string; frameCount: number }) {
  let capture: Capture | null = emptyCapture(joined.sessionId, joined.frameCount);

  const source: FrameSource = {
    isBusy: () => Promise.resolve(false),
    start(sessionId, { onFrame }) {
      if (capture?.sessionId !== sessionId) capture = emptyCapture(sessionId, 0);
      const count = (more: number) => {
        if (!capture) return;
        capture = {
          ...capture,
          status: 'recording',
          frameCount: capture.frameCount + more,
          lastFrameAt: Date.now(),
        };
        onFrame(capture);
      };
      count(0);
      const timer = setInterval(() => {
        count(1);
      }, capture.intervalMs);
      return Promise.resolve({
        stream: new MediaStream(),
        stop: () => {
          clearInterval(timer);
          return Promise.resolve();
        },
      });
    },
  };

  return createRecorder({
    source,
    store: {
      find: (sessionId) => Promise.resolve(capture?.sessionId === sessionId ? capture : null),
      setStatus: (_, status) => {
        if (capture) capture = { ...capture, status };
        return Promise.resolve();
      },
      noteGap: () => Promise.resolve(),
      remove: () => {
        capture = null;
        return Promise.resolve();
      },
    },
  });
}

const emptyCapture = (sessionId: string, frameCount: number): Capture => ({
  sessionId,
  ownerId: 'demo',
  status: 'stopped',
  intervalMs: 1000,
  frameCount,
  nextSeq: frameCount,
  createdAt: 0,
  lastFrameAt: null,
  resting: false,
  gaps: [],
});
