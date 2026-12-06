import type { Content } from "./types";

export const ja: Content = {
  meta: {
    title: "東京駅 / Tokyo Station — Lumen Atlas",
    description:
      "国土交通省の屋内地図オープンデータをもとに、東京駅の夜間ウェイファインディングを光で描くWebGL体験です。",
  },
  nav: {
    journey: "体験",
    concierge: "探索",
    work: "について",
    skip: "体験をスキップ",
  },
  preloader: {
    purpose: "東京駅を、光で読む。",
    purposeEn: "Finding your way through Tokyo Station in light.",
    soundHint: "サウンドは任意です",
  },
  hero: {
    title: "東京駅",
    titleAlt: "Tokyo Station",
    sub: "平らな図が、透ける床へと立ち上がる。一本の赤い線が、出口へ導く。",
    small: "Lumen Atlas · 屋内地図オープンデータに基づく個人制作",
    scroll: "スクロール / SCROLL",
  },
  act1: {
    title: "平面から、立体へ。",
    body: "地上と地下の輪郭が重なり、駅の奥行きが見えてくる。",
    tag: "Plan → Tilt",
    layers: { tourism: "出口", transit: "動線", shops: "設備" },
  },
  act2: {
    title: "八重洲北口から、丸の内地下中央口へ。",
    body: "駅を横断し、一層下りる。歩くルートは開データに基づきます。",
    tag: "Route A",
    here: "現在地",
    workRef: "改札やホームはモデル化していません。",
  },
  act3: {
    title: "次は新幹線へ。",
    body: "地下中央から、日本橋側の新幹線改札へ。",
    tags: "Bridge",
    qzss: "歩行ルートは2020–21年の開データに基づきます。",
  },
  act4: {
    title: "エスカレーターで地上へ。",
    body: "段差を上がり、新幹線改札（日本橋口）へ。",
    tag: "Route B",
    demoMode: "",
    howItWorks: "",
    howBody: "",
    placeholder: "",
    send: "",
    prompts: [],
  },
  finale: {
    title: "光の一点から。",
    body: "駅全体がインクの中に浮かぶ。探索モードで別の出口も試せます。",
    workHeading: "",
    aboutHeading: "この体験について",
    about:
      "地図データ: 国土交通省「東京駅周辺屋内地図オープンデータ」(令和2年度更新版)。加工・簡略化済み。公式案内ではありません。",
    credits: "Concept & build by Lumen Atlas",
  },
  footer: {
    disclaimer:
      "Map data: 国土交通省「東京駅周辺屋内地図オープンデータ」(令和2年度更新版) / MLIT Tokyo Station indoor map open data — https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2 — 政府標準利用規約 (CC BY 4.0 compatible). Processed and simplified; not an official guide.",
    reduceMotion: "モーションを減らす",
    sound: "サウンド",
    author: "Lumen Atlas · Tokyo Station indoor wayfinding concept",
  },
  staticFallback: {
    title: "東京駅",
    body: "WebGLを表示できない環境です。下のテキストで体験の要約をお読みください。",
  },
};
