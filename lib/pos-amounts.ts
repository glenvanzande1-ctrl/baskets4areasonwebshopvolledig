// Shared cent-based rules for the register and the server.
export const MAX_MANUAL_CENTS = 99_999_999; // €999,999.99 per line unit
export const MAX_SALE_CENTS = 9_999_999_999; // Decimal(10,2)
export const MAX_QUANTITY = 9999;

export function parseManualCents(value: string): number | null {
  const match = /^(\d+)(?:[,.](\d{0,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] || "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 && cents <= MAX_MANUAL_CENTS ? cents : null;
}

export function keypadValue(current: string, key: string): string {
  if (key === "C") return "";
  if (key === "⌫") return current.slice(0, -1);
  if (key === ",") return current.includes(",") ? current : (current || "0") + ",";
  if (!/^\d{1,2}$/.test(key)) return current;
  const next = (current + key).replace(/^0+(?=\d)/, "");
  return /^\d{1,6}(?:,\d{0,2})?$/.test(next) ? next : current;
}

export function lineAmounts(unitPriceCents: number, quantity: number, taxPercentage: number) {
  const lineTotalCents = unitPriceCents * quantity;
  const taxCents = Math.round(lineTotalCents * taxPercentage / (100 + taxPercentage));
  return { lineTotalCents, taxCents, netCents: lineTotalCents - taxCents };
}
