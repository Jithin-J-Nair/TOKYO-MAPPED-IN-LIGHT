import { notFound } from "next/navigation";
import { getContent, isLang, type Lang } from "@/content";
import { Journey } from "@/ui/Journey";

type Props = { params: Promise<{ lang: string }> };

export default async function JourneyPage({ params }: Props) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw as Lang;
  const content = getContent(lang);
  return <Journey lang={lang} content={content} />;
}
