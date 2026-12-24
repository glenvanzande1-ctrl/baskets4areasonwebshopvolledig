export type AdminIconName = "dashboard"|"orders"|"receipt"|"chart"|"quick"|"products"|"categories"|"inventory"|"loyalty"|"gift"|"discount"|"newsletter"|"shipping"|"billit"|"sumup"|"users"|"audit"|"system";
export type AdminNavItem = { href:string; label:string; icon:AdminIconName; adminOnly?:boolean };
export const adminGroups: {label:string; items:AdminNavItem[]}[] = [
  {label:"Overzicht",items:[{href:"/admin",label:"Dashboard",icon:"dashboard"}]},
  {label:"Verkoop",items:[
    {href:"/admin/orders",label:"Bestellingen",icon:"orders"},
    {href:"/admin/pos-sales",label:"Kassaverkopen",icon:"receipt"},
    {href:"/admin/reports",label:"Rapportering",icon:"chart"},
  ]},
  {label:"Productbeheer",items:[
    {href:"/admin/snel-productbeheer",label:"Snel productbeheer",icon:"quick"},
    {href:"/admin/products",label:"Producten & varianten",icon:"products"},
    {href:"/admin/categories",label:"Categorieën",icon:"categories"},
    {href:"/admin/inventory",label:"Voorraad",icon:"inventory"},
  ]},
  {label:"Klanten & marketing",items:[
    {href:"/admin/klantenkaarten",label:"Klantenkaarten",icon:"loyalty"},
    {href:"/admin/cadeaubonnen",label:"Cadeaubonnen",icon:"gift"},
    {href:"/admin/discounts",label:"Kortingscodes",icon:"discount"},
    {href:"/admin/nieuwsbrief",label:"Nieuwsbrieven",icon:"newsletter"},
  ]},
  {label:"Instellingen",items:[
    {href:"/admin/settings",label:"Afhalen & levering",icon:"shipping"},
    {href:"/admin/billit",label:"Billit facturatie",icon:"billit",adminOnly:true},
    {href:"/admin/sumup",label:"SumUp Solo",icon:"sumup",adminOnly:true},
    {href:"/admin/users",label:"Personeel & rechten",icon:"users",adminOnly:true},
    {href:"/admin/audit",label:"Activiteitenlog",icon:"audit"},
    {href:"/admin/email-tests",label:"E-mailtestmodus",icon:"newsletter",adminOnly:true},
    {href:"/admin/system",label:"Systeemcontrole",icon:"system",adminOnly:true},
  ]},
];
export function navigationForRole(role:string) {
  if(role!=="ADMIN"&&role!=="MANAGER")return [];
  return adminGroups.map(group=>({...group,items:group.items.filter(item=>!item.adminOnly||role==="ADMIN")})).filter(group=>group.items.length);
}
export function navItemIsActive(pathname:string, item:AdminNavItem) {
  return pathname===item.href || (item.href!=="/admin"&&pathname.startsWith(item.href+"/"));
}
