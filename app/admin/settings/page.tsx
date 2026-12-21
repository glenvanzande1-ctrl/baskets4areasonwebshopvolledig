import { requireAdminPage } from "@/lib/admin-page";
import StoreSettingsForm from "@/components/StoreSettingsForm";
import { getStoreSettings } from "@/lib/store-settings";
export default async function Page(){
  await requireAdminPage();
  const s=await getStoreSettings();const settings={pickupEnabled:s.pickupEnabled,pickupLabel:s.pickupLabel,deliveryEnabled:s.deliveryEnabled,deliveryFee:Number(s.deliveryFee),freeDeliveryFrom:s.freeDeliveryFrom?Number(s.freeDeliveryFrom):null,minimumOrderAmount:s.minimumOrderAmount?Number(s.minimumOrderAmount):null,deliveryTaxPercentage:Number(s.deliveryTaxPercentage),deliveryPostalCodes:s.deliveryPostalCodes};return <main className="admin-shell"><section className="admin-card"><a className="back" href="/admin">← Beheer</a><span className="eyebrow">Webshop</span><h1>Afhalen & levering</h1><p className="muted">Beheer minimum bestelbedrag, leveringskost, gratis levering en regionale postcodes.</p><StoreSettingsForm settings={settings}/></section></main>}
