import {ArrowUpRight,Gift} from "lucide-react";

type ProductCardProps={
 slug:string;name:string;category?:string|null;image?:string|null;imageAlt?:string|null;price?:string|null;badge?:string|null;
};
export default function StoreProductCard({slug,name,category,image,imageAlt,price,badge}:ProductCardProps){
 return <a className="lux-product" href={"/product/"+encodeURIComponent(slug)}>
  <div className="lux-product-photo">
   {image?<img src={image} alt={imageAlt||name} loading="lazy"/>:<div className="lux-no-photo"><Gift size={40} strokeWidth={1}/><span>Foto volgt</span></div>}
   {badge&&<span className="lux-product-badge">{badge}</span>}
  </div>
  <div className="lux-product-info">
   {category&&<span className="lux-product-category">{category}</span>}
   <h3>{name}</h3>
   <div className="lux-product-price"><strong>{price?`€ ${price}`:"Prijs op aanvraag"}</strong><span aria-hidden="true"><ArrowUpRight size={21} strokeWidth={1.4}/></span></div>
  </div>
 </a>;
}
