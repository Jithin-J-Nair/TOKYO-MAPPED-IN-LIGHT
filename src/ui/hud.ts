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
  remainMetres: number;
  remainSuffix: string;
  legs: Leg[];
  progress: number;
  showJourney: boolean;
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
  private lastKey = "";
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
        <svg class="journey-strip" viewBox="0 0 320 56" aria-hidden="true"></svg>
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
    `;
    this.controls.addEventListener("click", (e) => {
      const t = (e.target as HTMLElement).closest("button") as HTMLButtonElement | null;
      if (t?.dataset.a) this.onAction(t.dataset.a);
    });
  }

  render(s: HudState) {
    const key = [
      s.lang,
      s.mode,
      s.titleVisible ? 1 : 0,
      s.endVisible ? 1 : 0,
      s.showJourney ? 1 : 0,
      s.floor,
      s.instruction,
      s.sub,
      s.remainMetres,
      Math.round(s.progress * 50),
    ].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.micro.innerHTML =
      s.lang === "ja"
        ? `地図から駅の中へ · 3Dナビゲーション<small>GISデータ · シンボリック・リアリズム</small>`
        : `From the map into the station · 3D navigation<small>GIS data · Symbolic realism · Tokyo Station</small>`;

    this.title.hidden = !s.titleVisible;
    if (s.titleVisible) {
      this.title.innerHTML =
        s.lang === "ja"
          ? `<p>地図から駅の中へ</p><h1>3D Navigation</h1><p>GISデータ · シンボリック・リアリズム</p>`
          : `<p>From the map into the station</p><h1>3D Navigation</h1><p>GIS data · Symbolic realism</p>`;
    }

    this.end.hidden = !s.endVisible;
    if (s.endVisible) {
      this.end.innerHTML =
        s.lang === "ja"
          ? `<h1>新しい駅が、一目でわかる</h1><p>本当の配置、シンボリックな形</p><p>Series: GIS from 2D to 3D</p>`
          : `<h1>A new station, clear at a glance</h1><p>True layout, symbolic shapes</p><p>Series: GIS from 2D to 3D</p>`;
    }

    this.instruction.hidden = !s.showJourney;
    this.journey.hidden = !s.showJourney;
    if (!s.showJourney) return;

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
          : "Arrive"
        : `${s.remainMetres} m${s.remainSuffix}`;
    this.drawStrip(s);
  }

  private drawStrip(s: HudState) {
    const floors = ["1F", "G", "B1"];
    const yOf: Record<string, number> = { "1F": 12, G: 28, B1: 44 };
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < s.legs.length; i++) {
      const leg = s.legs[i];
      const x = 24 + (i / Math.max(1, s.legs.length - 1)) * 270;
      pts.push({ x, y: yOf[leg.floor] ?? 28 });
    }
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
    const idx = Math.min(
      pts.length - 1,
      Math.max(0, Math.round(s.progress * Math.max(1, pts.length - 1))),
    );
    const you = pts[idx] || { x: 24, y: 28 };
    this.strip.innerHTML = `
      ${floors
        .map(
          (f) =>
            `<text x="2" y="${yOf[f] + 3}" font-size="8" fill="#888">${f}</text>
             <circle cx="16" cy="${yOf[f]}" r="6" fill="${s.floor === f ? "#2F6BDE" : "#e6e6e6"}" stroke="#ccc" />`,
        )
        .join("")}
      <path d="${d}" fill="none" stroke="#d0d0d0" stroke-width="3" />
      <path d="${d}" fill="none" stroke="#E91E63" stroke-width="3"
        stroke-dasharray="800" stroke-dashoffset="${(1 - s.progress) * 800}" />
      <circle cx="${you.x}" cy="${you.y}" r="5" fill="#4285F4" stroke="#fff" stroke-width="2" />
    `;
  }
}
