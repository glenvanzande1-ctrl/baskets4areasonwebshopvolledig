import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export async function requireAdminPage(){
  const session=await getSession();
  if(!session)redirect("/login?next=/admin");
  if(session.role==="CASHIER")redirect("/pos");
  return session;
}
