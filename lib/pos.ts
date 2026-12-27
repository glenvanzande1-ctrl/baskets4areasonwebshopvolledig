import {businessDetails,type BusinessCustomer} from "@/lib/business-customer";
import { Prisma, PosPaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/db";
import { variantLabel } from "@/lib/cart";
import { syncPosSaleToBillit } from "@/lib/billit";
import { claimGift, recordGiftUse, refundPosGift } from "@/lib/gift-cards";
import {activity,prepareLoyalty,returnLoyalty,normalizeCard,validCardCode} from "@/lib/loyalty";
import {validateDiscount,reserveDiscount,settleDiscount} from "@/lib/discounts";
import {splitDiscount,earnedPoints} from "@/lib/loyalty-rules";
import {scheduleWalletSync} from "@/lib/google-wallet";
import { lineAmounts, MAX_MANUAL_CENTS, MAX_QUANTITY, MAX_SALE_CENTS } from "@/lib/pos-amounts";

type ManualSaleItem = { manual: true; priceCents: number; taxRateId: string; description?: string; quantity: number };
type SaleItem = { variantId: string; quantity: number } | ManualSaleItem;

function money(cents: number) {
  return new Prisma.Decimal((cents / 100).toFixed(2));
}
function cents(value: unknown) {
  return Math.round(Number(value) * 100);
}
function makeSaleNumber() {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `POS-${date}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}
function makeReturnNumber() {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `RET-${date}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}

export type PosSaleInput = {
  businessDetails?:BusinessCustomer|null;
  userId: string;
  requestKey?: string;
  items: SaleItem[];
  paymentMethod: PosPaymentMethod;
  cashReceived?: number | null;
  note?: string | null;
  discountCode?:string;
  expectedDiscountCents?:number;
  giftCode?: string;
  expectedGiftCents?: number;
  loyaltyCode?: string;
  redeemLoyalty?: boolean;
  expectedLoyaltyCents?: number;
};

export async function quotePosSale(tx: Prisma.TransactionClient, input: PosSaleInput) {
  const billing=businessDetails(input.businessDetails);
  if (!input.items.length) throw new Error("De kassamand is leeg.");

  const grouped = new Map<string, number>();
  const manualItems: ManualSaleItem[] = [];
  for (const item of input.items) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > MAX_QUANTITY) throw new Error("Ongeldig aantal in de kassamand.");
    if ("manual" in item) {
      if (!Number.isSafeInteger(item.priceCents) || item.priceCents <= 0 || item.priceCents > MAX_MANUAL_CENTS || !item.taxRateId || (item.description?.length ?? 0) > 160) throw new Error("Ongeldig vrij artikel.");
      manualItems.push(item);
      continue;
    }
    if (!item.variantId) throw new Error("Ongeldig artikel in de kassamand.");
    const quantity = (grouped.get(item.variantId) ?? 0) + item.quantity;
    if (quantity > MAX_QUANTITY) throw new Error("Te veel stuks van één artikel.");
    grouped.set(item.variantId, quantity);
  }

    const location = await tx.inventoryLocation.findFirst({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] });
    if (!location) throw new Error("Geen actieve voorraadlocatie gevonden.");

    const lines: Array<{
      variantId: string | null; productName: string; variantLabel: string; sku: string; barcode: string | null;
      quantity: number; unitPriceCents: number; taxPercentage: number; lineTotalCents: number; netCents: number; taxCents: number;
      stockId: string | null; stockAfter: number | null; trackInventory: boolean;
    }> = [];
    let totalCents = 0;
    let taxTotalCents = 0;

    for (const [variantId, quantity] of grouped) {
      const variant = await tx.productVariant.findUnique({
        where: { id: variantId },
        include: { product: true, taxRate: true },
      });
      if (!variant || !variant.active || !variant.product.active) throw new Error("Een artikel is niet meer beschikbaar.");

      const stock = variant.trackInventory ? await tx.inventoryStock.upsert({
        where: { variantId_locationId: { variantId, locationId: location.id } },
        update: {}, create: { variantId, locationId: location.id },
      }) : null;
      if (variant.trackInventory && stock && stock.onHand - stock.reserved < quantity) throw new Error(`Onvoldoende beschikbare voorraad voor ${variant.product.name}.`);

      const unitPriceCents = cents(variant.price);
      const taxPercentage = Number(variant.taxRate.percentage);
      const { lineTotalCents, taxCents } = lineAmounts(unitPriceCents, quantity, taxPercentage);
      const stockAfter = stock ? stock.onHand - quantity : null;

      lines.push({
        variantId, productName: variant.product.name, variantLabel: variantLabel(variant), sku: variant.sku,
        barcode: variant.barcode, quantity, unitPriceCents, taxPercentage, lineTotalCents,
        netCents: lineTotalCents - taxCents, taxCents, stockId: stock?.id ?? null, stockAfter, trackInventory: variant.trackInventory,
      });
      totalCents += lineTotalCents;
      taxTotalCents += taxCents;
    }

    // Free lines are sale snapshots, not catalog products or inventory records.
    const manualTaxIds = [...new Set(manualItems.map((item) => item.taxRateId))];
    const taxRates = manualTaxIds.length ? await tx.taxRate.findMany({
      where: { id: { in: manualTaxIds }, active: true },
    }) : [];
    const taxById = new Map(taxRates.map((rate) => [rate.id, Number(rate.percentage)]));
    for (const item of manualItems) {
      const taxPercentage = taxById.get(item.taxRateId);
      if (taxPercentage === undefined || !Number.isFinite(taxPercentage) || taxPercentage < 0 || taxPercentage > 100) throw new Error("Kies een geldig actief BTW-tarief.");
      const { lineTotalCents, taxCents, netCents } = lineAmounts(item.priceCents, item.quantity, taxPercentage);
      lines.push({
        variantId: null, productName: item.description?.trim() || "Vrij artikel",
        variantLabel: "Vrije verkoop", sku: `POSFREE-BTW-${taxPercentage}`, barcode: null,
        quantity: item.quantity, unitPriceCents: item.priceCents, taxPercentage, lineTotalCents,
        netCents, taxCents, stockId: null, stockAfter: null, trackInventory: false,
      });
      totalCents += lineTotalCents;
      taxTotalCents += taxCents;
    }
    if (!Number.isSafeInteger(totalCents) || totalCents < 0 || totalCents > MAX_SALE_CENTS) throw new Error("Het verkoopbedrag is ongeldig of te hoog.");
    const discount=await validateDiscount(input.discountCode,totalCents,tx);
    if(discount&&discount.amountCents>=totalCents)throw new Error("Deze kortingscode kan niet het volledige kassabedrag dekken.");
    if(discount&&discount.amountCents!==input.expectedDiscountCents)throw new Error("De korting is gewijzigd. Pas de kortingscode opnieuw toe.");
    let loyalty=null;
    if(input.redeemLoyalty&&(input.giftCode||discount))throw new Error("Combineer een puntenbeloning niet met een cadeaubon.");
    if(input.redeemLoyalty&&!input.loyaltyCode)throw new Error("Scan eerst de klantenkaart.");
    if(input.loyaltyCode){
      const code=normalizeCard(input.loyaltyCode);
      if(!validCardCode(code))throw new Error("Ongeldige klantenkaart.");
      const card=await tx.loyaltyCard.findUnique({where:{cardCode:code}});
      if(!card?.active||!card.verifiedAt)throw new Error("Klantenkaart niet actief.");
      loyalty=await prepareLoyalty(tx,card.id,totalCents,!!input.redeemLoyalty,input.expectedLoyaltyCents);
    }
    if(loyalty&&discount)loyalty.earn=earnedPoints(totalCents-discount.amountCents-loyalty.discount,loyalty.rate);
    const discountCents=(discount?.amountCents??0)+(loyalty?.discount??0);
    if(discountCents){
      const discounted=splitDiscount(lines.map(l=>l.lineTotalCents),discountCents);taxTotalCents=0;
      lines.forEach((l,i)=>{l.lineTotalCents=discounted[i];l.taxCents=Math.round(l.lineTotalCents*l.taxPercentage/(100+l.taxPercentage));l.netCents=l.lineTotalCents-l.taxCents;taxTotalCents+=l.taxCents});
      totalCents-=discountCents;
    }
    const gift=await claimGift(tx,input.giftCode,totalCents,input.expectedGiftCents);
    const giftPaidCents=gift?.amount??0;
    const remainingCents=totalCents-giftPaidCents;
    return { discount,businessDetails:billing,locationId:location.id, lines,totalCents,taxTotalCents,loyalty,gift,giftPaidCents,remainingCents };
}

