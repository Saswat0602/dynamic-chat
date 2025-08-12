-- AlterTable
ALTER TABLE "public"."CallParticipant" ALTER COLUMN "joinedAt" DROP NOT NULL,
ALTER COLUMN "joinedAt" DROP DEFAULT;
