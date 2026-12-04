"use client";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

const Providers = dynamic(() => import("./Providers"));

export default function RouteProviders({ children }) {
  const pathname = usePathname();
  // The standalone UI demonstration has no accounts, connections or secrets.
  // Every existing route retains the original provider stack.
  if (pathname === "/sanctuary" || pathname === "/sanctuary/") return children;
  return <Providers>{children}</Providers>;
}
