<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project: Tokyo, Mapped in Light — unofficial Lumen Atlas concept
Read before every task: DECISIONS.md (this contract), DECISIONS.md.
Skills: .claude/skills/* (Cursor mirror: .cursor/rules/*.mdc). Before touching GSAP, read gsap-core, gsap-scrolltrigger, gsap-react, gsap-performance.
Before touching 3D, read threejs-react-three-fiber, threejs-shaders, threejs-postprocessing, threejs-performance.
Before UI/visual decisions, read frontend-design and web-design-guidelines. Before tests, read webapp-testing.
Rules:
- One persistent R3F <Canvas> in the root layout. Never unmount it.
- Custom ShaderMaterials for hero visuals. Shared chunks in src/gl/shaders/chunks.
- All animation: GSAP (useGSAP + context cleanup). Lenis drives scroll via gsap.ticker.
- No lorem. No fake metrics. No Lumen Atlas logo files. No secrets in git.
- prefers-reduced-motion and low GPU tier must always work.
- Commit after each phase: "phase-N: <summary>".
- Never ask the user questions; use the defaults in DECISIONS.md §4.
