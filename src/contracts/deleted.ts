import { goalColors } from '@/domain/goals/goal';
import { z } from './zod';

/** A deleted goal or milestone that can still be brought back. */
export const deletedItemSchema = z.object({
  id: z.string(),
  kind: z.enum(['GOAL', 'MILESTONE']),
  title: z.string(),
  color: z.enum(goalColors),
  /** In a goal. */
  milestoneCount: z.number().int(),
  /** The goal that a milestone was in, and whether that is deleted too. */
  goal: z.object({ title: z.string(), isDeleted: z.boolean() }).nullable(),
  deletedAt: z.iso.datetime(),
});

export const deletedListSchema = z.object({ items: z.array(deletedItemSchema) });

export type DeletedItem = z.infer<typeof deletedItemSchema>;
