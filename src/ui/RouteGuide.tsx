"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lang } from "@/content";
import {
  activeStepIndex,
  buildRouteSteps,
  type GraphNode,
  type RouteStep,
} from "@/lib/routeSteps";
import { useSceneStore } from "@/lib/store";

type LevelsJson = {
  routes: {
    A: { path: number[]; measuredMetres: number; from: string; to: string };
    B: { path: number[]; measuredMetres: number; from: string; to: string };
  };
};

type GraphJson = {
  nodes: GraphNode[];
};

type Props = { lang: Lang };

function instruction(step: RouteStep, lang: Lang): string {
  const ja = lang === "ja";
  switch (step.kind) {
    case "start":
      return ja ? "赤い線に沿って進む" : "Follow the red line";
    case "turn":
      return ja ? "角を曲がる" : "Turn at the corner";
    case "level-down":
      return ja
        ? "階段で地下1階へ"
        : "Take the stairs down to B1";
    case "level-up":
      return ja
        ? "エスカレーターで1階へ"
        : "Take the escalator up to the ground floor";
    case "arrive":
      return ja ? "到着" : "Arrive";
    default:
      return ja ? "直進" : "Continue ahead";
  }
}

function routeLabel(which: "A" | "B" | null, lang: Lang) {
  if (which === "A") {
    return lang === "ja"
      ? "八重洲北口 → 丸の内地下中央口"
      : "Yaesu North → Marunouchi Underground Central";
  }
  if (which === "B") {
    return lang === "ja"
      ? "丸の内地下中央口 → 新幹線改札（日本橋口）"
      : "Marunouchi UG Central → Shinkansen gates (Nihonbashi)";
  }
  return "";
}

export function RouteGuide({ lang }: Props) {
  const progress = useSceneStore((s) => s.progress);
  const [data, setData] = useState<{
    graph: GraphJson;
    levels: LevelsJson;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/data/station/graph.json").then((r) => r.json()),
      fetch("/data/station/levels.json").then((r) => r.json()),
    ]).then(([graph, levels]) => {
      if (!cancelled) setData({ graph, levels });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const active = useMemo(() => {
    if (!data) return null;
    const p = progress;
    let which: "A" | "B" | null = null;
    let u = 0;
    let metres = 0;
    if (p >= 0.16 && p < 0.5) {
      which = "A";
      u = Math.min(1, Math.max(0, (p - 0.16) / 0.34));
      metres = data.levels.routes.A.measuredMetres;
    } else if (p >= 0.5 && p < 0.56) {
      which = "A";
      u = 1;
      metres = data.levels.routes.A.measuredMetres;
    } else if (p >= 0.56 && p < 0.88) {
      which = "B";
      u = Math.min(1, Math.max(0, (p - 0.56) / 0.32));
      metres = data.levels.routes.B.measuredMetres;
    } else if (p >= 0.88) {
      which = "B";
      u = 1;
      metres = data.levels.routes.B.measuredMetres;
    }
    if (!which) return null;
    const path = data.levels.routes[which].path;
    const steps = buildRouteSteps(data.graph.nodes, path);
    const idx = activeStepIndex(steps, u);
    const remaining = Math.max(0, Math.round(metres * (1 - u)));
    return { which, u, metres, remaining, steps, idx, step: steps[idx] };
  }, [data, progress]);

  const showBar = progress >= 0.16 && progress < 0.88;
  const showCard = showBar && active?.step;

  if (!showBar || !active) return null;

  return (
    <div className="route-guide" aria-hidden={!showCard}>
      {showCard && active.step ? (
        <div
          className="route-guide__card"
          aria-live="polite"
          key={`${active.which}-${active.idx}`}
        >
          <span className="route-guide__chip">{active.step.level}</span>
          <p className="route-guide__instruction">
            {instruction(active.step, lang)}
          </p>
          <p className="route-guide__landmark">{routeLabel(active.which, lang)}</p>
        </div>
      ) : null}

      <div className="route-guide__bar" role="status">
        <div className="route-guide__metres">
          <span className="route-guide__metres-num">{active.remaining}</span>
          <span className="route-guide__metres-unit">m</span>
        </div>
        <div
          className="route-guide__track"
          aria-valuemin={0}
          aria-valuemax={active.metres}
          aria-valuenow={active.remaining}
          role="progressbar"
        >
          <div
            className="route-guide__fill"
            style={{ width: `${active.u * 100}%` }}
          />
        </div>
        <div className="route-guide__dots" aria-hidden>
          {active.steps.map((s, i) => (
            <span
              key={i}
              className={
                i === active.idx
                  ? "route-guide__dot is-active"
                  : i < active.idx
                    ? "route-guide__dot is-done"
                    : "route-guide__dot"
              }
            />
          ))}
        </div>
        <p className="route-guide__note">
          {lang === "ja"
            ? "歩行ルートは2020–21年の開データに基づきます。改札・ホームはモデル化していません。"
            : "Walking route from 2020–21 open data. Ticket gates and platforms are not modelled."}
        </p>
      </div>
    </div>
  );
}
