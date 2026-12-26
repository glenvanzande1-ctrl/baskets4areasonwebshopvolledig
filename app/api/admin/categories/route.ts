import { NextResponse } from "next/server";
import {revalidatePath} from "next/cache";
import {z} from "zod";
import { prisma } from "@/lib/db";
import { requireManager } from "@/lib/admin";
import { toSlug } from "@/lib/slug";
const categoryStatusSchema=z.object({id:z.string().trim().min(1).max(100),active:z.boolean()});

export async function GET(){ const session=await requireManager(); if(!session)return NextResponse.json({error:"Geen toegang"},{status:403}); const rows=await prisma.category.findMany({include:{_count:{select:{products:true}},products:{select:{id:true}}},orderBy:[{sortOrder:"asc"},{name:"asc"}]}); return NextResponse.json(rows.map(r=>({id:r.id,name:r.name,slug:r.slug,active:r.active,productCount:r._count.products,productIds:r.products.map(p=>p.id)}))); }
export async function POST(req:Request){ const session=await requireManager(); if(!session)return NextResponse.json({error:"Geen toegang"},{status:403}); const body=await req.json(); const name=String(body.name||"").trim(); if(name.length<2)return NextResponse.json({error:"Geef een categorienaam op."},{status:400}); let slug=toSlug(name); if(await prisma.category.findUnique({where:{slug}})) slug+=`-${Date.now().toString().slice(-5)}`; const c=await prisma.category.create({data:{name,slug}}); await prisma.auditLog.create({data:{userId:session.userId,action:"CATEGORY_CREATED",entityType:"Category",entityId:c.id,metadata:{name}}}); return NextResponse.json(c); }
export async function DELETE(req:Request){ const session=await requireManager(); if(!session)return NextResponse.json({error:"Geen toegang"},{status:403}); const id=new URL(req.url).searchParams.get("id"); if(!id)return NextResponse.json({error:"ID ontbreekt"},{status:400}); await prisma.category.delete({where:{id}}); await prisma.auditLog.create({data:{userId:session.userId,action:"CATEGORY_DELETED",entityType:"Category",entityId:id}}); return NextResponse.json({ok:true}); }

export async function PATCH(req:Request){
 const session=await requireManager();
 if(!session)return NextResponse.json({error:"Geen toegang"},{status:403});
 const origin=req.headers.get("origin");
 if(origin&&origin!==new URL(req.url).origin&&origin!==process.env.APP_URL?.replace(/\/$/,""))return NextResponse.json({error:"Ongeldige herkomst."},{status:403});
 const parsed=categoryStatusSchema.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"Ongeldige categoriestatus."},{status:400});
 const {id,active}=parsed.data;
 try{
  const result=await prisma.$transaction(async tx=>{
   const category=await tx.category.findUnique({where:{id},select:{id:true,name:true,active:true}});
   if(!category)return null;
   if(category.active!==active){
    await tx.category.update({where:{id},data:{active}});
    await tx.auditLog.create({data:{userId:session.userId,action:"CATEGORY_VISIBILITY_UPDATED",entityType:"Category",entityId:id,metadata:{name:category.name,previousActive:category.active,active}}});
   }
   return {id,active};
  });
  if(!result)return NextResponse.json({error:"Categorie niet gevonden."},{status:404});
  for(const path of ["/","/producten","/winkelmand","/afrekenen","/admin/categories","/admin/products","/admin/snel-productbeheer"])revalidatePath(path);
  revalidatePath("/product/[slug]","page");
  return NextResponse.json(result);
 }catch(e){
  console.error("Categoriezichtbaarheid wijzigen mislukt",e);
  return NextResponse.json({error:"Categoriestatus wijzigen mislukt. Vernieuw het overzicht."},{status:400});
 }
}
