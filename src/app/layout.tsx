import type { Metadata } from "next";
import { Header } from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = { title: { default: "plaza. — marketplace", template: "%s · plaza." }, description: "Marketplace de demostración." };
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">Saltar al contenido</a>
        <Header />
        <main id="contenido" className="mx-auto min-h-[70vh] max-w-6xl px-4 py-6">{children}</main>
        <footer className="border-t border-ink/10 py-8 text-center text-sm text-muted">plaza. es un proyecto de demostración. No se realizan cobros ni envíos reales.</footer>
      </body>
    </html>
  );
}
