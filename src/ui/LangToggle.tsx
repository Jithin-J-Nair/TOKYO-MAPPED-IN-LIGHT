"use client";

import { usePathname, useRouter } from "next/navigation";
import type { Lang } from "@/content";
import { focusRingClass } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";

export function LangToggle({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  const router = useRouter();
  const setLang = useSceneStore((s) => s.setLang);

  const switchTo = (next: Lang) => {
    setLang(next);
    const replaced = pathname.replace(/^\/(ja|en)/, `/${next}`);
    router.push(replaced);
  };

  return (
    <div className="lang-toggle" role="group" aria-label="Language">
      <button
        type="button"
        className={`${focusRingClass()} ${lang === "ja" ? "is-active" : ""}`}
        aria-pressed={lang === "ja"}
        onClick={() => switchTo("ja")}
      >
        JA
      </button>
      <button
        type="button"
        className={`${focusRingClass()} ${lang === "en" ? "is-active" : ""}`}
        aria-pressed={lang === "en"}
        onClick={() => switchTo("en")}
      >
        EN
      </button>
    </div>
  );
}
