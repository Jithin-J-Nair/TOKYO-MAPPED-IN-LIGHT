import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono, Noto_Sans_JP, Shippori_Mincho_B1 } from "next/font/google";
import "./globals.css";

const shippori = Shippori_Mincho_B1({
  subsets: ["latin"],
  weight: ["500", "800"],
  variable: "--font-shippori",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["300", "500", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tokyo-mapped-in-light.vercel.app"),
  title: "光で描く東京 — Tokyo, Mapped in Light | An unofficial concept for Lumen Atlas",
  description:
    'An unofficial interactive concept exploring Lumen Atlas\'s purpose, "Starting with maps, we turn experiences into lasting value".',
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ja"
      className={`${shippori.variable} ${interTight.variable} ${notoSansJp.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
