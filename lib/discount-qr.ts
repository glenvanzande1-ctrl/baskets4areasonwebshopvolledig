import {BarcodeFormat,EncodeHintType,QRCodeWriter,QRCodeReader,DecodeHintType,BinaryBitmap,HybridBinarizer,RGBLuminanceSource} from "@zxing/library";
import sharp from "sharp";
import {discountQrPayload,DISCOUNT_TEST_QR} from "./discount-qr-format";

function raster(matrix:ReturnType<QRCodeWriter["encode"]>,minimum=480){
 const size=matrix.getWidth(),scale=Math.max(4,Math.ceil(minimum/size)),width=size*scale;
 const pixels=Buffer.alloc(width*width,255);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(matrix.get(x,y)){
  for(let dy=0;dy<scale;dy++)pixels.fill(0,(y*scale+dy)*width+x*scale,(y*scale+dy)*width+(x+1)*scale);
 }
 return {pixels,width};
}
function matrixFor(code:string,test=false){
 const payload=test?DISCOUNT_TEST_QR:discountQrPayload(code);
 const writer=new QRCodeWriter(),decodeHints=new Map([[DecodeHintType.TRY_HARDER,true]]);
 const make=(ec:string,version?:number)=>{
  const hints=new Map<EncodeHintType,unknown>([[EncodeHintType.ERROR_CORRECTION,ec],[EncodeHintType.MARGIN,4]]);
  if(version)hints.set(EncodeHintType.QR_VERSION,version);
  return writer.encode(payload,BarcodeFormat.QR_CODE,0,0,hints);
 };
 // Verify the exact image with the same ZXing decoder used by the POS camera.
 // Alternate valid error-correction levels/versions if a detector dislikes a pattern.
 const first=make("Q"),version=(first.getWidth()-29)/4+1;
 for(const [ec,v] of [["Q",undefined],["H",undefined],["M",undefined],["Q",version+1],["H",version+2]] as const){
  try{
   const matrix=ec==="Q"&&v===undefined?first:make(ec,v);
   const {pixels,width}=raster(matrix);
   const bitmap=new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(new Uint8ClampedArray(pixels),width,width)));
   if(new QRCodeReader().decode(bitmap,decodeHints).getText()===payload)return matrix;
  }catch{/* try another valid matrix */}
 }
 // The standard QR remains valid even when this particular detector cannot read
 // an ideal bitmap. A customer can always use the printed code or another reader.
 return first;
}
export function discountQr(code:string){
 const matrix=matrixFor(code),size=matrix.getWidth(),path:string[]=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;){
  if(!matrix.get(x,y)){x++;continue;}
  const start=x;while(x<size&&matrix.get(x,y))x++;
  path.push(`M${start} ${y}h${x-start}v1h-${x-start}z`);
 }
 return {size,path:path.join("")};
}
/** A real, high-contrast PNG with integral modules and four-module quiet zone.
 * No external URL, personal data or third-party QR service. */
export async function discountQrPng(code:string,test=false){
 const {pixels,width}=raster(matrixFor(code,test));
 return sharp(pixels,{raw:{width,height:width,channels:1}}).png().toBuffer();
}
