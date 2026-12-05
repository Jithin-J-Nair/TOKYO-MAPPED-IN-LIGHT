import type { Content } from "./types";

export const ja: Content = {
  meta: {
    title: "光で描く東京 — Tokyo, Mapped in Light | Lumen Atlas",
    description:
      "OpenStreetMapの実座標に基づく東京を、光の都市・動く地図・AIコンシェルジュで描く、ジティン・J・ナイルによる個人制作のWebGLコンセプト作品です（ルーメンアトラス）。",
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
    sub: "実際の緯度経度から立ち上がる都市。渋谷、新宿、東京駅——光がその関係を描き出す。",
    small: "ジティン・J・ナイルによる個人制作のWebGLコンセプト · ルーメンアトラス",
    scroll: "スクロール / SCROLL",
  },
  act1: {
    title: "実在の東京を、体験の出発点へ。",
    body: "OpenStreetMapの建物フットプリントと確認済みランドマーク。レイヤーを切り替え、街の光のネットワークを読む。",
    tag: "Atlas Layers（アトラスレイヤーズ）",
    layers: { tourism: "観光", transit: "交通", shops: "店舗・地区" },
  },
  act2: {
    title: "場所の知性を、空間へ。",
    body: "六本木ヒルズ周辺を軸に、現在地から目的地までの空間関係を3Dで読み解く。",
    tag: "Twin Guide（ツインガイド）",
    here: "現在地 / You are here",
    workRef: "コンセプトスタディ：実座標に根ざした都市デジタルツイン。",
  },
  act3: {
    title: "訪れる人を、巡る人へ。",
    body: "渋谷から新宿、明治神宮へ——検証済み地点をつなぐ光の航路（道路中心線の再現ではありません）。",
    tags: "Path Rally（パスラリー） · Locus Track（ローカストラック）",
    qzss: "航路はランドマーク間の様式化された弧 · 実測道路ではありません",
  },
  act4: {
    title: "地図に、話しかける。",
    body: "確認済みの東京ランドマークだけを根拠に答えるAIコンシェルジュ。（営業時間・料金は未検証）",
    tag: "Lumen Concierge · Atlas Layers MCP",
    demoMode: "デモモード：検証済みランドマークデータで回答",
    howItWorks:
      "仕組み：提供されたランドマークリストだけを根拠に答えます。存在しない店や時間は作りません。",
    howBody:
      "回答は公開地図由来の座標と説明に接地します。時間・料金・評価は公式情報で確認してください。",
    placeholder: "場所や体験について聞く…",
    send: "送信",
    prompts: [
      "初めての人に渋谷と新宿の回り方を教えて",
      "夜景が見られる場所は？",
      "浅草とスカイツリーの関係は？",
      "静かに過ごせる場所は？",
    ],
  },
  finale: {
    title: "光の一点から。",
    body: "一点の光から立ち上がった地図が、実在の東京の関係性を伝える体験になる。",
    workHeading: "選定コンセプトスタディ",
    aboutHeading: "このコンセプトについて",
    about:
      "「地図・モーション・AIがブラウザ上でどう出会い得るかを示す個人制作のWebGLコンセプトです。建物データはOpenStreetMap（ODbL）由来。— ジティン・J・ナイル」",
    credits:
      "Concept & build by Jithin J Nair · AI Product Engineer · jithinnairjp@gmail.com · github.com/Jithin-J-Nair",
  },
  footer: {
    disclaimer:
      "本サイトはジティン・J・ナイルが架空のスタジオ名ルーメンアトラスのもと制作した個人のWebGLコンセプト作品です。建物データ © OpenStreetMap contributors（ODbL）。コンシェルジュは検証済みランドマークのみを根拠とし、営業時間等は未検証です。商用製品ではありません。",
    reduceMotion: "モーションを減らす",
    sound: "サウンド",
    author: "Personal WebGL concept by Jithin J Nair · Lumen Atlas（ルーメンアトラス） · © OpenStreetMap contributors",
  },
  staticFallback: {
    title: "光で描く東京",
    body: "お使いの環境ではWebGLを表示できません。下のテキストで体験の要約をお読みください。",
  },
};
