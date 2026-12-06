/**
 * Allowlisted public exits / gates only.
 * Match by source Opening name (public place words) or by Opening/Facility id
 * when the source string contains a brand or line name.
 */

/** @typedef {{ id: string, labelJa: string, labelEn: string, match?: { names?: string[], openingIds?: string[], facilityIds?: string[] } }} ExitDef */

/** @type {ExitDef[]} */
export const EXITS = [
  {
    id: "maru-central-g",
    labelJa: "丸の内中央口",
    labelEn: "Marunouchi Central",
    match: { facilityIds: ["8157a4738dae4025bb1f4237c5a2d8e6"] },
  },
  {
    id: "maru-ug-central",
    labelJa: "丸の内地下中央口",
    labelEn: "Marunouchi Underground Central",
    match: { openingIds: ["3b0aba7660f6453f917e9e8873a319e4"], names: ["丸の内地下中央口"] },
  },
  {
    id: "maru-ug-north",
    labelJa: "丸の内地下北口",
    labelEn: "Marunouchi Underground North",
    match: { openingIds: ["b7447fe04efe469588161611cbe277a8"], names: ["丸の内地下北口"] },
  },
  {
    id: "maru-ug-south",
    labelJa: "丸の内地下南口",
    labelEn: "Marunouchi Underground South",
    match: { openingIds: ["ddf00111acd34df39e9e1f20774daa52"], names: ["丸の内地下南口"] },
  },
  {
    id: "yaesu-north",
    labelJa: "八重洲北口",
    labelEn: "Yaesu North",
    match: { openingIds: ["027ab46da0c34372988c3d4bd9b84018"], names: ["八重洲北口"] },
  },
  {
    id: "yaesu-south",
    labelJa: "八重洲南口",
    labelEn: "Yaesu South",
    match: {
      openingIds: [
        "dc877ab25d20402991fb0d7ce00f6fd6",
        "21b49ee90e6f4926be17868a5b8ebf5c",
      ],
      names: ["八重洲南口"],
    },
  },
  {
    id: "yaesu-ug-central",
    labelJa: "八重洲地下中央口",
    labelEn: "Yaesu Underground Central",
    match: { openingIds: ["aead7e9d8c28485188aa16c4b3fb914e"], names: ["八重洲地下中央口"] },
  },
  {
    id: "nihonbashi",
    labelJa: "日本橋口",
    labelEn: "Nihonbashi",
    match: {
      openingIds: [
        "64238d7b956e4e8cba3c253bc6d1b719",
        "1e85028eac8545c0b971c0a256f343dd",
      ],
      names: ["日本橋口"],
      facilityIds: ["022b514dfa534f0ba0ef1c3d07d77ea4"],
    },
  },
  {
    id: "shinkansen-nihonbashi",
    labelJa: "新幹線改札（日本橋口）",
    labelEn: "Shinkansen gates (Nihonbashi side)",
    // Match by source Opening id only — source name contains line names.
    match: { openingIds: ["39f6f667fa2244f7b80fa2b36daf8cc2"] },
  },
  {
    id: "b1-north",
    labelJa: "地下北口",
    labelEn: "B1 North gate",
    match: { openingIds: ["fe12a993c55e481fa358bffa202d8735"] },
  },
  {
    id: "b1-southwest-w",
    labelJa: "地下南西口（丸の内側）",
    labelEn: "B1 South-west gate (Marunouchi side)",
    match: { openingIds: ["a7456fe2a5bb4bf7ad96e9932d0a44f8"] },
  },
  {
    id: "b1-southwest-e",
    labelJa: "地下南西口（八重洲側）",
    labelEn: "B1 South-west gate (Yaesu side)",
    match: { openingIds: ["9540a98f42e2443bb0c437a783a0636a"] },
  },
];

/** Route storyboard endpoints (exit ids). */
export const ROUTE_A = { from: "yaesu-north", to: "maru-ug-central", metres: 366 };
export const ROUTE_B = {
  from: "maru-ug-central",
  to: "shinkansen-nihonbashi",
  metres: 434,
};

/**
 * @param {{ id?: string, name?: string | null }} props
 * @param {'opening' | 'facility'} kind
 */
export function matchExit(props, kind) {
  for (const exit of EXITS) {
    const m = exit.match || {};
    if (kind === "opening") {
      if (m.openingIds?.includes(props.id || "")) return exit;
      if (props.name && m.names?.includes(props.name)) return exit;
    }
    if (kind === "facility") {
      if (m.facilityIds?.includes(props.id || "")) return exit;
    }
  }
  return null;
}
