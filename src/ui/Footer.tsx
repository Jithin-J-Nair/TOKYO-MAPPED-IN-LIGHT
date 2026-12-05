"use client";

import type { Content } from "@/content";
import { focusRingClass } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";
import { SoundToggle } from "./SoundToggle";

export function Footer({ content }: { content: Content }) {
  const reduced = useSceneStore((s) => s.reducedMotion);
  const setReduced = useSceneStore((s) => s.setReducedMotion);

  return (
    <footer className="site-footer" id="footer">
      <p className="site-footer__disclaimer">{content.footer.disclaimer}</p>
      <p className="site-footer__author">{content.finale.credits}</p>
      <p className="site-footer__note">{content.footer.author}</p>
      <div className="site-footer__controls">
        <button
          type="button"
          className={focusRingClass()}
          aria-pressed={reduced}
          onClick={() => setReduced(!reduced)}
        >
          {content.footer.reduceMotion}
        </button>
        <SoundToggle label={content.footer.sound} />
      </div>
    </footer>
  );
}
