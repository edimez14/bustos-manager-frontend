import { AxeAudit } from "../components/qa/axe-audit";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gestor | Bustos Abogados",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const audit = process.env.NODE_ENV !== "production" && process.env.BUSTOS_QA_AXE === "1";
  return <html lang="es"><body>{children}{audit && <AxeAudit />}</body></html>;
}
