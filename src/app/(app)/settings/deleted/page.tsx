import type { Metadata } from 'next';
import { DeletedScreen } from '@/features/goals/deleted-screen';

export const metadata: Metadata = { title: 'Deleted goals · Intent' };

export default function DeletedPage() {
  return <DeletedScreen />;
}
