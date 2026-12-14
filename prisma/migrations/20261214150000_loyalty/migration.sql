-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "loyaltyCardId" TEXT,
ADD COLUMN     "loyaltyDiscountCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "loyaltyEarnPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "loyaltySpendPoints" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "PosSale" ADD COLUMN     "loyaltyCardId" TEXT,
ADD COLUMN     "loyaltyDiscountCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "loyaltyEarnPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "loyaltySpendPoints" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "LoyaltySettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "pointsPerEuro" INTEGER NOT NULL DEFAULT 1,
    "rewardPoints" INTEGER NOT NULL DEFAULT 100,
    "rewardCents" INTEGER NOT NULL DEFAULT 500,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoyaltySettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoyaltyCard" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "customerId" TEXT,
    "cardCode" TEXT NOT NULL,
    "webToken" TEXT NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "confirmationHash" TEXT,
    "confirmationExpiresAt" TIMESTAMP(3),
    "lastRequestedAt" TIMESTAMP(3),
    "walletCreatedAt" TIMESTAMP(3),
    "walletSyncPending" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoyaltyCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoyaltyActivity" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "sourceId" TEXT,
    "staffId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoyaltyActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCard_email_key" ON "LoyaltyCard"("email");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCard_customerId_key" ON "LoyaltyCard"("customerId");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCard_cardCode_key" ON "LoyaltyCard"("cardCode");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCard_webToken_key" ON "LoyaltyCard"("webToken");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyCard_confirmationHash_key" ON "LoyaltyCard"("confirmationHash");

-- CreateIndex
CREATE INDEX "LoyaltyCard_lastRequestedAt_idx" ON "LoyaltyCard"("lastRequestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyActivity_key_key" ON "LoyaltyActivity"("key");

-- CreateIndex
CREATE INDEX "LoyaltyActivity_cardId_createdAt_idx" ON "LoyaltyActivity"("cardId", "createdAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_loyaltyCardId_fkey" FOREIGN KEY ("loyaltyCardId") REFERENCES "LoyaltyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PosSale" ADD CONSTRAINT "PosSale_loyaltyCardId_fkey" FOREIGN KEY ("loyaltyCardId") REFERENCES "LoyaltyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoyaltyActivity" ADD CONSTRAINT "LoyaltyActivity_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "LoyaltyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE "LoyaltySettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LoyaltyCard" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LoyaltyActivity" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN
  REVOKE ALL ON "LoyaltySettings", "LoyaltyCard", "LoyaltyActivity" FROM anon;
 END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN
  REVOKE ALL ON "LoyaltySettings", "LoyaltyCard", "LoyaltyActivity" FROM authenticated;
 END IF;
END $$;
ALTER TABLE "LoyaltySettings" ADD CONSTRAINT "loyalty_settings_valid" CHECK ("pointsPerEuro" BETWEEN 1 AND 100 AND "rewardPoints" BETWEEN 1 AND 100000 AND "rewardCents" BETWEEN 1 AND 100000);

ALTER TABLE "PosSale" ADD COLUMN "requestKey" TEXT;
CREATE UNIQUE INDEX "PosSale_requestKey_key" ON "PosSale"("requestKey");
