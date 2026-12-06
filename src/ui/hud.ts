import type { Leg } from "@/nav/astar";

export type HudState = {
  lang: "en" | "ja";
  mode: "journey" | "explore";
  floor: string;
  instruction: string;
  sub: string;
  remainMetres: number;
  journeyTitle: string;
  progress: number;
  legs: Leg[];
  showNav: boolean;
  demoBadge: boolean;
  playing: boolean;
  brandOpen?: boolean;
};

export class Hud {
  root: HTMLElement;
  private micro: HTMLElement;
  private brand: HTMLElement;
  private instruction: HTMLElement;
  private journey: HTMLElement;
  private controls: HTMLElement;
  private strip: SVGSVGElement;
  private lastKey = "";
  onAction: (action: string) => void = () => {};

  constructor(root: HTMLElement) {
    this.root = root;
    root.innerHTML = `
      <div class="brand-open" hidden>
        <p class="brand-kicker">TOKYO STATION</p>
        <h1 class="brand-title"></h1>
        <p class="brand-sub"></p>
      </div>
      <div class="micro-title"></div>
      <div class="controls pointer"></div>
      <div class="instruction" hidden></div>
      <div class="journey" hidden>
        <div class="journey-top">
          <h3></h3>
          <div class="remain"></div>
        </div>
        <svg class="journey-strip" viewBox="0 0 320 40" aria-hidden="true"></svg>
      </div>
    `;
    this.brand = root.querySelector(".brand-open")!;
    this.micro = root.querySelector(".micro-title")!;
    this.controls = root.querySelector(".controls")!;
    this.instruction = root.querySelector(".instruction")!;
    this.journey = root.querySelector(".journey")!;
    this.strip = root.querySelector(".journey-strip")!;
    this.controls.innerHTML = `
      <button type="button" data-a="play">Play</button>
      <button type="button" data-a="pause">Pause</button>
      <button type="button" data-a="replay">Replay</button>
      <button type="button" data-a="explore">Explore</button>
      <button type="button" data-a="lang">EN/JA</button>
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
      s.floor,
      s.instruction,
      s.sub,
      s.remainMetres,
      s.showNav ? 1 : 0,
      s.brandOpen ? 1 : 0,
      Math.round(s.progress * 40),
      s.playing ? 1 : 0,
    ].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.brand.hidden = !s.brandOpen;
    if (s.brandOpen) {
      (this.brand.querySelector(".brand-title") as HTMLElement).textContent =
        s.lang === "ja" ? "地図から駅の中へ" : "Into the station";
      (this.brand.querySelector(".brand-sub") as HTMLElement).textContent =
        s.lang === "ja" ? "シネマティック・ナビ" : "Cinematic navigation";
    }

    this.micro.hidden = !!s.brandOpen;
    this.micro.textContent = s.lang === "ja" ? "TOKYO STATION" : "TOKYO STATION";

    this.root.classList.toggle("is-opening", !!s.brandOpen);
    this.root.classList.toggle("is-quiet", !s.showNav);

    this.instruction.hidden = !s.showNav;
    this.journey.hidden = !s.showNav;
    if (!s.showNav) return;

    this.instruction.innerHTML = `
      <div class="floor-chip"><strong>${s.floor}</strong></div>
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
        : `${s.remainMetres} m`;
    this.drawStrip(s);
  }

  private drawStrip(s: HudState) {
    const yOf: Record<string, number> = { "1F": 8, G: 20, B1: 32 };
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < s.legs.length; i++) {
      const leg = s.legs[i];
      const x = 8 + (i / Math.max(1, s.legs.length - 1)) * 304;
      pts.push({ x, y: yOf[leg.floor] ?? 20 });
    }
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
    const idx = Math.min(
      pts.length - 1,
      Math.max(0, Math.round(s.progress * Math.max(1, pts.length - 1))),
    );
    const you = pts[idx] || { x: 8, y: 20 };
    this.strip.innerHTML = `
      <path d="${d}" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="2.5" />
      <path d="${d}" fill="none" stroke="#E91E63" stroke-width="2.5"
        stroke-dasharray="800" stroke-dashoffset="${(1 - s.progress) * 800}" />
      <circle cx="${you.x}" cy="${you.y}" r="4" fill="#4285F4" />
    `;
  }
}
