'use client';

import { ArrowUpRight, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';
import type { Entry } from './entry';
import { repository } from './links';

const places = [
  { href: '#day', label: 'How it works' },
  { href: '#timelapse', label: 'Timelapses' },
  { href: '#app', label: 'The app' },
] as const;

const linkClasses =
  'rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground';

export function SiteHeader({ entry }: Readonly<{ entry: Entry }>) {
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  // The menu goes away on Escape and on a press anywhere else.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
  };

  return (
    <header
      ref={header}
      className="landing-header fixed inset-x-0 top-0 z-40 border-b bg-background pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
    >
      <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-3 px-5 sm:gap-8 sm:px-8 lg:px-12">
        <Link
          href="/"
          aria-label="Accomplio, to the top"
          className="flex items-center gap-2.5 rounded-lg"
        >
          <span aria-hidden>
            <Logo className="size-8" line={22} />
          </span>
          {/* The narrowest phones have no room for the name beside the buttons. */}
          <span className="editorial text-2xl max-[22rem]:hidden">Accomplio</span>
        </Link>
        <nav
          aria-label="Site"
          className="hidden items-center gap-5 whitespace-nowrap md:flex lg:gap-7"
        >
          {places.map(({ href, label }) => (
            <a key={href} href={href} className={linkClasses}>
              {label}
            </a>
          ))}
          <Link href="/privacy" className={linkClasses}>
            Privacy
          </Link>
          <GitHubLink className={linkClasses} />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {entry.href === '/sign-in' && (
            <Button asChild variant="ghost" className="max-lg:hidden">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href={entry.href}>{entry.label}</Link>
          </Button>
          <Button
            ref={toggle}
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => {
              setOpen(!open);
            }}
          >
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </Button>
        </div>
      </div>

      <nav
        id="site-menu"
        aria-label="Site menu"
        hidden={!open}
        className="animate-fade-in border-t bg-background px-5 pt-2 pb-5 shadow-float sm:px-8 md:hidden"
      >
        <ul className="divide-y">
          {places.map(({ href, label }) => (
            <li key={href}>
              <a href={href} className="flex h-13 items-center text-lg" onClick={close}>
                {label}
              </a>
            </li>
          ))}
          <li>
            <Link href="/privacy" className="flex h-13 items-center text-lg">
              Privacy
            </Link>
          </li>
          <li>
            <GitHubLink className="h-13 w-full text-lg" />
          </li>
          {entry.href === '/sign-in' && (
            <li>
              <Link href="/sign-in" className="flex h-13 items-center text-lg">
                Sign in
              </Link>
            </li>
          )}
        </ul>
      </nav>
    </header>
  );
}

function GitHubLink({ className }: Readonly<{ className: string }>) {
  return (
    <a href={repository} rel="noreferrer" className={`group flex items-center gap-1 ${className}`}>
      GitHub
      <ArrowUpRight
        aria-hidden
        className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
      />
    </a>
  );
}
