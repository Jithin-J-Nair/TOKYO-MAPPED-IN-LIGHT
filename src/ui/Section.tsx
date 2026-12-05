"use client";

import type { ReactNode } from "react";
import clsx from "clsx";

type Props = {
  id: string;
  eyebrow?: string;
  title: string;
  titleAlt?: string;
  children: ReactNode;
  className?: string;
};

export function Section({ id, eyebrow, title, titleAlt, children, className }: Props) {
  return (
    <section id={id} className={clsx("act-section", className)} aria-labelledby={`${id}-title`}>
      <div className="act-section__panel">
        {eyebrow ? <p className="act-section__eyebrow">{eyebrow}</p> : null}
        <h2 id={`${id}-title`} className="act-section__title">
          {title}
        </h2>
        {titleAlt ? <p className="act-section__title-alt">{titleAlt}</p> : null}
        <div className="act-section__body">{children}</div>
      </div>
    </section>
  );
}
