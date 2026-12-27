import {z} from "zod";

export function normalizeVat(value:string){return value.toUpperCase().replace(/[\s.\-]/g,"");}
export function validVat(value:string){
 const vat=normalizeVat(value);
 // Belgian checksum; other country prefixes are format-checked only.
 if(vat.startsWith("BE")){
   const n=vat.slice(2);
   return /^\d{10}$/.test(n)&&/^[01]/.test(n)&&Number(n.slice(8))===97-(Number(n.slice(0,8))%97);
 }
 return /^[A-Z]{2}[A-Z0-9]{2,14}$/.test(vat);
}
const required=(max:number)=>z.string().trim().min(1,"Vul alle verplichte bedrijfsgegevens in.").max(max);
export const businessCustomerSchema=z.object({
 companyName:required(200),vatNumber:z.string().trim().max(40).transform(normalizeVat).refine(validVat,"Ongeldig BTW-nummer. Gebruik de landcode, bv. BE."),
 street:required(160),houseNumber:required(30),box:z.string().trim().max(30).default(""),
 postalCode:required(20),city:required(100),country:z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/,"Gebruik een landcode van twee letters."),
 email:z.string().trim().toLowerCase().email("Vul een geldig facturatie-e-mailadres in.").max(254),
});
export type BusinessCustomer=z.infer<typeof businessCustomerSchema>;
export const emptyBusiness=(email=""):BusinessCustomer=>({companyName:"",vatNumber:"",street:"",houseNumber:"",box:"",postalCode:"",city:"",country:"BE",email});
export function businessDetails(value:unknown):BusinessCustomer|null {
 if(value==null)return null;
 return businessCustomerSchema.parse(value);
}
export function billitBusinessCustomer(b:BusinessCustomer){
 return {Name:b.companyName,VATNumber:b.vatNumber,PartyType:"Customer",Email:b.email,Language:"NL",Nr:"B2B-"+b.vatNumber,
 Addresses:[{AddressType:"InvoiceAddress",Name:b.companyName,Street:b.street,StreetNumber:b.houseNumber,Box:b.box||undefined,Zipcode:b.postalCode,City:b.city,CountryCode:b.country}]};
}
