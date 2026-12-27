import {Suspense} from "react";
import {businessInfo,policyLinks} from "@/lib/shop-legal";
import {getFooterPayments,type FooterPayment} from "@/lib/footer-payments";

export function PaymentBadges({methods}:{methods:FooterPayment[]}){
 if(!methods.length)return <p className="shop-payment-fallback">Veilig online betalen via Mollie</p>;
 return <ul className="shop-payment-logos" aria-label="Online betaalmethoden">{methods.map(m=><li key={m.id} title={m.label}>{m.image?<img src={m.image} alt={m.label} width="44" height="33"/>:<span>{m.label}</span>}</li>)}</ul>;
}
async function EnabledPaymentBadges(){
 return <PaymentBadges methods={await getFooterPayments()}/>;
}
export default function StoreFooter() {
  return (
    <footer className="shop-footer">
      <div className="shop-footer-inner">
        <div className="shop-footer-brand">
          <img src="/baskets4areason-logo.png" alt="Baskets4areason" />
          <p>Ontbijt- en geschenkmanden met smaak. Met zorg samengesteld in Zele sinds 2017.</p>
        </div>
        <div>
          <strong>Shop</strong>
          <a href="/producten">Alle producten</a>
          <a href="/winkelmand">Winkelmand</a>
          <a href="/account">Mijn account</a>
        </div>
        <div>
          <strong>Service</strong>
          <p>Zandberg 10<br />9240 Zele, België</p>
          <a href={"mailto:"+businessInfo.email}>{businessInfo.email}</a>
          <a href={"tel:"+businessInfo.phoneHref}>{businessInfo.phone}</a>
          <a href="/verzendbeleid">Afhalen &amp; levering</a>
        </div>
        <div>
          <strong>Waarom Baskets4areason</strong>
          <p>Persoonlijke service</p>
          <p>Veilig betalen via Mollie</p>
          <p>Realtime voorraad</p>
        </div>
      </div>
      <div className="shop-footer-legal">
        <Suspense fallback={<PaymentBadges methods={[]}/>}><EnabledPaymentBadges/></Suspense>
        <div className="shop-footer-legal-row">
          <span>© {new Date().getFullYear()} Baskets4areason</span>
          <nav aria-label="Wettelijke informatie">{policyLinks.map(p=><a key={p.href} href={p.href}>{p.label}</a>)}</nav>
        </div>
      </div>
    </footer>
  );
}
