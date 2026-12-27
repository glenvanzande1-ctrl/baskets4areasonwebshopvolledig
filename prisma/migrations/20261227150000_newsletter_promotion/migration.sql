ALTER TABLE "DiscountCode" ADD COLUMN "reservedCount" INTEGER NOT NULL DEFAULT 0,
 ADD COLUMN "newsletterSubscriberId" TEXT,
 ADD COLUMN "newsletterMailSentAt" TIMESTAMP(3),
 ADD COLUMN "newsletterMailAttemptAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "DiscountCode_newsletterSubscriberId_key" ON "DiscountCode"("newsletterSubscriberId");
ALTER TABLE "Order" ADD COLUMN "discountReservationId" TEXT;
ALTER TABLE "PosSale" ADD COLUMN "discountCode" TEXT,
 ADD COLUMN "discountTotal" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "DiscountCode" ADD CONSTRAINT "DiscountCode_reservedCount_nonnegative" CHECK ("reservedCount" >= 0);
