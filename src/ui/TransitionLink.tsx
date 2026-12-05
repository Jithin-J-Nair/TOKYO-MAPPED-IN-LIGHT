"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import gsap from "gsap";
import { registerEases } from "@/motion/eases";
import { sceneRefs, useSceneStore } from "@/lib/store";

type Props = ComponentProps<typeof Link>;

export function TransitionLink({ href, onClick, children, ...rest }: Props) {
  const router = useRouter();
  const reduced = useSceneStore((s) => s.reducedMotion);
  const setTransition = useSceneStore((s) => s.setTransition);
  const setRoute = useSceneStore((s) => s.setRoute);

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = typeof href === "string" ? href : href.pathname || "/";
    if (url.startsWith("http")) return;
    e.preventDefault();
    registerEases();

    const go = () => {
      const path = url;
      if (path.includes("concierge")) setRoute("concierge");
      else if (path.includes("/work/")) setRoute("work");
      else setRoute("home");
      router.push(path);
    };

    if (reduced) {
      setTransition(1);
      sceneRefs.transition = 1;
      go();
      gsap.to(sceneRefs, {
        transition: 0,
        duration: 0.3,
        onUpdate: () => setTransition(sceneRefs.transition),
      });
      return;
    }

    const obj = { t: 0 };
    gsap.to(obj, {
      t: 1,
      duration: 0.7,
      ease: "light.inOut",
      onUpdate: () => {
        sceneRefs.transition = obj.t;
        setTransition(obj.t);
      },
      onComplete: () => {
        go();
        gsap.to(obj, {
          t: 0,
          duration: 0.7,
          ease: "light.inOut",
          onUpdate: () => {
            sceneRefs.transition = obj.t;
            setTransition(obj.t);
          },
        });
      },
    });
  };

  return (
    <Link href={href} onClick={handle} {...rest}>
      {children}
    </Link>
  );
}
