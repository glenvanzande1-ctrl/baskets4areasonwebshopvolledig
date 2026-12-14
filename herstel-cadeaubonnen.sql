-- Herstel uitsluitend migratie 20261214092000_gift_cards.
-- Maak vooraf een databasebackup. Uitvoeren als database-eigenaar in Supabase SQL Editor.
-- Geen DROP, DELETE of TRUNCATE; geen bestaande rijen worden overschreven.
-- Bij een afwijkend schema of ongeldige gegevens wordt de transactie afgebroken.
-- Dit script past Prisma's migratiehistoriek niet aan.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
SET LOCAL lock_timeout = '10s';

DO $$
BEGIN
 IF to_regclass('public."Order"') IS NULL OR to_regclass('public."PosSale"') IS NULL
 OR to_regclass('public."PosReturn"') IS NULL THEN
  RAISE EXCEPTION 'Verkeerde of onvolledige database: bestaande basistabellen ontbreken';
 END IF;
 IF to_regtype('public."GiftCardStatus"') IS NULL THEN
  CREATE TYPE public."GiftCardStatus" AS ENUM ('PENDING','ACTIVE','FAILED','BLOCKED');
 END IF;
 IF to_regtype('public."GiftCardUseStatus"') IS NULL THEN
  CREATE TYPE public."GiftCardUseStatus" AS ENUM ('RESERVED','CONSUMED','RELEASED');
 END IF;
 IF (SELECT array_agg(enumlabel::text ORDER BY enumsortorder) FROM pg_enum WHERE enumtypid='public."GiftCardStatus"'::regtype)
    IS DISTINCT FROM ARRAY['PENDING','ACTIVE','FAILED','BLOCKED'] THEN
   RAISE EXCEPTION 'GiftCardStatus verschilt van het verwachte type';
 END IF;
 IF (SELECT array_agg(enumlabel::text ORDER BY enumsortorder) FROM pg_enum WHERE enumtypid='public."GiftCardUseStatus"'::regtype)
    IS DISTINCT FROM ARRAY['RESERVED','CONSUMED','RELEASED'] THEN
   RAISE EXCEPTION 'GiftCardUseStatus verschilt van het verwachte type';
 END IF;
END $$;
ALTER TYPE public."PosPaymentMethod" ADD VALUE IF NOT EXISTS 'GIFT_CARD';

