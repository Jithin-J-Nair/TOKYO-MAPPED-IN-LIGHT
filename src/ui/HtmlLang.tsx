"use client";

import { useEffect } from "react";
import type { Lang } from "@/content";

export function HtmlLang({ lang }: { lang: Lang }) {
  useEffect(() => {
    document.documentElement.lang = lang;
    document.body.dataset.lang = lang;
  }, [lang]);
  return null;
}
