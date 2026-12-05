import { project } from "./projection";

export type Landmark = {
  id: string;
  nameJa: string;
  nameEn: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
  /** Approximate structural height in meters (public figures / OSM). */
  heightM: number;
  category: "transit" | "view" | "shop" | "art" | "info";
  /** Short verified description — no invented hours/prices. */
  descJa: string;
  descEn: string;
  tags: string[];
  /** Wikimedia / public reference URL when available. */
  sourceUrl?: string;
};

function L(
  id: string,
  nameJa: string,
  nameEn: string,
  lat: number,
  lon: number,
  heightM: number,
  category: Landmark["category"],
  descJa: string,
  descEn: string,
  tags: string[],
  sourceUrl?: string,
): Landmark {
  const { x, z } = project(lat, lon);
  return {
    id,
    nameJa,
    nameEn,
    lat,
    lon,
    x,
    z,
    heightM,
    category,
    descJa,
    descEn,
    tags,
    sourceUrl,
  };
}

/** Verified public landmarks with WGS84 coordinates. */
export const LANDMARKS: Landmark[] = [
  L(
    "tokyo-station",
    "東京駅",
    "Tokyo Station",
    35.681236,
    139.767125,
    50,
    "transit",
    "丸の内口の赤レンガ駅舎で知られるJRの中央ターミナル。",
    "JR’s central terminal, known for the Marunouchi red-brick facade.",
    ["transit", "first-timer", "photo"],
    "https://www.openstreetmap.org/way/159171972",
  ),
  L(
    "tokyo-tower",
    "東京タワー",
    "Tokyo Tower",
    35.658581,
    139.745433,
    333,
    "view",
    "芝公園にある高さ333mの電波塔。夜景の象徴。",
    "333 m communications tower in Shiba Park — a night-view icon.",
    ["night", "view", "photo"],
    "https://www.openstreetmap.org/way/25173706",
  ),
  L(
    "tokyo-skytree",
    "東京スカイツリー",
    "Tokyo Skytree",
    35.710063,
    139.8107,
    634,
    "view",
    "墨田区の高さ634mの電波塔。東側のランドマーク。",
    "634 m tower in Sumida — eastern Tokyo’s skyline marker.",
    ["night", "view", "photo"],
    "https://www.openstreetmap.org/way/160270109",
  ),
  L(
    "shibuya-crossing",
    "渋谷スクランブル交差点",
    "Shibuya Crossing",
    35.6595,
    139.7005,
    8,
    "transit",
    "世界的に有名なスクランブル交差点。渋谷駅前。",
    "World-famous scramble crossing in front of Shibuya Station.",
    ["transit", "photo", "first-timer"],
    "https://www.openstreetmap.org/node/1524150085",
  ),
  L(
    "shinjuku-station",
    "新宿駅",
    "Shinjuku Station",
    35.689611,
    139.700556,
    40,
    "transit",
    "世界有数の利用者数を持つ巨大ターミナル。",
    "One of the world’s busiest railway terminals.",
    ["transit", "first-timer"],
    "https://www.openstreetmap.org/way/43907500",
  ),
  L(
    "ginza",
    "銀座",
    "Ginza",
    35.671664,
    139.765015,
    30,
    "shop",
    "高級店とギャラリーが集まる中央区の街区。",
    "Shopping and gallery district in Chuo Ward.",
    ["shop", "walk", "night"],
    "https://www.openstreetmap.org/relation/1759057",
  ),
  L(
    "akihabara",
    "秋葉原",
    "Akihabara",
    35.698383,
    139.773128,
    25,
    "shop",
    "家電・オタク文化の拠点として知られる地区。",
    "District known for electronics and otaku culture.",
    ["shop", "transit"],
    "https://www.openstreetmap.org/node/1846682042",
  ),
  L(
    "asakusa",
    "浅草・浅草寺",
    "Asakusa / Sensō-ji",
    35.714765,
    139.796655,
    28,
    "art",
    "雷門と浅草寺で知られる下町の観光地。",
    "Shitamachi district known for Kaminarimon and Sensō-ji.",
    ["art", "photo", "first-timer", "family"],
    "https://www.openstreetmap.org/way/159237008",
  ),
  L(
    "roppongi-hills",
    "六本木ヒルズ",
    "Roppongi Hills",
    35.660462,
    139.729233,
    238,
    "view",
    "森タワーを中心とした複合施設。展望台あり。",
    "Mixed-use complex centered on Mori Tower, with an observatory.",
    ["view", "night", "art"],
    "https://www.openstreetmap.org/way/23698036",
  ),
  L(
    "meiji-shrine",
    "明治神宮",
    "Meiji Shrine",
    35.676397,
    139.699325,
    15,
    "art",
    "原宿に隣接する森に囲まれた神社。",
    "Forest shrine adjacent to Harajuku.",
    ["art", "quiet", "walk"],
    "https://www.openstreetmap.org/way/23785547",
  ),
  L(
    "imperial-palace",
    "皇居",
    "Imperial Palace",
    35.685175,
    139.7528,
    20,
    "view",
    "千代田区の皇居と東御苑周辺。",
    "Imperial Palace and East Gardens in Chiyoda.",
    ["view", "walk", "quiet"],
    "https://www.openstreetmap.org/relation/1765785",
  ),
  L(
    "odaiba",
    "お台場 / レインボーブリッジ",
    "Odaiba / Rainbow Bridge",
    35.636998,
    139.776566,
    50,
    "view",
    "東京湾岸の人工島エリアとレインボーブリッジ。",
    "Tokyo Bay waterfront island area and Rainbow Bridge.",
    ["view", "bay", "night", "family"],
    "https://www.openstreetmap.org/way/23410185",
  ),
];

export function landmarkById(id: string): Landmark | undefined {
  return LANDMARKS.find((l) => l.id === id);
}
