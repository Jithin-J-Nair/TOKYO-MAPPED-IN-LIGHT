---
name: cinematic-camera-choreography
description: Rigid follow-cam and GSAP opening/finale for Tokyo Station journey mode. Use when editing camera, opening tilt, or explode finale.
---

# Cinematic Camera Choreography

## Modes
1. **Journey (default)** — locked pitch (~50°), FOV ~20–28, rigid offset behind traveller tangent. No orbit spring.
2. **Explore** — OrbitControls optional; does not own journey progress.
3. **Opening** — GSAP timeline: plan → tilt → route light → traveller.
4. **Finale** — pull back + floor explode; route stays lit.

## Rules
- Camera samples **route progress** (`u ∈ [0,1]`), not mouse.
- Separate `FollowCam` from `JourneyController` and HUD.
- `prefers-reduced-motion`: skip GSAP; snap poses.

## Failure modes
- Spring damping → shake.
- Orbit fighting follow every frame.
- Losing traveller on floor change (keep look-at on samplePath).

## Verify
Play demo journey; traveller stays mid-frame; no title overlay blocking map.
