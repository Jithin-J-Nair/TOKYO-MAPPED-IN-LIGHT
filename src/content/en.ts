import type { Content } from "./types";

export const en: Content = {
  meta: {
    title: "光で描く東京 — Tokyo, Mapped in Light | An unofficial concept for Lumen Atlas",
    description:
      'An unofficial interactive concept exploring Lumen Atlas\'s purpose, "Starting with maps, we turn experiences into lasting value", through a city of light, a living map and an AI concierge.',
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
    small: "An unofficial concept inspired by Lumen Atlas",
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
    workRef: "Real work reference: Roppongi Hills Digital Floor Guide (Mori Building, 2023).",
  },
  act3: {
    title: "Turning visitors into explorers.",
    body: "Stamp rallies that move people through a city, and live mobility on the same map.",
    tags: "Path Rally (パスラリー) · Locus Track (ローカストラック)",
    qzss: "UPDATE 5s · ±1m (QZSS Michibiki, company spec)",
  },
  act4: {
    title: "Talk to the map.",
    body: "A concierge demo that answers from map data, not guesswork. (Sample data.)",
    tag: "Inspired by Lumen Concierge (ルーメンコンシェルジュ) and Atlas Layers MCP",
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
    title: "From Roppongi, 37F.",
    body: "A map that began as a single point of light, becoming experiences for people.",
    workHeading: "Selected work listed on lumen-atlas.example",
    aboutHeading: "About this concept",
    about:
      "I built this concept to show how I would bring Lumen Atlas' purpose to life in the browser. It was designed and engineered by directing AI coding agents, with every scene, shader and sound generated in code. — Jithin J Nair",
    credits:
      "Concept & build by Jithin J Nair · AI Product Engineer · jithinnairjp@gmail.com · github.com/Jithin-J-Nair",
  },
  footer: {
    disclaimer:
      "Unofficial concept demo created by a job candidate. Not affiliated with, endorsed by, or produced for Lumen Atlas Product names (Atlas Layers, Lumen Concierge, Twin Guide, Path Rally, Locus Track) belong to their respective owners and are referenced descriptively. Client names are listed only as they appear on lumen-atlas.example. Venue data in the concierge is fictional.",
    reduceMotion: "Reduce motion",
    sound: "Sound",
    author: "Unofficial concept demo built by a candidate. Not affiliated with Lumen Atlas",
  },
  staticFallback: {
    title: "Tokyo, Mapped in Light",
    body: "WebGL is unavailable in this environment. Read the journey summary below.",
  },
};
