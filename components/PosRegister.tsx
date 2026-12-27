"use client";
import BusinessCustomerFields from "./BusinessCustomerFields";
import {businessCustomerSchema} from "@/lib/business-customer";
import {billingFromCard,emptyPosBusiness} from "@/lib/pos-business-autofill";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Camera } from "lucide-react";
import BarcodeScanner from "./BarcodeScanner";
import {scannedDiscountCode,isDiscountScan} from "@/lib/discount-qr-format";
import {scannedLoyaltyCode} from "@/lib/barcode-reader";
import {splitDiscount,earnedPoints} from "@/lib/loyalty-rules";
import { keypadValue, lineAmounts, parseManualCents, MAX_QUANTITY, MAX_SALE_CENTS } from "@/lib/pos-amounts";

type SearchResult = {
  id: string;
  productName: string;
  label: string;
  sku: string;
  barcode: string | null;
  price: number;
  tax: number;
  available: number;
  unlimited?: boolean;
};

type CartLine = SearchResult & { quantity: number; manual?: { taxRateId: string; priceCents: number; description: string } };
type QuickTax = { id: string; name: string; percentage: number };
type QuickCategory = { id: string; name: string };
type QuickMode = "barcode" | null;
const KEYS = ["7", "8", "9", "⌫", "4", "5", "6", "C", "1", "2", "3", ",", "0", "00"];

function euro(value: number) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
}

