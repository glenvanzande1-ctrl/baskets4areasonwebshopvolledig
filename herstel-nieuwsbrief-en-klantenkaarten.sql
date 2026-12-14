-- Herstel uitsluitend nieuwsbrief en klantenkaarten.
-- Maak eerst een backup. Voer uit als database-eigenaar, via Prisma db execute.
-- Behoudt bestaande rijen; bij schema-afwijkingen wordt afgebroken.
-- Dit script verandert Prisma's migratiehistoriek niet.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
SET LOCAL lock_timeout = '10s';
DO $$ BEGIN
 IF to_regclass('public."Order"') IS NULL OR to_regclass('public."PosSale"') IS NULL
 OR to_regclass('public."GiftCard"') IS NULL THEN
  RAISE EXCEPTION 'Verkeerde of onvolledige database: herstel eerst de cadeaubonmigratie';
 END IF;
END $$;

DO $$ BEGIN
 IF to_regtype('public."NewsletterSubscriberStatus"') IS NULL THEN
  CREATE TYPE public."NewsletterSubscriberStatus" AS ENUM ('PENDING', 'ACTIVE', 'UNSUBSCRIBED');
 END IF;
 IF (SELECT array_agg(enumlabel::text ORDER BY enumsortorder) FROM pg_enum WHERE enumtypid='public."NewsletterSubscriberStatus"'::regtype)
 IS DISTINCT FROM ARRAY['PENDING', 'ACTIVE', 'UNSUBSCRIBED'] THEN
  RAISE EXCEPTION 'Afwijkend enumtype: NewsletterSubscriberStatus';
 END IF;
END $$;
DO $$ BEGIN
 IF to_regtype('public."NewsletterCampaignStatus"') IS NULL THEN
  CREATE TYPE public."NewsletterCampaignStatus" AS ENUM ('DRAFT', 'SENDING', 'COMPLETED');
 END IF;
 IF (SELECT array_agg(enumlabel::text ORDER BY enumsortorder) FROM pg_enum WHERE enumtypid='public."NewsletterCampaignStatus"'::regtype)
 IS DISTINCT FROM ARRAY['DRAFT', 'SENDING', 'COMPLETED'] THEN
  RAISE EXCEPTION 'Afwijkend enumtype: NewsletterCampaignStatus';
 END IF;
END $$;
DO $$ BEGIN
 IF to_regtype('public."NewsletterDeliveryStatus"') IS NULL THEN
  CREATE TYPE public."NewsletterDeliveryStatus" AS ENUM ('PENDING', 'SENDING', 'ACCEPTED', 'SKIPPED', 'FAILED', 'UNCERTAIN');
 END IF;
 IF (SELECT array_agg(enumlabel::text ORDER BY enumsortorder) FROM pg_enum WHERE enumtypid='public."NewsletterDeliveryStatus"'::regtype)
 IS DISTINCT FROM ARRAY['PENDING', 'SENDING', 'ACCEPTED', 'SKIPPED', 'FAILED', 'UNCERTAIN'] THEN
  RAISE EXCEPTION 'Afwijkend enumtype: NewsletterDeliveryStatus';
 END IF;
END $$;
CREATE TABLE IF NOT EXISTS public."NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "status" "NewsletterSubscriberStatus" NOT NULL DEFAULT 'PENDING',
    "consentSource" TEXT,
    "consentNote" TEXT,
    "consentedAt" TIMESTAMP(3),
    "unsubscribedAt" TIMESTAMP(3),
    "confirmTokenHash" TEXT,
    "confirmExpiresAt" TIMESTAMP(3),
    "confirmationRequestedAt" TIMESTAMP(3),
    "unsubscribeToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);
ALTER TABLE public."NewsletterSubscriber"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "email" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "name" TEXT,
  ADD COLUMN IF NOT EXISTS "status" "NewsletterSubscriberStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "consentSource" TEXT,
  ADD COLUMN IF NOT EXISTS "consentNote" TEXT,
  ADD COLUMN IF NOT EXISTS "consentedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "unsubscribedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "confirmTokenHash" TEXT,
  ADD COLUMN IF NOT EXISTS "confirmExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "confirmationRequestedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "unsubscribeToken" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;
