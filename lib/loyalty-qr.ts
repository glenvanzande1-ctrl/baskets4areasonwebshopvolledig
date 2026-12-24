import {BarcodeFormat,EncodeHintType,QRCodeWriter} from "@zxing/library";

/** The QR contains only the same public kassacode as Code128, not the private web token. */
export function loyaltyQr(code:string){
 if(!/^B4L-[A-F0-9]{16}$/.test(code))throw new Error("Ongeldige klantenkaartcode.");
 const hints=new Map<EncodeHintType,unknown>([[EncodeHintType.ERROR_CORRECTION,"M"],[EncodeHintType.MARGIN,4]]);
 const matrix=new QRCodeWriter().encode(code,BarcodeFormat.QR_CODE,0,0,hints);
 const size=matrix.getWidth();
 // Combine contiguous dark modules into horizontal SVG runs. Integral coordinates keep the code sharp.
 const path:string[]=[];
 for(let y=0;y<size;y++){
  for(let x=0;x<size;){
   if(!matrix.get(x,y)){x++;continue;}
   const start=x;while(x<size&&matrix.get(x,y))x++;
   path.push(`M${start} ${y}h${x-start}v1h-${x-start}z`);
  }
 }
 return {size,path:path.join("")};
}