type SumupAttempt = {id:string;status:string;amountCents:number;own:boolean;saleNumber:string|null};
const SUMUP_PENDING_KEY="b4a-sumup-pending";
export default function PosRegister({ taxRates, sumup = false, testMode=false }: { taxRates: QuickTax[]; sumup?:boolean;testMode?:boolean }) {
  const [businessPayment,setBusinessPayment]=useState(emptyPosBusiness);
  const {business,billing,fromCard}=businessPayment;
  function clearBusiness(){setBusinessPayment(emptyPosBusiness());}
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [testCardResult,setTestCardResult]=useState<"paid"|"failed">("paid");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD">("CARD");
  const [cashReceived, setCashReceived] = useState("");
  const [loyaltyCode,setLoyaltyCode]=useState("");
  const [loyalty,setLoyalty]=useState<{code:string;name:string;points:number;rewardPoints:number;rewardCents:number;pointsPerEuro:number}|null>(null);
  const [redeemLoyalty,setRedeemLoyalty]=useState(false),[loyaltyChecking,setLoyaltyChecking]=useState(false);
  const loyaltyLookupLock=useRef(false);
  const loyaltyCameraButton=useRef<HTMLButtonElement>(null);
  async function checkLoyalty(raw=loyaltyCode){
    if(!raw.trim()||busy||saleLock.current||pendingRequest.current||loyaltyLookupLock.current||(sumup&&!sumupReady))return;
    const code=raw.trim().toUpperCase();
    loyaltyLookupLock.current=true;
    clearBusiness();
    setLoyaltyCode(code);setLoyaltyChecking(true);setError("");setLoyalty(null);setRedeemLoyalty(false);setCashReceived("");
    try{
      const r=await fetch("/api/pos/loyalty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code}),cache:"no-store",signal:AbortSignal.timeout(15000)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Kaart niet gevonden.");
      if(d.code!==code)throw new Error("Klantenkaart kon niet worden gecontroleerd.");
      setLoyalty({code:d.code,name:d.name,points:d.points,rewardPoints:d.rewardPoints,rewardCents:d.rewardCents,pointsPerEuro:d.pointsPerEuro});setLoyaltyCode(d.code);
      setBusinessPayment(billingFromCard(d.businessDetails));
    }catch(e){setError(e instanceof Error?e.message:"Kaart niet gevonden.")}
    finally{loyaltyLookupLock.current=false;setLoyaltyChecking(false);}
  }
  function clearLoyalty(){setLoyalty(null);setLoyaltyCode("");setRedeemLoyalty(false);setCashReceived("");clearBusiness();}
  const [discountCode,setDiscountCode]=useState("");
  const [discountQuote,setDiscountQuote]=useState<{code:string;amountCents:number;subtotalCents:number}|null>(null);
  const [discountChecking,setDiscountChecking]=useState(false);
  const discountLock=useRef(false);
  const discountCameraButton=useRef<HTMLButtonElement>(null);
  function clearDiscount(){setDiscountCode("");setDiscountQuote(null);setCashReceived("");}
  async function checkDiscount(raw=discountCode,alreadyDecoded=false){
    if(!raw.trim()||discountLock.current||busy||saleLock.current||pendingRequest.current||(sumup&&!sumupReady))return;
    const code=!alreadyDecoded&&/^B4A-DISCOUNT[:\-]/i.test(raw.trim())?scannedDiscountCode(raw.trim()):raw.trim().toUpperCase();
    if(!code){setDiscountQuote(null);setError("Ongeldige kortingsbon-QR.");return;}
    setDiscountCode(code);setDiscountQuote(null);setRedeemLoyalty(false);setCashReceived("");setError("");
    if(!cart.length){setError("Kortingsbon ingevuld. Voeg artikelen toe en klik op Toepassen.");return;}
    const subtotalCents=totalCents;
    discountLock.current=true;setDiscountChecking(true);
    try{
      const r=await fetch("/api/pos/discount",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code,subtotalCents}),cache:"no-store",signal:AbortSignal.timeout(15000)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Kortingscode niet geldig.");
      if(d.code!==code||!Number.isSafeInteger(d.amountCents)||d.amountCents<=0||d.amountCents>=subtotalCents)throw new Error("Kortingscode kon niet worden gecontroleerd.");
      setDiscountQuote({code:d.code,amountCents:d.amountCents,subtotalCents});
    }catch(e){setError(e instanceof Error?e.message:"Kortingscode controleren mislukt.");}
    finally{discountLock.current=false;setDiscountChecking(false);}
  }
  const [giftCode,setGiftCode]=useState("");
  const [giftBalance,setGiftBalance]=useState<number|null>(null);
  const [giftChecking,setGiftChecking]=useState(false);
  async function checkGift(){
    if(!giftCode.trim()||giftChecking||busy)return;
    setRedeemLoyalty(false);
    setGiftChecking(true);setError("");setGiftBalance(null);
    try{
      const response=await fetch("/api/gift-cards/balance",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:giftCode,source:"POS"})});
      const data=await response.json();if(!response.ok)throw new Error(data.error);
      setGiftBalance(data.availableCents);setCashReceived("");
    }catch(e){setError(e instanceof Error?e.message:"Cadeaubon niet beschikbaar.");}finally{setGiftChecking(false);}
  }
  function clearGift(){setGiftBalance(null);setGiftCode("");setCashReceived("");}

  const inputRef = useRef<HTMLInputElement>(null);
  const saleLock = useRef(false);
  const saleRequestKey=useRef<string|null>(null);
  const pendingRequest=useRef<Record<string,unknown>|null>(null);
  const [sumupAttempt,setSumupAttempt]=useState<SumupAttempt|null>(null);
  const [sumupReady,setSumupReady]=useState(!sumup);
  const [sumupChecking,setSumupChecking]=useState(false);
  const sumupCheckLock=useRef(false);
  const sumupStarting=useRef(false);
  const sumupKey=useRef<string|null>(null);
  function saveSumupKey(id:string|null){
    sumupKey.current=id;
    try{if(id)localStorage.setItem(SUMUP_PENDING_KEY,id);else localStorage.removeItem(SUMUP_PENDING_KEY);}catch{}
  }
  function applySumupResult(attempt:SumupAttempt|null){
    setSumupAttempt(attempt);setSumupReady(true);
    if(!attempt){
      saveSumupKey(null);saleLock.current=false;setBusy(false);return;
    }
    if(attempt.status==="PAID"){
      saveSumupKey(null);pendingRequest.current=null;saleRequestKey.current=null;
      if(attempt.own&&attempt.saleNumber){window.location.href="/pos/receipt/"+encodeURIComponent(attempt.saleNumber)+"?ticket=1";return;}
      setSumupAttempt(null);saleLock.current=false;setBusy(false);return;
    }
    if(attempt.status==="FAILED"||attempt.status==="REJECTED"){
      saveSumupKey(null);pendingRequest.current=null;saleRequestKey.current=null;setSumupAttempt(null);
      saleLock.current=false;setBusy(false);
      setError(attempt.status==="FAILED"?"Betaling niet gelukt. Controleer het bedrag en probeer opnieuw.":"De terminal heeft de betaling niet aanvaard. Controleer de Solo en probeer opnieuw.");
      return;
    }
    saveSumupKey(attempt.id);saleLock.current=true;setBusy(true);
    setError("");
  }
  async function checkSumup(){
    if(!sumup||sumupCheckLock.current||sumupStarting.current)return;
    sumupCheckLock.current=true;setSumupChecking(true);
    try{
      const id=sumupKey.current;
      const response=await fetch("/api/pos/sumup"+(id?"?id="+encodeURIComponent(id):""),{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Status niet beschikbaar.");
      if(!data.attempt&&id){
        // An interrupted start request may still be running on the server.
        // Do not clear the key or enable a fresh charge on a missing response.
        setSumupReady(false);setError("Betaalaanvraag nog niet teruggevonden. Controleer opnieuw of laat de beheerder de aanvraag nakijken.");
        saleLock.current=true;setBusy(true);return;
      }
      applySumupResult(data.attempt);
    }catch(e){setError(e instanceof Error?e.message:"SumUp-status niet bereikbaar. Controleer opnieuw.");setSumupReady(false);saleLock.current=true;setBusy(true);}
    finally{sumupCheckLock.current=false;setSumupChecking(false);}
  }
  async function retrySumupStart(){
    if(!pendingRequest.current||!sumupKey.current||sumupStarting.current||sumupCheckLock.current)return;
    sumupStarting.current=true;setSumupChecking(true);
    try{
      const r=await fetch("/api/pos/sumup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(pendingRequest.current)});
      const d=await r.json();
      if(r.ok)applySumupResult(d);
      else if(r.status===400){saveSumupKey(null);pendingRequest.current=null;saleRequestKey.current=null;setSumupReady(true);setBusy(false);saleLock.current=false;setError(d.error);}
      else setError(d.error||"Controleer opnieuw.");
    }catch{setError("Betaalstatus onzeker. Controleer opnieuw.");}
    finally{sumupStarting.current=false;setSumupChecking(false);}
  }
  useEffect(()=>{
    if(!sumup)return;
    try{sumupKey.current=localStorage.getItem(SUMUP_PENDING_KEY);}catch{}
    void checkSumup();
  },[sumup]);
  useEffect(()=>{
    if(!sumup||(!sumupAttempt&&sumupReady))return;
    const timer=setInterval(()=>{void checkSumup();},4000);
    return ()=>clearInterval(timer);
  },[sumup,sumupAttempt?.id,sumupReady]);
  const scanLock = useRef(false);
  const [searching, setSearching] = useState(false);
  const [cameraTarget,setCameraTarget]=useState<"product"|"loyalty"|"discount"|null>(null);
  const cameraOpen=cameraTarget!==null;
  useEffect(()=>{if(busy||(sumup&&!sumupReady))setCameraTarget(null);},[busy,sumup,sumupReady]);
  const [manualAmount, setManualAmount] = useState("");
  const [manualName, setManualName] = useState("");
  const [manualTaxId, setManualTaxId] = useState("");
  const manualCents = parseManualCents(manualAmount);
  const manualTax = taxRates.find((t) => t.id === manualTaxId);
  const autoScanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoScan = useRef("");

  const [quickMode, setQuickMode] = useState<QuickMode>(null);
  const [quickBarcode, setQuickBarcode] = useState<string | null>(null);
  const [quickName, setQuickName] = useState("");
  const [quickPrice, setQuickPrice] = useState("");
  const [quickQuantity, setQuickQuantity] = useState("1");
  const [quickTaxRateId, setQuickTaxRateId] = useState("");
  const [quickCategoryId, setQuickCategoryId] = useState("");
  const [quickTaxRates, setQuickTaxRates] = useState<QuickTax[]>([]);
  const [quickCategories, setQuickCategories] = useState<QuickCategory[]>([]);
  const [quickBusy, setQuickBusy] = useState(false);
  const [quickLoading, setQuickLoading] = useState(false);

  useEffect(() => {
    if (busy || quickMode || cameraOpen) return;
    const candidate = query.trim();
    if (!/^\d{6,32}$/.test(candidate) || candidate === lastAutoScan.current) return;
    autoScanTimer.current = setTimeout(() => { void search(true); }, 140);
    return () => { if (autoScanTimer.current) clearTimeout(autoScanTimer.current); };
  }, [query, busy, quickMode, cameraOpen]);

  const totalCents = useMemo(() => cart.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0), [cart]);
  const couponDiscount=discountQuote?.subtotalCents===totalCents&&discountQuote.code===discountCode.trim().toUpperCase()?discountQuote.amountCents:0;
  const loyaltyDiscount=redeemLoyalty&&loyalty&&totalCents>=loyalty.rewardCents&&!giftCode.trim()&&!discountCode.trim()?loyalty.rewardCents:0;
  const total = (totalCents-loyaltyDiscount-couponDiscount) / 100;
  const giftPaidCents=Math.min(giftBalance??0,totalCents-loyaltyDiscount-couponDiscount);
  const dueCents=totalCents-loyaltyDiscount-couponDiscount-giftPaidCents;
  const giftOnly=giftPaidCents>0&&dueCents===0;
  const taxRows = useMemo(() => {
    const map = new Map<number, number>();
    const values=splitDiscount(cart.map(i=>Math.round(i.price*100)*i.quantity),loyaltyDiscount+couponDiscount);
    for (const [index,item] of cart.entries()) {
      const taxCents=Math.round(values[index]*item.tax/(100+item.tax));
      map.set(item.tax, (map.get(item.tax) ?? 0) + taxCents);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([rate, amount]) => [rate, amount / 100] as const);
  }, [cart,loyaltyDiscount,couponDiscount]);
  const cashCents = /^\d+(?:[,.]\d{0,2})?$/.test(cashReceived.trim()) ? Math.round(Number(cashReceived.replace(",", ".")) * 100) : NaN;
  const validCash = Number.isSafeInteger(cashCents) && cashCents >= dueCents && cashCents <= MAX_SALE_CENTS;
  const changeDue = paymentMethod === "CASH" && validCash ? (cashCents - dueCents) / 100 : 0;

  function focusScanner() {
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  function resetQuickForm() {
    setQuickName("");
    setQuickPrice("");
    setQuickQuantity("1");
    setQuickTaxRateId("");
    setQuickCategoryId("");
  }

  async function loadQuickMeta() {
    setQuickLoading(true);
    const response = await fetch("/api/pos/quick-product", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Productgegevens laden mislukt.");
    const taxes = (data.taxRates || []) as QuickTax[];
    const categories = (data.categories || []) as QuickCategory[];
    setQuickTaxRates(taxes);
    setQuickCategories(categories);
    setQuickTaxRateId(taxes.find((t) => t.percentage === 21)?.id || taxes[0]?.id || "");
    setQuickLoading(false);
  }

  async function openQuickProduct(barcode: string) {
    setQuickMode("barcode");
    setQuickBarcode(barcode);
    resetQuickForm();
    setResults([]);
    setError("");
    try {
      await loadQuickMeta();
    } catch (e) {
      setQuickMode(null);
      setQuickBarcode(null);
      setQuickLoading(false);
      setError(e instanceof Error ? e.message : "Productgegevens laden mislukt.");
      focusScanner();
    }
  }

  function addManualItem() {
    if (saleLock.current || busy || quickMode || !manualCents || !manualTax) return;
    const description = manualName.trim() || "Vrij artikel";
    const line: CartLine = {
      id: `manual-${crypto.randomUUID()}`, productName: description, label: "Vrije verkoop",
      sku: "", barcode: null, price: manualCents / 100, tax: manualTax.percentage,
      quantity: 1, available: MAX_QUANTITY, unlimited: true,
      manual: { priceCents: manualCents, taxRateId: manualTax.id, description },
    };
    setCart(current => [...current, line]);
    setManualAmount("");
    setManualName("");
    setError("");
    focusScanner();
  }

  function closeQuickProduct() {
    setQuickMode(null);
    setQuickBarcode(null);
    resetQuickForm();
    setQuery("");
    lastAutoScan.current = "";
    setQuickLoading(false);
    focusScanner();
  }

  function addItem(item: SearchResult, quantity = 1, refocus = true) {
    if (saleLock.current || quantity <= 0) return;
    setError("");
    setCart((current) => {
      const existing = current.find((line) => line.id === item.id);
      const nextQty = (existing?.quantity ?? 0) + quantity;
      if (nextQty > MAX_QUANTITY || (!item.unlimited && nextQty > item.available)) {
        setError(`Niet genoeg beschikbare voorraad voor ${item.productName}.`);
        return current;
      }
      if (existing) return current.map((line) => line.id === item.id ? { ...line, quantity: nextQty } : line);
      return [...current, { ...item, quantity }];
    });
    lastAutoScan.current = "";
    setQuery("");
    setResults([]);
    if(refocus)focusScanner();
  }

  async function saveQuickProduct(e: FormEvent) {
    e.preventDefault();
    if (!quickTaxRateId || !quickBarcode || saleLock.current) return;
    const qty = Math.max(1, Number.parseInt(quickQuantity || "1", 10) || 1);
    const internalBarcode = quickBarcode;
    setQuickBusy(true);
    setError("");
    try {
      const response = await fetch("/api/pos/quick-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barcode: internalBarcode,
          name: quickName,
          price: quickPrice,
          taxRateId: quickTaxRateId,
          categoryId: quickCategoryId || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Product aanmaken mislukt.");
      const item = data.item as SearchResult;
      setQuickMode(null);
      setQuickBarcode(null);
      resetQuickForm();
      setQuery("");
      lastAutoScan.current = "";
      addItem(item, qty);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Product aanmaken mislukt.");
    } finally {
      setQuickBusy(false);
    }
  }

  function openCamera() {
    if(busy||saleLock.current||scanLock.current||loyaltyLookupLock.current||cameraOpen||quickMode||pendingRequest.current||(sumup&&!sumupReady))return;
    if(autoScanTimer.current)clearTimeout(autoScanTimer.current);
    setQuery("");lastAutoScan.current="";setResults([]);setError("");setCameraTarget("product");
  }

  function openLoyaltyCamera(){
    if(busy||saleLock.current||scanLock.current||loyaltyLookupLock.current||cameraOpen||quickMode||pendingRequest.current||(sumup&&!sumupReady))return;
    if(autoScanTimer.current)clearTimeout(autoScanTimer.current);
    // Pause product autoscan so a pending retail code cannot add an item during card scanning.
    setQuery("");lastAutoScan.current="";setResults([]);setError("");setCameraTarget("loyalty");
  }
  function closeLoyaltyCamera(){
    setCameraTarget(null);
    setTimeout(()=>loyaltyCameraButton.current?.focus(),50);
  }
  function readLoyaltyCamera(raw:string){
    const code=scannedLoyaltyCode(raw);
    if(!code)return;
    setCameraTarget(null);
    void checkLoyalty(code);
  }

  function openDiscountCamera(){
    if(busy||saleLock.current||scanLock.current||loyaltyLookupLock.current||discountLock.current||giftChecking||cameraOpen||quickMode||pendingRequest.current||(sumup&&!sumupReady))return;
    if(autoScanTimer.current)clearTimeout(autoScanTimer.current);
    setQuery("");lastAutoScan.current="";setResults([]);setError("");setCameraTarget("discount");
  }
  function closeDiscountCamera(){
    setCameraTarget(null);
    setTimeout(()=>discountCameraButton.current?.focus(),50);
  }
  function readDiscountCamera(code:string){
    closeDiscountCamera();
    // The scanner has already extracted the actual coupon from the namespaced QR.
    void checkDiscount(code,true);
  }

  async function readCameraBarcode(code:string) {
    if(isDiscountScan(code))return {ok:false,message:"Dit is een kortingsbon. Gebruik Scan kortingsbon bij Afrekenen."};
    if(/^B4L-/i.test(code.trim()))return {ok:false,message:"Dit is een klantenkaart. Gebruik Scan klantenkaart bij Afrekenen."};
    if(scanLock.current||saleLock.current||quickMode||pendingRequest.current||(sumup&&!sumupReady)){
      return {ok:false,message:"De kassa is bezet. Rond de vorige handeling eerst af."};
    }
    scanLock.current=true;
    setSearching(true);setError("");
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try {
      // A camera barcode is an exact product barcode, never a partial name/SKU match.
      const response=await fetch("/api/pos/search?barcode="+encodeURIComponent(code),{cache:"no-store",signal:controller.signal});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Zoeken mislukt.");
      if(saleLock.current||pendingRequest.current)return {ok:false,message:"De kassa is bezet."};
      const item=(data.results as SearchResult[]).find(row=>row.barcode===code&&row.id===data.exact);
      if(!item){
        if(code.length>=6&&code.length<=64&&code===code.trim()){
          setCameraTarget(null);
          await openQuickProduct(code);
          return;
        }
        return {ok:false,message:"Onbekende barcode. Dit artikel is nog niet beschikbaar in de kassa."};
      }
      const nextQty=(cart.find(line=>line.id===item.id)?.quantity??0)+1;
      if(nextQty>MAX_QUANTITY||(!item.unlimited&&nextQty>item.available)){
        return {ok:false,message:"Niet genoeg beschikbare voorraad voor "+item.productName+"."};
      }
      addItem(item,1,false);
      return {ok:true,message:item.productName+" · "+euro(item.price)+" toegevoegd ("+nextQty+" in verkoop)."};
    }catch(e){
      return {ok:false,message:controller.signal.aborted?"Zoeken duurde te lang. Probeer opnieuw.":e instanceof Error?e.message:"Zoeken mislukt."};
    }finally{
      clearTimeout(timeout);scanLock.current=false;setSearching(false);
    }
  }

  async function search(autoAddExact = false) {
    if (autoScanTimer.current) clearTimeout(autoScanTimer.current);
    const q = query.trim();
    if (!q || scanLock.current || saleLock.current || loyaltyLookupLock.current || pendingRequest.current || quickMode || cameraOpen) return;
    if(/^B4L-/i.test(q)){setQuery("");await checkLoyalty(q);focusScanner();return;}
    if(isDiscountScan(q)){setQuery("");const code=scannedDiscountCode(q);if(code)await checkDiscount(code,true);else setError("Ongeldige kortingsbon-QR.");focusScanner();return;}
    scanLock.current = true;
    setSearching(true);
    lastAutoScan.current = q;
    setError("");
    try {
      const response = await fetch(`/api/pos/search?q=${encodeURIComponent(q)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Zoeken mislukt.");
      const rows = (data.results || []) as SearchResult[];
      setResults(rows);
      if (autoAddExact && data.exact) {
        const exact = rows.find((r) => r.id === data.exact);
        if (exact) addItem(exact);
      } else if (autoAddExact && /^\d{6,32}$/.test(q)) {
        await openQuickProduct(q);
      } else if (!rows.length) {
        setError("Geen producten gevonden.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Zoeken mislukt.");
    } finally {
      scanLock.current = false;
      setSearching(false);
    }
  }

  function changeQty(id: string, delta: number) {
    if (saleLock.current) return;
    setCart((current) => current.flatMap((line) => {
      if (line.id !== id) return [line];
      const next = line.quantity + delta;
      if (next <= 0) return [];
      if (next > MAX_QUANTITY || (!line.unlimited && next > line.available)) {
        setError(`Maximaal ${line.available} beschikbaar voor ${line.productName}.`);
        return [line];
      }
      return [{ ...line, quantity: next }];
    }));
    focusScanner();
  }

  async function completeSale() {
    if ((sumup&&!sumupReady) || saleLock.current || scanLock.current || loyaltyLookupLock.current || discountLock.current || quickMode || cameraOpen || (!pendingRequest.current && (manualCents || !cart.length || totalCents > MAX_SALE_CENTS || giftChecking || discountChecking || (!!discountCode.trim()&&!couponDiscount) || loyaltyChecking || (!!loyaltyCode.trim()&&!loyalty) || (redeemLoyalty&&!loyaltyDiscount) || (!!giftCode.trim() && (giftBalance===null||giftPaidCents<=0)) || (!giftOnly&&paymentMethod === "CASH" && !validCash)))) return;
    if(business&&!pendingRequest.current&&!businessCustomerSchema.safeParse(billing).success){setError("Controleer de bedrijfsgegevens en het BTW-nummer.");return;}
    if(testMode&&!pendingRequest.current&&!giftOnly&&paymentMethod==="CARD"&&testCardResult==="failed"){setError("TEST: kaartbetaling geweigerd. Geen verkoop of voorraadmutatie uitgevoerd.");return;}
    saleLock.current = true;
    if (autoScanTimer.current) clearTimeout(autoScanTimer.current);
    setBusy(true);
    setError("");
    try {
      const cashValue = cashCents / 100;
      saleRequestKey.current??=crypto.randomUUID();
      pendingRequest.current??={
          businessDetails:business?billing:null,requestKey:saleRequestKey.current,expectedDueCents:dueCents,
          items: cart.map((line) => line.manual
            ? { manual: true, ...line.manual, quantity: line.quantity }
            : { variantId: line.id, quantity: line.quantity }),
          paymentMethod:giftOnly?"GIFT_CARD":paymentMethod,
          discountCode:couponDiscount?discountQuote?.code:undefined,expectedDiscountCents:couponDiscount||undefined,
          loyaltyCode:loyalty?.code,redeemLoyalty:!!loyaltyDiscount,expectedLoyaltyCents:loyaltyDiscount||undefined,
          giftCode:giftPaidCents>0?giftCode:undefined,expectedGiftCents:giftPaidCents>0?giftPaidCents:undefined,
          cashReceived: !giftOnly&&paymentMethod === "CASH" ? cashValue : null,
        };
      if(sumup&&pendingRequest.current.paymentMethod==="CARD"){
        // Retain only the random attempt key across reloads. A second request is
        // never sent automatically, even if the terminal/API response is lost.
        saveSumupKey(String(pendingRequest.current.requestKey));
        setSumupReady(false);sumupStarting.current=true;
        try{
          const r=await fetch("/api/pos/sumup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(pendingRequest.current)});
          const d=await r.json();
          if(r.ok){applySumupResult(d);return;}
          if(r.status===400){
            saveSumupKey(null);pendingRequest.current=null;saleRequestKey.current=null;setSumupReady(true);setBusy(false);saleLock.current=false;
            if(discountCode.trim())setDiscountQuote(null);setError(d.error||"Controleer de verkoopgegevens.");return;
          }
          setError(d.error||"SumUp betaling niet bevestigd. Controleer opnieuw.");
        }catch{setError("Betaalstatus onzeker. Controleer dezelfde betaling; betaal niet opnieuw.");}
        finally{sumupStarting.current=false;if(sumupKey.current)void checkSumup();}
        return;
      }
      const response=await fetch("/api/pos/sales",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(pendingRequest.current)});
      const data = await response.json();
      if (!response.ok){if(response.status===400){pendingRequest.current=null;saleRequestKey.current=null;if(discountCode.trim())setDiscountQuote(null);}throw new Error(data.error || "Verkoop opslaan mislukt.");}
      setCart([]);
      setCashReceived("");clearGift();clearLoyalty();clearDiscount();
      window.location.href = `/pos/receipt/${encodeURIComponent(data.saleNumber)}?ticket=1`;
    } catch (e) {
      setError(pendingRequest.current?"Verkoopstatus onzeker. Klik opnieuw op dezelfde verkoop afronden, ook als je winkelmand gewijzigd is.":e instanceof Error ? e.message : "Verkoop opslaan mislukt.");
      if(!pendingRequest.current&&giftCode.trim())setGiftBalance(null);
      saleLock.current = false;
      setBusy(false);
      focusScanner();
    }
  }

  return (
    <div className="pos-register pos-register--revamp pos-register--keypad">
      <section className="pos-left">
        <div className="pos-workspace-card">
          <div className="pos-search-header"><h2>Product toevoegen</h2></div>
          <form className="pos-searchbar pos-searchbar--hero" onSubmit={(e) => { e.preventDefault(); search(true); }}>
            <input
              ref={inputRef}
              className="scan"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Scan barcode of zoek product…"
              autoFocus
              disabled={busy}
              autoComplete="off"
            />
            <button className="btn" type="submit" disabled={busy || searching}>{searching ? "Zoeken…" : "Zoeken"}</button>
            <button type="button" className="btn secondary pos-camera-button" disabled={busy||searching||loyaltyChecking||cameraOpen||!!quickMode||!!pendingRequest.current||(sumup&&!sumupReady)} onClick={openCamera}><Camera size={19} aria-hidden="true"/> Scan camera</button>
          </form>

        </div>

        {results.length > 0 && (
          <div className="pos-results pos-results--cards">
            {results.map((item) => (
              <button key={item.id} className="pos-result" type="button" onClick={() => addItem(item)} disabled={busy || (!item.unlimited && item.available <= 0)}>
                <span><strong>{item.productName}</strong><small>{item.label} · {item.sku}{item.barcode ? ` · ${item.barcode}` : ""}</small></span>
                <span><strong>{euro(item.price)}</strong><small>{item.unlimited ? "Onbeperkt beschikbaar" : `${item.available} beschikbaar`}</small></span>
              </button>
            ))}
          </div>
        )}

        <div className="pos-cart pos-cart--card">
          <div className="pos-section-head"><h2>Actieve verkoop</h2><span>{cart.reduce((s, i) => s + i.quantity, 0)} artikel(en)</span></div>
          {!cart.length ? <div className="empty-state">Scan een barcode, zoek een product of voeg een vrij bedrag toe.</div> : cart.map((line) => (
            <div className="pos-line" key={line.id}>
              <div><strong>{line.productName}</strong><small>{line.label} · BTW {line.tax}%</small></div>
              <div className="pos-qty">
                <button type="button" aria-label="Aantal verminderen" disabled={busy} onClick={() => changeQty(line.id, -1)}>−</button>
                <strong>{line.quantity}</strong>
                <button type="button" aria-label="Aantal verhogen" disabled={busy} onClick={() => changeQty(line.id, 1)}>+</button>
              </div>
              <strong>{euro(line.price * line.quantity)}</strong>
              <button className="text-btn danger" type="button" disabled={busy} onClick={() => setCart((c) => c.filter((x) => x.id !== line.id))}>Verwijder</button>
            </div>
          ))}
          <button className="pos-reset-sale" type="button" disabled={(!cart.length&&!loyaltyCode&&!business&&!discountCode) || busy || discountChecking || loyaltyChecking || cameraOpen} onClick={() => {
            if (!window.confirm("Alle artikelen uit deze verkoop verwijderen?")) return;
            if(pendingRequest.current||loyaltyLookupLock.current){setError("Controleer eerst de vorige handeling.");return;} setCart([]); setError(""); clearGift(); clearLoyalty(); clearDiscount(); setManualAmount(""); setManualName(""); focusScanner();
          }}>Winkelmand wissen</button>
        </div>
      </section>

      <section className="pos-side-card pos-keypad-card" aria-label="Vrije verkoop">
        <h2>Vrije verkoop</h2>
        <label className="pos-keypad-display">
          Bedrag incl. BTW
          <span><span aria-hidden="true">€</span><input aria-label="Vrij bedrag inclusief BTW" type="text" inputMode="decimal" value={manualAmount}
            placeholder="0,00" disabled={busy} onChange={(e) => {
              const value = e.target.value.replace(".", ",");
              if (/^\d{0,6}(?:,\d{0,2})?$/.test(value)) setManualAmount(value.startsWith(",") ? "0" + value : value);
            }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addManualItem(); } }}/></span>
        </label>
        <div className="pos-keypad-taxes">
          <span>BTW-tarief</span>
          <div role="group" aria-label="BTW-tarief">
            {taxRates.map(t => <button key={t.id} type="button" disabled={busy} className={manualTaxId === t.id ? "active" : ""} aria-pressed={manualTaxId === t.id} onClick={() => setManualTaxId(t.id)}>{t.percentage}%</button>)}
          </div>
          {!taxRates.length && <small className="error">Geen actieve BTW-tarieven beschikbaar.</small>}
        </div>
        <label className="pos-free-label">Omschrijving (optioneel)
          <input className="input" placeholder="Vrij artikel" maxLength={160} value={manualName} disabled={busy} onChange={e => setManualName(e.target.value)}/>
        </label>
        <div className="pos-keypad-grid">
          {KEYS.map(key => <button key={key} type="button" disabled={busy} aria-label={key === "⌫" ? "Laatste cijfer wissen" : key === "C" ? "Bedrag wissen" : key} className={key === "C" || key === "⌫" ? "pos-key-action" : key === "00" ? "pos-key-double" : ""} onClick={() => setManualAmount(current => keypadValue(current, key))}>{key}</button>)}
          <button className="pos-key-add" type="button" disabled={busy || !manualCents || !manualTax} aria-label="Bedrag toevoegen" onClick={addManualItem}>+</button>
        </div>
        <button className="btn pos-manual-add" type="button" disabled={busy || !manualCents || !manualTax} onClick={addManualItem}>Toevoegen{manualCents ? ` · ${euro(manualCents / 100)}` : ""}</button>
      </section>

      <aside className="pos-checkout pos-checkout--revamp">
        <div className="pos-checkout-card">
          <div className="pos-section-head"><h2>Afrekenen</h2><span>{giftOnly?"Cadeaubon":paymentMethod === "CARD" ? "Kaartbetaling" : "Cashbetaling"}</span></div>
          {testMode&&<p className="test-payment-note">Testverkoop: kaart en cash worden gesimuleerd. Geen terminal of Billit.</p>}
          <div className="loyalty-pos">
            <label htmlFor="pos-loyalty-code">Klantenkaart</label>
            <div className="gift-code-row">
              <input id="pos-loyalty-code" className="input" placeholder="Scan kaart of typ B4L-code" value={loyaltyCode}
                disabled={busy||loyaltyChecking||cameraOpen||!!pendingRequest.current}
                onChange={e=>{clearLoyalty();setLoyaltyCode(e.target.value.toUpperCase());}}
                onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();void checkLoyalty()}}}/>
              <button type="button" className="btn secondary" disabled={busy||loyaltyChecking||cameraOpen||!!pendingRequest.current||!loyaltyCode.trim()} onClick={()=>void checkLoyalty()}>{loyaltyChecking?"Zoeken…":"Zoeken"}</button>
            </div>
            <button ref={loyaltyCameraButton} type="button" className="btn secondary" style={{width:"100%",minHeight:48,marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}
              disabled={busy||searching||loyaltyChecking||cameraOpen||!!quickMode||!!pendingRequest.current||(sumup&&!sumupReady)} onClick={openLoyaltyCamera}>
              <Camera size={19} aria-hidden="true"/> Scan klantenkaart
            </button>
            {loyaltyChecking&&<p role="status">Klantenkaart controleren…</p>}
            {loyalty&&<><p role="status"><strong>{loyalty.name}</strong> · {loyalty.points} punten</p><p>Deze verkoop: +{earnedPoints(totalCents-loyaltyDiscount-couponDiscount,loyalty.pointsPerEuro)} punten</p><label className="loyalty-check"><input type="checkbox" checked={redeemLoyalty} disabled={busy||!!pendingRequest.current||loyalty.points<loyalty.rewardPoints||totalCents<loyalty.rewardCents||!!giftCode.trim()||!!discountCode.trim()} onChange={e=>{setRedeemLoyalty(e.target.checked);setCashReceived("")}}/> {loyalty.rewardPoints} punten inwisselen voor {euro(loyalty.rewardCents/100)}</label>{redeemLoyalty&&!loyaltyDiscount&&<p className="error">De beloning kan niet op deze mand worden toegepast.</p>}</>}
            {loyaltyCode&&<button type="button" className="text-btn" onClick={clearLoyalty} disabled={busy||loyaltyChecking||cameraOpen||!!pendingRequest.current}>Kaart verwijderen</button>}
          </div>
          <div className="loyalty-pos">
            <label className="radio-row"><input type="checkbox" checked={business} disabled={busy||loyaltyChecking||cameraOpen||!!pendingRequest.current||(sumup&&!sumupReady)} onChange={e=>{if(e.target.checked)setBusinessPayment(current=>({...current,business:true}));else clearBusiness();}}/> Zakelijke klant / factuur</label>
            {business&&<>
              {fromCard&&<p role="status" className="muted small">Facturatiegegevens automatisch ingevuld via de klantenkaart. Controleer ze voor betaling.</p>}
              <BusinessCustomerFields value={billing} onChange={value=>setBusinessPayment({business:true,billing:value,fromCard:false})} disabled={busy||loyaltyChecking||cameraOpen||!!pendingRequest.current||(sumup&&!sumupReady)}/>
            </>}
          </div>
          <div className="loyalty-pos">
            <label htmlFor="pos-discount-code">Kortingscode</label>
            <div className="gift-code-row"><input id="pos-discount-code" className="input" placeholder="NIEUWS-…" value={discountCode} maxLength={100} disabled={busy||discountChecking||cameraOpen||!!pendingRequest.current} onChange={e=>{setDiscountCode(e.target.value.toUpperCase());setDiscountQuote(null);setRedeemLoyalty(false);setCashReceived("");}} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();void checkDiscount();}}}/><button type="button" className="btn secondary" disabled={busy||discountChecking||cameraOpen||!!pendingRequest.current||!cart.length||!discountCode.trim()} onClick={()=>void checkDiscount()}>{discountChecking?"Controleren…":"Toepassen"}</button></div>
            <button ref={discountCameraButton} type="button" className="btn secondary" style={{width:"100%",minHeight:48,marginTop:8,display:"flex",alignItems:"center",justifyContent:"center",gap:8}} disabled={busy||searching||loyaltyChecking||giftChecking||discountChecking||cameraOpen||!!quickMode||!!pendingRequest.current||(sumup&&!sumupReady)} onClick={openDiscountCamera}><Camera size={19} aria-hidden="true"/> Scan kortingsbon</button>
            {discountQuote&&couponDiscount>0&&<p role="status">Kortingscode toegepast.</p>}
            {discountCode.trim()&&!couponDiscount&&!discountChecking&&<p className="muted small">Pas de code toe voor deze winkelmand. Bij een gewijzigd totaal opnieuw toepassen.</p>}
            {discountCode&&<button type="button" className="text-btn" disabled={busy||discountChecking||cameraOpen||!!pendingRequest.current} onClick={clearDiscount}>Kortingscode verwijderen</button>}
          </div>
          {couponDiscount>0&&<div className="pos-tax"><span>Kortingscode</span><strong>− {euro(couponDiscount/100)}</strong></div>}
          {loyaltyDiscount>0&&<div className="pos-tax"><span>Puntenkorting</span><strong>− {euro(loyaltyDiscount/100)}</strong></div>}
          <div className="pos-total"><span>Totaal</span><strong>{euro(total)}</strong></div>
          {taxRows.map(([rate, amount]) => <div className="pos-tax" key={rate}><span>BTW {rate}%</span><span>{euro(amount)}</span></div>)}

          <div className="gift-checkout-pos"><label>Cadeauboncode</label><div className="gift-code-row"><input className="input" placeholder="B4A-GC-…" value={giftCode} disabled={busy||giftChecking} onChange={e=>{setGiftCode(e.target.value.toUpperCase());setGiftBalance(null);setRedeemLoyalty(false);setCashReceived("");}}/><button className="btn secondary" type="button" disabled={busy||giftChecking||!giftCode.trim()} onClick={checkGift}>{giftChecking?"…":"Toepassen"}</button></div>{giftBalance!==null&&<div className="gift-applied"><p>Saldo: {euro(giftBalance/100)}</p><p>Cadeaubon: − {euro(giftPaidCents/100)}</p><p>Nog te betalen: <strong>{euro(dueCents/100)}</strong></p><button className="text-btn" type="button" disabled={busy} onClick={clearGift}>Verwijderen</button></div>}</div>
          {!giftOnly&&<div className="pos-payments">
            <button type="button" disabled={busy} className={`pay-choice ${paymentMethod === "CARD" ? "active" : ""}`} onClick={() => setPaymentMethod("CARD")}>{testMode?"Kaart · TEST":sumup?"Kaart · SumUp":"Kaart"}</button>
            <button type="button" disabled={busy} className={`pay-choice ${paymentMethod === "CASH" ? "active" : ""}`} onClick={() => setPaymentMethod("CASH")}>Cash</button>
          </div>}

          {testMode&&!giftOnly&&paymentMethod==="CARD"&&<label className="pos-free-label">Simuleer kaartbetaling<select className="input" value={testCardResult} disabled={busy} onChange={e=>setTestCardResult(e.target.value==="failed"?"failed":"paid")}><option value="paid">Geslaagd</option><option value="failed">Geweigerd</option></select></label>}
          {!giftOnly && paymentMethod === "CASH" && (
            <div className="cash-box">
              <label>Ontvangen bedrag
                <input className="input" inputMode="decimal" value={cashReceived} disabled={busy} onChange={(e) => setCashReceived(e.target.value)} placeholder="0,00" />
              </label>
              <div className="change-row"><span>Terug te geven</span><strong>{euro(changeDue)}</strong></div>
            </div>
          )}

          {manualCents && <p className="muted pos-pending-amount">Voeg het vrije bedrag eerst toe of wis het.</p>}
          {sumup && (sumupAttempt || !sumupReady) && <div className="sumup-payment-panel" role="status">
            <strong>{sumupAttempt ? "SumUp Solo · "+euro(sumupAttempt.amountCents/100) : "SumUp-betaalstatus controleren"}</strong>
            <p>{sumupAttempt?.status==="REVIEW"?"De betaling vereist controle. Vraag de beheerder om de transactie in SumUp te controleren.":sumupAttempt?.status==="UNKNOWN"||sumupAttempt?.status==="SENDING"?"Verbinding of bevestiging onzeker. Controleer de Solo. Start geen tweede betaling.":sumupAttempt?"Laat de klant betalen op de Solo. Wacht op bevestiging; bij annuleren, annuleer op de terminal.":"Wacht op de controle van eventuele eerdere betalingen."}</p>
            <button type="button" className="btn secondary" disabled={sumupChecking} onClick={()=>void checkSumup()}>{sumupChecking?"Controleren…":"Betaalstatus opnieuw controleren"}</button>
            {!sumupAttempt&&pendingRequest.current&&<button type="button" className="btn secondary" disabled={sumupChecking||sumupStarting.current} onClick={()=>void retrySumupStart()}>Dezelfde aanvraag opnieuw controleren</button>}
          </div>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn pos-complete" type="button" disabled={busy || (sumup&&!sumupReady) || searching || cameraOpen || (!pendingRequest.current&&(giftChecking || discountChecking || (!!discountCode.trim()&&!couponDiscount) || loyaltyChecking || (!!loyaltyCode.trim()&&!loyalty) || (redeemLoyalty&&!loyaltyDiscount) || !!manualCents || !cart.length || totalCents > MAX_SALE_CENTS || (!!giftCode.trim() && (giftBalance===null||giftPaidCents<=0)) || (!giftOnly&&paymentMethod === "CASH" && !validCash)))} onClick={completeSale}>
            {busy ? "Bezig…" : pendingRequest.current?"Zelfde verkoop opnieuw controleren":`${sumup&&!giftOnly&&paymentMethod==="CARD"?"Betaal met SumUp":"Verkoop afronden"} · ${euro(dueCents/100)}`}
          </button>
        </div>
      </aside>

      {cameraTarget==="product"&&!busy&&<BarcodeScanner key="product" continuous onRead={readCameraBarcode} onClose={()=>{setCameraTarget(null);focusScanner();}}/>}
      {cameraTarget==="loyalty"&&!busy&&<BarcodeScanner key="loyalty" kind="loyalty" onRead={readLoyaltyCamera} onClose={closeLoyaltyCamera}/>}

      {cameraTarget==="discount"&&!busy&&<BarcodeScanner key="discount" kind="discount" onRead={readDiscountCamera} onClose={closeDiscountCamera}/>}

      {quickMode && (
        <div className="pos-quick-overlay" role="dialog" aria-modal="true" aria-labelledby="quick-product-title">
          <form className="pos-quick-modal" onSubmit={saveQuickProduct}>
            <div className="pos-quick-head">
              <div>
                <span className="eyebrow">Onbekende barcode</span>
                <h2 id="quick-product-title">Snel product toevoegen</h2>
                {quickBarcode && <code>{quickBarcode}</code>}
              </div>
              <button className="pos-quick-close" type="button" onClick={closeQuickProduct} aria-label="Sluiten">×</button>
            </div>

            {quickLoading ? <p className="muted">Gegevens laden…</p> : <>
              <label>Productnaam
                <input className="input" value={quickName} onChange={(e) => setQuickName(e.target.value)} placeholder="Bijv. Los cadeau-item" minLength={2} required autoFocus />
              </label>

              <div className="pos-quick-grid pos-quick-grid--triple">
                <label>Prijs incl. BTW
                  <input className="input" value={quickPrice} onChange={(e) => setQuickPrice(e.target.value)} inputMode="decimal" placeholder="12,95" required />
                </label>
                <label>Aantal
                  <input className="input" value={quickQuantity} onChange={(e) => setQuickQuantity(e.target.value)} inputMode="numeric" placeholder="1" required />
                </label>
                <label>BTW
                  <select className="input" value={quickTaxRateId} onChange={(e) => setQuickTaxRateId(e.target.value)} required>
                    <option value="">Kies BTW</option>
                    {quickTaxRates.map((t) => <option key={t.id} value={t.id}>{t.percentage}% · {t.name}</option>)}
                  </select>
                </label>
              </div>

              <label>Categorie <span className="muted">(optioneel)</span>
                <select className="input" value={quickCategoryId} onChange={(e) => setQuickCategoryId(e.target.value)}>
                  <option value="">Geen categorie</option>
                  {quickCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <p className="muted pos-quick-note">Dit snelle kassaproduct wordt standaard met onbeperkte voorraad aangemaakt. Je kunt het later altijd verder afwerken in Productbeheer.</p>

              {error && <p className="error">{error}</p>}

              <div className="pos-quick-actions">
                <button className="btn secondary" type="button" onClick={closeQuickProduct} disabled={quickBusy}>Annuleren</button>
                <button className="btn" type="submit" disabled={quickBusy || !quickName.trim() || !quickPrice.trim() || !quickTaxRateId}>{quickBusy ? "Opslaan…" : "Opslaan + toevoegen"}</button>
              </div>
            </>}
          </form>
        </div>
      )}
    </div>
  );
}
