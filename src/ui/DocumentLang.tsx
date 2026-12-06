"use client";

import { useEffect } from "react";

export function DocumentLang({ lang }: { lang: "ja" | "en" }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
