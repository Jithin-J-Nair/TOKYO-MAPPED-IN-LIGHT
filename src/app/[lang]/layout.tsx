import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocumentLang } from "@/ui/DocumentLang";

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

export async function generateStaticParams() { return [{ lang: "ja" }, { lang: "en" }]; }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (lang !== "ja" && lang !== "en") return {};
  return {
    title: "Tokyo Station — Indoor Wayfinding",
    description: "A layered 3D indoor map of Tokyo Station built from supplied JR station GIS geometry.",
    alternates: { canonical: `/${lang}`, languages: { ja: "/ja", en: "/en" } },
    openGraph: { title: "Tokyo Station — Indoor Wayfinding", description: "Explore Tokyo Station's available indoor floor geometry in a layered 3D map.", locale: lang === "ja" ? "ja_JP" : "en_US", type: "website" }
  };
}

export default async function LangLayout({ children, params }: Props) {
  const { lang } = await params;
  if (lang !== "ja" && lang !== "en") notFound();
  return <div lang={lang} data-lang={lang}><DocumentLang lang={lang} />{children}</div>;
}
