export type Lang = "ja" | "en";

export type PoiCategory =
  | "food"
  | "shop"
  | "art"
  | "view"
  | "transit"
  | "rest"
  | "info";

export type Poi = {
  id: string;
  nameJa: string;
  nameEn: string;
  category: PoiCategory;
  floor: number;
  hours: string;
  tags: string[];
  descJa: string;
  descEn: string;
  position: [number, number];
};

export type WorkItem = {
  slug: string;
  titleJa: string;
  titleEn: string;
  client: string;
  year: string;
  product: string;
  url: string;
  summaryJa: string;
  summaryEn: string;
};

export type Content = {
  meta: {
    title: string;
    description: string;
  };
  nav: {
    journey: string;
    concierge: string;
    work: string;
    skip: string;
  };
  preloader: {
    purpose: string;
    purposeEn: string;
    soundHint: string;
  };
  hero: {
    title: string;
    titleAlt: string;
    sub: string;
    small: string;
    scroll: string;
  };
  act1: {
    title: string;
    body: string;
    tag: string;
    layers: { tourism: string; transit: string; shops: string };
  };
  act2: {
    title: string;
    body: string;
    tag: string;
    here: string;
    workRef: string;
  };
  act3: {
    title: string;
    body: string;
    tags: string;
    qzss: string;
  };
  act4: {
    title: string;
    body: string;
    tag: string;
    demoMode: string;
    howItWorks: string;
    howBody: string;
    placeholder: string;
    send: string;
    prompts: string[];
  };
  finale: {
    title: string;
    body: string;
    workHeading: string;
    aboutHeading: string;
    about: string;
    credits: string;
  };
  footer: {
    disclaimer: string;
    reduceMotion: string;
    sound: string;
    author: string;
  };
  staticFallback: {
    title: string;
    body: string;
  };
};
