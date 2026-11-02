"use client";

import { useEffect, useRef } from "react";

export default function PrintReceiptButton() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;

    const url = new URL(window.location.href);
    if (url.searchParams.get("print") !== "1") return;

    started.current = true;

    // Remove the one-shot flag before printing. Refreshing the receipt later
    // will therefore not cause an unexpected second print.
    url.searchParams.delete("print");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);

    const timer = window.setTimeout(() => {
      window.print();
    }, 450);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <button className="btn" type="button" onClick={() => window.print()}>
      Bon opnieuw afdrukken
    </button>
  );
}
