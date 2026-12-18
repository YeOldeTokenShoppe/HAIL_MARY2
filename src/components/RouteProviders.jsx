"use client";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

const Providers = dynamic(() => import("./Providers"));

export default function RouteProviders({ children }) {
  const pathname = usePathname();
  // The standalone UI demonstration has no accounts, connections or secrets.
  // Every existing route retains the original provider stack.
  if (pathname === "/sanctuary" || pathname === "/sanctuary/") return children;
  // THE CARD PAGE (2026-12-18): /rcana-print draws one card, for the renderer and for the live card in the table's lightbox. It uses no
  // accounts or wallets, and the wallet provider's themed wrapper painted a box behind the live card a second after it loaded.
  if (pathname === "/rcana-print" || pathname === "/rcana-print/") return children;
  return <Providers>{children}</Providers>;
}
