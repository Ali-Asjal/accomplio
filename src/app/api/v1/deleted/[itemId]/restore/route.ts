import { apiRoute, noContent } from '@/server/api/http';
import { restoreDeleted } from '@/server/services/deleted';

export const POST = apiRoute<{ itemId: string }>(async ({ userId, params }) => {
  await restoreDeleted(userId, params.itemId);
  return noContent();
});