CREATE TEMP TABLE "_rest_expected_NewsletterSubscriber" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "status" "NewsletterSubscriberStatus" NOT NULL DEFAULT 'PENDING',
    "consentSource" TEXT,
    "consentNote" TEXT,
    "consentedAt" TIMESTAMP(3),
    "unsubscribedAt" TIMESTAMP(3),
    "confirmTokenHash" TEXT,
    "confirmExpiresAt" TIMESTAMP(3),
    "confirmationRequestedAt" TIMESTAMP(3),
    "unsubscribeToken" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "_rest_expected_NewsletterSubscriber_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;
CREATE TABLE IF NOT EXISTS public."NewsletterCampaign" (
    "id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "imageUrl" TEXT,
    "actionLabel" TEXT,
    "actionUrl" TEXT,
    "status" "NewsletterCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "createdBy" TEXT NOT NULL,
    "leaseId" TEXT,
    "leaseUntil" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsletterCampaign_pkey" PRIMARY KEY ("id")
);
ALTER TABLE public."NewsletterCampaign"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "subject" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "title" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "body" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "imageUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "actionLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "actionUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "status" "NewsletterCampaignStatus" NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN IF NOT EXISTS "createdBy" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "leaseId" TEXT,
  ADD COLUMN IF NOT EXISTS "leaseUntil" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "startedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "finishedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;
CREATE TEMP TABLE "_rest_expected_NewsletterCampaign" (
    "id" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "imageUrl" TEXT,
    "actionLabel" TEXT,
    "actionUrl" TEXT,
    "status" "NewsletterCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "createdBy" TEXT NOT NULL,
    "leaseId" TEXT,
    "leaseUntil" TIMESTAMP(3),
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "_rest_expected_NewsletterCampaign_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;
CREATE TABLE IF NOT EXISTS public."NewsletterDelivery" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "subscriberId" TEXT NOT NULL,
    "status" "NewsletterDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "batchId" TEXT,
    "providerEmailId" TEXT,
    "attemptedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsletterDelivery_pkey" PRIMARY KEY ("id")
);
ALTER TABLE public."NewsletterDelivery"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "campaignId" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "subscriberId" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "status" "NewsletterDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "batchId" TEXT,
  ADD COLUMN IF NOT EXISTS "providerEmailId" TEXT,
  ADD COLUMN IF NOT EXISTS "attemptedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "failureReason" TEXT,
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;
CREATE TEMP TABLE "_rest_expected_NewsletterDelivery" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "subscriberId" TEXT NOT NULL,
    "status" "NewsletterDeliveryStatus" NOT NULL DEFAULT 'PENDING',
    "batchId" TEXT,
    "providerEmailId" TEXT,
    "attemptedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "_rest_expected_NewsletterDelivery_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;
CREATE TABLE IF NOT EXISTS public."LoyaltySettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "pointsPerEuro" INTEGER NOT NULL DEFAULT 1,
    "rewardPoints" INTEGER NOT NULL DEFAULT 100,
    "rewardCents" INTEGER NOT NULL DEFAULT 500,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LoyaltySettings_pkey" PRIMARY KEY ("id")
);
ALTER TABLE public."LoyaltySettings"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL DEFAULT 'default',
  ADD COLUMN IF NOT EXISTS "enabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "pointsPerEuro" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "rewardPoints" INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS "rewardCents" INTEGER NOT NULL DEFAULT 500,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;
CREATE TEMP TABLE "_rest_expected_LoyaltySettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "pointsPerEuro" INTEGER NOT NULL DEFAULT 1,
    "rewardPoints" INTEGER NOT NULL DEFAULT 100,
    "rewardCents" INTEGER NOT NULL DEFAULT 500,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "_rest_expected_LoyaltySettings_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;
