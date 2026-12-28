'use client';

import { segmentedGroup, segmentedItem } from '@/components/layout/segmented';
import type { Theme } from '@/components/layout/theme';
import { Button } from '@/components/ui/button';
import { cn } from '@/components/ui/cn';
import { useTheme } from '../settings/use-theme';

const choices: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'grey', label: 'Grey' },
];

/** Changes the theme of this page, and of the app from then on. */
export function ThemePicker() {
  const [theme, setTheme] = useTheme();
  return (
    <div role="group" aria-label="Theme" className={cn(segmentedGroup, 'w-max')}>
      {choices.map(({ value, label }) => (
        <Button
          key={value}
          variant="ghost"
          size="sm"
          aria-pressed={theme === value}
          className={cn(segmentedItem(theme === value), 'px-4 max-sm:px-3 pointer-coarse:h-10')}
          onClick={() => {
            setTheme(value);
          }}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
