"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { getRouteCameraPreset, sampleCamera } from "./systems/cameraRig";
import { Post } from "./post/Post";
import type { TierConfig } from "./systems/tiers";
import { sceneRefs, useSceneStore } from "@/lib/store";

type Props = {
  tier: TierConfig;
};

/**
 * Milestone 2 placeholder: empty styled scene.
 * Station geometry lands in milestone 3.
 */
export function Scene({ tier }: Props) {
  const { camera, gl } = useThree();
  const reduced = useSceneStore((s) => s.reducedMotion);
  const route = useSceneStore((s) => s.route);
  const setLoadProgress = useSceneStore((s) => s.setLoadProgress);
  const setSceneReady = useSceneStore((s) => s.setSceneReady);
  const compiled = useRef(false);

  useEffect(() => {
    setLoadProgress(0.4);
    const t = window.setTimeout(() => {
      setLoadProgress(1);
      setSceneReady(true);
      if (typeof window !== "undefined") {
        (window as Window & { __SCENE_READY__?: boolean }).__SCENE_READY__ = true;
      }
    }, 200);
    return () => window.clearTimeout(t);
  }, [setLoadProgress, setSceneReady]);

  useEffect(() => {
    if (compiled.current) return;
    compiled.current = true;
    void gl;
  }, [gl]);

  useFrame((_state, dt) => {
    sceneRefs.reducedMotion = reduced;
    const p = sceneRefs.progress;
    const cam =
      route !== "home"
        ? (() => {
            const preset = getRouteCameraPreset(route);
            return {
              position: preset.position,
              lookAt: preset.lookAt,
              bank: 0,
              fov: preset.fov,
            };
          })()
        : sampleCamera(p, reduced);

    if (reduced) {
      camera.position.copy(cam.position);
      camera.lookAt(cam.lookAt);
    } else {
      damp3(camera.position, cam.position.toArray() as [number, number, number], 4, dt);
      const target = (camera as THREE.PerspectiveCamera).userData.lookTarget as
        | THREE.Vector3
        | undefined;
      if (!target) {
        (camera as THREE.PerspectiveCamera).userData.lookTarget = cam.lookAt.clone();
      } else {
        damp3(target, cam.lookAt.toArray() as [number, number, number], 5, dt);
        camera.lookAt(target);
      }
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.damp(camera.fov, cam.fov, 4, dt);
      camera.updateProjectionMatrix();
    }

    const act =
      p < 0.08 ? 1 : p < 0.16 ? 2 : p < 0.5 ? 3 : p < 0.56 ? 4 : p < 0.88 ? 5 : 6;
    useSceneStore.getState().setAct(act);
  });

  return (
    <>
      <color attach="background" args={["#07080B"]} />
      <fog attach="fog" args={["#07080B", 200, 1200]} />
      {/* Temporary ground plane until StationModel */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} frustumCulled={false}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial color="#0E1014" />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <circleGeometry args={[1.6, 32]} />
        <meshBasicMaterial color="#E61428" />
      </mesh>
      {tier.tier !== "static" ? <Post tier={tier} /> : null}
    </>
  );
}
