import type { Metadata } from 'next';
import { HomeScreen } from '@/features/home/home-screen';

export const metadata: Metadata = { title: 'Home · Accomplio' };

export default function HomePage() {
  return <HomeScreen />;
}
