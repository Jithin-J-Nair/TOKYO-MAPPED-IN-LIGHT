import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, isLang, type Lang } from "@/content";

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

export async function generateStaticParams() { return [{ lang: "ja" }, { lang: "en" }]; }

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: raw } = await params;
  if (!isLang(raw)) return {};
  const content = getContent(raw);
  return {
    title: "Tokyo Station — Indoor Wayfinding",
    description: "A layered 3D indoor map of Tokyo Station built from supplied JR station GIS geometry.",
    alternates: { canonical: `/${raw}`, languages: { ja: "/ja", en: "/en" } },
    openGraph: { title: "Tokyo Station — Indoor Wayfinding", description: content.meta.description, locale: raw === "ja" ? "ja_JP" : "en_US", type: "website" }
  };
}

export default async function LangLayout({ children, params }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  return <div lang={lang} data-lang={lang}>{children}</div>;
}
