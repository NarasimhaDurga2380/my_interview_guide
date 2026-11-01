CREATE TABLE "LearningEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "learningDate" DATE NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "notes" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearningEntry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LearningEntry_userId_learningDate_createdAt_idx"
ON "LearningEntry"("userId", "learningDate", "createdAt");