CREATE TABLE IF NOT EXISTS public."LoyaltyCard" (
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
ALTER TABLE public."LoyaltyCard"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "email" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "name" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "customerId" TEXT,
  ADD COLUMN IF NOT EXISTS "cardCode" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "webToken" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "points" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "verifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "confirmationHash" TEXT,
  ADD COLUMN IF NOT EXISTS "confirmationExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lastRequestedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "walletCreatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "walletSyncPending" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL;
CREATE TEMP TABLE "_rest_expected_LoyaltyCard" (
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

    CONSTRAINT "_rest_expected_LoyaltyCard_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;
CREATE TABLE IF NOT EXISTS public."LoyaltyActivity" (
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
ALTER TABLE public."LoyaltyActivity"
  ADD COLUMN IF NOT EXISTS "id" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "cardId" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "key" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "delta" INTEGER NOT NULL,
  ADD COLUMN IF NOT EXISTS "reason" TEXT NOT NULL,
  ADD COLUMN IF NOT EXISTS "sourceId" TEXT,
  ADD COLUMN IF NOT EXISTS "staffId" TEXT,
  ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE TEMP TABLE "_rest_expected_LoyaltyActivity" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "sourceId" TEXT,
    "staffId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "_rest_expected_LoyaltyActivity_pkey" PRIMARY KEY ("id")
) ON COMMIT DROP;
ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "loyaltyCardId" TEXT, ADD COLUMN IF NOT EXISTS "loyaltyDiscountCents" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "loyaltyEarnPoints" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "loyaltySpendPoints" INTEGER NOT NULL DEFAULT 0;
CREATE TEMP TABLE "_rest_expected_Order" ("loyaltyCardId" TEXT, "loyaltyDiscountCents" INTEGER NOT NULL DEFAULT 0, "loyaltyEarnPoints" INTEGER NOT NULL DEFAULT 0, "loyaltySpendPoints" INTEGER NOT NULL DEFAULT 0) ON COMMIT DROP;
ALTER TABLE public."PosSale" ADD COLUMN IF NOT EXISTS "loyaltyCardId" TEXT, ADD COLUMN IF NOT EXISTS "loyaltyDiscountCents" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "loyaltyEarnPoints" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "loyaltySpendPoints" INTEGER NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS "requestKey" TEXT;
CREATE TEMP TABLE "_rest_expected_PosSale" ("loyaltyCardId" TEXT, "loyaltyDiscountCents" INTEGER NOT NULL DEFAULT 0, "loyaltyEarnPoints" INTEGER NOT NULL DEFAULT 0, "loyaltySpendPoints" INTEGER NOT NULL DEFAULT 0, "requestKey" TEXT) ON COMMIT DROP;
DO $$
DECLARE t text; a_oid oid; e_oid oid; bad text;
BEGIN
 FOREACH t IN ARRAY ARRAY['NewsletterSubscriber','NewsletterCampaign','NewsletterDelivery','LoyaltySettings','LoyaltyCard','LoyaltyActivity','Order','PosSale'] LOOP
  a_oid := to_regclass(format('public.%I',t));
  e_oid := to_regclass(format('pg_temp.%I','_rest_expected_'||t));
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
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterSubscriber"'::regclass AND conname='NewsletterSubscriber_pkey') THEN
  ALTER TABLE public."NewsletterSubscriber" ADD CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterSubscriber"'::regclass AND conname='NewsletterSubscriber_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: NewsletterSubscriber';
 END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterCampaign"'::regclass AND conname='NewsletterCampaign_pkey') THEN
  ALTER TABLE public."NewsletterCampaign" ADD CONSTRAINT "NewsletterCampaign_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterCampaign"'::regclass AND conname='NewsletterCampaign_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: NewsletterCampaign';
 END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterDelivery"'::regclass AND conname='NewsletterDelivery_pkey') THEN
  ALTER TABLE public."NewsletterDelivery" ADD CONSTRAINT "NewsletterDelivery_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterDelivery"'::regclass AND conname='NewsletterDelivery_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: NewsletterDelivery';
 END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltySettings"'::regclass AND conname='LoyaltySettings_pkey') THEN
  ALTER TABLE public."LoyaltySettings" ADD CONSTRAINT "LoyaltySettings_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltySettings"'::regclass AND conname='LoyaltySettings_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: LoyaltySettings';
 END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltyCard"'::regclass AND conname='LoyaltyCard_pkey') THEN
  ALTER TABLE public."LoyaltyCard" ADD CONSTRAINT "LoyaltyCard_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltyCard"'::regclass AND conname='LoyaltyCard_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: LoyaltyCard';
 END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltyActivity"'::regclass AND conname='LoyaltyActivity_pkey') THEN
  ALTER TABLE public."LoyaltyActivity" ADD CONSTRAINT "LoyaltyActivity_pkey" PRIMARY KEY ("id");
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltyActivity"'::regclass AND conname='LoyaltyActivity_pkey' AND contype='p' AND convalidated AND pg_get_constraintdef(oid)='PRIMARY KEY (id)') THEN
  RAISE EXCEPTION 'Afwijkende primaire sleutel: LoyaltyActivity';
 END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSubscriber_email_key" ON public."NewsletterSubscriber"("email");
CREATE UNIQUE INDEX "_expected_NewsletterSubscriber_email_key" ON pg_temp."_rest_expected_NewsletterSubscriber"("email");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterSubscriber_email_key"') AND a.indrelid='public."NewsletterSubscriber"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterSubscriber_email_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterSubscriber_email_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSubscriber_confirmTokenHash_key" ON public."NewsletterSubscriber"("confirmTokenHash");
CREATE UNIQUE INDEX "_expected_NewsletterSubscriber_confirmTokenHash_key" ON pg_temp."_rest_expected_NewsletterSubscriber"("confirmTokenHash");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterSubscriber_confirmTokenHash_key"') AND a.indrelid='public."NewsletterSubscriber"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterSubscriber_confirmTokenHash_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterSubscriber_confirmTokenHash_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterSubscriber_unsubscribeToken_key" ON public."NewsletterSubscriber"("unsubscribeToken");
CREATE UNIQUE INDEX "_expected_NewsletterSubscriber_unsubscribeToken_key" ON pg_temp."_rest_expected_NewsletterSubscriber"("unsubscribeToken");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterSubscriber_unsubscribeToken_key"') AND a.indrelid='public."NewsletterSubscriber"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterSubscriber_unsubscribeToken_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterSubscriber_unsubscribeToken_key'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "NewsletterSubscriber_status_createdAt_idx" ON public."NewsletterSubscriber"("status", "createdAt");
CREATE INDEX "_expected_NewsletterSubscriber_status_createdAt_idx" ON pg_temp."_rest_expected_NewsletterSubscriber"("status", "createdAt");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterSubscriber_status_createdAt_idx"') AND a.indrelid='public."NewsletterSubscriber"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterSubscriber_status_createdAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterSubscriber_status_createdAt_idx'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "NewsletterSubscriber_confirmationRequestedAt_idx" ON public."NewsletterSubscriber"("confirmationRequestedAt");
CREATE INDEX "_expected_NewsletterSubscriber_confirmationRequestedAt_idx" ON pg_temp."_rest_expected_NewsletterSubscriber"("confirmationRequestedAt");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterSubscriber_confirmationRequestedAt_idx"') AND a.indrelid='public."NewsletterSubscriber"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterSubscriber_confirmationRequestedAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterSubscriber_confirmationRequestedAt_idx'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "NewsletterCampaign_status_createdAt_idx" ON public."NewsletterCampaign"("status", "createdAt");
CREATE INDEX "_expected_NewsletterCampaign_status_createdAt_idx" ON pg_temp."_rest_expected_NewsletterCampaign"("status", "createdAt");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterCampaign_status_createdAt_idx"') AND a.indrelid='public."NewsletterCampaign"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterCampaign_status_createdAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterCampaign_status_createdAt_idx'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "NewsletterDelivery_campaignId_status_idx" ON public."NewsletterDelivery"("campaignId", "status");
CREATE INDEX "_expected_NewsletterDelivery_campaignId_status_idx" ON pg_temp."_rest_expected_NewsletterDelivery"("campaignId", "status");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterDelivery_campaignId_status_idx"') AND a.indrelid='public."NewsletterDelivery"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterDelivery_campaignId_status_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterDelivery_campaignId_status_idx'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "NewsletterDelivery_campaignId_subscriberId_key" ON public."NewsletterDelivery"("campaignId", "subscriberId");
CREATE UNIQUE INDEX "_expected_NewsletterDelivery_campaignId_subscriberId_key" ON pg_temp."_rest_expected_NewsletterDelivery"("campaignId", "subscriberId");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."NewsletterDelivery_campaignId_subscriberId_key"') AND a.indrelid='public."NewsletterDelivery"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_NewsletterDelivery_campaignId_subscriberId_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: NewsletterDelivery_campaignId_subscriberId_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "LoyaltyCard_email_key" ON public."LoyaltyCard"("email");
CREATE UNIQUE INDEX "_expected_LoyaltyCard_email_key" ON pg_temp."_rest_expected_LoyaltyCard"("email");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyCard_email_key"') AND a.indrelid='public."LoyaltyCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyCard_email_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyCard_email_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "LoyaltyCard_customerId_key" ON public."LoyaltyCard"("customerId");
CREATE UNIQUE INDEX "_expected_LoyaltyCard_customerId_key" ON pg_temp."_rest_expected_LoyaltyCard"("customerId");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyCard_customerId_key"') AND a.indrelid='public."LoyaltyCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyCard_customerId_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyCard_customerId_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "LoyaltyCard_cardCode_key" ON public."LoyaltyCard"("cardCode");
CREATE UNIQUE INDEX "_expected_LoyaltyCard_cardCode_key" ON pg_temp."_rest_expected_LoyaltyCard"("cardCode");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyCard_cardCode_key"') AND a.indrelid='public."LoyaltyCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyCard_cardCode_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyCard_cardCode_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "LoyaltyCard_webToken_key" ON public."LoyaltyCard"("webToken");
CREATE UNIQUE INDEX "_expected_LoyaltyCard_webToken_key" ON pg_temp."_rest_expected_LoyaltyCard"("webToken");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyCard_webToken_key"') AND a.indrelid='public."LoyaltyCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyCard_webToken_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyCard_webToken_key'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "LoyaltyCard_confirmationHash_key" ON public."LoyaltyCard"("confirmationHash");
CREATE UNIQUE INDEX "_expected_LoyaltyCard_confirmationHash_key" ON pg_temp."_rest_expected_LoyaltyCard"("confirmationHash");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyCard_confirmationHash_key"') AND a.indrelid='public."LoyaltyCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyCard_confirmationHash_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyCard_confirmationHash_key'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "LoyaltyCard_lastRequestedAt_idx" ON public."LoyaltyCard"("lastRequestedAt");
CREATE INDEX "_expected_LoyaltyCard_lastRequestedAt_idx" ON pg_temp."_rest_expected_LoyaltyCard"("lastRequestedAt");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyCard_lastRequestedAt_idx"') AND a.indrelid='public."LoyaltyCard"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyCard_lastRequestedAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyCard_lastRequestedAt_idx'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "LoyaltyActivity_key_key" ON public."LoyaltyActivity"("key");
CREATE UNIQUE INDEX "_expected_LoyaltyActivity_key_key" ON pg_temp."_rest_expected_LoyaltyActivity"("key");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyActivity_key_key"') AND a.indrelid='public."LoyaltyActivity"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyActivity_key_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyActivity_key_key'; END IF;
END $$;
CREATE INDEX IF NOT EXISTS "LoyaltyActivity_cardId_createdAt_idx" ON public."LoyaltyActivity"("cardId", "createdAt");
CREATE INDEX "_expected_LoyaltyActivity_cardId_createdAt_idx" ON pg_temp."_rest_expected_LoyaltyActivity"("cardId", "createdAt");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."LoyaltyActivity_cardId_createdAt_idx"') AND a.indrelid='public."LoyaltyActivity"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_LoyaltyActivity_cardId_createdAt_idx"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: LoyaltyActivity_cardId_createdAt_idx'; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "PosSale_requestKey_key" ON public."PosSale"("requestKey");
CREATE UNIQUE INDEX "_expected_PosSale_requestKey_key" ON pg_temp."_rest_expected_PosSale"("requestKey");
DO $$ BEGIN
 IF NOT EXISTS (
   SELECT 1 FROM pg_index a, pg_index e
   WHERE a.indexrelid=to_regclass('public."PosSale_requestKey_key"') AND a.indrelid='public."PosSale"'::regclass
    AND e.indexrelid=to_regclass('pg_temp."_expected_PosSale_requestKey_key"')
    AND a.indisvalid AND a.indisready AND a.indisunique=e.indisunique
    AND substring(pg_get_indexdef(a.indexrelid) FROM ' USING .*$')=substring(pg_get_indexdef(e.indexrelid) FROM ' USING .*$')
 ) THEN RAISE EXCEPTION 'Afwijkende index: PosSale_requestKey_key'; END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterDelivery"'::regclass AND conname='NewsletterDelivery_campaignId_fkey') THEN
  ALTER TABLE public."NewsletterDelivery" ADD CONSTRAINT "NewsletterDelivery_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES public."NewsletterCampaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint c
  WHERE c.conrelid='public."NewsletterDelivery"'::regclass AND c.conname='NewsletterDelivery_campaignId_fkey'
  AND c.contype='f' AND c.confrelid='public."NewsletterCampaign"'::regclass AND c.confupdtype='c' AND c.confdeltype='r'
  AND c.convalidated AND NOT c.condeferrable
  AND c.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.conrelid AND attname='campaignId')]
  AND c.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.confrelid AND attname='id')]
 ) THEN RAISE EXCEPTION 'Afwijkende foreign key: NewsletterDelivery_campaignId_fkey'; END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."NewsletterDelivery"'::regclass AND conname='NewsletterDelivery_subscriberId_fkey') THEN
  ALTER TABLE public."NewsletterDelivery" ADD CONSTRAINT "NewsletterDelivery_subscriberId_fkey" FOREIGN KEY ("subscriberId") REFERENCES public."NewsletterSubscriber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint c
  WHERE c.conrelid='public."NewsletterDelivery"'::regclass AND c.conname='NewsletterDelivery_subscriberId_fkey'
  AND c.contype='f' AND c.confrelid='public."NewsletterSubscriber"'::regclass AND c.confupdtype='c' AND c.confdeltype='r'
  AND c.convalidated AND NOT c.condeferrable
  AND c.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.conrelid AND attname='subscriberId')]
  AND c.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.confrelid AND attname='id')]
 ) THEN RAISE EXCEPTION 'Afwijkende foreign key: NewsletterDelivery_subscriberId_fkey'; END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."Order"'::regclass AND conname='Order_loyaltyCardId_fkey') THEN
  ALTER TABLE public."Order" ADD CONSTRAINT "Order_loyaltyCardId_fkey" FOREIGN KEY ("loyaltyCardId") REFERENCES public."LoyaltyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint c
  WHERE c.conrelid='public."Order"'::regclass AND c.conname='Order_loyaltyCardId_fkey'
  AND c.contype='f' AND c.confrelid='public."LoyaltyCard"'::regclass AND c.confupdtype='c' AND c.confdeltype='r'
  AND c.convalidated AND NOT c.condeferrable
  AND c.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.conrelid AND attname='loyaltyCardId')]
  AND c.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.confrelid AND attname='id')]
 ) THEN RAISE EXCEPTION 'Afwijkende foreign key: Order_loyaltyCardId_fkey'; END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."PosSale"'::regclass AND conname='PosSale_loyaltyCardId_fkey') THEN
  ALTER TABLE public."PosSale" ADD CONSTRAINT "PosSale_loyaltyCardId_fkey" FOREIGN KEY ("loyaltyCardId") REFERENCES public."LoyaltyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint c
  WHERE c.conrelid='public."PosSale"'::regclass AND c.conname='PosSale_loyaltyCardId_fkey'
  AND c.contype='f' AND c.confrelid='public."LoyaltyCard"'::regclass AND c.confupdtype='c' AND c.confdeltype='r'
  AND c.convalidated AND NOT c.condeferrable
  AND c.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.conrelid AND attname='loyaltyCardId')]
  AND c.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.confrelid AND attname='id')]
 ) THEN RAISE EXCEPTION 'Afwijkende foreign key: PosSale_loyaltyCardId_fkey'; END IF;
