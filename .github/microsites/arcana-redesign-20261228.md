# Arcana Day homepage refresh — 2026-12-28

Baseline: main 8d9fd29308652a532b457e3b74f7316da9aae53d and `.github/assets/adsense-microsites-text.zip`. The archived site is compiled output; the original authoring source is unavailable. Only Arcana files changed. Daily Fortune Now archived files were byte-identical, and no NCC application or identity settings changed.

- Reworked the first-screen reading flow, typography, card controls, footer ordering and share chooser; original card selection, result and all 18 locale paths retained.
- The three existing production images (tarot-hero.png, tarot-spread.png and og.png) must be restored by the established deployment workflow before publication. The vector emblem is an additive offline fallback, not a replacement for those images.
- Local isolated Chromium: 320, 390, 430, 768 and 1280 pixels; all 18 locale switches, card flip/result/reload/shuffle, 9 guide links, actual clipboard and simulated native cancellation/failure/handoff. Zero page errors. The 22 card reference actions and caveats were integrated from the 2026-12-26 staged branch.
- Existing AdSense code, ads.txt, Search Console verification and canonical preserved. Actual advertisement approval and revenue are not verified. The deployment workflow only targets Arcana when the commit title includes [Arcana-Only], and [CF-Pages-Skip] prevents the unrelated NCC Pages deployment.
