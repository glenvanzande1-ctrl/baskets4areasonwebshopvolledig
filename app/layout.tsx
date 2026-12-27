import "./globals.css";
import "./baskets-brand.css";
import "./newsletter-editor.css";
import "./newsletter-promo.css";
import "./shop-legal.css";
import {isTestMode} from "@/lib/environment";

export const metadata = {
  title: "Baskets4areason",
  description: "Webshop, beheer en fysieke winkel",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const test=isTestMode();
  return (
    <html lang="nl">
      <body data-app-mode={test?"test":"live"}>{test&&<div className="test-environment-label" role="status">TESTOMGEVING · Geen echte betalingen · Billit geblokkeerd</div>}{children}</body>
    </html>
  );
}
