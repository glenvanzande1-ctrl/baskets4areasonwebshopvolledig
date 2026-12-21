export async function makeReader() {
  const [{BrowserMultiFormatReader}, {BarcodeFormat, DecodeHintType}] = await Promise.all([
    import("@zxing/browser"), import("@zxing/library"),
  ]);
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, [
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
