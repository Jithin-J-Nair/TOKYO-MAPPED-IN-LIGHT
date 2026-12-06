---
name: visual-regression-and-quality
description: Screenshot and e2e gates for Tokyo Station cinematic UI. Use before claiming visual completion.
---

# Visual Regression and Quality

## Commands
```bash
npm run typecheck
npm test
npm run build
npm run test:e2e   # stills → docs/qa/
```

## Required stills
1 opening · 2 tilt · 3 station · 4 guided · 5 magenta route · 6 vertical · 7 HUD · 8 arrival · 9 explode · 10 mobile

## Compare against
`reference/walkthrough.mp4` — ivory architecture, magenta+white route, locked follow, sparse labels.

## Do not
Declare done on compile alone. Fix blank canvas / neon full-floor / blocking overlays first.
