CREATE TABLE "PosSumUpAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "merchantCode" TEXT NOT NULL,
    "readerId" TEXT NOT NULL,
    "activeReader" TEXT,
    "callbackToken" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "amountCents" BIGINT NOT NULL,
    "quote" JSONB NOT NULL,
    "clientTransactionId" TEXT,
    "transactionCode" TEXT,
    "saleId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PosSumUpAttempt_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PosSumUpAttempt_amount_check" CHECK ("amountCents" > 0),
    CONSTRAINT "PosSumUpAttempt_status_check" CHECK ("status" IN ('SENDING','PENDING','UNKNOWN','PAID','FAILED','REJECTED','REVIEW')),
    CONSTRAINT "PosSumUpAttempt_lock_check" CHECK (("status" IN ('PAID','FAILED','REJECTED') AND "activeReader" IS NULL) OR ("status" IN ('SENDING','PENDING','UNKNOWN','REVIEW') AND "activeReader" IS NOT NULL))
);
CREATE UNIQUE INDEX "PosSumUpAttempt_activeReader_key" ON "PosSumUpAttempt"("activeReader");
CREATE UNIQUE INDEX "PosSumUpAttempt_callbackToken_key" ON "PosSumUpAttempt"("callbackToken");
CREATE UNIQUE INDEX "PosSumUpAttempt_clientTransactionId_key" ON "PosSumUpAttempt"("clientTransactionId");
CREATE UNIQUE INDEX "PosSumUpAttempt_transactionCode_key" ON "PosSumUpAttempt"("transactionCode");
CREATE UNIQUE INDEX "PosSumUpAttempt_saleId_key" ON "PosSumUpAttempt"("saleId");
CREATE INDEX "PosSumUpAttempt_userId_createdAt_idx" ON "PosSumUpAttempt"("userId","createdAt");
ALTER TABLE "PosSumUpAttempt" ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON TABLE "PosSumUpAttempt" FROM anon; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON TABLE "PosSumUpAttempt" FROM authenticated; END IF;
END $$;
