import { en } from "./en";
import { ja } from "./ja";
import type { Content, Lang } from "./types";

export type { Content, Lang, Poi, WorkItem } from "./types";
export { POIS } from "./pois";
export { WORK } from "./work";

export const LOCALES: Lang[] = ["ja", "en"];

export function getContent(lang: Lang): Content {
  return lang === "en" ? en : ja;
}

export function isLang(value: string): value is Lang {
  return value === "ja" || value === "en";
}
