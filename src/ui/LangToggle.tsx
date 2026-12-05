"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Lang } from "@/content";
import { focusRingClass } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";

function LangToggleInner({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const setLang = useSceneStore((s) => s.setLang);
  const search = searchParams?.toString();
  const qs = search ? `?${search}` : "";

  const hrefFor = (next: Lang) =>
    `${pathname.replace(/^\/(ja|en)/, `/${next}`)}${qs}`;

  const go = (next: Lang) => {
    setLang(next);
    // Hard navigation avoids flaky App Router soft-nav while Lenis locks scroll
    window.location.assign(hrefFor(next));
  };

  return (
    <div className="lang-toggle" role="group" aria-label="Language">
      <button
        type="button"
        className={`${focusRingClass()} ${lang === "ja" ? "is-active" : ""}`}
        aria-pressed={lang === "ja"}
        data-lang-href={hrefFor("ja")}
        onClick={() => go("ja")}
      >
        JA
      </button>
      <button
        type="button"
        className={`${focusRingClass()} ${lang === "en" ? "is-active" : ""}`}
        aria-pressed={lang === "en"}
        data-lang-href={hrefFor("en")}
        onClick={() => go("en")}
      >
        EN
      </button>
    </div>
  );
}

export function LangToggle({ lang }: { lang: Lang }) {
  return (
    <Suspense fallback={<div className="lang-toggle">JA EN</div>}>
      <LangToggleInner lang={lang} />
    </Suspense>
  );
}
