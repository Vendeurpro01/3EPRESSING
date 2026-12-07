import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { ServiceWorker } from "@/components/ServiceWorker";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "3E Pressing — Commandez votre pressing à domicile",
  description:
    "Lavage, repassage, lavage + repassage à Ouagadougou. On vient chercher votre linge et on vous le ramène. Vous portez, nous prenons soin.",
  applicationName: "3E Pressing",
  appleWebApp: { capable: true, title: "3E Pressing", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#2b2a80",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
