export type HudState = {
  lang: "en" | "ja";
  mode: "explore" | "guide";
  floor: string;
  hint: string;
  zoomLabel: string;
  routeOn: boolean;
  status: string;
};

export class Hud {
  root: HTMLElement;
  private micro: HTMLElement;
  private instruction: HTMLElement;
  private journey: HTMLElement;
  private controls: HTMLElement;
  private lastKey = "";
  onAction: (action: string) => void = () => {};

  constructor(root: HTMLElement) {
    this.root = root;
    root.innerHTML = `
      <div class="micro-title"></div>
      <div class="controls pointer"></div>
      <div class="instruction"></div>
      <div class="journey">
        <div class="journey-top">
          <h3></h3>
          <div class="remain"></div>
        </div>
        <p class="hint-line"></p>
      </div>
    `;
    this.micro = root.querySelector(".micro-title")!;
    this.controls = root.querySelector(".controls")!;
    this.instruction = root.querySelector(".instruction")!;
    this.journey = root.querySelector(".journey")!;
    this.controls.innerHTML = `
      <button type="button" data-a="explore">Explore</button>
      <button type="button" data-a="route">Route</button>
      <button type="button" data-a="floor-up">Floor ↑</button>
      <button type="button" data-a="floor-down">Floor ↓</button>
      <button type="button" data-a="overview">Whole station</button>
      <button type="button" data-a="lang">EN/JA</button>
    `;
    this.controls.addEventListener("click", (e) => {
      const t = (e.target as HTMLElement).closest("button") as HTMLButtonElement | null;
      if (t?.dataset.a) this.onAction(t.dataset.a);
    });
  }

  render(s: HudState) {
    const key = [s.lang, s.mode, s.floor, s.hint, s.zoomLabel, s.routeOn ? 1 : 0, s.status].join("|");
    if (key === this.lastKey) return;
    this.lastKey = key;

    this.micro.innerHTML =
      s.lang === "ja"
        ? `地図から駅の中へ · 3Dエクスプローラー<small>GISデータ · シンボリック・リアリズム · 東京駅</small>`
        : `From the map into the station · 3D explorer<small>GIS data · Symbolic realism · Tokyo Station</small>`;

    this.instruction.innerHTML = `
      <div class="floor-chip"><strong>${s.floor}</strong><span>Floor</span></div>
      <div>
        <h2>${s.status}</h2>
        <p>${s.zoomLabel}</p>
      </div>`;

    this.journey.querySelector("h3")!.textContent =
      s.lang === "ja" ? "ブループリント探索" : "Blueprint explorer";
    this.journey.querySelector(".remain")!.textContent = s.routeOn
      ? s.lang === "ja"
        ? "ルート表示中"
        : "Route on"
      : s.lang === "ja"
        ? "自由移動"
        : "Free roam";
    (this.journey.querySelector(".hint-line") as HTMLElement).textContent = s.hint;

    for (const btn of this.controls.querySelectorAll("button")) {
      const a = (btn as HTMLButtonElement).dataset.a;
      btn.classList.toggle("active", a === "explore" && s.mode === "explore");
      if (a === "route") btn.classList.toggle("active", s.routeOn);
    }
  }
}
