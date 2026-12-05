# Project: Tokyo, Mapped in Light — Lumen Atlas concept
Read before every task: DECISIONS.md and README.md.
Skills: .claude/skills/* (Cursor mirror: .cursor/rules/*.mdc). Before touching GSAP, read gsap-core, gsap-scrolltrigger, gsap-react, gsap-performance.
Before touching 3D, read threejs-react-three-fiber, threejs-shaders, threejs-postprocessing, threejs-performance.
Before UI/visual decisions, read frontend-design and web-design-guidelines. Before tests, read webapp-testing.
Rules:
- One persistent R3F <Canvas> in the root layout. Never unmount it.
- Custom ShaderMaterials for hero visuals. Shared chunks in src/gl/shaders/chunks.
- All animation: GSAP (useGSAP + context cleanup). Lenis drives scroll via gsap.ticker.
- No lorem. No fake metrics. No secrets in git. Brand as Lumen Atlas / ルーメンアトラス.
- prefers-reduced-motion and low GPU tier must always work.
- Commit after each phase: "phase-N: <summary>".
- Never ask the user questions; use sensible defaults and log them in DECISIONS.md.