END $$;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltyActivity"'::regclass AND conname='LoyaltyActivity_cardId_fkey') THEN
  ALTER TABLE public."LoyaltyActivity" ADD CONSTRAINT "LoyaltyActivity_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES public."LoyaltyCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint c
  WHERE c.conrelid='public."LoyaltyActivity"'::regclass AND c.conname='LoyaltyActivity_cardId_fkey'
  AND c.contype='f' AND c.confrelid='public."LoyaltyCard"'::regclass AND c.confupdtype='c' AND c.confdeltype='r'
  AND c.convalidated AND NOT c.condeferrable
  AND c.conkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.conrelid AND attname='cardId')]
  AND c.confkey=ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid=c.confrelid AND attname='id')]
 ) THEN RAISE EXCEPTION 'Afwijkende foreign key: LoyaltyActivity_cardId_fkey'; END IF;
END $$;
ALTER TABLE pg_temp."_rest_expected_LoyaltySettings" ADD CONSTRAINT "_expected_loyalty_settings_valid" CHECK ("pointsPerEuro" BETWEEN 1 AND 100 AND "rewardPoints" BETWEEN 1 AND 100000 AND "rewardCents" BETWEEN 1 AND 100000);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public."LoyaltySettings"'::regclass AND conname='loyalty_settings_valid') THEN
   ALTER TABLE public."LoyaltySettings" ADD CONSTRAINT "loyalty_settings_valid" CHECK ("pointsPerEuro" BETWEEN 1 AND 100 AND "rewardPoints" BETWEEN 1 AND 100000 AND "rewardCents" BETWEEN 1 AND 100000);
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint a,pg_constraint e
  WHERE a.conrelid='public."LoyaltySettings"'::regclass AND a.conname='loyalty_settings_valid'
  AND e.conrelid='pg_temp."_rest_expected_LoyaltySettings"'::regclass AND e.conname='_expected_loyalty_settings_valid'
  AND a.contype='c' AND a.convalidated AND pg_get_constraintdef(a.oid)=pg_get_constraintdef(e.oid)
 ) THEN RAISE EXCEPTION 'Afwijkende controle: loyalty_settings_valid'; END IF;
END $$;
ALTER TABLE public."NewsletterSubscriber" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NewsletterCampaign" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."NewsletterDelivery" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LoyaltySettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LoyaltyCard" ENABLE ROW LEVEL SECURITY;
ALTER TABLE public."LoyaltyActivity" ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN REVOKE ALL ON public."NewsletterSubscriber", public."NewsletterCampaign", public."NewsletterDelivery", public."LoyaltySettings", public."LoyaltyCard", public."LoyaltyActivity" FROM anon; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN REVOKE ALL ON public."NewsletterSubscriber", public."NewsletterCampaign", public."NewsletterDelivery", public."LoyaltySettings", public."LoyaltyCard", public."LoyaltyActivity" FROM authenticated; END IF;
END $$;
COMMIT;
SELECT 'NIEUWSBRIEF_EN_KLANTENKAARTEN_HERSTEL_OK' AS resultaat;
