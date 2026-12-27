-- AlterTable
ALTER TABLE "JobRequest" ADD COLUMN     "groupId" TEXT,
ADD COLUMN     "notChosen" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX "JobRequest_groupId_idx" ON "JobRequest"("groupId");
