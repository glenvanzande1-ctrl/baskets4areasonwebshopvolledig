import {isTestMode,testMailAddress} from "./environment";

/** Central transport for all outgoing mail. In a test deployment the only
 * permitted destination is the configured test inbox, never the entered address.
 * No test inbox: a synthetic rejection, not a fake success. */
export async function resendFetch(url:string,init:RequestInit){
 if(!isTestMode())return fetch(url,init);
 const inbox=testMailAddress();
 if(!inbox)return Response.json({message:"Testmail uitgeschakeld: TEST_EMAIL_TO ontbreekt."},{status:403});
 if(!["https://api.resend.com/emails","https://api.resend.com/emails/batch"].includes(url)||typeof init.body!=="string")throw new Error("Ongeldige testmailaanvraag.");
 const body=JSON.parse(init.body);
 const redirect=(entry:Record<string,unknown>)=>{
  const safe={...entry,to:[inbox],subject:"[TEST] "+String(entry.subject||"")};
  // Defense in depth: no secondary recipients or arbitrary reply routing.
  delete (safe as Record<string,unknown>).cc;delete (safe as Record<string,unknown>).bcc;
  delete (safe as Record<string,unknown>).reply_to;delete (safe as Record<string,unknown>).replyTo;
  return safe;
 };
 return fetch(url,{...init,body:JSON.stringify(Array.isArray(body)?body.map(redirect):redirect(body))});
}
