"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lang } from "@/content";
import { astar, type Graph } from "@/lib/astar";
import { focusRingClass } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";
import { TransitionLink } from "./TransitionLink";

type Exit = {
  id: string;
  labelEn: string;
  labelJa: string;
  level: string;
  nodeIndex: number | null;
  routable: boolean;
};

type PoiOpt = {
  id: string;
  labelEn: string;
  labelJa: string;
  nodeIndex: number;
  kind: string;
};

type Props = { lang: Lang };

export function ExplorePanel({ lang }: Props) {
  const ja = lang === "ja";
  const level = useSceneStore((s) => s.exploreLevel);
  const setLevel = useSceneStore((s) => s.setExploreLevel);
  const setPath = useSceneStore((s) => s.setExplorePath);
  const metres = useSceneStore((s) => s.exploreMetres);

  const [graph, setGraph] = useState<Graph | null>(null);
  const [exits, setExits] = useState<Exit[]>([]);
  const [pois, setPois] = useState<PoiOpt[]>([]);
  const [from, setFrom] = useState("yaesu-north");
  const [to, setTo] = useState("maru-ug-central");
  const [stepFree, setStepFree] = useState(false);
  const [poiCard, setPoiCard] = useState<PoiOpt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/data/station/graph.json").then((r) => r.json()),
      fetch("/data/station/levels.json").then((r) => r.json()),
      fetch("/data/station/level-G.json").then((r) => r.json()),
      fetch("/data/station/level-B1.json").then((r) => r.json()),
    ]).then(([g, levels, gLevel, b1Level]) => {
      if (cancelled) return;
      setGraph(g);
      setExits(levels.exits || []);
      const opts: PoiOpt[] = [];
      for (const feat of [...(gLevel.pois || []), ...(b1Level.pois || [])]) {
        const kind = String(feat.properties?.kind || "");
        if (kind !== "toilet" && kind !== "elevator") continue;
        const coords = feat.geometry?.coordinates;
        if (!coords || !Array.isArray(coords)) continue;
        const lx = Number(coords[0]);
        const lz = Number(coords[1]);
        const featLevel = String(feat.properties?.level || "G");
        let best = -1;
        let bestD = Infinity;
        for (let i = 0; i < g.nodes.length; i++) {
          const n = g.nodes[i];
          if (n[4] !== featLevel) continue;
          const d = Math.hypot(n[1] - lx, n[3] - lz);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        if (best >= 0 && bestD < 25) {
          opts.push({
            id: String(feat.properties?.id || `${kind}-${best}`),
            labelEn:
              feat.properties?.labelEn ||
              (kind === "toilet" ? "Toilet" : "Elevator"),
            labelJa:
              feat.properties?.labelJa ||
              (kind === "toilet" ? "トイレ" : "エレベーター"),
            nodeIndex: best,
            kind,
          });
        }
      }
      // Deduplicate by node
      const seen = new Set<number>();
      setPois(opts.filter((p) => (seen.has(p.nodeIndex) ? false : (seen.add(p.nodeIndex), true))).slice(0, 24));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const destinations = useMemo(() => {
    const routable = exits.filter((e) => e.routable && e.nodeIndex != null);
    return { exits: routable, pois };
  }, [exits, pois]);

  const resolveNode = (id: string): number | null => {
    const exit = exits.find((e) => e.id === id);
    if (exit?.nodeIndex != null) return exit.nodeIndex;
    const poi = pois.find((p) => p.id === id);
    return poi?.nodeIndex ?? null;
  };

  useEffect(() => {
    if (!graph) return;
    const a = resolveNode(from);
    const b = resolveNode(to);
    if (a == null || b == null) {
      setError(ja ? "経路を計算できません" : "Cannot route between these points");
      setPath([], [], 0);
      return;
    }
    const result = astar(graph, a, b, { stepFree });
    if (!result) {
      setError(ja ? "経路が見つかりません" : "No path found");
      setPath([], [], 0);
      return;
    }
    setError(null);
    setPath(result.path, graph.nodes, Math.round(result.metres));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resolve from/to/pois
  }, [graph, from, to, stepFree, exits, pois, ja, setPath]);

  const labelOf = (id: string) => {
    const e = exits.find((x) => x.id === id);
    if (e) return ja ? e.labelJa : e.labelEn;
    const p = pois.find((x) => x.id === id);
    return p ? (ja ? p.labelJa : p.labelEn) : id;
  };

  return (
    <div className="explore-panel">
      <header className="explore-panel__head">
        <h1>{ja ? "探索" : "Explore"}</h1>
        <p>
          {ja
            ? "出口・設備を選んで経路を描画します。"
            : "Pick exits or amenities to draw a walking path."}
        </p>
        <TransitionLink href={`/${lang}`} className={focusRingClass()}>
          {ja ? "体験に戻る" : "Back to journey"}
        </TransitionLink>
      </header>

      <fieldset className="explore-panel__fieldset">
        <legend>{ja ? "階" : "Level"}</legend>
        {(["G", "B1", "both"] as const).map((lv) => (
          <button
            key={lv}
            type="button"
            className={`chip ${level === lv ? "is-active" : ""} ${focusRingClass()}`}
            aria-pressed={level === lv}
            onClick={() => setLevel(lv)}
          >
            {lv === "both" ? (ja ? "両方" : "Both") : lv}
          </button>
        ))}
      </fieldset>

      <div className="explore-panel__row">
        <label className="explore-panel__label">
          {ja ? "出発" : "From"}
          <select
            className={focusRingClass()}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          >
            <optgroup label={ja ? "出口" : "Exits"}>
              {destinations.exits.map((e) => (
                <option key={e.id} value={e.id}>
                  {ja ? e.labelJa : e.labelEn} ({e.level})
                </option>
              ))}
            </optgroup>
            <optgroup label={ja ? "設備" : "Amenities"}>
              {destinations.pois.map((p) => (
                <option key={p.id} value={p.id}>
                  {ja ? p.labelJa : p.labelEn}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <label className="explore-panel__label">
          {ja ? "到着" : "To"}
          <select
            className={focusRingClass()}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          >
            <optgroup label={ja ? "出口" : "Exits"}>
              {destinations.exits.map((e) => (
                <option key={e.id} value={e.id}>
                  {ja ? e.labelJa : e.labelEn} ({e.level})
                </option>
              ))}
            </optgroup>
            <optgroup label={ja ? "設備" : "Amenities"}>
              {destinations.pois.map((p) => (
                <option key={p.id} value={p.id}>
                  {ja ? p.labelJa : p.labelEn}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      </div>

      <label className="explore-panel__toggle">
        <input
          type="checkbox"
          checked={stepFree}
          onChange={(e) => setStepFree(e.target.checked)}
        />
        {ja
          ? "段差なし優先（エレベーター・スロープ）"
          : "Prefer step-free (elevators & slopes)"}
      </label>

      <p className="explore-panel__metres" aria-live="polite">
        {error
          ? error
          : metres > 0
            ? ja
              ? `約 ${metres} m`
              : `About ${metres} m`
            : ja
              ? "経路を選択"
              : "Select a route"}
      </p>
      <p className="explore-panel__hint">
        {ja
          ? "ドラッグで回転、矢印キーでパン。クリックで設備カード。"
          : "Drag to orbit, arrow keys to pan. Click an amenity for a card."}
      </p>

      <ul className="explore-panel__poi-list">
        {pois.slice(0, 8).map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className={focusRingClass()}
              onClick={() => {
                setPoiCard(p);
                setTo(p.id);
              }}
            >
              {ja ? p.labelJa : p.labelEn}
            </button>
          </li>
        ))}
      </ul>

      {poiCard ? (
        <aside className="explore-panel__card" aria-live="polite">
          <p className="route-guide__chip">{poiCard.kind}</p>
          <p>{ja ? poiCard.labelJa : poiCard.labelEn}</p>
          <button
            type="button"
            className={focusRingClass()}
            onClick={() => setPoiCard(null)}
          >
            {ja ? "閉じる" : "Close"}
          </button>
        </aside>
      ) : null}

      <p className="explore-panel__fromto mono-label">
        {labelOf(from)} → {labelOf(to)}
      </p>
    </div>
  );
}
