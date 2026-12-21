"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LayoutDashboard, ShoppingBag, ReceiptText, ChartNoAxesCombined, Zap, Package, Tags, Boxes, ContactRound, Gift, BadgePercent, Mail, Truck, FileText, CreditCard, UsersRound, ListChecks, ShieldCheck, Menu, X, ChevronRight, ExternalLink, Store, LogOut, type LucideIcon } from "lucide-react";
import { navigationForRole, navItemIsActive, type AdminIconName } from "@/lib/admin-navigation";

const icons:Record<AdminIconName,LucideIcon>={dashboard:LayoutDashboard,orders:ShoppingBag,receipt:ReceiptText,chart:ChartNoAxesCombined,quick:Zap,products:Package,categories:Tags,inventory:Boxes,loyalty:ContactRound,gift:Gift,discount:BadgePercent,newsletter:Mail,shipping:Truck,billit:FileText,sumup:CreditCard,users:UsersRound,audit:ListChecks,system:ShieldCheck};

function Brand(){return <a className="aw-brand" href="/admin"><span className="aw-brand-mark">B4</span><span><strong>Baskets4aReason</strong><small>Beheeromgeving</small></span></a>;}
function Nav({role,pathname,onNavigate}:{role:string;pathname:string;onNavigate?:()=>void}){
  return <nav className="aw-nav" aria-label="Beheernavigatie">{navigationForRole(role).map(group=><div className="aw-nav-group" key={group.label}>
    <h2>{group.label}</h2>
    {group.items.map(item=>{const Icon=icons[item.icon],active=navItemIsActive(pathname,item);return <a key={item.href} href={item.href} onClick={onNavigate} className={active?"aw-nav-link is-active":"aw-nav-link"} aria-current={active?"page":undefined}><Icon aria-hidden="true" size={18} strokeWidth={1.8}/><span>{item.label}</span>{active&&<ChevronRight className="aw-nav-chevron" aria-hidden="true" size={14}/>}</a>;})}
  </div>)}</nav>;
}

export default function AdminWorkspace({children,role,email}:{children:ReactNode;role:string;email:string}){
  const pathname=usePathname();
  const current=navigationForRole(role).flatMap(g=>g.items).find(i=>navItemIsActive(pathname,i));
  const drawer=useRef<HTMLDialogElement>(null);
  const menuButton=useRef<HTMLButtonElement>(null);
  const [drawerOpen,setDrawerOpen]=useState(false);
  const [loggingOut,setLoggingOut]=useState(false);
  const [error,setError]=useState("");
  const roleLabel=role==="ADMIN"?"Beheerder":"Manager";
  const initial=email[0]?.toUpperCase()||"B";
  function closeMenu(){drawer.current?.close();setDrawerOpen(false);}
  function openMenu(){drawer.current?.showModal();setDrawerOpen(true);}
  useEffect(()=>{
    const wide=window.matchMedia("(min-width: 1031px)");
    const change=()=>{if(wide.matches)closeMenu();};
    wide.addEventListener("change",change);return()=>wide.removeEventListener("change",change);
  },[]);
  useEffect(()=>{closeMenu();},[pathname]);
  async function logout(){
    if(loggingOut)return;
    setLoggingOut(true);setError("");
    try{const res=await fetch("/api/auth/logout",{method:"POST"});if(!res.ok)throw new Error();window.location.assign("/login");}
    catch{setError("Uitloggen mislukt. Probeer opnieuw.");setLoggingOut(false);}
  }
  const account=<div className="aw-account"><span className="aw-avatar" aria-hidden="true">{initial}</span><div className="aw-account-info"><strong>{roleLabel}</strong><small title={email}>{email}</small></div><button type="button" className="aw-logout" onClick={()=>void logout()} disabled={loggingOut} aria-busy={loggingOut}><LogOut size={18} aria-hidden="true"/><span>{loggingOut?"Bezig met uitloggen…":"Uitloggen"}</span></button>{error&&<p role="alert" className="aw-logout-error">{error}</p>}</div>;
  return <div className="aw-workspace">
    <a className="aw-skip" href="#admin-content">Naar inhoud</a>
    <aside className="aw-sidebar"><Brand/><Nav role={role} pathname={pathname}/>{account}</aside>
    <div className="aw-main">
      <header className="aw-topbar">
        <div className="aw-topbar-left"><button ref={menuButton} className="aw-menu-toggle" type="button" onClick={openMenu} aria-label="Menu openen" aria-expanded={drawerOpen} aria-controls="aw-mobile-nav"><Menu size={23}/></button><div className="aw-breadcrumb" aria-label="Huidige pagina"><a href="/admin">Beheer</a><ChevronRight size={14} aria-hidden="true"/><strong>{current?.label??"Dashboard"}</strong></div></div>
        <div className="aw-top-actions"><a className="aw-top-link" href="/" aria-label="Webshop bekijken"><ExternalLink size={16} aria-hidden="true"/><span>Webshop</span></a><a className="aw-top-kassa" href="/pos"><Store size={17} aria-hidden="true"/><span>Kassa</span></a></div>
      </header>
      <div className="aw-content" id="admin-content" tabIndex={-1}>{children}</div>
    </div>
    <dialog id="aw-mobile-nav" ref={drawer} className="aw-drawer" aria-label="Beheermenu" onCancel={e=>{e.preventDefault();closeMenu();menuButton.current?.focus();}} onClose={()=>setDrawerOpen(false)} onClick={e=>{if(e.target===drawer.current)closeMenu();}}>
      <div className="aw-drawer-inner"><div className="aw-drawer-head"><Brand/><button className="aw-drawer-close" type="button" aria-label="Menu sluiten" onClick={()=>{closeMenu();menuButton.current?.focus();}}><X size={21}/></button></div><Nav role={role} pathname={pathname} onNavigate={closeMenu}/>{account}</div>
    </dialog>
  </div>;
}
