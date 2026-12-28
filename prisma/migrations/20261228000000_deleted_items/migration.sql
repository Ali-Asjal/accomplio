-- Goals and milestones that were deleted, kept for a while so that they can be put back.
CREATE TYPE "DeletedKind" AS ENUM ('GOAL', 'MILESTONE');

CREATE TABLE "DeletedItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "DeletedKind" NOT NULL,
    "goalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "color" TEXT,
    "milestoneCount" INTEGER NOT NULL DEFAULT 0,
    "content" JSONB NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeletedItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "DeletedItem_userId_deletedAt_idx" ON "DeletedItem"("userId", "deletedAt");

CREATE INDEX "DeletedItem_deletedAt_idx" ON "DeletedItem"("deletedAt");

ALTER TABLE "DeletedItem" ADD CONSTRAINT "DeletedItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
