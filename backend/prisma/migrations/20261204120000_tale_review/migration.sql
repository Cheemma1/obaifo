-- AlterEnum
ALTER TYPE "WorkStatus" ADD VALUE 'pending';
ALTER TYPE "WorkStatus" ADD VALUE 'rejected';

-- AlterTable
ALTER TABLE "Work" ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "submittedAt" TIMESTAMP(3);