CREATE TABLE IF NOT EXISTS public."GiftCard" (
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

ALTER TABLE public."GiftCard"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "requestKey" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "codeHash" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "codeEncrypted" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "codeLast4" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "recipientEmail" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "recipientName" TEXT,
  ADD COLUMN IF NOT EXISTS "amountCents" INTEGER NOT NULL,
  ADD COLUMN IF NOT EXISTS "balanceCents" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "reservedCents" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "status" "GiftCardStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "customerId" TEXT,
  ADD COLUMN IF NOT EXISTS "staffId" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentMethod" TEXT,
  ADD COLUMN IF NOT EXISTS "providerPaymentId" TEXT,
  ADD COLUMN IF NOT EXISTS "checkoutUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "paidAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "emailSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;

CREATE TEMP TABLE "_gift_expected_GiftCard" (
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

    CONSTRAINT "_gift_expected_GiftCard_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;

CREATE TABLE IF NOT EXISTS public."GiftCardUse" (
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

ALTER TABLE public."GiftCardUse"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "giftCardId" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "orderId" TEXT,
  ADD COLUMN IF NOT EXISTS "posSaleId" TEXT,
  ADD COLUMN IF NOT EXISTS "amountCents" INTEGER NOT NULL,
  ADD COLUMN IF NOT EXISTS "refundedCents" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "status" "GiftCardUseStatus" NOT NULL,
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;

CREATE TEMP TABLE "_gift_expected_GiftCardUse" (
    "id" TEXT NOT NULL,
    "giftCardId" TEXT NOT NULL,
    "orderId" TEXT,
    "posSaleId" TEXT,
    "amountCents" INTEGER NOT NULL,
    "refundedCents" INTEGER NOT NULL DEFAULT 0,
    "status" "GiftCardUseStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "_gift_expected_GiftCardUse_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;

ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "giftPaidCents" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "checkoutKey" TEXT;
CREATE TEMP TABLE "_gift_expected_Order" ("giftPaidCents" INTEGER NOT NULL DEFAULT 0, "checkoutKey" TEXT) ON COMMIT DROP;

ALTER TABLE public."PosSale" ADD COLUMN IF NOT EXISTS "giftPaidCents" INTEGER NOT NULL DEFAULT 0;
CREATE TEMP TABLE "_gift_expected_PosSale" ("giftPaidCents" INTEGER NOT NULL DEFAULT 0) ON COMMIT DROP;

ALTER TABLE public."PosReturn" ADD COLUMN IF NOT EXISTS "giftRefundCents" INTEGER NOT NULL DEFAULT 0;
CREATE TEMP TABLE "_gift_expected_PosReturn" ("giftRefundCents" INTEGER NOT NULL DEFAULT 0) ON COMMIT DROP;

DO $$
DECLARE t text; a_oid oid; e_oid oid; bad text;
BEGIN
 FOREACH t IN ARRAY ARRAY['GiftCard','GiftCardUse','Order','PosSale','PosReturn'] LOOP
  a_oid := to_regclass(format('public.%I',t));
  e_oid := to_regclass(format('pg_temp.%I','_gift_expected_'||t));
  SELECT string_agg(e.attname, ', ') INTO bad
  FROM pg_attribute e
  LEFT JOIN pg_attribute a ON a.attrelid=a_oid AND a.attname=e.attname AND a.attnum>0 AND NOT a.attisdropped
  LEFT JOIN pg_attrdef ed ON ed.adrelid=e_oid AND ed.adnum=e.attnum
  LEFT JOIN pg_attrdef ad ON ad.adrelid=a_oid AND ad.adnum=a.attnum
  WHERE e.attrelid=e_oid AND e.attnum>0 AND NOT e.attisdropped
  AND (a.attnum IS NULL OR a.atttypid<>e.atttypid OR a.atttypmod<>e.atttypmod
   OR a.attnotnull<>e.attnotnull OR a.attidentity<>e.attidentity OR a.attgenerated<>e.attgenerated
   OR pg_get_expr(ad.adbin,ad.adrelid) IS DISTINCT FROM pg_get_expr(ed.adbin,ed.adrelid));
  IF bad IS NOT NULL THEN RAISE EXCEPTION 'Afwijkende kolommen in %: %. Stop en stuur deze melding door.',t,bad; END IF;
 END LOOP;
END $$;

DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCard"'::regclass AND conname='GiftCard_pkey') THEN
  ALTER TABLE public."GiftCard" ADD CONSTRAINT "GiftCard_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCard"'::regclass AND conname='GiftCard_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: GiftCard';
 END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCardUse"'::regclass AND conname='GiftCardUse_pkey') THEN
  ALTER TABLE public."GiftCardUse" ADD CONSTRAINT "GiftCardUse_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCardUse"'::regclass AND conname='GiftCardUse_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: GiftCardUse';
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "Order_checkoutKey_key" ON public."Order"("checkoutKey");
CREATE UNIQUE INDEX "_expected_Order_checkoutKey_key" ON pg_temp."_gift_expected_Order"("checkoutKey");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."Order_checkoutKey_key"') AND a.indrelid='public."Order"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_Order_checkoutKey_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: Order_checkoutKey_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "GiftCard_requestKey_key" ON public."GiftCard"("requestKey");
CREATE UNIQUE INDEX "_expected_GiftCard_requestKey_key" ON pg_temp."_gift_expected_GiftCard"("requestKey");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCard_requestKey_key"') AND a.indrelid='public."GiftCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCard_requestKey_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCard_requestKey_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "GiftCard_codeHash_key" ON public."GiftCard"("codeHash");
CREATE UNIQUE INDEX "_expected_GiftCard_codeHash_key" ON pg_temp."_gift_expected_GiftCard"("codeHash");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCard_codeHash_key"') AND a.indrelid='public."GiftCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCard_codeHash_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCard_codeHash_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "GiftCard_providerPaymentId_key" ON public."GiftCard"("providerPaymentId");
CREATE UNIQUE INDEX "_expected_GiftCard_providerPaymentId_key" ON pg_temp."_gift_expected_GiftCard"("providerPaymentId");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCard_providerPaymentId_key"') AND a.indrelid='public."GiftCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCard_providerPaymentId_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCard_providerPaymentId_key'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "GiftCard_status_expiresAt_idx" ON public."GiftCard"("status", "expiresAt");
CREATE INDEX "_expected_GiftCard_status_expiresAt_idx" ON pg_temp."_gift_expected_GiftCard"("status", "expiresAt");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCard_status_expiresAt_idx"') AND a.indrelid='public."GiftCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCard_status_expiresAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCard_status_expiresAt_idx'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "GiftCard_customerId_createdAt_idx" ON public."GiftCard"("customerId", "createdAt");
CREATE INDEX "_expected_GiftCard_customerId_createdAt_idx" ON pg_temp."_gift_expected_GiftCard"("customerId", "createdAt");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCard_customerId_createdAt_idx"') AND a.indrelid='public."GiftCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCard_customerId_createdAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCard_customerId_createdAt_idx'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "GiftCardUse_orderId_key" ON public."GiftCardUse"("orderId");
CREATE UNIQUE INDEX "_expected_GiftCardUse_orderId_key" ON pg_temp."_gift_expected_GiftCardUse"("orderId");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCardUse_orderId_key"') AND a.indrelid='public."GiftCardUse"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCardUse_orderId_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCardUse_orderId_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "GiftCardUse_posSaleId_key" ON public."GiftCardUse"("posSaleId");
CREATE UNIQUE INDEX "_expected_GiftCardUse_posSaleId_key" ON pg_temp."_gift_expected_GiftCardUse"("posSaleId");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCardUse_posSaleId_key"') AND a.indrelid='public."GiftCardUse"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCardUse_posSaleId_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCardUse_posSaleId_key'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "GiftCardUse_giftCardId_createdAt_idx" ON public."GiftCardUse"("giftCardId", "createdAt");
CREATE INDEX "_expected_GiftCardUse_giftCardId_createdAt_idx" ON pg_temp."_gift_expected_GiftCardUse"("giftCardId", "createdAt");
DO $$
BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."GiftCardUse_giftCardId_createdAt_idx"') AND a.indrelid='public."GiftCardUse"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_GiftCardUse_giftCardId_createdAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: GiftCardUse_giftCardId_createdAt_idx'; END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCardUse"'::regclass AND conname='GiftCardUse_giftCardId_fkey') THEN
 ALTER TABLE "GiftCardUse" ADD CONSTRAINT "GiftCardUse_giftCardId_fkey" FOREIGN KEY ("giftCardId") REFERENCES "GiftCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint c
  WHERE c.conrelid='public."GiftCardUse"'::regclass AND c.conname='GiftCardUse_giftCardId_fkey'
  AND c.contype='f' AND c.confrelid='public."GiftCard"'::regclass AND c.confupdtype='c' AND c.confdeltype='r'
  AND c.convalidated AND NOT c.condeferrable
  AND c.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.conrelid AND attname='giftCardId')]
  AND c.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.confrelid AND attname='id')]
 ) THEN RAISE EXCEPTION 'Afwijkende foreign key: GiftCardUse_giftCardId_fkey'; END IF;
