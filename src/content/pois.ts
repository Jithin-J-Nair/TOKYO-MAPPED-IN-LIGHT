import { LANDMARKS } from "@/geo/landmarks";
import type { Poi } from "./types";

/**
 * Verified Tokyo landmarks used by the concierge and map pins.
 * Hours/prices/ratings are intentionally omitted — only geographic facts.
 * `floor` is unused for outdoor landmarks (kept 0 for type compatibility).
 */
export const POIS: Poi[] = LANDMARKS.map((lm) => ({
  id: lm.id,
  nameJa: lm.nameJa,
  nameEn: lm.nameEn,
  category: lm.category === "shop" ? "shop" : lm.category,
  floor: 0,
  hours: "Hours not verified — check official sources",
  tags: lm.tags,
  descJa: lm.descJa,
  descEn: lm.descEn,
  position: [lm.x, lm.z],
}));
