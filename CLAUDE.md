# Lights Out: notes for Claude
- Plan: docs/PLAN.md. Real-vs-sim numbers: docs/VALIDATION.md. Build in stages, show the owner after each.
- Public repo since Dec 2026 (owner's decision), played at https://4d1t-codezz.github.io/lights-out/ and published by .github/workflows/pages.yml on every push to main. Credit every source in README. Never commit keys or passwords: online rooms read VITE_RT_URL and VITE_RT_KEY from .env.local or repo secrets.
- Don't change race-replay-3d; copy from it. No broadcast, radio or YouTube audio. No Higgsfield credits. Audio muted while testing.
- Physics is plain JS in src/sim and must run headless. Re-run `npm run validate` after any change to it.
- Coordinates: data x,y on the ground, z up, metres. three.js = (x, z, -y). Car: +X forward. d > 0 = left of travel.
- Poly Haven blocks Python downloads; curl works. Screenshots: headless Chrome through playwright-core. Measure fps in a visible window.
