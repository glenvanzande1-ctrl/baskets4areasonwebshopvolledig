import {code128} from "@/lib/loyalty-rules";
import {loyaltyQr} from "@/lib/loyalty-qr";

export default function LoyaltyScanCodes({code}:{code:string}){
 const qr=loyaltyQr(code),barcode=code128(code);
 return <div style={{background:"#fff",color:"#161616",borderRadius:10,padding:"16px 10px 12px",textAlign:"center",display:"grid",gap:10}}>
  <strong style={{fontSize:14}}>Scan deze QR-code aan de kassa</strong>
  <svg viewBox={`0 0 ${qr.size} ${qr.size}`} width={250} height={250}
    role="img" aria-label="QR-code klantenkaart" shapeRendering="crispEdges"
    style={{width:"100%",maxWidth:250,height:"auto",aspectRatio:"1 / 1",justifySelf:"center",background:"#fff"}}>
    <rect width={qr.size} height={qr.size} fill="#fff"/><path d={qr.path} fill="#000"/>
  </svg>
  <strong style={{fontSize:13,overflowWrap:"anywhere",letterSpacing:".025em"}}>{code}</strong>
  <details style={{borderTop:"1px solid #e8e2d9",paddingTop:10}}>
    <summary style={{cursor:"pointer",fontSize:13,fontWeight:600}}>Toon gewone barcode</summary>
    <svg viewBox={`0 0 ${barcode.width} 82`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Code 128 klantenkaartbarcode"
      shapeRendering="crispEdges" style={{display:"block",width:"100%",height:"auto",marginTop:8,background:"#fff"}}>
      <rect width={barcode.width} height={82} fill="#fff"/>
      {barcode.bars.map(b=><rect key={b.x} x={b.x} y={5} width={b.width} height={72} fill="#000"/>)}
    </svg>
  </details>
 </div>;
}
