"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { Content, Lang } from "@/content";
import { WORK } from "@/content/work";
import { registerEases } from "@/motion/eases";
import { useJourneyScroll } from "@/motion/scroll";
import { useSceneStore } from "@/lib/store";
import { Section } from "./Section";
import { ConciergePanel } from "./ConciergePanel";
import { TransitionLink } from "./TransitionLink";
import { focusRingClass } from "@/lib/a11y";

type Props = { lang: Lang; content: Content };

export function Journey({ lang, content }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  useJourneyScroll(containerRef);
  const progress = useSceneStore((s) => s.progress);
  const setMapLayer = useSceneStore((s) => s.setMapLayer);
  const mapLayer = useSceneStore((s) => s.mapLayer);
  const tier = useSceneStore((s) => s.tier);
  const [stamp, setStamp] = useState(0);

  useGSAP(() => {
    registerEases();
    if (!heroRef.current) return;
    const lines = heroRef.current.querySelectorAll(".hero-line");
    gsap.fromTo(
      lines,
      { yPercent: 110, rotate: 4, opacity: 0 },
      {
        yPercent: 0,
        rotate: 0,
        opacity: 1,
        duration: 1.1,
        stagger: 0.08,
        ease: "light.out",
        delay: 0.2,
      },
    );
  }, []);

  useEffect(() => {
    // auto-cycle layers in map shot
    if (progress > 0.26 && progress < 0.4) {
      const t = (progress - 0.26) / 0.14;
      const layer =
        t < 0.33 ? "tourism" : t < 0.66 ? "transit" : "shops";
      setMapLayer(layer);
    }
  }, [progress, setMapLayer]);

  useEffect(() => {
    if (progress > 0.54 && progress < 0.7) {
      setStamp(Math.min(5, Math.floor(((progress - 0.54) / 0.16) * 5) + 1));
    }
  }, [progress]);

  useEffect(() => {
    // Persist current act for language hard-nav restore
    if (typeof window === "undefined") return;
    const act =
      progress < 0.14 ? 1 : progress < 0.26 ? 2 : progress < 0.4 ? 3 : progress < 0.54 ? 4 : progress < 0.7 ? 5 : progress < 0.84 ? 6 : 7;
    const url = new URL(window.location.href);
    if (url.hash !== `#act-${act}`) {
      url.hash = `act-${act}`;
      history.replaceState(null, "", url.toString());
    }
  }, [progress]);

  return (
    <div ref={containerRef} className="journey" style={{ height: "700vh" }}>
      <div className="journey__sticky">
        {tier === "static" ? (
          <div className="static-fallback" role="img" aria-label={content.staticFallback.title}>
            <div className="static-fallback__poster" />
            <p>{content.staticFallback.body}</p>
          </div>
        ) : null}

        <div
          ref={heroRef}
          className="hero"
          style={{
            // Sharp through shot 1 (0–0.14); fade only after.
            opacity:
              progress <= 0.14
                ? 1
                : progress < 0.22
                  ? 1 - (progress - 0.14) / 0.08
                  : 0,
            transform: `translateY(${progress <= 0.14 ? 0 : (progress - 0.14) * -40}px)`,
            pointerEvents: progress < 0.16 ? "auto" : "none",
          }}
        >
          <div className="hero__scrim" aria-hidden />
          <p className="hero__brand">Lumen Atlas</p>
          <h1 className="hero__title">
            <span className="hero-line">{content.hero.title}</span>
          </h1>
          <p className="hero__title-alt hero-line">{content.hero.titleAlt}</p>
          <p className="hero__sub hero-line">{content.hero.sub}</p>
          <p className="hero__small hero-line">{content.hero.small}</p>
          <p className="hero__scroll">{content.hero.scroll}</p>
        </div>

        <div
          className="act-overlay"
          style={{ opacity: progress > 0.26 && progress < 0.4 ? 1 : 0 }}
        >
          <Section id="act-map" eyebrow={content.act1.tag} title={content.act1.title}>
            <p>{content.act1.body}</p>
            <div className="layer-chips" role="tablist" aria-label="Map layers">
              {(
                [
                  ["tourism", content.act1.layers.tourism],
                  ["transit", content.act1.layers.transit],
                  ["shops", content.act1.layers.shops],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={mapLayer === key}
                  className={`chip ${mapLayer === key ? "is-active" : ""} ${focusRingClass()}`}
                  onClick={() => setMapLayer(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </Section>
        </div>

        <div
          className="act-overlay"
          style={{ opacity: progress > 0.4 && progress < 0.54 ? 1 : 0 }}
        >
          <Section id="act-inside" eyebrow={content.act2.tag} title={content.act2.title}>
            <p>{content.act2.body}</p>
            <p className="mono-label">{content.act2.here}</p>
            <p>
              <span className="mono-label">{content.act2.workRef}</span>
            </p>
          </Section>
        </div>

        <div
          className="act-overlay"
          style={{ opacity: progress > 0.54 && progress < 0.7 ? 1 : 0 }}
        >
          <Section id="act-journey" eyebrow={content.act3.tags} title={content.act3.title}>
            <p>{content.act3.body}</p>
            <p className="mono-label">{content.act3.qzss}</p>
            <div className="stamps" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={`stamp ${stamp > i ? "is-on" : ""}`}>
                  印
                </span>
              ))}
            </div>
          </Section>
        </div>

        <div
          className="act-overlay act-overlay--concierge"
          style={{ opacity: progress > 0.7 && progress < 0.84 ? 1 : 0 }}
        >
          <Section id="act-ask" eyebrow={content.act4.tag} title={content.act4.title}>
            <p>{content.act4.body}</p>
            <ConciergePanel lang={lang} content={content} />
            <p>
              <TransitionLink href={`/${lang}/concierge`} className={focusRingClass()}>
                {content.nav.concierge} →
              </TransitionLink>
            </p>
          </Section>
        </div>

        <div
          className="act-overlay act-overlay--finale"
          style={{ opacity: progress > 0.84 ? 1 : 0 }}
        >
          <Section id="act-finale" title={content.finale.title}>
            <p>{content.finale.body}</p>
            <h3>{content.finale.workHeading}</h3>
            <ul className="work-list">
              {WORK.map((w) => (
                <li key={w.slug}>
                  <TransitionLink
                    href={`/${lang}/work/${w.slug}`}
                    className={focusRingClass()}
                  >
                    {lang === "ja" ? w.titleJa : w.titleEn}
                  </TransitionLink>
                  <span className="work-list__meta">
                    {w.client} · {w.year}
                  </span>
                </li>
              ))}
            </ul>
            <h3>{content.finale.aboutHeading}</h3>
            <p>{content.finale.about}</p>
            <p className="finale-point" aria-hidden>
              ●
            </p>
          </Section>
        </div>
      </div>

      <div id="summary" className="sr-summary">
        <h2>{content.hero.title}</h2>
        <p>{content.hero.sub}</p>
        <p>{content.act1.body}</p>
        <p>{content.act2.body}</p>
        <p>{content.act3.body}</p>
        <p>{content.act4.body}</p>
        <p>{content.finale.body}</p>
        <ConciergePanel lang={lang} content={content} />
      </div>
    </div>
  );
}
