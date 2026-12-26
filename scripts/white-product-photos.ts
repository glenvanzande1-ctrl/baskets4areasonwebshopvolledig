import {loadEnvConfig} from "@next/env";
import {randomUUID} from "node:crypto";
import {whitenLegacyPadding} from "../lib/product-photo-padding";

async function main(){
  const args=process.argv.slice(2);
  if(args.some(arg=>arg!=="--apply")) throw new Error("Gebruik dit script zonder argumenten voor controle of met --apply voor herstel.");
  const apply=args.includes("--apply");
  loadEnvConfig(process.cwd(),false);
  const {prisma}=await import("../lib/db");
  try{
    const {getStorageAdmin,PRODUCT_IMAGE_BUCKET}=await import("../lib/supabase-storage");
    const storage=getStorageAdmin().storage.from(PRODUCT_IMAGE_BUCKET);
    const images=await prisma.productImage.findMany({where:{storagePath:{not:null}},select:{id:true,productId:true,storagePath:true,url:true},orderBy:{id:"asc"}});
    let found=0, changed=0, failed=0;
    console.log(apply?"HERSTEL — oude bestanden worden behouden.":"CONTROLE — er wordt niets aangepast.");
    for(const image of images){
      const path=image.storagePath!;
      // Skip external, imported or otherwise unmanaged images.
      if(!path.startsWith(image.productId+"/") || !path.endsWith(".webp") || path!==image.productId+"/"+path.split("/").pop() || image.url!==storage.getPublicUrl(path).data.publicUrl) continue;
      try{
        const {data,error}=await storage.download(path);
        if(error || !data) throw new Error("Download mislukt.");
        const white=await whitenLegacyPadding(Buffer.from(await data.arrayBuffer()));
        if(!white) continue;
        found++;
        if(white.length>3*1024*1024) throw new Error("Witte versie is groter dan de opslaglimiet; origineel behouden.");
        console.log("Herkenbare beige opvulling:",image.id);
        if(!apply) continue;
        const newPath=image.productId+"/"+randomUUID()+".webp";
        const upload=await storage.upload(newPath,white,{contentType:"image/webp",cacheControl:"31536000",upsert:false});
        if(upload.error) throw new Error("Upload mislukt.");
        try{
          const update=await prisma.productImage.updateMany({where:{id:image.id,storagePath:path,url:image.url},data:{storagePath:newPath,url:storage.getPublicUrl(newPath).data.publicUrl}});
          if(update.count!==1){
            await storage.remove([newPath]);
            throw new Error("Foto werd ondertussen aangepast; origineel behouden.");
          }
        }catch(e){
          // An uncertain DB write must never remove an object that may already be referenced.
          console.error("Controleer de foto indien de databasebewerking onzeker is:",image.id);
          throw e;
        }
        changed++;
        console.log("Hersteld:",image.id,"| origineel:",path,"| nieuwe foto:",newPath);
      }catch(e){
        failed++;
        console.error(image.id,e instanceof Error?e.message:"Onbekende fout");
      }
    }
    console.log(`Kandidaten: ${found} | hersteld: ${changed} | overgeslagen wegens fout: ${failed}`);
    if(failed) process.exitCode=1;
  }finally{await prisma.$disconnect();}
}
main().catch(e=>{console.error(e instanceof Error?e.message:"Herstel mislukt.");process.exitCode=1;});
