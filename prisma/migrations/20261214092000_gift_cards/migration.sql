-- CreateEnum
CREATE TYPE "GiftCardStatus" AS ENUM ('PENDING', 'ACTIVE', 'FAILED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "GiftCardUseStatus" AS ENUM ('RESERVED', 'CONSUMED', 'RELEASED');

-- AlterEnum
ALTER TYPE "PosPaymentMethod" ADD VALUE 'GIFT_CARD';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN "giftPaidCents" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "checkoutKey" TEXT;
CREATE UNIQUE INDEX "Order_checkoutKey_key" ON "Order"("checkoutKey");

-- AlterTable
ALTER TABLE "PosSale" ADD COLUMN     "giftPaidCents" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "PosReturn" ADD COLUMN "giftRefundCents" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "GiftCard" (
    "id" TEXT NOT NULL,
    "requestKey" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "codeEncrypted" TEXT NOT NULL,
    "codeLast4" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "recipientName" TEXT,
    "amountCents" INTEGER NOT NULL,
    "balanceCents" INTEGER NOT NULL DEFAULT 0,
    "reservedCents" INTEGER NOT NULL DEFAULT 0,
    "status" "GiftCardStatus" NOT NULL DEFAULT 'PENDING',
    "source" TEXT NOT NULL,
    "customerId" TEXT,
    "staffId" TEXT,
    "paymentMethod" TEXT,
    "providerPaymentId" TEXT,
    "checkoutUrl" TEXT,
    "paidAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "emailSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiftCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GiftCardUse" (
    "id" TEXT NOT NULL,
    "giftCardId" TEXT NOT NULL,
    "orderId" TEXT,
    "posSaleId" TEXT,
    "amountCents" INTEGER NOT NULL,
    "refundedCents" INTEGER NOT NULL DEFAULT 0,
    "status" "GiftCardUseStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GiftCardUse_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GiftCard_requestKey_key" ON "GiftCard"("requestKey");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCard_codeHash_key" ON "GiftCard"("codeHash");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCard_providerPaymentId_key" ON "GiftCard"("providerPaymentId");

-- CreateIndex
CREATE INDEX "GiftCard_status_expiresAt_idx" ON "GiftCard"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "GiftCard_customerId_createdAt_idx" ON "GiftCard"("customerId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCardUse_orderId_key" ON "GiftCardUse"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "GiftCardUse_posSaleId_key" ON "GiftCardUse"("posSaleId");

-- CreateIndex
CREATE INDEX "GiftCardUse_giftCardId_createdAt_idx" ON "GiftCardUse"("giftCardId", "createdAt");

-- AddForeignKey
ALTER TABLE "GiftCardUse" ADD CONSTRAINT "GiftCardUse_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Match the existing server-only Prisma security model.
ALTER TABLE public."GiftCard" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."GiftCardUse" ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON public."GiftCard", public."GiftCardUse" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON public."GiftCard", public."GiftCardUse" FROM authenticated;
  END IF;
END $$;
ALTER TABLE public."GiftCard" ADD CONSTRAINT "GiftCard_balance_check"
CHECK ("amountCents" > 0 AND "balanceCents" >= 0 AND "balanceCents" <= "amountCents" AND "reservedCents" >= 0 AND "reservedCents" <= "balanceCents");
ALTER TABLE public."GiftCardUse" ADD CONSTRAINT "GiftCardUse_amount_check"
CHECK ("amountCents" > 0 AND "refundedCents" >= 0 AND "refundedCents" <= "amountCents" AND (("orderId" IS NULL) <> ("posSaleId" IS NULL)));
