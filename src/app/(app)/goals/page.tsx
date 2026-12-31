import type { Metadata } from 'next';
import { GoalsScreen } from '@/features/goals/goals-screen';

export const metadata: Metadata = { title: 'Goals · Accomplio' };

export default function GoalsPage() {
  return <GoalsScreen />;
}
