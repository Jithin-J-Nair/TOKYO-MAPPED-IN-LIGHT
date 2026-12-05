import type { Content } from "./types";

export const ja: Content = {
  meta: {
    title: "光で描く東京 — Tokyo, Mapped in Light | An unofficial concept for Lumen Atlas",
    description:
      "ルーメンアトラスのパーパス「地図を起点に、体験を価値へ。」を、光の都市・動く地図・AIコンシェルジュで表現した非公式のコンセプトサイトです。",
  },
  nav: {
    journey: "体験",
    concierge: "コンシェルジュ",
    work: "実績",
    skip: "体験をスキップ",
  },
  preloader: {
    purpose: "地図を起点に、体験を価値へ。",
    purposeEn: "Starting with maps, we turn experiences into lasting value.",
    soundHint: "サウンドONで体験 / Sound ON for the full experience",
  },
  hero: {
    title: "光で描く東京",
    titleAlt: "Tokyo, Mapped in Light",
    sub: "地図は、場所を示すだけのものではない。人の動きを変え、体験を変える。",
    small: "An unofficial concept inspired by Lumen Atlas",
    scroll: "スクロール / SCROLL",
  },
  act1: {
    title: "地図を、体験の出発点へ。",
    body: "画像ピン、瞬時に切り替わるレイヤー、地図の上を走るバスや船。観光にも施設案内にも、ひとつの地図で。",
    tag: "Atlas Layers（アトラスレイヤーズ）",
    layers: { tourism: "観光", transit: "交通", shops: "店舗" },
  },
  act2: {
    title: "施設案内に、未来の知性を。",
    body: "フロアを越えて、現在地から目的地まで。3Dデジタルツインで、館内の移動をもっと直感的に。",
    tag: "Twin Guide（ツインガイド）",
    here: "現在地 / You are here",
    workRef: "参考実績：六本木ヒルズ デジタルフロアガイド（森ビル、2023）",
  },
  act3: {
    title: "訪れる人を、巡る人へ。",
    body: "スタンプラリーで街を巡り、移動の「いま」を地図の上に。",
    tags: "Path Rally（パスラリー） · Locus Track（ローカストラック）",
    qzss: "UPDATE 5s · ±1m（QZSSみちびき、製品仕様の記載）",
  },
  act4: {
    title: "地図に、話しかける。",
    body: "地図データに基づいて答えるAIコンシェルジュのデモです。（サンプルデータ使用）",
    tag: "Inspired by Lumen Concierge（ルーメンコンシェルジュ） and Atlas Layers MCP",
    demoMode: "デモモード：サンプルデータで回答",
    howItWorks:
      "仕組み：提供されたPOIリストだけを根拠に答えます（POI groundingの概念デモ）。",
    howBody:
      "実際の Atlas Layers MCP は登録済みPOIデータでLLMの回答を接地します。ここは架空の会場データによるデモです。",
    placeholder: "場所や体験について聞く…",
    send: "送信",
    prompts: [
      "雨の日に子どもと楽しめる場所は？",
      "東口付近でコーヒーが飲める場所は？",
      "夜景が一番きれいな場所は？",
      "初めての人向けに90分の回り方を教えて",
    ],
  },
  finale: {
    title: "六本木、37階から。",
    body: "光の点から始まった地図は、人の体験へとつながっていく。",
    workHeading: "lumen-atlas.example に掲載の選定実績",
    aboutHeading: "このコンセプトについて",
    about:
      "「ルーメンアトラスのパーパスをブラウザ上でどう表現できるかを示すために制作しました。AIコーディングエージェントを指揮して設計・実装し、シーン・シェーダー・サウンドはすべてコードで生成しています。— ジティン・J・ナイル」",
    // [PLACEHOLDER: confirm katakana spelling of name with Jithin]
    credits:
      "Concept & build by Jithin J Nair · AI Product Engineer · jithinnairjp@gmail.com · github.com/Jithin-J-Nair",
  },
  footer: {
    disclaimer:
      "本サイトは応募者が制作した非公式のコンセプトデモであり、ルーメンアトラスとは関係ありません。各製品名は各社に帰属し、説明目的でのみ記載しています。掲載の取引先名はlumen-atlas.exampleの公開情報に基づきます。コンシェルジュのデータは架空のものです。",
    reduceMotion: "モーションを減らす",
    sound: "サウンド",
    author: "Unofficial concept demo built by a candidate. Not affiliated with Lumen Atlas",
  },
  staticFallback: {
    title: "光で描く東京",
    body: "お使いの環境ではWebGLを表示できません。下のテキストで体験の要約をお読みください。",
  },
};
