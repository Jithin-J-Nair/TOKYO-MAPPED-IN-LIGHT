import type { Content } from "./types";

export const en: Content = {
  meta: {
    title: "Tokyo Station — Lumen Atlas",
    description:
      "A WebGL wayfinding piece for Tokyo Station at night, drawn from MLIT indoor map open data.",
  },
  nav: {
    journey: "Journey",
    concierge: "Explore",
    work: "About",
    skip: "Skip the experience",
  },
  preloader: {
    purpose: "東京駅を、光で読む。",
    purposeEn: "Finding your way through Tokyo Station in light.",
    soundHint: "Sound is optional",
  },
  hero: {
    title: "東京駅",
    titleAlt: "Tokyo Station",
    sub: "A flat plan wakes into stacked translucent floors. One red line leads you out.",
    small: "Lumen Atlas · personal build from indoor map open data",
    scroll: "SCROLL / スクロール",
  },
  act1: {
    title: "From plan to space.",
    body: "Ground and basement outlines stack so the station’s depth can be read.",
    tag: "Plan → Tilt",
    layers: { tourism: "Exits", transit: "Routes", shops: "Amenities" },
  },
  act2: {
    title: "Yaesu North to Marunouchi Underground Central.",
    body: "Cross the station and drop one level. Walking routes follow open data.",
    tag: "Route A",
    here: "You are here",
    workRef: "Ticket gates and platforms are not modelled.",
  },
  act3: {
    title: "Next: to the Shinkansen.",
    body: "From the underground central gate toward the Nihonbashi-side Shinkansen gates.",
    tags: "Bridge",
    qzss: "Walking route from 2020–21 open data.",
  },
  act4: {
    title: "Up by escalator.",
    body: "Rise a level toward the Shinkansen gates (Nihonbashi side).",
    tag: "Route B",
    demoMode: "",
    howItWorks: "",
    howBody: "",
    placeholder: "",
    send: "",
    prompts: [],
  },
  finale: {
    title: "From a single point of light.",
    body: "The whole station floats in ink. Try another exit in Explore.",
    workHeading: "",
    aboutHeading: "About this experience",
    about:
      "Map data: MLIT Tokyo Station indoor map open data (FY2020 update). Processed and simplified; not an official guide.",
    credits: "Concept & build by Lumen Atlas",
  },
  footer: {
    disclaimer:
      "Map data: 国土交通省「東京駅周辺屋内地図オープンデータ」(令和2年度更新版) / MLIT Tokyo Station indoor map open data — https://www.geospatial.jp/ckan/dataset/mlit-indoor-tokyo-r2 — 政府標準利用規約 (CC BY 4.0 compatible). Processed and simplified; not an official guide.",
    reduceMotion: "Reduce motion",
    sound: "Sound",
    author: "Lumen Atlas · Tokyo Station indoor wayfinding concept",
  },
  staticFallback: {
    title: "Tokyo Station",
    body: "WebGL is unavailable. Read the journey summary below.",
  },
};
