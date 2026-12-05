"use client";

import { useEffect } from "react";
import {
  pauseAudioHidden,
  setMasterMuted,
  startAudio,
} from "@/audio/engine";
import { focusRingClass } from "@/lib/a11y";
import { useSceneStore } from "@/lib/store";

export function SoundToggle({ label }: { label: string }) {
  const soundOn = useSceneStore((s) => s.soundOn);
  const setSoundOn = useSceneStore((s) => s.setSoundOn);

  useEffect(() => {
    const saved = localStorage.getItem("tml-sound");
    if (saved === "1") {
      // still OFF until user clicks — only remember preference for UI after first gesture
    }
  }, []);

  useEffect(() => {
    const onVis = () => pauseAudioHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const toggle = async () => {
    if (!soundOn) {
      await startAudio();
      setSoundOn(true);
      setMasterMuted(false);
      localStorage.setItem("tml-sound", "1");
    } else {
      setSoundOn(false);
      setMasterMuted(true);
      localStorage.setItem("tml-sound", "0");
    }
  };

  return (
    <button
      type="button"
      className={`sound-toggle ${focusRingClass()}`}
      aria-pressed={soundOn}
      onClick={toggle}
    >
      {label}: {soundOn ? "ON" : "OFF"}
    </button>
  );
}
