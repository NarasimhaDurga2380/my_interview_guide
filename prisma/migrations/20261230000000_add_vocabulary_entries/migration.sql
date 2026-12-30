CREATE TABLE "VocabularyEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "learningDate" DATE NOT NULL,
    "word" VARCHAR(100) NOT NULL,
    "meaningEnglish" TEXT NOT NULL,
    "meaningTelugu" TEXT NOT NULL,
    "examples" TEXT[] NOT NULL,
    "ownExample" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VocabularyEntry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VocabularyEntry_userId_learningDate_createdAt_idx"
ON "VocabularyEntry"("userId", "learningDate", "createdAt");

CREATE INDEX "VocabularyEntry_userId_word_idx"
ON "VocabularyEntry"("userId", "word");
