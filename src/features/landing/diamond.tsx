import { cn } from '@/components/ui/cn';

/** The diamond that dots the logo's letter. As in the clips' stickers, it ends a title. */
export function Diamond({ className }: Readonly<{ className?: string }>) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" className={cn('inline-block', className)}>
      <path d="M5 0 10 5 5 10 0 5Z" className="fill-primary" />
    </svg>
  );
}
