'use client';

import type { RenderProblem } from '@/media/render/renderer';
import { MakingClip } from './making-clip';
import { useRenderJob, useRenderQueue } from './timelapse-provider';

export const problems: Record<RenderProblem, string> = {
  'no-frames': 'There are no saved frames for this session.',
  unsupported: 'This browser can’t encode video. Use Chrome or Edge on a computer.',
  'storage-full': 'There isn’t room to save the video. Free some space and try again.',
  failed: 'The video couldn’t be made. Try again.',
};

/** How far a session's video has got, or why it failed. */
export function JobStatus({ sessionId }: Readonly<{ sessionId: string }>) {
  const job = useRenderJob(sessionId);
  const queue = useRenderQueue();
  if (!job) return null;
  if (job.state === 'failed') {
    return (
      <p role="alert" className="text-sm">
        {problems[job.problem]}
      </p>
    );
  }
  return (
    <MakingClip
      waiting={job.state === 'waiting'}
      progress={job.state === 'rendering' ? job.progress : 0}
      onCancel={() => {
        queue.cancel(sessionId);
      }}
    />
  );
}
