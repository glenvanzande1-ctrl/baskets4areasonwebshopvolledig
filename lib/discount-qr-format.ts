const PREFIX="B4A-DISCOUNT:";
export const DISCOUNT_TEST_QR="B4A-DISCOUNT-TEST";
export function normalizeDiscountCode(raw:string):string|null {
 const code=raw.trim().toUpperCase();
 if(code.length<1||code.length>100||/[\x00-\x1f\x7f]/.test(raw))return null;
 return code;
}
export function discountQrPayload(code:string):string {
 const normalized=normalizeDiscountCode(code);
 if(!normalized)throw new Error("Ongeldige kortingscode.");
 return PREFIX+encodeURIComponent(normalized);
}
export function isDiscountScan(raw:string){
 return /^(B4A-DISCOUNT[:\-]|NIEUWS-)/i.test(raw.trim());
}
/** Typed or scanned newsletter codes and namespaced QR codes for all manual coupons.
 * Other product codes, customer cards, gift cards and arbitrary URLs never enter this flow. */
export function scannedDiscountCode(raw:string):string|null {
 if(raw.length>1300||/[\x00-\x1f\x7f]/.test(raw))return null;
 const text=raw.trim();
 if(/^NIEUWS-[A-F0-9]{24}$/i.test(text))return text.toUpperCase();
 if(!text.startsWith(PREFIX))return null;
 try{
  const code=normalizeDiscountCode(decodeURIComponent(text.slice(PREFIX.length)));
  return code&&discountQrPayload(code)===text?code:null;
 }catch{return null;}
}
