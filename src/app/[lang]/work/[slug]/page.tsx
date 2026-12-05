import { notFound } from "next/navigation";
import { getContent, isLang, WORK, type Lang } from "@/content";
import { TransitionLink } from "@/ui/TransitionLink";

type Props = { params: Promise<{ lang: string; slug: string }> };

export function generateStaticParams() {
  const langs = ["ja", "en"];
  return langs.flatMap((lang) => WORK.map((w) => ({ lang, slug: w.slug })));
}

export default async function WorkPage({ params }: Props) {
  const { lang: raw, slug } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  const content = getContent(lang);
  const item = WORK.find((w) => w.slug === slug);
  if (!item) notFound();

  return (
    <main className="work-page">
      <p className="mono-label">
        {item.product} · {item.year}
      </p>
      <h1>{lang === "ja" ? item.titleJa : item.titleEn}</h1>
      <p className="work-list__meta">{item.client}</p>
      <p>{lang === "ja" ? item.summaryJa : item.summaryEn}</p>
      <p>
        <a href={item.url} target="_blank" rel="noreferrer">
          {item.url}
        </a>
      </p>
      <p className="site-footer__note">
        Listed on lumen-atlas.example. This concept is not affiliated.
      </p>
      <p>
        <TransitionLink href={`/${lang}`}>← {content.nav.journey}</TransitionLink>
      </p>
    </main>
  );
}
