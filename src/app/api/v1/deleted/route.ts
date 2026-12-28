import { apiRoute } from '@/server/api/http';
import { listDeleted } from '@/server/services/deleted';

export const GET = apiRoute(async ({ userId }) =>
  Response.json({ items: await listDeleted(userId) }),
);
