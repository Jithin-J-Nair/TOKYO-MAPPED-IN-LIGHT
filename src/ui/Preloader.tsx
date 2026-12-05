"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { registerEases } from "@/motion/eases";
import { sceneRefs, useSceneStore } from "@/lib/store";
import type { Content } from "@/content";
import { playThump } from "@/audio/engine";

type Props = { content: Content };

export function Preloader({ content }: Props) {
  const loadProgress = useSceneStore((s) => s.loadProgress);
  const sceneReady = useSceneStore((s) => s.sceneReady);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const soundOn = useSceneStore((s) => s.soundOn);
  const setScrollLocked = useSceneStore((s) => s.setScrollLocked);
  const [done, setDone] = useState(false);
  const [display, setDisplay] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const point = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const purpose = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(function tick() {
      setDisplay((d) => {
        const target = Math.floor(loadProgress * 100);
        if (d >= target) return d;
        return d + 1;
      });
      requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [loadProgress]);

  useGSAP(() => {
    registerEases();
    if (!point.current) return;
    gsap.to(point.current, {
      scale: 1.4,
      duration: 1.2,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
    });
  }, []);

  useEffect(() => {
    // Max 3.5s — skippable; never block the page if GPU boot is deferred.
    const maxWait = window.setTimeout(() => finish(true), 3500);
    return () => window.clearTimeout(maxWait);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sceneReady || done) return;
    const skip = () => finish(true);
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    const t = window.setTimeout(() => finish(false), 100);
    return () => {
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneReady, done]);

  function finish(skipped: boolean) {
    if (done) return;
    setDone(true);
    registerEases();

    if (reducedMotion) {
      sceneRefs.reveal = 1;
      sceneRefs.morph = 1;
      gsap.to(root.current, {
        opacity: 0,
        duration: 0.6,
        onComplete: () => {
          setScrollLocked(false);
          if (root.current) root.current.style.display = "none";
        },
      });
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setScrollLocked(false);
        if (root.current) root.current.style.display = "none";
      },
    });

    tl.to(counter.current, { opacity: 0, scale: 0.4, duration: 0.4, ease: "snap" }, 0);
    tl.to(
      point.current,
      {
        scale: 2.2,
        duration: 0.2,
        ease: "light.out",
        onStart: () => {
          sceneRefs.bloomSpike = 3;
          if (soundOn) playThump();
        },
      },
      0.15,
    );
    tl.to(
      {},
      {
        duration: 2.4,
        ease: "light.out",
        onUpdate: function () {
          const t = this.progress();
          sceneRefs.reveal = t;
          sceneRefs.morph = t;
          sceneRefs.bloomSpike = 3 - t * 1.8;
        },
      },
      0.2,
    );
    tl.to(root.current, { opacity: 0, duration: 0.6, ease: "light.out" }, skipped ? 0.2 : 2.2);
    void purpose;
  }

  if (done && !root.current) return null;

  return (
    <div
      ref={root}
      className="preloader"
      role="status"
      aria-live="polite"
      aria-label={`Loading ${display}%`}
    >
      <div ref={point} className="preloader__point" />
      <div ref={counter} className="preloader__counter">
        {String(display).padStart(3, "0")}
      </div>
      <p ref={purpose} className="preloader__purpose">
        <span className="jp">{content.preloader.purpose}</span>
        <span className="en">{content.preloader.purposeEn}</span>
      </p>
      <p className="preloader__hint">{content.preloader.soundHint}</p>
    </div>
  );
}
