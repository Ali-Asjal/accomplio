'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAccount } from '@/components/layout/account';
import { deletedListSchema, type DeletedItem } from '@/contracts/deleted';
import { refresh, send } from '../api-client';

/** Goals and milestones that can still be brought back, the latest deleted first. */
export function useDeleted() {
  const { id } = useAccount();
  return useQuery({
    queryKey: ['deleted', id],
    queryFn: async () => deletedListSchema.parse(await (await send('/deleted')).json()).items,
  });
}

export type DeletedChange = { item: DeletedItem; action: 'restore' | 'forget' };

/** Brings one back, or deletes it for good. */
export function useDeletedChange(onDone: (change: DeletedChange) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ item, action }: DeletedChange) =>
      action === 'restore'
        ? send(`/deleted/${item.id}/restore`, 'POST')
        : send(`/deleted/${item.id}`, 'DELETE'),
    onSuccess: (_response, change) => {
      onDone(change);
    },
    // Its calendar entries and the sessions that were on it come back too.
    onSettled: () => refresh(queryClient, ['deleted', 'goals', 'blocks', 'horizon', 'sessions']),
  });
}
