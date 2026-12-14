import LoyaltyConfirm from "@/components/LoyaltyConfirm";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{token?:string}>}){const {token=""}=await searchParams;return <main className="shell"><section className="card"><h1>Open je digitale klantenkaart</h1><p>Bevestig hieronder je e-mailadres.</p><LoyaltyConfirm token={typeof token==="string"?token:""}/><p><a href="/klantenkaart">Nieuwe link aanvragen</a></p></section></main>}
