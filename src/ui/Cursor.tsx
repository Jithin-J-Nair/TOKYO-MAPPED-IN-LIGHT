"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { isTouchDevice } from "@/lib/a11y";
import { sceneRefs } from "@/lib/store";

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const coords = useRef<HTMLDivElement>(null);
  const pos = useRef({ x: 0, y: 0 });
  const ringPos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (isTouchDevice()) return;
    document.documentElement.classList.add("has-custom-cursor");

    const onMove = (e: PointerEvent) => {
      pos.current.x = e.clientX;
      pos.current.y = e.clientY;
      if (dot.current) {
        gsap.set(dot.current, { x: e.clientX, y: e.clientY });
      }
      const target = (e.target as HTMLElement)?.closest?.(
        "a, button, input, textarea, [data-cursor]",
      );
      if (ring.current) {
        if (target) {
          const r = target.getBoundingClientRect();
          gsap.to(ring.current, {
            x: r.left + r.width / 2,
            y: r.top + r.height / 2,
            width: r.width + 16,
            height: r.height + 16,
            borderRadius: 8,
            duration: 0.35,
            ease: "light.out",
          });
          ring.current.dataset.mode = "target";
        } else {
          ring.current.dataset.mode = "canvas";
        }
      }
      if (coords.current) {
        // stylized fake map projection
        const lat = 35.66 + (0.5 - sceneRefs.pointer.y) * 0.08;
        const lon = 139.74 + (sceneRefs.pointer.x - 0.5) * 0.1;
        coords.current.textContent = `${lat.toFixed(2)}N ${lon.toFixed(2)}E`;
      }
    };

    const tick = () => {
      // damp ring toward cursor when not over target
      if (ring.current?.dataset.mode !== "target") {
        ringPos.current.x += (pos.current.x - ringPos.current.x) * 0.18;
        ringPos.current.y += (pos.current.y - ringPos.current.y) * 0.18;
        gsap.set(ring.current, {
          x: ringPos.current.x,
          y: ringPos.current.y,
          width: 36,
          height: 36,
          borderRadius: 999,
        });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, []);

  if (typeof window !== "undefined" && isTouchDevice()) return null;

  return (
    <div className="cursor" aria-hidden>
      <div ref={dot} className="cursor__dot" />
      <div ref={ring} className="cursor__ring" data-mode="canvas">
        <span className="cursor__cross">+</span>
      </div>
      <div ref={coords} className="cursor__coords" />
    </div>
  );
}
