export const GIFT_MIN_CENTS = 100;
export const GIFT_MAX_CENTS = 100000;

export function parseGiftAmount(value: string) {
  const match = /^(\d+)(?:[,.](\d{0,2}))?$/.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return Number.isSafeInteger(amount) && amount >= GIFT_MIN_CENTS && amount <= GIFT_MAX_CENTS ? amount : null;
}

export function giftExpiry(date: Date) {
  const result = new Date(date);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCFullYear(result.getUTCFullYear() + 1);
  const last = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day,last));
  return result;
}

export function giftAvailable(card: {status:string;expiresAt:Date|null;balanceCents:number;reservedCents:number}, now = new Date()) {
  if (card.status !== "ACTIVE" || !card.expiresAt || card.expiresAt <= now) return 0;
  return Math.max(0, card.balanceCents - card.reservedCents);
}

export function giftTender(available: number, total: number) {
  return Math.max(0, Math.min(available, total));
}

export function formatGiftCents(cents: number) {
  return new Intl.NumberFormat("nl-BE",{style:"currency",currency:"EUR"}).format(cents / 100);
}
