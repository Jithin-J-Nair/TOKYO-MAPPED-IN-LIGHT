"use client";

import { create } from "zustand";
import type { Lang } from "@/content";

export type GpuTier = "high" | "mid" | "low" | "static";

type SceneStore = {
  progress: number;
  act: number;
  hoveredPoi: string | null;
  activePois: string[];
  tier: GpuTier;
  reducedMotion: boolean;
  soundOn: boolean;
  lang: Lang;
  route: string;
  transition: number;
  loadProgress: number;
  sceneReady: boolean;
  mapLayer: "tourism" | "transit" | "shops";
  scrollLocked: boolean;
  exploreLevel: "G" | "B1" | "both";
  explorePath: number[];
  exploreNodes: [string, number, number, number, string][];
  exploreMetres: number;
  setProgress: (v: number) => void;
  setAct: (v: number) => void;
  setHoveredPoi: (id: string | null) => void;
  setActivePois: (ids: string[]) => void;
  setTier: (t: GpuTier) => void;
  setReducedMotion: (v: boolean) => void;
  setSoundOn: (v: boolean) => void;
  setLang: (l: Lang) => void;
  setRoute: (r: string) => void;
  setTransition: (v: number) => void;
  setLoadProgress: (v: number) => void;
  setSceneReady: (v: boolean) => void;
  setMapLayer: (l: "tourism" | "transit" | "shops") => void;
  setScrollLocked: (v: boolean) => void;
  setExploreLevel: (l: "G" | "B1" | "both") => void;
  setExplorePath: (
    path: number[],
    nodes: [string, number, number, number, string][],
    metres: number,
  ) => void;
};

export const useSceneStore = create<SceneStore>((set) => ({
  progress: 0,
  act: 0,
  hoveredPoi: null,
  activePois: [],
  tier: "mid",
  reducedMotion: false,
  soundOn: false,
  lang: "ja",
  route: "home",
  transition: 0,
  loadProgress: 0,
  sceneReady: false,
  mapLayer: "tourism",
  scrollLocked: true,
  exploreLevel: "both",
  explorePath: [],
  exploreNodes: [],
  exploreMetres: 0,
  setProgress: (progress) => set({ progress }),
  setAct: (act) => set({ act }),
  setHoveredPoi: (hoveredPoi) => set({ hoveredPoi }),
  setActivePois: (activePois) => set({ activePois }),
  setTier: (tier) => set({ tier }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setSoundOn: (soundOn) => set({ soundOn }),
  setLang: (lang) => set({ lang }),
  setRoute: (route) => set({ route }),
  setTransition: (transition) => set({ transition }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  setMapLayer: (mapLayer) => set({ mapLayer }),
  setScrollLocked: (scrollLocked) => set({ scrollLocked }),
  setExploreLevel: (exploreLevel) => set({ exploreLevel }),
  setExplorePath: (explorePath, exploreNodes, exploreMetres) =>
    set({ explorePath, exploreNodes, exploreMetres }),
}));

/** Mutable refs read inside useFrame — avoid React re-renders per frame. */
export const sceneRefs = {
  progress: 0,
  mapMode: 0,
  morph: 0,
  reveal: 0,
  bloomSpike: 1.2,
  scrollVelocity: 0,
  fluidEnabled: true,
  pointer: { x: 0, y: 0, vx: 0, vy: 0, down: false },
  cameraBank: 0,
  fov: 45,
  transition: 0,
  activePois: new Set<string>(),
  reducedMotion: false,
  fluidVelocity: null as unknown,
  fluidDye: null as unknown,
  levelGOpacity: 1,
  levelB1Opacity: 0.35,
  roomHeightScale: 1,
  dotActive: false,
  dotPosition: null as { x: number; y: number; z: number } | null,
  dotTangent: null as { x: number; y: number; z: number } | null,
};
