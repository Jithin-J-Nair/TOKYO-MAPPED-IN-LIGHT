import type { Content } from "./types";

export const ja: Content = {
  meta: {
    title: "光で描く東京 — Tokyo, Mapped in Light | Lumen Atlas",
    description:
      "「地図を起点に、体験を価値へ。」を、光の都市・動く地図・AIコンシェルジュで表現した、ジティン・J・ナイルによる個人制作のWebGLコンセプト作品です（ルーメンアトラス）。",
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
    small: "ジティン・J・ナイルによる個人制作のWebGLコンセプト · ルーメンアトラス",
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
    workRef: "コンセプトスタディ：複合施設のデジタルフロアガイド（架空の会場）。",
  },
  act3: {
    title: "訪れる人を、巡る人へ。",
    body: "スタンプラリーで街を巡り、移動の「いま」を地図の上に。",
    tags: "Path Rally（パスラリー） · Locus Track（ローカストラック）",
    qzss: "UPDATE 5s · ±1m（QZSSみちびき、説明用の仕様例）",
  },
  act4: {
    title: "地図に、話しかける。",
    body: "地図データに基づいて答えるAIコンシェルジュのデモです。（サンプルデータ使用）",
    tag: "Lumen Concierge · Atlas Layers MCP",
    demoMode: "デモモード：サンプルデータで回答",
    howItWorks:
      "仕組み：提供されたPOIリストだけを根拠に答えます（POI groundingの概念デモ）。",
    howBody:
      "Atlas Layers MCP は登録済みPOIデータでLLMの回答を接地します。ここは架空の会場データによるデモです。",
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
    title: "光の一点から。",
    body: "光の点から始まった地図は、人の体験へとつながっていく。",
    workHeading: "選定コンセプトスタディ",
    aboutHeading: "このコンセプトについて",
    about:
      "「地図・モーション・AIがブラウザ上でどう出会い得るかを示す個人制作のWebGLコンセプトです。AIコーディングエージェントを指揮して設計・実装し、シーン・シェーダー・サウンドはすべてコードで生成しています。— ジティン・J・ナイル」",
    credits:
      "Concept & build by Jithin J Nair · AI Product Engineer · jithinnairjp@gmail.com · github.com/Jithin-J-Nair",
  },
  footer: {
    disclaimer:
      "本サイトはジティン・J・ナイルが架空のスタジオ名ルーメンアトラスのもと制作した個人のWebGLコンセプト作品です。コンシェルジュのデータは架空のものです。商用製品ではありません。",
    reduceMotion: "モーションを減らす",
    sound: "サウンド",
    author: "Personal WebGL concept by Jithin J Nair · Lumen Atlas（ルーメンアトラス）",
  },
  staticFallback: {
    title: "光で描く東京",
    body: "お使いの環境ではWebGLを表示できません。下のテキストで体験の要約をお読みください。",
  },
};
