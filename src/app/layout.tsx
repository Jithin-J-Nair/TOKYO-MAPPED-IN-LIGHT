import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://github.com/Jithin-J-Nair/TOKYO-MAPPED-IN-LIGHT"),
  title: "Tokyo Station — Indoor Wayfinding",
  description: "A layered 3D indoor map of Tokyo Station built from supplied JR station GIS geometry.",
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ja" suppressHydrationWarning><body>{children}</body></html>;
}
