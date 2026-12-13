import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Literata, Noto_Sans_Javanese, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], weight: ["500", "600", "700"] });
const literata = Literata({ variable: "--font-literata", subsets: ["latin"] });
const jawa = Noto_Sans_Javanese({ variable: "--font-noto-jawa", subsets: ["javanese"], weight: ["700"] });

export const metadata: Metadata = {
  title: "Cersil Generator - Penempa Cerita Silat",
  description: "Ubah ide menjadi novel cerita silat Indonesia: dunia persilatan, perguruan, tokoh, kerangka bab, dan naskah.",
};

export const viewport: Viewport = { themeColor: "#f3ebdd" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} ${cormorant.variable} ${literata.variable} ${jawa.variable} antialiased`}>
      <body>
        <AppShell>{children}</AppShell>
        <Script src="/sakuga/core.js" strategy="afterInteractive" />
        <Script src="/sakuga/strike.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
