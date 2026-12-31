import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { preload } from 'react-dom';
import { LandingPage } from '@/features/landing/landing-page';
import { currentUser } from '@/server/auth/session';

const title = 'Accomplio: plan your time, move goals forward';
const description =
  'Plan your goals on a calendar, work on them in focus sessions, and record an optional timelapse of the work. Recordings stay in your browser.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Accomplio', url: '/', title, description },
  twitter: { card: 'summary_large_image', title, description },
};

export default async function FrontPage() {
  const user = await currentUser(await headers());

  // The headline is in it, and is the first thing to be seen.
  preload('/fonts/instrument-serif-5.3.1.woff2', {
    as: 'font',
    type: 'font/woff2',
    crossOrigin: '',
  });

  return <LandingPage signedIn={user !== null} />;
}