export async function createPosSale(input: PosSaleInput) {
  if(input.requestKey){
    const previous=await prisma.posSale.findUnique({where:{requestKey:input.requestKey},include:{items:true}});
    if(previous){if(previous.userId!==input.userId)throw new Error("Ongeldige verkoopaanvraag.");return previous}
  }
  const sale = await prisma.$transaction(async (tx) => {
    const { locationId, lines,totalCents,taxTotalCents,loyalty,gift,giftPaidCents,remainingCents,discount,businessDetails:billing }=await quotePosSale(tx,input);
    await reserveDiscount(tx,discount);
    const paymentMethod=giftPaidCents>0&&remainingCents===0?"GIFT_CARD":input.paymentMethod;
    if(paymentMethod==="GIFT_CARD"&&(remainingCents!==0||giftPaidCents===0))throw new Error("Kies een geldige betaalmethode.");
    const cashReceivedCents = paymentMethod === "CASH" ? Math.round((input.cashReceived ?? 0) * 100) : null;
    if (paymentMethod === "CASH" && (cashReceivedCents ?? 0) < remainingCents) throw new Error("Het ontvangen cashbedrag is lager dan het resterende totaal.");
    const changeDueCents = cashReceivedCents == null ? null : cashReceivedCents - remainingCents;

    const sale = await tx.posSale.create({
      data: {
        ...(billing?{businessDetails:billing}:{}), discountCode:discount?.code??null,discountTotal:money(discount?.amountCents??0),saleNumber: makeSaleNumber(), requestKey:input.requestKey, userId: input.userId, locationId, paymentMethod, giftPaidCents,
        ...(loyalty?{loyaltyCardId:loyalty.cardId,loyaltyEarnPoints:loyalty.earn,loyaltySpendPoints:loyalty.spend,loyaltyDiscountCents:loyalty.discount}:{}), netTotal: money(totalCents - taxTotalCents), taxTotal: money(taxTotalCents), total: money(totalCents),
        cashReceived: cashReceivedCents == null ? null : money(cashReceivedCents),
        changeDue: changeDueCents == null ? null : money(changeDueCents), note: input.note?.trim() || null,
        items: { create: lines.map((l) => ({
          variantId: l.variantId, productName: l.productName, variantLabel: l.variantLabel, sku: l.sku, barcode: l.barcode,
          quantity: l.quantity, unitPrice: money(l.unitPriceCents), taxPercentage: new Prisma.Decimal(l.taxPercentage.toFixed(2)),
          netAmount: money(l.netCents), taxAmount: money(l.taxCents), lineTotal: money(l.lineTotalCents),
        })) },
      },
      include: { items: true },
    });

    await recordGiftUse(tx,gift,{posSaleId:sale.id});
    await settleDiscount(tx,discount?.id,true);
    if(loyalty){
      await activity(tx,loyalty.cardId,sale.id+":spend",-loyalty.spend,"REWARD",sale.id,input.userId);
      await activity(tx,loyalty.cardId,sale.id+":earn",loyalty.earn,"POS_EARN",sale.id,input.userId);
    }

    for (const l of lines) {
      if (!l.variantId || !l.trackInventory || !l.stockId || l.stockAfter == null) continue;
      await tx.inventoryStock.update({ where: { id: l.stockId }, data: { onHand: l.stockAfter } });
      await tx.inventoryMovement.create({
        data: {
          variantId: l.variantId, locationId, userId: input.userId, type: "POS_SALE", quantity: -l.quantity,
          stockAfter: l.stockAfter, referenceType: "POS_SALE", referenceId: sale.id, note: `Kassaverkoop ${sale.saleNumber}`,
        },
      });
    }

    await tx.auditLog.create({
      data: { userId: input.userId, action: "POS_SALE_CREATED", entityType: "PosSale", entityId: sale.id, metadata: { saleNumber: sale.saleNumber, total: (totalCents / 100).toFixed(2), paymentMethod, giftPaidCents } },
    });
    return sale;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  if(sale.loyaltyCardId)scheduleWalletSync(sale.loyaltyCardId);
  await syncPosSaleToBillit(sale.id).catch((error) => console.error("Billit POS sync mislukt:", error));
  return sale;
}

export async function createPosReturn(input: {
  userId: string;
  saleId: string;
  items: Array<{ saleItemId: string; quantity: number; restock: boolean }>;
  note?: string | null;
}) {
  if (!input.items.length) throw new Error("Selecteer minstens één artikel voor retour.");

  let walletCardId:string|null=null;
  const result=await prisma.$transaction(async (tx) => {
    const sale = await tx.posSale.findUnique({
      where: { id: input.saleId },
      include: { items: { include: { returnItems: true } }, returns: true },
    });
    if (!sale || sale.status === "VOIDED") throw new Error("Kassaverkoop niet gevonden.");

    let totalCents = 0, grossReturned=0;
    const returnLines: Array<{ saleItemId: string; variantId: string | null; quantity: number; unitCents: number; lineCents: number; restock: boolean }> = [];
    const seen=new Set<string>();
    for (const requested of input.items) {
      if(seen.has(requested.saleItemId))throw new Error("Retourregel is dubbel opgenomen.");
      seen.add(requested.saleItemId);
      if (!Number.isInteger(requested.quantity) || requested.quantity <= 0) throw new Error("Ongeldige retourhoeveelheid.");
      const item = sale.items.find((x) => x.id === requested.saleItemId);
      if (!item) throw new Error("Retourartikel hoort niet bij deze verkoop.");
      const alreadyReturned = item.returnItems.reduce((sum, r) => sum + r.quantity, 0);
      if (alreadyReturned + requested.quantity > item.quantity) throw new Error(`Te veel retour voor ${item.productName}.`);
      const unitCents = cents(item.unitPrice);
      const originalNet=cents(item.lineTotal);
      const lineCents = Math.round(originalNet*(alreadyReturned+requested.quantity)/item.quantity)-Math.round(originalNet*alreadyReturned/item.quantity);
      grossReturned+=unitCents*requested.quantity;
      totalCents += lineCents;
      returnLines.push({ saleItemId: item.id, variantId: item.variantId, quantity: requested.quantity, unitCents, lineCents, restock: Boolean(requested.restock && item.variantId) });
    }

    const previousGross=sale.items.reduce((n,i)=>n+cents(i.unitPrice)*i.returnItems.reduce((sum,r)=>sum+r.quantity,0),0);
    const previousNet=sale.returns.reduce((n,r)=>n+cents(r.total),0);
    const giftRefundCents=sale.giftPaidCents>0?await refundPosGift(tx,sale.id,totalCents):0;
    const posReturn = await tx.posReturn.create({
      data: {
        returnNumber: makeReturnNumber(), saleId: sale.id, userId: input.userId, total: money(totalCents), giftRefundCents, note: input.note?.trim() || null,
        items: { create: returnLines.map((r) => ({ saleItemId: r.saleItemId, variantId: r.variantId, quantity: r.quantity, unitPrice: money(r.unitCents), lineTotal: money(r.lineCents), restocked: r.restock })) },
      },
      include: { items: true },
    });

    if(sale.loyaltyCardId){walletCardId=sale.loyaltyCardId;await returnLoyalty(tx,sale,posReturn.id,previousGross,previousGross+grossReturned,previousNet,previousNet+totalCents);}
    for (const r of returnLines) {
      if (!r.restock || !r.variantId) continue;
      const restockVariant = await tx.productVariant.findUnique({ where: { id: r.variantId }, select: { trackInventory: true } });
      if (!restockVariant?.trackInventory) continue;
      const stock = await tx.inventoryStock.upsert({
        where: { variantId_locationId: { variantId: r.variantId, locationId: sale.locationId } }, update: {}, create: { variantId: r.variantId, locationId: sale.locationId },
      });
      const next = stock.onHand + r.quantity;
      await tx.inventoryStock.update({ where: { id: stock.id }, data: { onHand: next } });
      await tx.inventoryMovement.create({
        data: { variantId: r.variantId, locationId: sale.locationId, userId: input.userId, type: "RETURN", quantity: r.quantity, stockAfter: next, referenceType: "POS_RETURN", referenceId: posReturn.id, note: `Retour ${posReturn.returnNumber}` },
      });
    }

    const allItems = await tx.posSaleItem.findMany({ where: { saleId: sale.id }, include: { returnItems: true } });
    const fullyReturned = allItems.every((item) => item.returnItems.reduce((sum, r) => sum + r.quantity, 0) >= item.quantity);
    await tx.posSale.update({ where: { id: sale.id }, data: { status: fullyReturned ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
    await tx.auditLog.create({ data: { userId: input.userId, action: "POS_RETURN_CREATED", entityType: "PosReturn", entityId: posReturn.id, metadata: { returnNumber: posReturn.returnNumber, saleNumber: sale.saleNumber, total: (totalCents / 100).toFixed(2) } } });
    return posReturn;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  if(walletCardId)scheduleWalletSync(walletCardId);
  return result;
}
