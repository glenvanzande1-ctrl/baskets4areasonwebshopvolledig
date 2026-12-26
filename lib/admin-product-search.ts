import type {Prisma} from "@prisma/client";

export type ProductSearchParams=Record<string,string|string[]|undefined>;
const scalar=(value:ProductSearchParams[string])=>Array.isArray(value)?value[0]??"":value??"";
const literalContains=(value:string)=>value.replace(/[\\%_]/g,"\\$&");
const tokensFor=(q:string)=>q.replace(/(\d)\s+(kg|g)\b/gi,"$1$2").split(/\s+/).filter(Boolean);
export function weightSearch(value:string):number|null{
 const match=/^(\d+(?:[.,]\d+)?)(kg|g)?$/i.exec(value);
 if(!match)return null;
 const grams=Number(match[1].replace(",","."))*(match[2]?.toLowerCase()==="kg"?1000:1);
 return Number.isInteger(grams)&&grams>0&&grams<=2147483647?grams:null;
}
export function parseProductSearch(params:ProductSearchParams){
 const q=scalar(params.q).trim().slice(0,150);
 const category=scalar(params.category).trim().slice(0,100);
 const rawStatus=scalar(params.status);
 const status=rawStatus==="active"||rawStatus==="hidden"?rawStatus:"";
 const where:Prisma.ProductWhereInput={};
 const tokens=tokensFor(q);
 if(tokens.length)where.AND=tokens.map(word=>{
  const contains=literalContains(word);
  const match={contains,mode:"insensitive" as const};
  const grams=weightSearch(word);
  const variantMatches:Prisma.ProductVariantWhereInput[]=[{sku:match},{barcode:match},{color:match},{size:match}];
  if(grams!==null)variantMatches.push({weightGrams:grams});
  return {OR:[{name:match},{slug:match},{category:{is:{name:match}}},{variants:{some:{OR:variantMatches}}}]};
 });
 if(category)where.categoryId=category;
 if(status)where.active=status==="active";
 return {q,category,status,where};
}
export function productSearchHref(filters:{q:string;category:string;status:string},path="/admin/products"){
 const query=new URLSearchParams();
 if(filters.q)query.set("q",filters.q);
 if(filters.category)query.set("category",filters.category);
 if(filters.status)query.set("status",filters.status);
 const suffix=query.toString();
 return path+(suffix?"?"+suffix:"");
}
type VariantSearchFields={sku:string;barcode:string|null;color:string|null;size:string|null;weightGrams:number|null};
// For the overview only: show the variant(s) hit by a query so the user knows
// which SKU/barcode/size to look for. The actual filtering happens in Prisma.
export function matchingProductVariants<T extends VariantSearchFields>(variants:T[],q:string){
 const tokens=tokensFor(q.toLowerCase());
 if(!tokens.length)return [];
 return variants.filter(v=>tokens.some(word=>
  [v.sku,v.barcode,v.color,v.size].some(value=>value?.toLowerCase().includes(word)) ||
  (weightSearch(word)!==null&&v.weightGrams===weightSearch(word))
 ));
}
