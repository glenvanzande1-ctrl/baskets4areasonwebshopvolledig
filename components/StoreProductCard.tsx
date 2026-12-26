import {ArrowUpRight,Gift} from "lucide-react";

type ProductCardProps={
 slug:string;name:string;category?:string|null;image?:string|null;imageAlt?:string|null;price?:string|null;badge?:string|null;
};
export default function StoreProductCard({slug,name,category,image,imageAlt,price,badge}:ProductCardProps){
 return <a className="boutique-product" href={"/product/"+encodeURIComponent(slug)}>
  <div className="boutique-product-photo">
   {image?<img src={image} alt={imageAlt||name} loading="lazy"/>:<div className="boutique-no-photo"><Gift size={36} strokeWidth={1.2}/><span>Foto volgt</span></div>}
   {badge&&<span className="boutique-product-badge">{badge}</span>}
  </div>
  <div className="boutique-product-info">
   {category&&<span className="boutique-product-category">{category}</span>}
   <h3>{name}</h3>
   <strong>{price?`€ ${price}`:"Prijs op aanvraag"}</strong>
  </div>
  <span className="boutique-product-cta">Bekijk product <ArrowUpRight size={17}/></span>
 </a>;
}
