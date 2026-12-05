import type { Content } from "./types";

export const en: Content = {
  meta: {
    title: "光で描く東京 — Tokyo, Mapped in Light | Lumen Atlas",
    description:
      "A personal WebGL concept by Jithin J Nair: real Tokyo geography from OpenStreetMap, a city of light, a living map, and an AI concierge grounded in verified landmarks.",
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
    sub: "A city raised from real coordinates. Shibuya, Shinjuku, Tokyo Station — light draws their true relationships.",
    small: "A personal WebGL concept piece by Jithin J Nair · Lumen Atlas",
    scroll: "SCROLL / スクロール",
  },
  act1: {
    title: "Real Tokyo as the starting point.",
    body: "OpenStreetMap building footprints and verified landmarks. Switch layers and read the city’s network of light.",
    tag: "Atlas Layers (アトラスレイヤーズ)",
    layers: { tourism: "Tourism", transit: "Transit", shops: "Districts" },
  },
  act2: {
    title: "Spatial intelligence, in place.",
    body: "Around Roppongi Hills, read the path from where you are to where you want to be in 3D space.",
    tag: "Twin Guide (ツインガイド)",
    here: "現在地 / You are here",
    workRef: "Concept study: a digital twin grounded in real coordinates.",
  },
  act3: {
    title: "Turning visitors into explorers.",
    body: "Shibuya to Shinjuku to Meiji Shrine — light trails between verified points (stylized arcs, not surveyed roads).",
    tags: "Path Rally (パスラリー) · Locus Track (ローカストラック)",
    qzss: "Routes are stylized landmark arcs · not surveyed road centerlines",
  },
  act4: {
    title: "Talk to the map.",
    body: "An AI concierge grounded only in verified Tokyo landmarks. (Hours and prices are not verified.)",
    tag: "Lumen Concierge · Atlas Layers MCP",
    demoMode: "Demo mode — answers from verified landmark data",
    howItWorks:
      "How this works: answers use only the provided landmark list. No invented shops or hours.",
    howBody:
      "Replies are grounded in public-map coordinates and short descriptions. Always confirm hours and prices via official sources.",
    placeholder: "Ask about a place or experience…",
    send: "Send",
    prompts: [
      "Plan a first-timer loop through Shibuya and Shinjuku",
      "Where can I see a night view?",
      "How are Asakusa and Skytree related?",
      "Where can I find a quieter place?",
    ],
  },
  finale: {
    title: "From a single point of light.",
    body: "A map that began as a point of light, becoming an experience of Tokyo’s real geography.",
    workHeading: "Selected concept studies",
    aboutHeading: "About this concept",
    about:
      "A personal WebGL concept on how maps, motion and AI meet in the browser. Building footprints from OpenStreetMap (ODbL). — Jithin J Nair",
    credits:
      "Concept & build by Jithin J Nair · AI Product Engineer · jithinnairjp@gmail.com · github.com/Jithin-J-Nair",
  },
  footer: {
    disclaimer:
      "Personal WebGL concept by Jithin J Nair under the fictional studio name Lumen Atlas. Building data © OpenStreetMap contributors (ODbL). Concierge answers use verified landmarks only; hours and prices are unverified. Not a commercial product.",
    reduceMotion: "Reduce motion",
    sound: "Sound",
    author: "Personal WebGL concept by Jithin J Nair · Lumen Atlas · © OpenStreetMap contributors",
  },
  staticFallback: {
    title: "Tokyo, Mapped in Light",
    body: "WebGL is unavailable in this environment. Read the journey summary below.",
  },
};
