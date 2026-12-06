# Decisions — Tokyo Station 3D Navigation

## Plan (≤15 lines)
1. Branch `cursor/tokyo-station-3d-nav-f4ca`; place zip at `data/shapefile.zip` (gitignored).
2. Replace Next.js with Vite + TypeScript + Three.js (exact pins); vanilla DOM HUD.
3. Phase 0: reuse global skills; skip failed installs; never commit skills.
4. Phase 1: Python build → `public/data/` (JR station geometry + full network).
5. Local ENU metres; FLOOR_H=4.6; earcut; assert JR counts.
6. Phase 2: glass + edges, magenta route, floor focus / explode.
7. Phase 3: A* + EN/JA legs; demo Marunouchi Central → Nihonbashi + cross-floor.
8. Phase 4: cinematic HUD (paper look, instruction + journey cards).
9. Phase 5: FPS walk, collision, vertical rides.
10. Phase 6: vitest + Playwright; README attribution; open PR (no merge).

## Log
- **2026-12-06**: Vite over Next.js — mission requires static `dist/` and vanilla HUD.
- **2026-12-06**: Raw zip gitignored; commit only processed `public/data/`.
- **2026-12-06**: Skills stay global (`.cursor/skills` / `.agents/skills`); not vendored.
- **2026-12-06**: Phase 1 builds JR Tokyo Station (`1.`) fully; other facilities listed in manifest for later streaming.
- **2026-12-06**: Unresolved MLIT category codes render neutral with no label.
