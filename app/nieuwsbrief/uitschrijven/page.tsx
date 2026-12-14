import NewsletterTokenAction from "@/components/NewsletterTokenAction";
export const metadata={robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{token?:string}>}){const {token=""}=await searchParams;return <NewsletterTokenAction token={typeof token==="string"?token:""} mode="unsubscribe"/>}
