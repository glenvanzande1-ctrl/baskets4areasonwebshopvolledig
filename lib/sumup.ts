import { z } from "zod";

export function sumupEnabled() { return process.env.SUMUP_ENABLED === "true"; }
export function sumupConfig(requireReader=true) {
  const apiKey=process.env.SUMUP_API_KEY?.trim(), merchantCode=process.env.SUMUP_MERCHANT_CODE?.trim(), readerId=process.env.SUMUP_READER_ID?.trim();
  const base=process.env.SUMUP_CALLBACK_BASE_URL?.trim().replace(/\/+$/, "");
  if (!apiKey || !merchantCode || (requireReader && (!readerId || !base))) throw new Error("SumUp is nog niet volledig ingesteld. Open Beheer → SumUp.");
  if (base && (!base.startsWith("https://") || new URL(base).pathname!=="/" || new URL(base).search || new URL(base).hash)) throw new Error("SUMUP_CALLBACK_BASE_URL moet het publieke HTTPS-webadres zijn, zonder pad.");
  return {apiKey,merchantCode,readerId:readerId??"",base:base??""};
}

export class SumUpError extends Error {
  constructor(public status:number, message:string) { super(message); }
}
async function request(path:string, method="GET", body?:unknown) {
  const {apiKey}=sumupConfig(false);
  const response=await fetch("https://api.sumup.com"+path,{method,headers:{Authorization:"Bearer "+apiKey,Accept:"application/json",...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:"no-store",signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new SumUpError(response.status,`SumUp API antwoordde met HTTP ${response.status}.`);
  return response.status===204?null:response.json();
}
const merchantPath=(merchant:string)=>`/v0.1/merchants/${encodeURIComponent(merchant)}`;
const readerPath=(merchant:string,reader:string)=>merchantPath(merchant)+`/readers/${encodeURIComponent(reader)}`;
export async function pairSumupReader(pairingCode:string,name:string) {
  const {merchantCode}=sumupConfig(false);
  const result=await request(merchantPath(merchantCode)+"/readers","POST",{pairing_code:pairingCode,name});
  // Create Reader returns the Reader resource at the top level.
  return z.object({id:z.string().min(1),name:z.string().optional(),status:z.string().optional()}).parse(result);
}
export async function startSumupReader(input:{merchantCode:string;readerId:string;amountCents:number;callbackUrl:string;id:string}) {
  const affiliateKey=process.env.SUMUP_AFFILIATE_KEY?.trim(),appId=process.env.SUMUP_APP_ID?.trim();
  const result=await request(readerPath(input.merchantCode,input.readerId)+"/checkout","POST",{
    total_amount:{currency:"EUR",value:input.amountCents},return_url:input.callbackUrl,description:"Baskets4aReason kassa "+input.id,
    ...(affiliateKey&&appId?{affiliate:{app_id:appId,key:affiliateKey,foreign_transaction_id:input.id}}:{})
  });
  return z.object({data:z.object({client_transaction_id:z.string().min(1),checkout_id:z.string().optional()})}).parse(result).data;
}

const transactionSchema=z.object({
  id:z.string().min(1), transaction_code:z.string().min(1), amount:z.number().finite(), currency:z.string(),
  status:z.enum(["SUCCESSFUL","CANCELLED","FAILED","PENDING","REFUNDED"]),
  merchant_code:z.string(), client_transaction_id:z.string().nullish(), foreign_transaction_id:z.string().nullish(),payment_type:z.string().optional()
});
export type SumUpTransaction=z.infer<typeof transactionSchema>;
export async function findSumupTransaction(merchant:string,clientId:string) {
  try {
    const data=await request(`/v2.1/merchants/${encodeURIComponent(merchant)}/transactions?client_transaction_id=${encodeURIComponent(clientId)}`);
    return transactionSchema.parse(data);
  } catch(e) { if(e instanceof SumUpError&&e.status===404)return null;throw e; }
}
export async function findSumupByReference(merchant:string,reference:string) {
  try {
    const data=await request(`/v2.1/merchants/${encodeURIComponent(merchant)}/transactions?foreign_transaction_id=${encodeURIComponent(reference)}`);
    return transactionSchema.parse(data);
  } catch(e) { if(e instanceof SumUpError&&e.status===404)return null;throw e; }
}
export function verifySumupTransaction(transaction:SumUpTransaction, expected:{merchantCode:string;amountCents:number;clientTransactionId:string|null;id:string}) {
  return transaction.merchant_code===expected.merchantCode && transaction.currency==="EUR" && Math.abs(transaction.amount*100-expected.amountCents)<0.000001 &&
    transaction.payment_type==="POS" && (!!expected.clientTransactionId ? transaction.client_transaction_id===expected.clientTransactionId : transaction.foreign_transaction_id===expected.id);
}
