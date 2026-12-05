import type { Content } from "./types";

export const en: Content = {
  meta: {
    title: "光で描く東京 — Tokyo, Mapped in Light | Lumen Atlas",
    description:
      'A personal WebGL concept piece by Jithin J Nair exploring "Starting with maps, we turn experiences into lasting value" through a city of light, a living map and an AI concierge.',
  },
  nav: {
    journey: "Journey",
    concierge: "Concierge",
    work: "Work",
    skip: "Skip the experience",
  },
  preloader: {
    purpose: "地図を起点に、体験を価値へ。",
    purposeEn: "Starting with maps, we turn experiences into lasting value.",
    soundHint: "Sound ON for the full experience / サウンドONで体験",
  },
  hero: {
    title: "光で描く東京",
    titleAlt: "Tokyo, Mapped in Light",
    sub: "A map is more than a place on a screen. It changes how people move, and what they experience.",
    small: "A personal WebGL concept piece by Jithin J Nair · Lumen Atlas",
    scroll: "SCROLL / スクロール",
  },
  act1: {
    title: "The map as the starting point.",
    body: "Image pins, instantly switchable layers, buses and ships gliding across the map. One map for tourism and for facility guides.",
    tag: "Atlas Layers (アトラスレイヤーズ)",
    layers: { tourism: "Tourism", transit: "Transit", shops: "Shops" },
  },
  act2: {
    title: "Intelligence for every venue.",
    body: 'From "you are here" to where you want to be, across floors, in a 3D digital twin.',
    tag: "Twin Guide (ツインガイド)",
    here: "現在地 / You are here",
    workRef: "Concept study: mixed-use digital floor guide (fictional venue).",
  },
  act3: {
    title: "Turning visitors into explorers.",
    body: "Stamp rallies that move people through a city, and live mobility on the same map.",
    tags: "Path Rally (パスラリー) · Locus Track (ローカストラック)",
    qzss: "UPDATE 5s · ±1m (QZSS Michibiki, illustrative spec)",
  },
  act4: {
    title: "Talk to the map.",
    body: "A concierge demo that answers from map data, not guesswork. (Sample data.)",
    tag: "Lumen Concierge · Atlas Layers MCP",
    demoMode: "Demo mode — answers from sample data",
    howItWorks: "How this works: answers are grounded only in the provided POI list.",
    howBody:
      "Atlas Layers MCP grounds LLM answers in registered POI data. This demo uses fictional venue data.",
    placeholder: "Ask about a place or experience…",
    send: "Send",
    prompts: [
      "Where can kids play on a rainy day?",
      "Where can I get coffee near the east exit?",
      "Where is the best night view?",
      "Plan a 90-minute visit for a first-timer.",
    ],
  },
  finale: {
    title: "From a single point of light.",
    body: "A map that began as a single point of light, becoming experiences for people.",
    workHeading: "Selected concept studies",
    aboutHeading: "About this concept",
    about:
      "I built this as a personal WebGL concept piece to show how maps, motion and AI can meet in the browser. It was designed and engineered by directing AI coding agents, with every scene, shader and sound generated in code. — Jithin J Nair",
    credits:
      "Concept & build by Jithin J Nair · AI Product Engineer · jithinnairjp@gmail.com · github.com/Jithin-J-Nair",
  },
  footer: {
    disclaimer:
      "Personal WebGL concept piece by Jithin J Nair under the fictional studio name Lumen Atlas. Venue data in the concierge is fictional. Not a commercial product.",
    reduceMotion: "Reduce motion",
    sound: "Sound",
    author: "Personal WebGL concept by Jithin J Nair · Lumen Atlas (ルーメンアトラス)",
  },
  staticFallback: {
    title: "Tokyo, Mapped in Light",
    body: "WebGL is unavailable in this environment. Read the journey summary below.",
  },
};
