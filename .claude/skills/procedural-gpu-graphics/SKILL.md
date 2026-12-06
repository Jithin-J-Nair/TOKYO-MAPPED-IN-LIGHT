---
name: procedural-gpu-graphics
description: Browser-native route particles and X-ray Points for Tokyo Station. Use when adding GPU particles or shaders along the nav spline.
---

# Procedural GPU Graphics

## Stack
Three.js `BufferGeometry` + `Points` + `ShaderMaterial` / `PointsMaterial`. No TouchDesigner runtime. No per-particle React nodes.

## Patterns
- Sample N points along route polyline; upload once; animate `uOffset` uniform.
- Vertical segments: particles follow 3D polyline including stairs.
- Finale X-ray: raise point size / opacity; do not allocate in `frame()`.

## Failure modes
- `new Vector3` inside rAF.
- Recreating geometry each frame.
- Excessive bloom.

## Verify
Route particles move with journey `progress`; GPU memory stable over 60s.
