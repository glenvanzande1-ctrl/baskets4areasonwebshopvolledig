import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/admin";
import EmailTestPanel from "@/components/EmailTestPanel";
import {isTestMode,testMailAddress} from "@/lib/environment";
export default async function EmailTestsPage(){
 const session=await requireAdmin();if(!session)redirect("/admin");
 return <EmailTestPanel email={isTestMode()?(testMailAddress()||session.email):session.email} configured={!!(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM)} fixedRecipient={isTestMode()?testMailAddress()||null:null}/>;
}
