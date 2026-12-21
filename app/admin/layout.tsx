import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AdminWorkspace from "@/components/AdminWorkspace";
import "./admin.css";

export default async function AdminLayout({children}:{children:React.ReactNode}){
  const session=await getSession();
  if(!session)redirect("/login?next=/admin");
  if(session.role==="CASHIER")redirect("/pos");
  return <AdminWorkspace role={session.role} email={session.email}>{children}</AdminWorkspace>;
}
