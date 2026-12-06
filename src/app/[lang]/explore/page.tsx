import { notFound } from "next/navigation";
import { getContent, isLang, type Lang } from "@/content";
import { TransitionLink } from "@/ui/TransitionLink";

type Props = { params: Promise<{ lang: string }> };

export default async function ExplorePage({ params }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  const content = getContent(lang);
  return (
    <main className="work-page">
      <h1>{content.nav.concierge}</h1>
      <p>
        {lang === "ja"
          ? "探索モードは次のマイルストーンで接続します。レベル選択と経路探索が入ります。"
          : "Explore mode lands in a later milestone: level picker and pathfinding."}
      </p>
      <TransitionLink href={`/${lang}`}>{content.nav.journey}</TransitionLink>
    </main>
  );
}
