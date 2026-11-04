"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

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

type CartLine = SearchResult & { quantity: number };
type QuickTax = { id: string; name: string; percentage: number };
type QuickCategory = { id: string; name: string };
type QuickMode = "barcode" | "manual" | null;

const QUICK_AMOUNTS = [5, 10, 15, 20, 25, 50];

function euro(value: number) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
}

export default function PosRegister() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD">("CARD");
  const [cashReceived, setCashReceived] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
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
    if (autoScanTimer.current) clearTimeout(autoScanTimer.current);
    const candidate = query.trim();
    if (!candidate || candidate === lastAutoScan.current) return;

    const looksLikeBarcode = /^\d{6,32}$/.test(candidate);
    if (!looksLikeBarcode) return;

    autoScanTimer.current = setTimeout(async () => {
      lastAutoScan.current = candidate;
      try {
        const response = await fetch(`/api/pos/search?q=${encodeURIComponent(candidate)}`);
        const data = await response.json();
        if (!response.ok) {
          setError(data.error || "Scannen mislukt.");
          return;
        }
        const rows = (data.results || []) as SearchResult[];
        const exact = data.exact ? rows.find((r) => r.id === data.exact) : null;
        if (exact) {
          addItem(exact);
        } else {
          await openQuickProduct(candidate);
        }
      } catch {
        setError("Barcode kon niet automatisch verwerkt worden.");
      }
    }, 140);

    return () => {
      if (autoScanTimer.current) clearTimeout(autoScanTimer.current);
    };
  }, [query]);

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const taxRows = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart) {
      const gross = item.price * item.quantity;
      const tax = gross * item.tax / (100 + item.tax);
      map.set(item.tax, (map.get(item.tax) ?? 0) + tax);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [cart]);
  const changeDue = paymentMethod === "CASH" ? Math.max(0, (Number(cashReceived.replace(",", ".")) || 0) - total) : 0;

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

  async function openManualProduct(amount?: number) {
    setQuickMode("manual");
    setQuickBarcode(null);
    resetQuickForm();
    if (typeof amount === "number") setQuickPrice(String(amount).replace(".", ","));
    setResults([]);
    setError("");
    try {
      await loadQuickMeta();
    } catch (e) {
      setQuickMode(null);
      setQuickLoading(false);
      setError(e instanceof Error ? e.message : "Productgegevens laden mislukt.");
      focusScanner();
    }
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

  function addItem(item: SearchResult, quantity = 1) {
    if (quantity <= 0) return;
    setError("");
    setCart((current) => {
      const existing = current.find((line) => line.id === item.id);
      const nextQty = (existing?.quantity ?? 0) + quantity;
      if (!item.unlimited && nextQty > item.available) {
        setError(`Niet genoeg beschikbare voorraad voor ${item.productName}.`);
        return current;
      }
      if (existing) return current.map((line) => line.id === item.id ? { ...line, quantity: nextQty } : line);
      return [...current, { ...item, quantity }];
    });
    lastAutoScan.current = "";
    setQuery("");
    setResults([]);
    focusScanner();
  }

  async function saveQuickProduct(e: FormEvent) {
    e.preventDefault();
    if (!quickTaxRateId) return;
    const qty = Math.max(1, Number.parseInt(quickQuantity || "1", 10) || 1);
    const internalBarcode = quickBarcode || `POSFREE-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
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

  async function search(autoAddExact = false) {
    const q = query.trim();
    if (!q) return;
    setError("");
    const response = await fetch(`/api/pos/search?q=${encodeURIComponent(q)}`);
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Zoeken mislukt.");
      return;
    }
    setResults(data.results || []);
    if (autoAddExact && data.exact) {
      const exact = (data.results as SearchResult[]).find((r) => r.id === data.exact);
      if (exact) addItem(exact);
    }
  }

  function changeQty(id: string, delta: number) {
    setCart((current) => current.flatMap((line) => {
      if (line.id !== id) return [line];
      const next = line.quantity + delta;
      if (next <= 0) return [];
      if (!line.unlimited && next > line.available) {
        setError(`Maximaal ${line.available} beschikbaar voor ${line.productName}.`);
        return [line];
      }
      return [{ ...line, quantity: next }];
    }));
    focusScanner();
  }

  async function completeSale() {
    if (!cart.length) return;
    setBusy(true);
    setError("");
    try {
      const cashValue = Number(cashReceived.replace(",", "."));
      const response = await fetch("/api/pos/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((line) => ({ variantId: line.id, quantity: line.quantity })),
          paymentMethod,
          cashReceived: paymentMethod === "CASH" ? cashValue : null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Verkoop opslaan mislukt.");
      setCart([]);
      setCashReceived("");
      window.location.href = `/pos/receipt/${data.saleNumber}?print=1`;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verkoop opslaan mislukt.");
      setBusy(false);
      focusScanner();
    }
  }

  return (
    <div className="pos-register pos-register--revamp">
      <section className="pos-left">
        <div className="pos-workspace-card">
          <div className="pos-search-header">
            <div>
              <span className="eyebrow">Kassa invoer</span>
              <h2>Scan of verkoop meteen</h2>
              <p className="muted">Scan een barcode, zoek een bestaand product of voeg meteen een vrij kassa-item toe.</p>
            </div>
            <button className="btn secondary" type="button" onClick={() => openManualProduct()}>+ Vrij item</button>
          </div>

          <form className="pos-searchbar pos-searchbar--hero" onSubmit={(e) => { e.preventDefault(); search(true); }}>
            <input
              ref={inputRef}
              className="scan"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Scan barcode of zoek product…"
              autoFocus
              autoComplete="off"
            />
            <button className="btn" type="submit">Zoeken</button>
          </form>

          <div className="pos-shortcuts-row">
            <button className="pos-shortcut-tile" type="button" onClick={() => openManualProduct(10)}>
              <strong>Vrij item</strong>
              <span>Snel toevoegen met manuele prijs</span>
            </button>
            <button className="pos-shortcut-tile" type="button" onClick={() => openManualProduct(25)}>
              <strong>Snel bedrag</strong>
              <span>Open vrije verkoop met ingevulde prijs</span>
            </button>
            <button className="pos-shortcut-tile" type="button" onClick={() => search(false)}>
              <strong>Resultaten tonen</strong>
              <span>Toon overeenkomende producten</span>
            </button>
          </div>
        </div>

        {results.length > 0 && (
          <div className="pos-results pos-results--cards">
            {results.map((item) => (
              <button key={item.id} className="pos-result" type="button" onClick={() => addItem(item)} disabled={!item.unlimited && item.available <= 0}>
                <span><strong>{item.productName}</strong><small>{item.label} · {item.sku}{item.barcode ? ` · ${item.barcode}` : ""}</small></span>
                <span><strong>{euro(item.price)}</strong><small>{item.unlimited ? "Onbeperkt beschikbaar" : `${item.available} beschikbaar`}</small></span>
              </button>
            ))}
          </div>
        )}

        <div className="pos-cart pos-cart--card">
          <div className="pos-section-head"><h2>Actieve verkoop</h2><span>{cart.reduce((s, i) => s + i.quantity, 0)} artikel(en)</span></div>
          {!cart.length ? <div className="empty-state">Scan een barcode, zoek een product of kies voor <strong>Vrij item</strong>.</div> : cart.map((line) => (
            <div className="pos-line" key={line.id}>
              <div><strong>{line.productName}</strong><small>{line.label} · BTW {line.tax}%</small></div>
              <div className="pos-qty">
                <button type="button" onClick={() => changeQty(line.id, -1)}>−</button>
                <strong>{line.quantity}</strong>
                <button type="button" onClick={() => changeQty(line.id, 1)}>+</button>
              </div>
              <strong>{euro(line.price * line.quantity)}</strong>
              <button className="text-btn danger" type="button" onClick={() => setCart((c) => c.filter((x) => x.id !== line.id))}>Verwijder</button>
            </div>
          ))}
        </div>
      </section>

      <aside className="pos-checkout pos-checkout--revamp">
        <div className="pos-checkout-card">
          <div className="pos-section-head"><h2>Afrekenen</h2><span>{paymentMethod === "CARD" ? "Kaartbetaling" : "Cashbetaling"}</span></div>
          <div className="pos-total"><span>Totaal</span><strong>{euro(total)}</strong></div>
          {taxRows.map(([rate, amount]) => <div className="pos-tax" key={rate}><span>BTW {rate}%</span><span>{euro(amount)}</span></div>)}

          <div className="pos-payments">
            <button type="button" className={`pay-choice ${paymentMethod === "CARD" ? "active" : ""}`} onClick={() => setPaymentMethod("CARD")}>Kaart</button>
            <button type="button" className={`pay-choice ${paymentMethod === "CASH" ? "active" : ""}`} onClick={() => setPaymentMethod("CASH")}>Cash</button>
          </div>

          {paymentMethod === "CASH" && (
            <div className="cash-box">
              <label>Ontvangen bedrag
                <input className="input" inputMode="decimal" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0,00" />
              </label>
              <div className="change-row"><span>Terug te geven</span><strong>{euro(changeDue)}</strong></div>
            </div>
          )}

          {error && <p className="error">{error}</p>}
          <button className="btn pos-complete" type="button" disabled={busy || !cart.length || (paymentMethod === "CASH" && (Number(cashReceived.replace(",", ".")) || 0) < total)} onClick={completeSale}>
            {busy ? "Bezig…" : `Verkoop afronden · ${euro(total)}`}
          </button>
          <button className="btn secondary pos-clear" type="button" disabled={!cart.length || busy} onClick={() => { setCart([]); setError(""); setCashReceived(""); focusScanner(); }}>Winkelmand wissen</button>
        </div>

        <div className="pos-side-card">
          <div className="pos-section-head"><h3>Snelle vrije verkoop</h3><span>iPad-vriendelijk</span></div>
          <p className="muted">Gebruik deze sneltoetsen als je een nieuw product nog niet in het systeem hebt staan.</p>
          <div className="pos-amount-grid">
            {QUICK_AMOUNTS.map((amount) => (
              <button key={amount} type="button" className="pos-amount-chip" onClick={() => openManualProduct(amount)}>
                {euro(amount)}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {quickMode && (
        <div className="pos-quick-overlay" role="dialog" aria-modal="true" aria-labelledby="quick-product-title">
          <form className="pos-quick-modal" onSubmit={saveQuickProduct}>
            <div className="pos-quick-head">
              <div>
                <span className="eyebrow">{quickMode === "barcode" ? "Onbekende barcode" : "Vrije verkoop"}</span>
                <h2 id="quick-product-title">{quickMode === "barcode" ? "Snel product toevoegen" : "Vrij kassa-item toevoegen"}</h2>
                {quickBarcode ? <code>{quickBarcode}</code> : <p className="muted">Geen barcode nodig. Er wordt automatisch een interne code aangemaakt.</p>}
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

              <div className="pos-amount-grid pos-amount-grid--compact">
                {QUICK_AMOUNTS.map((amount) => (
                  <button key={amount} className="pos-amount-chip" type="button" onClick={() => setQuickPrice(String(amount).replace(".", ","))}>
                    {euro(amount)}
                  </button>
                ))}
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
