import { apiRoute, noContent } from '@/server/api/http';
import { forgetDeleted } from '@/server/services/deleted';

export const DELETE = apiRoute<{ itemId: string }>(async ({ userId, params }) => {
  await forgetDeleted(userId, params.itemId);
  return noContent();
});
