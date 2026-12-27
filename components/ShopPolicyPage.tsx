import type {ReactNode} from "react";
import StoreHeader from "./StoreHeader";
import StoreFooter from "./StoreFooter";
import {businessInfo as b,policyLinks} from "@/lib/shop-legal";
export function ContactDetails({registered=false}:{registered?:boolean}){
 return <address><strong>{b.name}</strong><br/>{registered?b.registeredAddress:b.shopAddress}<br/><a href={"mailto:"+b.email}>{b.email}</a><br/><a href={"tel:"+b.phoneHref}>{b.phone}</a></address>;
}
export default function ShopPolicyPage({path,children}:{path:typeof policyLinks[number]["href"];children:ReactNode}){
 const page=policyLinks.find(p=>p.href===path)!;
 return <><StoreHeader/><main className="store-main shop-policy-page">
  <a className="back gold-link" href="/">← Terug naar de webshop</a>
  <h1 className="shop-policy-heading">{page.label}</h1>
  <div className="shop-policy-grid">
   <nav className="shop-policy-nav" aria-label="Klantenservice">{policyLinks.map(p=><a key={p.href} href={p.href} aria-current={p.href===path?"page":undefined}>{p.label}</a>)}</nav>
   <article className="shop-policy-text">{children}</article>
  </div>
 </main><StoreFooter/></>;
}
