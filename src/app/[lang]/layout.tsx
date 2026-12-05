import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent, isLang, type Lang } from "@/content";
import { Experience } from "@/gl/Experience";
import { Chrome } from "@/ui/Chrome";
import { HtmlLang } from "@/ui/HtmlLang";

type Props = {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
};

export async function generateStaticParams() {
  return [{ lang: "ja" }, { lang: "en" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: raw } = await params;
  if (!isLang(raw)) return {};
  const content = getContent(raw);
  return {
    title: content.meta.title,
    description: content.meta.description,
    alternates: {
      canonical: `/${raw}`,
      languages: { ja: "/ja", en: "/en" },
    },
    openGraph: {
      title: content.meta.title,
      description: content.meta.description,
      locale: raw === "ja" ? "ja_JP" : "en_US",
      type: "website",
    },
  };
}

export default async function LangLayout({ children, params }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  const content = getContent(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: "Tokyo, Mapped in Light / 光で描く東京",
    author: {
      "@type": "Person",
      name: "Jithin J Nair",
      email: "jithinnairjp@gmail.com",
    },
    description: content.meta.description,
    inLanguage: [lang],
    creativeWorkStatus: "Unofficial concept demo",
  };

  return (
    <div data-lang={lang} lang={lang}>
      <HtmlLang lang={lang} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Experience />
      <Chrome lang={lang} content={content}>
        {children}
      </Chrome>
    </div>
  );
}
