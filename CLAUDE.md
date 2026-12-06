# Project: Tokyo Station — Indoor Wayfinding

This repository is a focused indoor-navigation visualization for Tokyo Station. The former Lumen Atlas city-experience implementation has been removed.

## Source of truth
- `README.md` describes the experience, source provenance and limitations.
- `src/data/station.ts` contains simplified local-metre geometry derived from the supplied JR Tokyo Station indoor GIS Shapefiles.
- `src/gl/StationScene.tsx` renders the layered 3D station.
- `src/ui/StationExperience.tsx` owns the user-facing journey UI.

## Engineering rules
- The supplied archive contains 1F, 0F and B1F geometry only.
- Never invent B2F/B3F geometry or claim the demo route is a validated route.
- The archive metadata says the source data was not surveyed; do not present it as survey-grade.
- Keep GIS geometry and UI state separate.
- Keep the 3D scene interactive and responsive; avoid allocations inside frame loops.
- Preserve keyboard access, reduced-motion support and a useful non-WebGL fallback.
- Keep the original Cursor and Claude skills in `.cursor/rules` and `.claude/skills`.
- Validate with `pnpm lint`, `pnpm build` and `pnpm test:e2e`.
