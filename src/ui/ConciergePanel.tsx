"use client";

import { useState } from "react";
import type { Content, Lang } from "@/content";
import { focusRingClass } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";
import { playChime } from "@/audio/engine";
import { POIS } from "@/content/pois";

type Props = { lang: Lang; content: Content; fullScreen?: boolean };

export function ConciergePanel({ lang, content, fullScreen }: Props) {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [mode, setMode] = useState<"mock" | "openai" | "anthropic">("mock");
  const [openHow, setOpenHow] = useState(false);
  const setActivePois = useSceneStore((s) => s.setActivePois);
  const soundOn = useSceneStore((s) => s.soundOn);

  const submit = async (text: string) => {
    if (!text.trim() || streaming) return;
    setStreaming(true);
    setAnswer("");
    setActivePois([]);
    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text.slice(0, 500), lang }),
      });
      const data = (await res.json()) as {
        answer: string;
        poiIds: string[];
        routeOrder: string[];
        mode: "mock" | "openai" | "anthropic";
      };
      setMode(data.mode);
      // simulated streaming
      const full = data.answer;
      for (let i = 0; i < full.length; i += 3) {
        setAnswer(full.slice(0, i + 3));
        await new Promise((r) => setTimeout(r, 30));
      }
      setAnswer(full);
      setActivePois(data.poiIds);
      if (soundOn) {
        data.poiIds.forEach((id, i) => {
          const poi = POIS.find((p) => p.id === id);
          if (poi) {
            setTimeout(
              () => playChime(poi.position[0], 20, poi.position[1], i * 0.2),
              i * 180,
            );
          }
        });
      }
    } catch {
      setAnswer(
        lang === "ja"
          ? "デモの応答を取得できませんでした。"
          : "Could not fetch a demo response.",
      );
    } finally {
      setStreaming(false);
    }
  };

  return (
    <div className={`concierge ${fullScreen ? "concierge--full" : ""}`}>
      <p className="concierge__mode">{content.act4.demoMode}</p>
      <div className="concierge__prompts">
        {content.act4.prompts.map((p) => (
          <button
            key={p}
            type="button"
            className={`chip ${focusRingClass()}`}
            onClick={() => {
              setQuery(p);
              void submit(p);
            }}
          >
            {p}
          </button>
        ))}
      </div>
      <form
        className="concierge__form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(query);
        }}
      >
        <label className="sr-only" htmlFor="concierge-input">
          {content.act4.placeholder}
        </label>
        <input
          id="concierge-input"
          className={focusRingClass()}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={content.act4.placeholder}
          maxLength={500}
          autoComplete="off"
        />
        <button type="submit" className={focusRingClass()} disabled={streaming}>
          {content.act4.send}
        </button>
      </form>
      <div className="concierge__answer" aria-live="polite">
        {answer}
        {streaming ? <span className="concierge__caret">▌</span> : null}
      </div>
      <p className="concierge__meta">mode: {mode}</p>
      <button
        type="button"
        className={`concierge__how ${focusRingClass()}`}
        aria-expanded={openHow}
        onClick={() => setOpenHow((v) => !v)}
      >
        {content.act4.howItWorks}
      </button>
      {openHow ? <p className="concierge__how-body">{content.act4.howBody}</p> : null}
    </div>
  );
}
