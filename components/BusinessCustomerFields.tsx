"use client";
import type {BusinessCustomer} from "@/lib/business-customer";

const fields:{key:keyof BusinessCustomer;label:string;placeholder?:string;type?:string}[]=[
 {key:"companyName",label:"Bedrijfsnaam"},{key:"vatNumber",label:"BTW-nummer",placeholder:"BE0123456789"},
 {key:"street",label:"Straat"},{key:"houseNumber",label:"Huisnummer"},{key:"box",label:"Bus (optioneel)"},
 {key:"postalCode",label:"Postcode"},{key:"city",label:"Gemeente"},{key:"country",label:"Landcode",placeholder:"BE"},
 {key:"email",label:"Facturatie-e-mailadres",type:"email"}
];
export default function BusinessCustomerFields({value,onChange,disabled=false}:{value:BusinessCustomer;onChange:(b:BusinessCustomer)=>void;disabled?:boolean}){
 return <fieldset disabled={disabled} style={{border:0,padding:0,margin:"12px 0",minWidth:0}}><legend className="muted small">Facturatiegegevens (alle velden verplicht, behalve bus)</legend><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(125px,1fr))",gap:10}}>{fields.map(f=><label key={f.key} style={{display:"grid",gap:4,minWidth:0,gridColumn:f.key==="companyName"||f.key==="email"||f.key==="street"?"1 / -1":undefined}}>{f.label}<input className="input" type={f.type||"text"} value={value[f.key]} placeholder={f.placeholder} autoComplete="off" maxLength={f.key==="country"?2:f.key==="email"?254:200} required={f.key!=="box"} onChange={e=>onChange({...value,[f.key]:e.target.value})}/></label>)}</div></fieldset>
}
