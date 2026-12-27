import {businessCustomerSchema,emptyBusiness,type BusinessCustomer} from "./business-customer";

export type PosBusinessBilling={business:boolean;billing:BusinessCustomer;fromCard:boolean};
export const emptyPosBusiness=():PosBusinessBilling=>({business:false,billing:emptyBusiness(),fromCard:false});
export function billingFromCard(value:unknown):PosBusinessBilling{
 const parsed=businessCustomerSchema.safeParse(value);
 return parsed.success?{business:true,billing:parsed.data,fromCard:true}:emptyPosBusiness();
}