END $$;
ALTER TABLE pg_temp."_gift_expected_GiftCard" ADD CONSTRAINT "_expected_GiftCard_balance_check" CHECK ("amountCents" > 0 AND "balanceCents" >= 0 AND "balanceCents" <= "amountCents" AND "reservedCents" >= 0 AND "reservedCents" <= "balanceCents");
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCard"'::regclass AND conname='GiftCard_balance_check') THEN
   ALTER TABLE public."GiftCard" ADD CONSTRAINT "GiftCard_balance_check" CHECK ("amountCents" > 0 AND "balanceCents" >= 0 AND "balanceCents" <= "amountCents" AND "reservedCents" >= 0 AND "reservedCents" <= "balanceCents");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint a,pg_constraint e
  WHERE a.conrelid='public."GiftCard"'::regclass AND a.conname='GiftCard_balance_check'
  AND e.conrelid='pg_temp."_gift_expected_GiftCard"'::regclass AND e.conname='_expected_GiftCard_balance_check'
  AND a.contype='c' AND a.convalidated AND pg_get_constraintdef(a.oid)=pg_get_constraintdef(e.oid)
 ) THEN RAISE EXCEPTION 'Afwijkende controle: GiftCard_balance_check'; END IF;
END $$;
ALTER TABLE pg_temp."_gift_expected_GiftCardUse" ADD CONSTRAINT "_expected_GiftCardUse_amount_check" CHECK ("amountCents" > 0 AND "refundedCents" >= 0 AND "refundedCents" <= "amountCents" AND (("orderId" IS NULL) <> ("posSaleId" IS NULL)));
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."GiftCardUse"'::regclass AND conname='GiftCardUse_amount_check') THEN
   ALTER TABLE public."GiftCardUse" ADD CONSTRAINT "GiftCardUse_amount_check" CHECK ("amountCents" > 0 AND "refundedCents" >= 0 AND "refundedCents" <= "amountCents" AND (("orderId" IS NULL) <> ("posSaleId" IS NULL)));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint a,pg_constraint e
  WHERE a.conrelid='public."GiftCardUse"'::regclass AND a.conname='GiftCardUse_amount_check'
  AND e.conrelid='pg_temp."_gift_expected_GiftCardUse"'::regclass AND e.conname='_expected_GiftCardUse_amount_check'
  AND a.contype='c' AND a.convalidated AND pg_get_constraintdef(a.oid)=pg_get_constraintdef(e.oid)
 ) THEN RAISE EXCEPTION 'Afwijkende controle: GiftCardUse_amount_check'; END IF;
END $$;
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

-- Final safeguards: verify RLS is enabled. No migration-history changes.
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_class WHERE oid IN ('public."GiftCard"'::regclass,'public."GiftCardUse"'::regclass) AND NOT relrowsecurity)
 THEN RAISE EXCEPTION 'RLS is niet actief'; END IF;
END $$;
COMMIT;
SELECT 'GIFT_CARDS_HERSTEL_OK' AS resultaat;
