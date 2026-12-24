"use client";

export default function PrintLoyaltyCardButton(){
 return <button type="button" className="btn" onClick={()=>window.print()}>Klantenkaart afdrukken</button>;
}
