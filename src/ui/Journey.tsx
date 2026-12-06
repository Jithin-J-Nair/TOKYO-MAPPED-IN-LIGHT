"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { Content, Lang } from "@/content";
import { registerEases } from "@/motion/eases";
import { useJourneyScroll } from "@/motion/scroll";
import { useSceneStore } from "@/lib/store";
import { TransitionLink } from "./TransitionLink";
import { RouteGuide } from "./RouteGuide";
import { focusRingClass } from "@/lib/a11y";

type Props = { lang: Lang; content: Content };

export function Journey({ lang, content }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  useJourneyScroll(containerRef);
  const progress = useSceneStore((s) => s.progress);
  const tier = useSceneStore((s) => s.tier);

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
    if (typeof window === "undefined") return;
    const act =
      progress < 0.08
        ? 1
        : progress < 0.16
          ? 2
          : progress < 0.5
            ? 3
            : progress < 0.56
              ? 4
              : progress < 0.88
                ? 5
                : 6;
    const url = new URL(window.location.href);
    if (url.hash !== `#act-${act}`) {
      url.hash = `act-${act}`;
      history.replaceState(null, "", url.toString());
    }
  }, [progress]);

  const cardOpacity = (start: number, end: number) => {
    if (progress < start || progress > end) return 0;
    if (progress < start + 0.02) return (progress - start) / 0.02;
    if (progress > end - 0.02) return (end - progress) / 0.02;
    return 1;
  };

  return (
    <div ref={containerRef} className="journey" style={{ height: "900vh" }}>
      <div className="journey__sticky">
        {tier === "static" ? (
          <div
            className="static-fallback"
            aria-label={content.staticFallback.title}
          >
            <p>{content.staticFallback.body}</p>
            <div className="static-fallback__plans">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/data/station/plan-G.svg" alt="Tokyo Station G plan" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/data/station/plan-B1.svg" alt="Tokyo Station B1 plan" />
            </div>
          </div>
        ) : null}

        <div
          ref={heroRef}
          className="hero"
          style={{
            opacity:
              progress <= 0.08
                ? 1
                : progress < 0.14
                  ? 1 - (progress - 0.08) / 0.06
                  : 0,
            pointerEvents: progress < 0.12 ? "auto" : "none",
          }}
        >
          <div className="hero__scrim" aria-hidden />
          <p className="hero__brand hero-line">Lumen Atlas</p>
          <h1 className="hero__title">
            <span className="hero-line">{content.hero.title}</span>
          </h1>
          <p className="hero__title-alt hero-line">{content.hero.titleAlt}</p>
          <p className="hero__sub hero-line">{content.hero.sub}</p>
          <p className="hero__small hero-line">{content.hero.small}</p>
          <p className="hero__scroll hero-line">{content.hero.scroll}</p>
        </div>

        <section
          id="act-2"
          className="act-section"
          style={{ opacity: cardOpacity(0.08, 0.2) }}
          aria-hidden={cardOpacity(0.08, 0.2) < 0.05}
        >
          <div className="act-section__panel">
            <p className="act-section__eyebrow">{content.act1.tag}</p>
            <h2 className="act-section__title">{content.act1.title}</h2>
            <div className="act-section__body">
              <p>{content.act1.body}</p>
            </div>
          </div>
        </section>

        <section
          id="act-3"
          className="act-section"
          style={{ opacity: cardOpacity(0.16, 0.52) }}
        >
          <div className="act-section__panel">
            <p className="act-section__eyebrow">{content.act2.tag}</p>
            <h2 className="act-section__title">{content.act2.title}</h2>
            <div className="act-section__body">
              <p>{content.act2.body}</p>
              <p className="mono-label">{content.act2.workRef}</p>
            </div>
          </div>
        </section>

        <section
          id="act-4"
          className="act-section"
          style={{ opacity: cardOpacity(0.5, 0.6) }}
        >
          <div className="act-section__panel">
            <p className="act-section__eyebrow">{content.act3.tags}</p>
            <h2 className="act-section__title">{content.act3.title}</h2>
            <div className="act-section__body">
              <p>{content.act3.body}</p>
            </div>
          </div>
        </section>

        <section
          id="act-5"
          className="act-section"
          style={{ opacity: cardOpacity(0.56, 0.9) }}
        >
          <div className="act-section__panel">
            <p className="act-section__eyebrow">{content.act4.tag}</p>
            <h2 className="act-section__title">{content.act4.title}</h2>
            <div className="act-section__body">
              <p>{content.act4.body}</p>
            </div>
          </div>
        </section>

        <section
          id="act-6"
          className="act-section act-section--finale"
          style={{ opacity: cardOpacity(0.88, 1.01) }}
        >
          <div className="act-section__panel">
            <h2 className="act-section__title">{content.finale.title}</h2>
            <div className="act-section__body">
              <p>{content.finale.body}</p>
              <p>{content.finale.about}</p>
              <TransitionLink
                href={`/${lang}/explore`}
                className={focusRingClass()}
              >
                {content.nav.concierge}
              </TransitionLink>
            </div>
          </div>
        </section>

        <section id="summary" className="sr-only">
          <h2>{content.finale.aboutHeading}</h2>
          <p>{content.finale.about}</p>
        </section>

        <RouteGuide lang={lang} />
      </div>
    </div>
  );
}
