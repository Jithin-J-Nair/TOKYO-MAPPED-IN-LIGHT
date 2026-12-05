import { POIS } from "@/content/pois";
import type { Lang } from "@/content/types";

export type ConciergeResult = {
  answer: string;
  poiIds: string[];
  routeOrder: string[];
  mode: "mock" | "openai" | "anthropic";
};

const SYNONYMS: Record<string, string[]> = {
  night: ["night", "夜", "夜景", "view", "展望", "tower", "タワー"],
  transit: ["駅", "station", "transit", "metro", "crossing", "交差点", "terminal"],
  shop: ["shop", "買い物", "shopping", "銀座", "ginza", "秋葉原", "akihabara"],
  art: ["shrine", "神社", "temple", "寺", "asakusa", "浅草", "meiji", "明治"],
  view: ["view", "展望", "tower", "skytree", "スカイツリー", "odaiba", "お台場"],
  first: ["first", "初めて", "first-timer", "90", "分", "beginner"],
  photo: ["photo", "写真", "撮影"],
  walk: ["walk", "散策", "散歩"],
  quiet: ["quiet", "静か", "落ち着", "forest", "森"],
  family: ["family", "ファミリー", "kids", "子ども"],
};

function scorePoi(query: string, lang: Lang): { id: string; score: number }[] {
  const q = query.toLowerCase();
  return POIS.map((poi) => {
    let score = 0;
    const hay = [
      poi.nameJa,
      poi.nameEn,
      poi.descJa,
      poi.descEn,
      poi.category,
      ...poi.tags,
    ]
      .join(" ")
      .toLowerCase();

    for (const [key, words] of Object.entries(SYNONYMS)) {
      if (words.some((w) => q.includes(w.toLowerCase()))) {
        if (poi.tags.includes(key) || hay.includes(key)) score += 3;
        if (words.some((w) => hay.includes(w.toLowerCase()))) score += 2;
      }
    }

    for (const token of q.split(/[\s、。,.!?？]+/).filter(Boolean)) {
      if (token.length < 2) continue;
      if (hay.includes(token.toLowerCase())) score += 2;
    }

    if (lang === "ja" && /夜景|展望|タワー/.test(query) && poi.category === "view")
      score += 4;
    if (
      lang === "en" &&
      /night view|tower|skytree|lookout/.test(q) &&
      poi.category === "view"
    )
      score += 4;
    if (/渋谷|shibuya/.test(q) && poi.id.includes("shibuya")) score += 5;
    if (/新宿|shinjuku/.test(q) && poi.id.includes("shinjuku")) score += 5;
    if (/浅草|asakusa|senso/.test(q) && poi.id.includes("asakusa")) score += 5;

    return { id: poi.id, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function mockConcierge(query: string, lang: Lang): ConciergeResult {
  const ranked = scorePoi(query, lang);
  const top = ranked.slice(0, 3).map((r) => r.id);
  const picked = top.length
    ? top
    : ["tokyo-station", "shibuya-crossing", "tokyo-tower"];

  const names = picked.map((id) => {
    const p = POIS.find((x) => x.id === id)!;
    return lang === "ja" ? p.nameJa : p.nameEn;
  });

  const disclaimer =
    lang === "ja"
      ? "※場所の座標は公開地図データに基づく確認済み情報です。営業時間・料金・混雑は未検証のため、必ず公式情報を確認してください。"
      : "※ Coordinates are verified from public map data. Opening hours, prices, and crowd levels are not verified — always check official sources.";

  const answer =
    lang === "ja"
      ? `公開ランドマークデータに基づくご案内です。候補は「${names.join("」「")}」です。地図上のピンが実座標を示しています。${disclaimer}`
      : `Based on verified public landmarks, I suggest ${names.join(", ")}. Map pins mark real coordinates. ${disclaimer}`;

  return {
    answer,
    poiIds: picked,
    routeOrder: picked,
    mode: "mock",
  };
}

export function poiContextJson(): string {
  return JSON.stringify(
    POIS.map((p) => ({
      id: p.id,
      nameJa: p.nameJa,
      nameEn: p.nameEn,
      category: p.category,
      tags: p.tags,
      descJa: p.descJa,
      descEn: p.descEn,
      note: "Hours/prices/ratings are NOT verified. Do not invent them.",
    })),
  );
}
