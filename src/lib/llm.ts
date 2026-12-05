import { POIS } from "@/content/pois";
import type { Lang } from "@/content/types";

export type ConciergeResult = {
  answer: string;
  poiIds: string[];
  routeOrder: string[];
  mode: "mock" | "openai" | "anthropic";
};

const SYNONYMS: Record<string, string[]> = {
  coffee: ["coffee", "cafe", "珈琲", "コーヒー", "カフェ"],
  kids: ["kids", "children", "子ども", "子供", "キッズ", "family", "ファミリー"],
  rain: ["rain", "雨", "indoor", "屋内"],
  night: ["night", "夜", "夜景", "view", "展望"],
  east: ["east", "東口", "east exit"],
  first: ["first", "初めて", "first-timer", "90", "分"],
  tea: ["tea", "茶", "日本茶"],
  transit: ["bus", "駅", "transit", "metro", "バス"],
  quiet: ["quiet", "静か", "落ち着"],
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
      if (hay.includes(token.toLowerCase())) score += 1;
    }

    if (lang === "ja" && /夜景|展望/.test(query) && poi.category === "view") score += 4;
    if (lang === "en" && /night view|lookout/.test(q) && poi.category === "view") score += 4;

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
    : ["poi-welcome-court", "poi-east-gate", "poi-map-library"];

  const names = picked.map((id) => {
    const p = POIS.find((x) => x.id === id)!;
    return lang === "ja" ? p.nameJa : p.nameEn;
  });

  const answer =
    lang === "ja"
      ? `サンプルデータに基づくご案内です。おすすめは「${names.join("」「")}」です。地図上のピンが該当する場所を示しています。`
      : `Based on the sample venue data, I recommend ${names.join(", ")}. The pins on the map highlight those places.`;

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
      floor: p.floor,
      hours: p.hours,
      tags: p.tags,
      descJa: p.descJa,
      descEn: p.descEn,
    })),
  );
}
