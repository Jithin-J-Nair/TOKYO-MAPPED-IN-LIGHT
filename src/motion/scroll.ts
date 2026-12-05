"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { registerEases } from "./eases";
import { createLenis, destroyLenis, getLenis, lockScroll, unlockScroll } from "./lenis";
import { sceneRefs, useSceneStore } from "@/lib/store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function useJourneyScroll(containerRef: React.RefObject<HTMLElement | null>) {
  const setProgress = useSceneStore((s) => s.setProgress);
  const scrollLocked = useSceneStore((s) => s.scrollLocked);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const lastP = useRef(0);

  useGSAP(
    () => {
      registerEases();
      const el = containerRef.current;
      if (!el) return;

      createLenis();

      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: 1.2,
        onUpdate: (self) => {
          const p = self.progress;
          sceneRefs.scrollVelocity = p - lastP.current;
          lastP.current = p;
          sceneRefs.progress = p;
          setProgress(p);
        },
      });

      return () => {
        st.kill();
        destroyLenis();
      };
    },
    { dependencies: [containerRef, setProgress], revertOnUpdate: true },
  );

  useEffect(() => {
    if (scrollLocked || reducedMotion) {
      lockScroll();
    } else {
      unlockScroll();
    }
  }, [scrollLocked, reducedMotion]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("qa") === "1") {
      (window as Window & { __setProgress?: (p: number) => void }).__setProgress = (
        p: number,
      ) => {
        sceneRefs.progress = p;
        setProgress(p);
        const lenis = getLenis();
        const el = containerRef.current;
        if (el) {
          const max = el.scrollHeight - window.innerHeight;
          const y = Math.max(0, Math.min(1, p)) * max;
          if (lenis) lenis.scrollTo(y, { immediate: true });
          else window.scrollTo(0, y);
          ScrollTrigger.update();
        }
      };
    }
  }, [containerRef, setProgress]);
}
