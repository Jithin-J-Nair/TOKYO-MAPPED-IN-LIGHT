"use client";

import type { Content, Lang } from "@/content";
import { TransitionLink } from "./TransitionLink";
import { LangToggle } from "./LangToggle";
import { SoundToggle } from "./SoundToggle";
import { focusRingClass } from "@/lib/a11y";

type Props = { lang: Lang; content: Content };

export function Nav({ lang, content }: Props) {
  return (
    <header className="site-nav">
      <a href="#summary" className={`skip-link ${focusRingClass()}`}>
        {content.nav.skip}
      </a>
      <div className="site-nav__brand">
        <TransitionLink href={`/${lang}`} className={focusRingClass()}>
          Lumen Atlas
        </TransitionLink>
        <span className="site-nav__concept">光で描く東京</span>
      </div>
      <nav className="site-nav__links" aria-label="Primary">
        <TransitionLink href={`/${lang}`} className={focusRingClass()}>
          {content.nav.journey}
        </TransitionLink>
        <TransitionLink href={`/${lang}/concierge`} className={focusRingClass()}>
          {content.nav.concierge}
        </TransitionLink>
        <TransitionLink href={`/${lang}/work/roppongi-hills`} className={focusRingClass()}>
          {content.nav.work}
        </TransitionLink>
      </nav>
      <div className="site-nav__controls">
        <LangToggle lang={lang} />
        <SoundToggle label={content.footer.sound} />
      </div>
    </header>
  );
}
