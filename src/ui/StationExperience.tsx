"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FLOOR_META, FLOOR_ORDER, FLOOR_SOURCE, type FloorId } from "@/data/station";

const StationScene = dynamic(() => import("@/gl/StationScene").then((m) => m.StationScene), { ssr: false });

const STEPS = [
  { title: "Start at the central passage", detail: "Find the wide central concourse and follow the highlighted path.", floor: "1F" as FloorId, time: "1 min" },
  { title: "Move through the concourse", detail: "Continue toward the vertical circulation connection.", floor: "0F" as FloorId, time: "2 min" },
  { title: "Continue to the underground level", detail: "Follow the highlighted underground passage to the destination area.", floor: "B1F" as FloorId, time: "2 min" },
];

export function StationExperience({ lang = "en" }: { lang?: string }) {
  const [floor, setFloor] = useState<FloorId>("1F");
  const [step, setStep] = useState(0);
  const [showLayers, setShowLayers] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const current = STEPS[step];
  const isJa = lang === "ja";
  const progress = useMemo(() => ((step + 1) / STEPS.length) * 100, [step]);

  function advance() {
    const next = (step + 1) % STEPS.length;
    setStep(next);
    setFloor(STEPS[next].floor);
  }

  return (
    <main className="station-app">
      <div className="station-topbar">
        <Link className="station-brand" href={`/${lang}`} aria-label="Tokyo Station home">
          <span className="brand-mark">東</span>
          <span><strong>TOKYO STATION</strong><small>INDOOR WAYFINDING / 東京駅構内案内</small></span>
        </Link>
        <div className="topbar-center"><span className="live-dot" /> {isJa ? "駅構内マップ" : "STATION NAVIGATION"} <i>·</i> {isJa ? "データプレビュー" : "GIS PREVIEW"}</div>
        <div className="topbar-actions">
          <button className="quiet-button" onClick={() => setShowLayers((v) => !v)}>{showLayers ? "Hide layers" : "Show layers"}</button>
          <Link className="language-link" href={`/${isJa ? "en" : "ja"}`}>{isJa ? "EN" : "日本語"}</Link>
          <button className="menu-button" onClick={() => setMenuOpen((v) => !v)} aria-label="Open menu">☰</button>
        </div>
      </div>

      <section className="station-stage">
        <div className="stage-grid" aria-hidden="true" />
        <div className="stage-heading">
          <span className="eyebrow">TOKYO / CHIYODA · JAPAN</span>
          <h1>{isJa ? "東京駅を、迷わず歩く。" : "Find your way through Tokyo Station."}</h1>
          <p>{isJa ? "実際の駅構内GISデータを使った、立体フロアナビゲーション。" : "A layered indoor map built from real station floor geometry."}</p>
        </div>
        <div className="map-status"><span className="status-dot" /> {isJa ? "構内データを表示中" : "STATION GEOMETRY LOADED"} <b>·</b> 3 FLOORS</div>
        <div className="station-canvas-wrap">
          <StationScene selectedFloor={floor} />
          <div className="canvas-corner canvas-corner--tl">35°40′52″N<br/>139°46′02″E</div>
          <div className="canvas-corner canvas-corner--br">JR EAST / TOKYO</div>
          <div className="floor-stack">
            {FLOOR_ORDER.map((f) => (
              <button key={f} className={floor === f ? "floor-button is-selected" : "floor-button"} onClick={() => setFloor(f)} aria-pressed={floor === f}>
                <strong>{f}</strong><small>{FLOOR_META[f].label}</small>
              </button>
            ))}
            <div className="floor-unavailable"><span>B2</span><span>B3</span><small>DATA NOT IN SOURCE</small></div>
          </div>
          {showLayers && <div className="map-legend"><span><i className="legend-floor" /> Floor geometry</span><span><i className="legend-space" /> Interior spaces</span><span><i className="legend-route" /> Demo route</span><span><i className="legend-poi" /> GIS facility point</span></div>}
        </div>

        <aside className="journey-panel">
          <div className="panel-topline"><span>YOUR JOURNEY</span><span className="route-code">ROUTE  /  001</span></div>
          <div className="journey-destination"><div><small>{isJa ? "目的地" : "DESTINATION"}</small><h2>{isJa ? "駅構内ルート" : "Station transfer route"}</h2></div><span className="destination-icon">↗</span></div>
          <div className="journey-progress"><div className="progress-label"><span>{isJa ? "ルート進行状況" : "ROUTE PROGRESS"}</span><b>{Math.round(progress)}%</b></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div></div>
          <div className="step-list">
            {STEPS.map((s, i) => <button key={s.floor} className={step === i ? "step-item is-current" : step > i ? "step-item is-done" : "step-item"} onClick={() => { setStep(i); setFloor(s.floor); }}>
              <span className="step-number">{step > i ? "✓" : String(i + 1).padStart(2, "0")}</span>
              <span className="step-copy"><b>{s.title}</b><small>{s.floor} · {s.time}</small></span>
              <span className="step-chevron">›</span>
            </button>)}
          </div>
          <div className="current-instruction"><span className="instruction-icon">↗</span><div><small>{isJa ? "次の案内" : "NEXT INSTRUCTION"}</small><p>{current.detail}</p></div></div>
          <button className="next-step-button" onClick={advance}>{step === STEPS.length - 1 ? "Restart route" : "Continue route"} <span>→</span></button>
          <p className="demo-note">DEMO ROUTE · NOT A VERIFIED ACCESSIBILITY ROUTE</p>
        </aside>
      </section>

      <footer className="station-footer">
        <div><span className="footer-pulse" /> <b>DATA SOURCE</b><span>{FLOOR_SOURCE}</span></div>
        <div><span>DISPLAY SIMPLIFICATION · WGS84 → LOCAL METRES</span><span>© JITHIN J NAIR</span></div>
      </footer>
      {menuOpen && <div className="menu-popover"><b>Tokyo Station / Indoor map</b><p>Explore available floor geometry and the sample transfer sequence.</p><button onClick={() => { setFloor("1F"); setStep(0); setMenuOpen(false); }}>Reset experience</button></div>}
    </main>
  );
}
