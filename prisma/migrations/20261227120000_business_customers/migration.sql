-- Optional validated billing data; historical purchases retain their own snapshot.
ALTER TABLE "Customer" ADD COLUMN "businessDetails" JSONB;
ALTER TABLE "Order" ADD COLUMN "businessDetails" JSONB;
ALTER TABLE "PosSale" ADD COLUMN "businessDetails" JSONB;
