'use client';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

type MakingClipProps = {
  /** Whether another clip is being made first. */
  waiting: boolean;
  /** From 0 to 1. */
  progress: number;
  onCancel: () => void;
};

/** A clip on its way, and how far it has got. */
export function MakingClip({ waiting, progress, onCancel }: Readonly<MakingClipProps>) {
  const percent = Math.round(progress * 100);
  return (
    <div className="flex items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-sm">
          {waiting ? 'Waiting to make the video…' : 'Making the timelapse…'}{' '}
          <span className="tabular-nums" aria-hidden>
            {percent}%
          </span>
        </p>
        <Progress value={percent} max={100} aria-label="Video progress" />
      </div>
      <Button variant="outline" size="sm" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}
