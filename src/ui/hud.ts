import type { Leg } from "@/nav/astar";

export type HudState = {
  lang: "en" | "ja";
  mode: "cinematic" | "walk" | "overview";
  titleVisible: boolean;
  endVisible: boolean;
  floor: string;
  instruction: string;
  sub: string;
  journeyTitle: string;
  remainLabel: string;
  remainMetres: number;
  legs: Leg[];
  progress: number;
  playing: boolean;
};

export class Hud {
  root: HTMLElement;
  private micro: HTMLElement;
  private instruction: HTMLElement;
  private journey: HTMLElement;
  private title: HTMLElement;
  private end: HTMLElement;
  private controls: HTMLElement;
  private strip: SVGSVGElement;
  onAction: (action: string) => void = () => {};

  constructor(root: HTMLElement) {
    this.root = root;
    root.innerHTML = `
      <div class="micro-title"></div>
      <div class="controls pointer"></div>
      <div class="instruction" hidden></div>
      <div class="journey" hidden>
        <div class="journey-top">
          <h3></h3>
          <div class="remain"></div>
        </div>
        <svg class="journey-strip" viewBox="0 0 320 54" aria-hidden="true"></svg>
      </div>
      <div class="title-card" hidden></div>
      <div class="end-card" hidden></div>
    `;
    this.micro = root.querySelector(".micro-title")!;
    this.controls = root.querySelector(".controls")!;
    this.instruction = root.querySelector(".instruction")!;
    this.journey = root.querySelector(".journey")!;
    this.title = root.querySelector(".title-card")!;
    this.end = root.querySelector(".end-card")!;
    this.strip = root.querySelector(".journey-strip")!;
    this.controls.innerHTML = `
      <button type="button" data-a="play">Play</button>
      <button type="button" data-a="pause">Pause</button>
      <button type="button" data-a="lang">EN/JA</button>
      <button type="button" data-a="walk">Walk</button>
      <button type="button" data-a="cine">Cinematic</button>
      <button type="button" data-a="overview">Overview</button>
      <button type="button" data-a="stepfree">Step-free</button>
      <button type="button" data-a="explode">Explode</button>
      <button type="button" data-a="record">Record</button>
    `;
    this.controls.addEventListener("click", (e) => {
      const t = (e.target as HTMLElement).closest("button") as HTMLButtonElement | null;
      if (t?.dataset.a) this.onAction(t.dataset.a);
    });
  }

  render(s: HudState) {
    this.micro.innerHTML =
      s.lang === "ja"
        ? `地図から駅の中へ · 3Dナビゲーション<small>GISデータ · シンボリック・リアリズム</small>`
        : `From the map into the station · 3D navigation<small>GIS data · Symbolic realism</small>`;

    this.title.hidden = !s.titleVisible;
    this.title.innerHTML =
      s.lang === "ja"
        ? `<div><p>地図から駅の中へ</p><h1>3D Navigation</h1><p>GISデータ · シンボリック・リアリズム</p></div>`
        : `<div><p>From the map into the station</p><h1>3D Navigation</h1><p>GIS data · Symbolic realism</p></div>`;

    this.end.hidden = !s.endVisible;
    this.end.innerHTML =
      s.lang === "ja"
        ? `<div><h1>新しい駅が、一目でわかる</h1><p>本当の配置、シンボリックな形</p></div>`
        : `<div><h1>A new station, clear at a glance</h1><p>True layout, symbolic shapes</p></div>`;

    const showNav = s.mode !== "walk" && !s.titleVisible && !s.endVisible;
    this.instruction.hidden = !showNav;
    this.journey.hidden = !showNav;
    if (showNav) {
      this.instruction.innerHTML = `
        <div class="floor-chip"><strong>${s.floor}</strong><span>Floor</span></div>
        <div>
          <h2>${s.instruction}</h2>
          <p>${s.sub}</p>
        </div>`;
      this.journey.querySelector("h3")!.textContent = s.journeyTitle;
      this.journey.querySelector(".remain")!.textContent =
        s.remainMetres <= 1
          ? s.lang === "ja"
            ? "到着"
            : "Boarding"
          : s.lang === "ja"
            ? `${s.remainMetres} m`
            : `${s.remainMetres} m to boarding`;
      this.drawStrip(s);
    }
  }

  private drawStrip(s: HudState) {
    const floors = ["1F", "G", "B1"];
    const yOf: Record<string, number> = { "1F": 12, G: 27, B1: 42 };
    let d = "";
    const pts: { x: number; y: number; done: boolean }[] = [];
    for (let i = 0; i < s.legs.length; i++) {
      const leg = s.legs[i];
      const x = 20 + (i / Math.max(1, s.legs.length - 1)) * 280;
      const y = yOf[leg.floor] ?? 27;
      pts.push({ x, y, done: leg.t1 <= s.progress });
    }
    if (pts.length) {
      d = pts.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
    }
    const you = pts[Math.min(pts.length - 1, Math.floor(s.progress * (pts.length - 1)))] || {
      x: 20,
      y: 27,
    };
    this.strip.innerHTML = `
      ${floors
        .map(
          (f) =>
            `<text x="4" y="${yOf[f] + 3}" font-size="8" fill="#888">${f}</text>
             <circle cx="16" cy="${yOf[f]}" r="5" fill="${s.floor === f ? "#2F6BDE" : "#ddd"}" />`,
        )
        .join("")}
      <path d="${d}" fill="none" stroke="#bbb" stroke-width="3" />
      <path d="${d}" fill="none" stroke="#D61F6E" stroke-width="3" stroke-dasharray="1000" stroke-dashoffset="${(1 - s.progress) * 1000}" />
      <circle cx="${you.x}" cy="${you.y}" r="5" fill="#1F6FEB" stroke="#fff" stroke-width="2" />
    `;
  }
}
