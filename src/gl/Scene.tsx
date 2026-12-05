"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { City, useCityWorker } from "./objects/City";
import { Ground } from "./objects/Ground";
import { LightParticles } from "./objects/LightParticles";
import { Pins } from "./objects/Pins";
import { Routes } from "./objects/Routes";
import { Tower } from "./objects/Tower";
import { Labels } from "./objects/Labels";
import { sampleCamera } from "./systems/cameraRig";
import { FluidSim } from "./systems/fluid";
import { Post } from "./post/Post";
import type { TierConfig } from "./systems/tiers";
import { sceneRefs, useSceneStore } from "@/lib/store";

type Props = {
  tier: TierConfig;
};

function morphForProgress(p: number): "point" | "city" | "map" | "tower" | "constellation" {
  if (p < 0.02) return "point";
  if (p < 0.14) return "city";
  if (p < 0.32) return "map";
  if (p < 0.5) return "tower";
  if (p < 0.68) return "city";
  if (p < 0.86) return "constellation";
  return "city";
}

export function Scene({ tier }: Props) {
  const { camera, gl, size } = useThree();
  const reduced = useSceneStore((s) => s.reducedMotion);
  const { data: city, progress: cityProgress } = useCityWorker(tier.maxBuildings);
  const setLoadProgress = useSceneStore((s) => s.setLoadProgress);
  const setSceneReady = useSceneStore((s) => s.setSceneReady);
  const loadProgress = useSceneStore((s) => s.loadProgress);

  const fluid = useMemo(() => {
    if (tier.fluidSize <= 0) return null;
    return new FluidSim(tier.fluidSize, tier.tier === "high" ? 20 : 10);
  }, [tier.fluidSize, tier.tier]);

  const [fluidVel, setFluidVel] = useState<THREE.Texture | null>(null);
  const [fluidDye, setFluidDye] = useState<THREE.Texture | null>(null);
  const lastPtr = useRef({ x: 0.5, y: 0.5 });
  const compiled = useRef(false);

  useEffect(() => {
    setLoadProgress(Math.max(loadProgress, cityProgress));
  }, [cityProgress, loadProgress, setLoadProgress]);

  useEffect(() => {
    if (!city || compiled.current) return;
    // mark shader compile progress
    setLoadProgress(0.7);
    try {
      gl.compile(gl.domElement as unknown as never, camera as never);
    } catch {
      // compile API varies; ignore
    }
    compiled.current = true;
    setLoadProgress(0.95);
    setTimeout(() => {
      setLoadProgress(1);
      setSceneReady(true);
      if (typeof window !== "undefined") {
        (window as Window & { __SCENE_READY__?: boolean }).__SCENE_READY__ = true;
      }
    }, 200);
  }, [city, camera, gl, setLoadProgress, setSceneReady]);

  useEffect(() => () => fluid?.dispose(), [fluid]);

  useFrame((state, dt) => {
    sceneRefs.reducedMotion = reduced;
    const p = sceneRefs.progress;

    // map mode scrub
    sceneRefs.mapMode = THREE.MathUtils.clamp((p - 0.14) / 0.08, 0, 1) *
      (1 - THREE.MathUtils.clamp((p - 0.3) / 0.06, 0, 1));

    // morph amount — keep high after first explosion
    if (sceneRefs.reveal > 0.99) {
      sceneRefs.morph = 1;
    }

    const cam = sampleCamera(p, reduced);
    if (reduced) {
      camera.position.copy(cam.position);
      camera.lookAt(cam.lookAt);
    } else {
      damp3(camera.position, cam.position.toArray() as [number, number, number], 4, dt);
      // look-at via temp
      const target = (camera as THREE.PerspectiveCamera).userData.lookTarget as
        | THREE.Vector3
        | undefined;
      if (!target) {
        (camera as THREE.PerspectiveCamera).userData.lookTarget = cam.lookAt.clone();
      } else {
        damp3(target, cam.lookAt.toArray() as [number, number, number], 5, dt);
        camera.lookAt(target);
      }
      camera.rotation.z = THREE.MathUtils.damp(
        camera.rotation.z,
        cam.bank,
        4,
        dt,
      );
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.damp(camera.fov, cam.fov, 4, dt);
      camera.updateProjectionMatrix();
    }

    // fluid
    if (fluid && !reduced) {
      const ptr = sceneRefs.pointer;
      const dx = ptr.x - lastPtr.current.x;
      const dy = ptr.y - lastPtr.current.y;
      if (Math.hypot(dx, dy) > 0.0005) {
        fluid.splat(gl, ptr.x, 1 - ptr.y, dx, -dy);
      }
      lastPtr.current = { x: ptr.x, y: ptr.y };
      fluid.step(gl, dt);
      setFluidVel(fluid.velocityTexture);
      setFluidDye(fluid.dyeTexture);
    } else if (tier.fluidSize === 0) {
      // encode ripple into a 1x1-ish fallback — skip, Post handles no-fluid
    }

    // act index
    const act =
      p < 0.12 ? 1 : p < 0.32 ? 2 : p < 0.5 ? 3 : p < 0.68 ? 4 : p < 0.86 ? 5 : 6;
    useSceneStore.getState().setAct(act);
  });

  // pointer
  useEffect(() => {
    const el = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      sceneRefs.pointer.vx = x - sceneRefs.pointer.x;
      sceneRefs.pointer.vy = y - sceneRefs.pointer.y;
      sceneRefs.pointer.x = x;
      sceneRefs.pointer.y = y;
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, [gl]);

  void size;

  const morph = morphForProgress(sceneRefs.progress);

  return (
    <>
      <color attach="background" args={["#07080B"]} />
      <fog attach="fog" args={["#07080B", 400, 1600]} />
      <Ground />
      <City data={city} />
      <LightParticles
        size={tier.particleSize}
        city={city}
        fluidTex={fluidVel}
        morphName={morph}
      />
      <Pins />
      <Routes />
      <Tower />
      <Labels />
      {tier.tier !== "static" ? (
        <Post tier={tier} fluidVelocity={fluidVel} fluidDye={fluidDye} />
      ) : null}
    </>
  );
}
