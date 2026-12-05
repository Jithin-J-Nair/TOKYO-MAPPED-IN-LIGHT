import { notFound } from "next/navigation";
import { getContent, isLang, type Lang } from "@/content";
import { ConciergePanel } from "@/ui/ConciergePanel";
import { Section } from "@/ui/Section";

type Props = { params: Promise<{ lang: string }> };

export default async function ConciergePage({ params }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  const content = getContent(lang);

  return (
    <main className="concierge-page">
      <Section id="concierge" eyebrow={content.act4.tag} title={content.act4.title}>
        <p>{content.act4.body}</p>
        <ConciergePanel lang={lang} content={content} fullScreen />
      </Section>
    </main>
  );
}
