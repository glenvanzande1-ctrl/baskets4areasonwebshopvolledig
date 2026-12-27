export async function makeReader(kind:"barcode"|"loyalty"|"discount"="barcode") {
  const [{BrowserMultiFormatReader}, {BarcodeFormat, DecodeHintType}] = await Promise.all([
    import("@zxing/browser"), import("@zxing/library"),
  ]);
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, kind==="discount"?[BarcodeFormat.QR_CODE]:kind==="loyalty"?[BarcodeFormat.QR_CODE,BarcodeFormat.CODE_128]:[
    BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.CODE_93, BarcodeFormat.ITF,
    BarcodeFormat.CODABAR,
  ]);
  hints.set(DecodeHintType.TRY_HARDER, true);
  return new BrowserMultiFormatReader(hints, {delayBetweenScanAttempts: 180});
}

export function isScannedBarcode(code:string) {
  return !!code.trim() && code.length<=128 && !/[\x00-\x1f\x7f]/.test(code);
}

/** Only the existing B4L customer card format is accepted in card mode.
 * Never interpret a retail product code, gift voucher, or a card's private URL as a customer card.
 */
export function scannedLoyaltyCode(code:string):string|null {
  if(!isScannedBarcode(code))return null;
  const normalized=code.trim().toUpperCase();
  return /^B4L-[A-F0-9]{16}$/.test(normalized)?normalized:null;
}
