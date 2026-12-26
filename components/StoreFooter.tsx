import StoreBrand from "@/components/StoreBrand";
export default function StoreFooter(){
 return <footer className="boutique-footer">
  <div className="boutique-footer-grid">
   <div className="boutique-footer-about"><a href="/" className="boutique-brand"><StoreBrand/></a><p>Ontbijt- en geschenkmanden met smaak. Met zorg samengesteld in Zele sinds 2017.</p></div>
   <div><h3>Winkelen</h3><a href="/producten">Alle producten</a><a href="/cadeaubon">Cadeaubonnen</a><a href="/winkelmand">Winkelmand</a></div>
   <div><h3>Mijn Baskets4areason</h3><a href="/account">Mijn account</a><a href="/klantenkaart">Klantenkaart</a><a href="/#nieuwsbrief">Nieuwsbrief</a></div>
   <div><h3>Onze winkel</h3><p>Zandberg 10<br/>9240 Zele, België</p><p>Afhalen op afspraak · Regionale levering volgens beschikbaarheid.</p><a href="mailto:info@baskets4areason.be">info@baskets4areason.be</a></div>
  </div>
  <div className="boutique-footer-bottom"><span>© {new Date().getFullYear()} Baskets4areason</span><span>Veilig betalen via Mollie</span></div>
 </footer>;
}
