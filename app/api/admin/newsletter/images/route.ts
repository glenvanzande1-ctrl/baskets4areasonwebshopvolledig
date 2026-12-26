import {NextResponse} from "next/server";
import {requireManager} from "@/lib/admin";
import {ensureProductImageBucket,PRODUCT_IMAGE_BUCKET} from "@/lib/supabase-storage";
import sharp from "sharp";
import {randomUUID} from "node:crypto";

export async function POST(req:Request){
 const staff=await requireManager();
 if(!staff)return NextResponse.json({error:"Geen toegang."},{status:403});
 const origin=req.headers.get("origin");
 if(origin&&origin!==new URL(req.url).origin&&origin!==process.env.APP_URL?.replace(/\/$/,""))return NextResponse.json({error:"Ongeldige herkomst."},{status:403});
 try{
  if(Number(req.headers.get("content-length"))>3.5*1024*1024)return NextResponse.json({error:"Afbeelding is te groot."},{status:413});
  const file=(await req.formData()).get("file");
  if(!(file instanceof File)||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>3*1024*1024)return NextResponse.json({error:"Kies een JPG, PNG of WebP (max. 3 MB)."}, {status:400});
  const image=sharp(Buffer.from(await file.arrayBuffer()),{limitInputPixels:40000000});
  const {format}=await image.metadata();
  if(!format||!["jpeg","png","webp"].includes(format))return NextResponse.json({error:"Ongeldig afbeeldingsformaat."},{status:400});
  // JPEG is widely supported by email clients, unlike WebP.
  const buffer=await image.rotate().resize({width:1200,height:1600,fit:"inside",withoutEnlargement:true}).flatten({background:"#fff"}).jpeg({quality:85,mozjpeg:true}).toBuffer();
  const storage=(await ensureProductImageBucket()).storage.from(PRODUCT_IMAGE_BUCKET);
  const path="newsletter/"+randomUUID()+".jpg";
  const result=await storage.upload(path,buffer,{contentType:"image/jpeg",cacheControl:"31536000",upsert:false});
  if(result.error)throw result.error;
  return NextResponse.json({url:storage.getPublicUrl(path).data.publicUrl});
 }catch(e){
  console.error("Nieuwsbriefafbeelding upload mislukt",e);
  return NextResponse.json({error:"Afbeelding uploaden mislukt. Controleer het bestand en Supabase Storage."},{status:400});
 }
}
