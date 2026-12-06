# Decisions — Tokyo Station 3D Navigation

## Reference
Watched WhatsApp walkthrough. Target: GIS symbolic-realism blueprint you can **explore**, not a forced auto-route movie.

## Architecture
1. **Default = Explorer**: OrbitControls (drag rotate / pan, scroll zoom). WASD + arrows move. Q/E (or Floor ↑↓) change levels with animated opacity + height.
2. **Zoom out**: distance → explode floor stack → whole Tokyo Station readable as layered blueprint.
3. **Look**: Warm ground `#E8E6E1`; per-floor tints (B1 cool, 1F warm); Lambert + lights so slabs are actually visible; dark edges; traveler `#4285F4`.
4. **Route**: Optional overlay only (button). No auto self-routing / cinematic play-by-default.
5. **HUD**: Floor chip + explorer hints; no blocking splash cards.

## Log
- **2026-12-06**: Blank viewport report — pale MeshBasic + auto-cinematic follow washed out geometry; rebuilt explorer-first with stronger materials.
- **2026-12-06**: Removed default self-routing; Route is opt-in.
- **2026-12-06**: Scroll zoom + Whole station framing; floor transition animation.
