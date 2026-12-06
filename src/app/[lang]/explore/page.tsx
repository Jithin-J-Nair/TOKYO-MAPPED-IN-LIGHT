import { notFound } from "next/navigation";
import { getContent, isLang, type Lang } from "@/content";
import { ExplorePanel } from "@/ui/ExplorePanel";

type Props = { params: Promise<{ lang: string }> };

export default async function ExplorePage({ params }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  getContent(lang);
  return (
    <main className="explore-page">
      <ExplorePanel lang={lang} />
    </main>
  );
}
