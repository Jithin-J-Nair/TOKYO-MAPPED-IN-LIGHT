"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { damp3 } from "maath/easing";
import { OrbitControls } from "@react-three/drei";
import { StationModel } from "./objects/StationModel";
import { RoutePath } from "./objects/RoutePath";
import { ExploreRoute } from "./objects/ExploreRoute";
import { getRouteCameraPreset, sampleCamera } from "./systems/cameraRig";
import { Post } from "./post/Post";
import type { TierConfig } from "./systems/tiers";
import { sceneRefs, useSceneStore } from "@/lib/store";

type Props = {
  tier: TierConfig;
};

export function Scene({ tier }: Props) {
  const { camera } = useThree();
  const reduced = useSceneStore((s) => s.reducedMotion);
  const route = useSceneStore((s) => s.route);
  const exploreLevel = useSceneStore((s) => s.exploreLevel);
  const setLoadProgress = useSceneStore((s) => s.setLoadProgress);
  const setSceneReady = useSceneStore((s) => s.setSceneReady);
  const stationReady = useRef(false);
  const exploring = route === "explore";

  useEffect(() => {
    setLoadProgress(0.2);
  }, [setLoadProgress]);

  const onStationReady = () => {
    stationReady.current = true;
    setLoadProgress(1);
    setSceneReady(true);
    if (typeof window !== "undefined") {
      (window as Window & { __SCENE_READY__?: boolean }).__SCENE_READY__ = true;
    }
  };

  // Priority 1: runs after RoutePath (-1) so follow-dot pose is current
  useFrame((_state, dt) => {
    sceneRefs.reducedMotion = reduced;
    const p = sceneRefs.progress;

    // Plan → tilt: room height scale 0→1 over 0.08–0.16
    const tilt = THREE.MathUtils.clamp((p - 0.08) / 0.08, 0, 1);
    sceneRefs.roomHeightScale = reduced ? 1 : tilt;

    // Default stacked opacities; Route A cutaway fades G while underground
    let gOp = 1;
    let b1Op = 0.35;
    if (exploring) {
      if (exploreLevel === "G") {
        gOp = 1;
        b1Op = 0.08;
      } else if (exploreLevel === "B1") {
        gOp = 0.12;
        b1Op = 1;
      } else {
        gOp = 0.85;
        b1Op = 0.55;
      }
      sceneRefs.roomHeightScale = 1;
    } else if (p < 0.08) {
      gOp = 1;
      b1Op = 0.25;
    } else if (p < 0.16) {
      b1Op = 0.35;
    } else if (p >= 0.28 && p < 0.5) {
      // descending on Route A
      gOp = 1 - THREE.MathUtils.clamp((p - 0.28) / 0.12, 0, 1);
      b1Op = 0.35 + (1 - gOp) * 0.55;
    } else if (p >= 0.5 && p < 0.56) {
      gOp = 0.85;
      b1Op = 0.5;
    } else if (p >= 0.56 && p < 0.88) {
      // Route B rising
      gOp = THREE.MathUtils.clamp((p - 0.56) / 0.12, 0, 1);
      b1Op = 1 - gOp * 0.4;
    } else {
      gOp = 1;
      b1Op = 0.4;
    }
    sceneRefs.levelGOpacity = gOp;
    sceneRefs.levelB1Opacity = b1Op;

    if (!exploring) {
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
        // Snappier follow so scroll jumps (QA) and turns stay readable
      damp3(camera.position, cam.position.toArray() as [number, number, number], 8, dt);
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
    }
  }, 1);

  // Plan camera sits ~900 m up — fog must not eat the footprint
  const fogFar = exploring ? 900 : 2800;
  const fogNear = exploring ? 200 : 600;

  return (
    <>
      <color attach="background" args={["#07080B"]} />
      <fog attach="fog" args={["#07080B", fogNear, fogFar]} />
      <StationModel onReady={onStationReady} />
      {exploring ? <ExploreRoute /> : <RoutePath />}
      {exploring ? (
        <OrbitControls
          makeDefault
          enablePan
          enableZoom
          enableDamping={!reduced}
          minPolarAngle={THREE.MathUtils.degToRad(25)}
          maxPolarAngle={THREE.MathUtils.degToRad(75)}
          minDistance={40}
          maxDistance={600}
          target={[0, -4, -80]}
          keyPanSpeed={12}
          listenToKeyEvents={
            typeof window !== "undefined" ? window : undefined
          }
        />
      ) : null}
      {tier.tier !== "static" ? <Post tier={tier} /> : null}
    </>
  );
}
