"use client";
import {useState} from "react";

export default function StoreBrand(){
 const [failed,setFailed]=useState(false);
 return failed?<span className="boutique-wordmark">Baskets<span>4</span>areason<small>Ontbijt &amp; geschenken</small></span>:<img src="/baskets4areason-logo.png" alt="Baskets4areason" onError={()=>setFailed(true)}/>;
}
