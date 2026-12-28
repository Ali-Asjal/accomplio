'use client';

import { Download, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

type ClipActionsProps = {
  edited: boolean;
  /** How much of the edited file is made, from 0 to 1, or `null` when none is being made. */
  progress: number | null;
  onRevert: () => void;
  onDownload: () => void;
  onCancel: () => void;
  /** What there is to say about the last download. */
  children?: ReactNode;
};

/** Undoing every edit, and saving the clip as a file. */
export function ClipActions({
  edited,
  progress,
  onRevert,
  onDownload,
  onCancel,
  children,
}: Readonly<ClipActionsProps>) {
  const percent = Math.round((progress ?? 0) * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          disabled={!edited || progress !== null}
          onClick={onRevert}
        >
          <RotateCcw aria-hidden />
          Revert
        </Button>
        {progress === null ? (
          <Button className="flex-1" onClick={onDownload}>
            <Download aria-hidden />
            Download
          </Button>
        ) : (
          <Button variant="outline" className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
      {progress !== null && (
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span role="status">Preparing the download…</span>
          <Progress
            value={percent}
            max={100}
            aria-label="Download progress"
            className="min-w-0 flex-1"
          />
          <span aria-hidden className="tabular-nums">
            {percent}%
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/** What is known about a clip, each with its name. */
export function ClipFacts({
  facts,
}: Readonly<{ facts: readonly { name: string; value: string }[] }>) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      {facts.map(({ name, value }) => (
        <div key={name} className="contents">
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="text-right tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
