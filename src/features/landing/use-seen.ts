'use client';

import { useEffect, useState, type RefObject } from 'react';

/** Whether enough of something is on screen to be worth moving. */
export function useSeen(element: RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!element.current) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        setSeen(entry?.isIntersecting ?? false);
      },
      { threshold: 0.25 },
    );
    watcher.observe(element.current);
    return () => {
      watcher.disconnect();
    };
  }, [element]);
  return seen;
}
