import { notFound } from "next/navigation";
import { isLang } from "@/content";
import { StationExperience } from "@/ui/StationExperience";

type Props = { params: Promise<{ lang: string }> };

export default async function StationPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return <StationExperience lang={lang} />;
}
