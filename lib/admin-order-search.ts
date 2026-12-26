import type {Prisma} from "@prisma/client";

export type SearchParams=Record<string,string|string[]|undefined>;
export const ORDER_PAGE_SIZE=100;
const scalar=(value:SearchParams[string])=>Array.isArray(value)?value[0]??"":value??"";
const formatter=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Brussels",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const literalContains=(value:string)=>value.replace(/[\\%_]/g,"\\$&");

function localMidnight(utcDay:Date){
 const parts=formatter.formatToParts(utcDay);
 const value=(type:Intl.DateTimeFormatPartTypes)=>Number(parts.find(p=>p.type===type)?.value);
 const represented=Date.UTC(value("year"),value("month")-1,value("day"),value("hour"),value("minute"),value("second"));
 return new Date(utcDay.getTime()-(represented-utcDay.getTime()));
}

// Treat a chosen date as a whole Belgian calendar day, including DST changes.
export function brusselsOrderDay(date:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
 const [year,month,day]=date.split("-").map(Number);
 if(year<1900||year>9998)return null;
 const utc=new Date(Date.UTC(year,month-1,day));
 if(utc.getUTCFullYear()!==year||utc.getUTCMonth()!==month-1||utc.getUTCDate()!==day)return null;
 const next=new Date(Date.UTC(year,month-1,day+1));
 return {gte:localMidnight(utc),lt:localMidnight(next)};
}

export function parseOrderSearch(params:SearchParams){
 const q=scalar(params.q).trim().slice(0,150);
 const date=scalar(params.date).trim().slice(0,32);
 const rawPage=scalar(params.page);
 const parsedPage=/^[1-9]\d{0,8}$/.test(rawPage)?Number(rawPage):1;
 const range=date?brusselsOrderDay(date):undefined;
 const invalidDate=!!date&&!range;
 const tokens=q.split(/\s+/).filter(Boolean);
 const where:Prisma.OrderWhereInput={};
 if(tokens.length)where.AND=tokens.map(word=>{
  const contains=literalContains(word);
  return {OR:[
   {orderNumber:{contains,mode:"insensitive"}},
   {customerFirstName:{contains,mode:"insensitive"}},
   {customerLastName:{contains,mode:"insensitive"}},
   {customerEmail:{contains,mode:"insensitive"}}
  ]};
 });
 if(range)where.createdAt=range;
 return {q,date,page:parsedPage,invalidDate,where};
}
export function orderSearchHref(filters:{q:string;date:string;page:number},path="/admin/orders"){
 const query=new URLSearchParams();
 if(filters.q)query.set("q",filters.q);
 if(filters.date)query.set("date",filters.date);
 if(filters.page>1)query.set("page",String(filters.page));
 const suffix=query.toString();
 return path+(suffix?"?"+suffix:"");
}
