"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { Content, Lang } from "@/content";
import { prefersReducedMotion } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";
import { Cursor } from "./Cursor";
import { Footer } from "./Footer";
import { Nav } from "./Nav";
import { Preloader } from "./Preloader";

type Props = {
  lang: Lang;
  content: Content;
  children: React.ReactNode;
};

export function Chrome({ lang, content, children }: Props) {
  const pathname = usePathname();
  const setReducedMotion = useSceneStore((s) => s.setReducedMotion);
  const setLang = useSceneStore((s) => s.setLang);
  const setRoute = useSceneStore((s) => s.setRoute);
  const tier = useSceneStore((s) => s.tier);

  useEffect(() => {
    setLang(lang);
    setReducedMotion(prefersReducedMotion());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [lang, setLang, setReducedMotion]);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.includes("/concierge")) setRoute("concierge");
    else if (pathname.includes("/work/")) setRoute("work");
    else setRoute("home");
  }, [pathname, setRoute]);

  return (
    <>
      <Nav lang={lang} content={content} />
      <Cursor />
      {tier !== "static" ? <Preloader content={content} /> : null}
      <div className="chrome-root">{children}</div>
      <Footer content={content} />
    </>
  );
}
