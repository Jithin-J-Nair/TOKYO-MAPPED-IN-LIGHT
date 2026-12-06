const SPACE_KIND = {
  B001: "shop",
  B005: "tickets",
  B006: "info",
  B007: "toilet",
  B008: "toilet",
  B014: "toilet",
  B016: "room",
  B019: "room",
  B021: "stairs",
  B022: "elevator",
  B023: "escalator",
  B025: "slope",
  B029: "walkway",
};

const FACILITY_KIND = {
  F001: "toilet",
  F002: "toilet",
  F008: "toilet",
  F011: "stairs",
  F012: "elevator",
  F013: "escalator",
  F014: "slope",
};

export function kindFromSpaceCategory(cat) {
  return SPACE_KIND[cat] || "room";
}

export function kindFromFacilityCategory(cat) {
  return FACILITY_KIND[cat] || null;
}

/** Map folder level name → ordinal. */
export function ordinalFromFolder(levelFolder) {
  if (levelFolder === "B1") return -1;
  if (levelFolder === "0") return 0;
  if (levelFolder === "1") return 1;
  const n = Number(levelFolder);
  return Number.isFinite(n) ? n : 0;
}

/** Display level id used in output. */
export function displayLevel(ordinal) {
  if (ordinal === -1) return "B1";
  if (ordinal === 0 || ordinal === 1) return "G";
  if (ordinal === -0.5 || ordinal === 0.5 || ordinal === 1.5 || ordinal === -1.5) {
    return `L${ordinal}`;
  }
  return `L${ordinal}`;
}
