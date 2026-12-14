export const DEFAULT_LOYALTY={enabled:true,pointsPerEuro:1,rewardPoints:100,rewardCents:500};
export type Rules=typeof DEFAULT_LOYALTY;
export function earnedPoints(cents:number,rate:number){return Math.floor(Math.max(0,cents)*rate/100)}
export function rewardQuote(points:number,subtotal:number,rules:Rules,redeem:boolean){
 if(!redeem)return {points:0,cents:0};
 if(!rules.enabled||points<rules.rewardPoints||subtotal<rules.rewardCents)throw new Error("Onvoldoende punten of aankoopbedrag voor deze beloning.");
 return {points:rules.rewardPoints,cents:rules.rewardCents};
}
export function splitDiscount(gross:number[],discount:number){
 const total=gross.reduce((a,b)=>a+b,0);let sum=0,allocated=0;
 return gross.map(n=>{sum+=n;const next=total?Math.round(discount*sum/total):0;const share=next-allocated;allocated=next;return n-share});
}
export function cumulativeReturnPoints(original:number,returned:number,total:number){
 return total>0?Math.floor(original*Math.min(Math.max(returned,0),total)/total):0;
}
// Code 128 symbol widths (ISO/IEC 15417), code set B, a modulo-103 checksum.
const patterns="212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
export function code128(value:string){
 if(!/^[\x20-\x7e]{1,30}$/.test(value))throw new Error("Ongeldige barcode.");
 const values=[...value].map(c=>c.charCodeAt(0)-32);
 const checksum=(104+values.reduce((n,v,i)=>n+v*(i+1),0))%103;
 const symbols=[104,...values,checksum,106];let x=10;
 const bars:{x:number;width:number}[]=[];
 for(const symbol of symbols){[...patterns[symbol]].forEach((w,i)=>{const width=Number(w);if(i%2===0)bars.push({x,width});x+=width})}
 return {bars,width:x+10,symbols};
}
